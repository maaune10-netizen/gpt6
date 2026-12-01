export type Route =
  | { name: "chat"; conversationId?: string }
  | { name: "images" }
  | { name: "apps" }
  | { name: "projects" }
  | { name: "project"; projectId: string }
  | { name: "settings"; section: string }
  | { name: "archived" }
  | { name: "shared"; token: string };

export function parsePath(path: string): Route {
  const clean = path.replace(/\/+$/, "") || "/";
  const parts = clean.split("/").filter(Boolean);

  if (parts.length === 0) return { name: "chat" };
  if (parts[0] === "c" && parts[1]) return { name: "chat", conversationId: parts[1] };
  if (parts[0] === "images") return { name: "images" };
  if (parts[0] === "apps") return { name: "apps" };
  if (parts[0] === "projects") {
    return parts[1] ? { name: "project", projectId: parts[1] } : { name: "projects" };
  }
  if (parts[0] === "settings") return { name: "settings", section: parts[1] ?? "general" };
  if (parts[0] === "archived") return { name: "archived" };
  if (parts[0] === "share" && parts[1]) return { name: "shared", token: parts[1] };
  return { name: "chat" };
}

export function chatPath(conversationId?: string): string {
  return conversationId ? `/c/${conversationId}` : "/";
}

export const routes = {
  chat: chatPath,
  images: () => "/images",
  apps: () => "/apps",
  projects: () => "/projects",
  project: (id: string) => `/projects/${id}`,
  settings: (section = "general") => `/settings/${section}`,
  archived: () => "/archived",
  shared: (token: string) => `/share/${token}`,
} as const;
