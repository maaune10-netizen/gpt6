import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function findProjectRoot(start = process.cwd()): string {
  let current = resolve(start);
  for (;;) {
    if (existsSync(join(current, "package.json"))) return current;
    const parent = dirname(current);
    if (parent === current) return resolve(start);
    current = parent;
  }
}

export interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  packageManager?: string;
}

export function readPackageJson(root: string): PackageJson | null {
  const file = join(root, "package.json");
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as PackageJson;
  } catch {
    return null;
  }
}

export function detectPackageManager(root: string): "pnpm" | "npm" | "yarn" | "bun" {
  if (existsSync(join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(root, "yarn.lock"))) return "yarn";
  if (existsSync(join(root, "bun.lockb"))) return "bun";
  const declared = readPackageJson(root)?.packageManager;
  if (declared?.startsWith("pnpm")) return "pnpm";
  if (declared?.startsWith("yarn")) return "yarn";
  if (declared?.startsWith("bun")) return "bun";
  return "npm";
}

export function installCommand(packageManager: string, specs: string[]): [string, string[]] {
  switch (packageManager) {
    case "pnpm":
      return ["pnpm", ["add", ...specs]];
    case "yarn":
      return ["yarn", ["add", ...specs]];
    case "bun":
      return ["bun", ["add", ...specs]];
    default:
      return ["npm", ["install", ...specs]];
  }
}

export function run(command: string, args: string[], cwd: string): boolean {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  return result.status === 0;
}

export function writeFileIfAbsent(
  root: string,
  relative: string,
  content: string,
  force = false,
): boolean {
  const target = join(root, relative);
  if (existsSync(target) && !force) return false;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, "utf8");
  return true;
}

export function ensureStylesImport(root: string): string | null {
  const candidates = [
    "src/main.tsx",
    "src/main.ts",
    "src/index.tsx",
    "src/index.ts",
    "app/layout.tsx",
    "src/app/layout.tsx",
  ];
  for (const candidate of candidates) {
    const file = join(root, candidate);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, "utf8");
    if (source.includes("@ai-experience/react/styles.css")) return candidate;
    const header = `import "@ai-experience/react/styles.css";\n`;
    writeFileSync(file, header + source, "utf8");
    return candidate;
  }
  return null;
}
