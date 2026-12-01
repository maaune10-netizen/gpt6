import { readFile, writeFile } from "node:fs/promises";

const file = new URL("../dist/index.js", import.meta.url);
const source = await readFile(file, "utf8");
if (!source.startsWith('"use client"')) {
  await writeFile(file, `"use client";\n${source}`);
}
