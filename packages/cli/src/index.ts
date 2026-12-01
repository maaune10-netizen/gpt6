import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  detectPackageManager,
  ensureStylesImport,
  findProjectRoot,
  installCommand,
  readPackageJson,
  run,
  writeFileIfAbsent,
} from "./utils";
import { REGISTRY, resolveEntry, type RegistryEntry } from "./registry";

const VERSION = "0.1.0";

interface Options {
  cwd: string;
  yes: boolean;
  dryRun: boolean;
  dir?: string;
}

interface Config {
  version: number;
  components: string[];
  theme?: string;
  createdAt: string;
}

function parseArgs(argv: string[]): { command: string; rest: string[]; options: Options } {
  const options: Options = { cwd: process.cwd(), yes: false, dryRun: false };
  const positional: string[] = [];
  const rest: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === "--yes" || arg === "-y") options.yes = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--cwd") options.cwd = argv[++index] ?? process.cwd();
    else if (arg === "--dir") options.dir = argv[++index];
    else if (arg.startsWith("--")) rest.push(arg);
    else positional.push(arg);
  }
  return { command: positional[0] ?? "help", rest: positional.slice(1), options };
}

function configPath(root: string): string {
  return join(root, "ai-experience.json");
}

function readConfig(root: string): Config {
  const file = configPath(root);
  if (existsSync(file)) {
    try {
      return JSON.parse(readFileSync(file, "utf8")) as Config;
    } catch {
      // Fall through to a fresh config.
    }
  }
  return { version: 1, components: [], createdAt: new Date().toISOString() };
}

function writeConfig(root: string, config: Config): void {
  writeFileSync(configPath(root), `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

function packageSpecs(entries: RegistryEntry[]): string[] {
  const names = [...new Set(entries.flatMap((entry) => entry.packages))];
  const localDir = process.env.AI_EXPERIENCE_LOCAL_PACKAGES;
  if (localDir) {
    // Local development: install every packed workspace tarball together so
    // transitive workspace dependencies resolve without a registry.
    const tarballs = readdirSync(localDir)
      .filter((file) => file.endsWith(".tgz"))
      .map((file) => join(localDir, file));
    if (tarballs.length) return tarballs;
    return names.map((name) => {
      const short = name.replace("@ai-experience/", "");
      return join(localDir, `ai-experience-${short}-${VERSION}.tgz`);
    });
  }
  return names.map((name) => `${name}@^${VERSION}`);
}

const HELP = `ai-experience ${VERSION}

Usage:
  ai-experience init [--yes] [--dry-run]
  ai-experience add <component> [--dry-run] [--dir <path>]
  ai-experience list
  ai-experience doctor

Commands:
  init      Configure the library, install packages and add the stylesheet import.
  add       Add a component or system (composer, projects, rich-renderer, full, ...).
  list      List available registry entries.
  doctor    Report project configuration and provider wiring.

Options:
  --cwd <path>   Project root (defaults to the nearest package.json).
  --dir <path>   Where example files are written (default src/ai-experience).
  --dry-run      Print the plan without writing or installing.
  --yes, -y      Skip optional prompts.

Environment:
  AI_EXPERIENCE_LOCAL_PACKAGES  Directory of local tarballs (offline development).
`;

function init(options: Options): number {
  const root = findProjectRoot(options.cwd);
  const pkg = readPackageJson(root);
  if (!pkg) {
    console.error("No package.json found. Create a project first (npm create vite@latest).");
    return 1;
  }
  const entry = REGISTRY.find((candidate) => candidate.name === "full")!;
  const specs = packageSpecs([entry]);
  const packageManager = detectPackageManager(root);
  const [command, args] = installCommand(packageManager, specs);

  const config = readConfig(root);
  config.theme = "src/ai-experience/theme.css";

  const theme = `/* AI Experience theme overrides. Import once after @ai-experience/react/styles.css. */\n:root {\n  --ax-content-width: 768px;\n  /* --ax-accent: #2563eb; */\n}\n`;

  if (options.dryRun) {
    console.log(`[dry-run] ${command} ${args.join(" ")}`);
    console.log("[dry-run] write ai-experience.json, src/ai-experience/theme.css");
    return 0;
  }

  console.log(`Installing ${specs.join(", ")} with ${command}…`);
  if (!run(command, args, root)) {
    console.error(
      "Package installation failed. Fix the error above and run `ai-experience init` again.",
    );
    return 1;
  }

  writeFileIfAbsent(root, "src/ai-experience/theme.css", theme);
  config.components = [...new Set([...config.components, "full"])];
  writeConfig(root, config);
  const styled = ensureStylesImport(root);
  console.log(`\n✓ Configured ${pkg.name ?? "project"}`);
  console.log(`  ai-experience.json written`);
  console.log(`  theme: src/ai-experience/theme.css`);
  if (styled) console.log(`  stylesheet import added to ${styled}`);
  else console.log(`  add: import "@ai-experience/react/styles.css";`);
  return 0;
}

function add(name: string | undefined, options: Options): number {
  if (!name) {
    console.error("Usage: ai-experience add <component>. Run `ai-experience list`.");
    return 1;
  }
  const entries = resolveEntry(name);
  if (!entries.length) {
    console.error(`Unknown component "${name}". Run \`ai-experience list\`.`);
    return 1;
  }
  const root = findProjectRoot(options.cwd);
  const packageManager = detectPackageManager(root);
  const specs = packageSpecs(entries);
  const [command, args] = installCommand(packageManager, specs);
  const targetDir = options.dir ?? "src/ai-experience";

  if (options.dryRun) {
    console.log(`[dry-run] ${command} ${args.join(" ")}`);
    for (const entry of entries) {
      for (const file of entry.files) console.log(`[dry-run] write ${file.path}`);
    }
    return 0;
  }

  console.log(`Installing ${specs.join(", ")} with ${command}…`);
  if (!run(command, args, root)) {
    console.error("Package installation failed.");
    return 1;
  }

  for (const entry of entries) {
    for (const file of entry.files) {
      const path = file.path.replace(/^src\/ai-experience\//, `${targetDir}/`);
      const written = writeFileIfAbsent(root, path, file.content);
      console.log(`${written ? "✓ created" : "• kept"}  ${path}`);
    }
  }

  const config = readConfig(root);
  config.components = [...new Set([...config.components, ...entries.map((entry) => entry.name)])];
  writeConfig(root, config);
  ensureStylesImport(root);

  console.log(`\n✓ Added ${entries.map((entry) => entry.title).join(", ")}`);
  console.log(`  components: ${config.components.join(", ")}`);
  return 0;
}

function list(): number {
  const width = Math.max(...REGISTRY.map((entry) => entry.name.length));
  console.log("Available components:\n");
  for (const entry of REGISTRY) {
    console.log(`  ${entry.name.padEnd(width)}  ${entry.title.padEnd(22)} ${entry.description}`);
  }
  console.log("\nUsage: npx ai-experience add <component>");
  return 0;
}

function doctor(options: Options): number {
  const root = findProjectRoot(options.cwd);
  const pkg = readPackageJson(root);
  if (!pkg) {
    console.error("No package.json found.");
    return 1;
  }
  const config = readConfig(root);
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  const required = ["@ai-experience/react", "@ai-experience/core"];
  let healthy = true;
  console.log(`Project: ${pkg.name ?? "(unnamed)"}`);
  console.log(`Package manager: ${detectPackageManager(root)}`);
  console.log(
    `Configured components: ${config.components.length ? config.components.join(", ") : "none"}`,
  );
  for (const name of required) {
    const present = Boolean(dependencies[name]);
    console.log(`${present ? "✓" : "✗"} ${name}`);
    if (!present) healthy = false;
  }
  if (!config.components.length) {
    console.log("! No components configured. Run `ai-experience init`.");
  }
  return healthy ? 0 : 1;
}

function main(): number {
  const { command, rest, options } = parseArgs(process.argv.slice(2));
  switch (command) {
    case "init":
      return init(options);
    case "add":
      return add(rest[0], options);
    case "list":
    case "ls":
      return list();
    case "doctor":
      return doctor(options);
    case "version":
    case "--version":
    case "-v":
      console.log(VERSION);
      return 0;
    default:
      console.log(HELP);
      return command === "help" || command === "--help" ? 0 : 1;
  }
}

process.exitCode = main();
