import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url).pathname;
const packagesDir = join(root, "packages");
const packages = await readdir(packagesDir, { withFileTypes: true });
let failures = 0;
let checked = 0;

for (const dirent of packages) {
  if (!dirent.isDirectory()) continue;
  const dir = join(packagesDir, dirent.name);
  const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
  const exportsMap = manifest.exports;
  if (!exportsMap) continue;

  for (const [subpath, target] of Object.entries(exportsMap)) {
    const resolved = typeof target === "string" ? { import: target } : target;
    const importPath = resolved.import;
    if (!importPath) continue;
    const file = join(dir, importPath);
    try {
      await access(file);
    } catch {
      console.error(`✗ ${manifest.name}${subpath}: missing ${importPath}`);
      failures += 1;
      continue;
    }
    if (resolved.types) {
      try {
        await access(join(dir, resolved.types));
      } catch {
        console.error(`✗ ${manifest.name}${subpath}: missing types ${resolved.types}`);
        failures += 1;
        continue;
      }
    }
    if (importPath.endsWith(".css")) {
      const css = await readFile(file, "utf8");
      if (!css.includes("--ax-bg")) {
        console.error(`✗ ${manifest.name}${subpath}: stylesheet does not contain tokens`);
        failures += 1;
      }
      checked += 1;
      continue;
    }
    try {
      const module = await import(pathToFileURL(file).href);
      if (Object.keys(module).length === 0) {
        console.error(`✗ ${manifest.name}${subpath}: no runtime exports`);
        failures += 1;
      } else {
        checked += 1;
      }
    } catch (error) {
      console.error(`✗ ${manifest.name}${subpath}: import failed: ${error.message}`);
      failures += 1;
    }
  }
}

if (failures) {
  console.error(`\n${failures} export(s) failed validation`);
  process.exit(1);
}
console.log(`✓ ${checked} package exports validated`);
