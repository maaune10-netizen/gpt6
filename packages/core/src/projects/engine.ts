import { createStore, type Store, type Unsubscribe } from "../store";
import { createId, nowIso } from "../utils";
import type { Project, ProjectFile } from "../types";

export interface ProjectSnapshot {
  projects: Record<string, Project>;
  order: string[];
}

export interface ProjectEngineOptions {
  initial?: Partial<ProjectSnapshot>;
  persist?: (snapshot: ProjectSnapshot) => void;
  idFactory?: (prefix: string) => string;
  now?: () => string;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  instructions?: string;
  color?: string;
  icon?: string;
}

export class ProjectEngine {
  private store: Store<ProjectSnapshot>;
  private readonly options: ProjectEngineOptions;

  constructor(options: ProjectEngineOptions = {}) {
    this.options = options;
    this.store = createStore<ProjectSnapshot>({
      projects: options.initial?.projects ?? {},
      order: options.initial?.order ?? [],
    });
  }

  private id(prefix: string): string {
    return this.options.idFactory?.(prefix) ?? createId(prefix);
  }

  private now(): string {
    return this.options.now?.() ?? nowIso();
  }

  private commit = (next: ProjectSnapshot): void => {
    this.store.setState(next);
    this.options.persist?.(next);
  };

  getState = (): ProjectSnapshot => this.store.getState();

  hydrate = (snapshot: ProjectSnapshot): void => {
    this.store.setState({
      projects: snapshot.projects,
      order: snapshot.order.length ? snapshot.order : Object.keys(snapshot.projects),
    });
  };

  subscribe = (listener: (snapshot: ProjectSnapshot) => void): Unsubscribe =>
    this.store.subscribe(listener);

  list = (): Project[] => {
    const { projects, order } = this.store.getState();
    return order
      .map((id) => projects[id])
      .filter((project): project is Project => Boolean(project));
  };

  get = (id: string): Project | undefined => this.store.getState().projects[id];

  create = (input: CreateProjectInput): Project => {
    const name = input.name.trim();
    if (!name) throw new Error("Project name is required");
    const timestamp = this.now();
    const project: Project = {
      id: this.id("proj"),
      name,
      description: input.description,
      instructions: input.instructions,
      color: input.color ?? "#8b5cf6",
      icon: input.icon ?? "folder",
      files: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const state = this.store.getState();
    this.commit({
      projects: { ...state.projects, [project.id]: project },
      order: [project.id, ...state.order],
    });
    return project;
  };

  update = (id: string, patch: Partial<CreateProjectInput>): void => {
    const state = this.store.getState();
    const project = state.projects[id];
    if (!project) return;
    this.commit({
      ...state,
      projects: {
        ...state.projects,
        [id]: { ...project, ...patch, updatedAt: this.now() },
      },
    });
  };

  remove = (id: string): void => {
    const state = this.store.getState();
    const { [id]: _removed, ...rest } = state.projects;
    this.commit({ projects: rest, order: state.order.filter((projectId) => projectId !== id) });
  };

  setArchived = (id: string, archived: boolean): void => {
    const state = this.store.getState();
    const project = state.projects[id];
    if (!project) return;
    this.commit({
      ...state,
      projects: { ...state.projects, [id]: { ...project, archived, updatedAt: this.now() } },
    });
  };

  addFile = (id: string, file: Omit<ProjectFile, "id" | "createdAt">): ProjectFile | undefined => {
    const state = this.store.getState();
    const project = state.projects[id];
    if (!project) return undefined;
    const record: ProjectFile = { ...file, id: this.id("file"), createdAt: this.now() };
    this.commit({
      ...state,
      projects: {
        ...state.projects,
        [id]: { ...project, files: [...project.files, record], updatedAt: this.now() },
      },
    });
    return record;
  };

  removeFile = (id: string, fileId: string): void => {
    const state = this.store.getState();
    const project = state.projects[id];
    if (!project) return;
    this.commit({
      ...state,
      projects: {
        ...state.projects,
        [id]: {
          ...project,
          files: project.files.filter((file) => file.id !== fileId),
          updatedAt: this.now(),
        },
      },
    });
  };

  setInstructions = (id: string, instructions: string): void => {
    this.update(id, { instructions });
  };

  markShared = (id: string, url: string): void => {
    const state = this.store.getState();
    const project = state.projects[id];
    if (!project) return;
    this.commit({
      ...state,
      projects: {
        ...state.projects,
        [id]: { ...project, shared: { url, createdAt: this.now() }, updatedAt: this.now() },
      },
    });
  };

  markUnshared = (id: string): void => {
    const state = this.store.getState();
    const project = state.projects[id];
    if (!project) return;
    this.commit({
      ...state,
      projects: {
        ...state.projects,
        [id]: {
          ...project,
          shared: project.shared ? { ...project.shared, revokedAt: this.now() } : undefined,
          updatedAt: this.now(),
        },
      },
    });
  };
}

export function createProjectEngine(options?: ProjectEngineOptions): ProjectEngine {
  return new ProjectEngine(options);
}
