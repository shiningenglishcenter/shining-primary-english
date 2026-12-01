/**
 * Adds generated pictures (scripts/gen-pictures.mts) to the picture library
 * (D68): content/pictures/<code>.webp + index.json. Codes are private-use
 * "f1xxxx", so the database and the editor treat them like emoji codes;
 * scripts/copy-emoji.mjs serves them from /emoji/ and lists them first in the
 * editor's picker. Only ORIGINAL generated pictures belong here (public repo).
 *
 *   node scripts/add-pictures.mts <png dir> <list.json>
 *
 * list.json: [{ "id": "board", "en": "board | blackboard", "vi": "cái bảng", "kind": "card" | "scene" }]
 * Prints { id: code } for the ids added (an id already in the library keeps its code).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

type Entry = { code: string; id: string; en: string; vi: string; kind: "card" | "scene" };
const [dir, listFile] = process.argv.slice(2);
if (!dir || !listFile) {
  console.error("usage: node scripts/add-pictures.mts <png dir> <list.json>");
  process.exit(1);
}
const lib = join(import.meta.dirname, "..", "content", "pictures");
mkdirSync(lib, { recursive: true });
const indexFile = join(lib, "index.json");
const index: Entry[] = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, "utf8")) : [];
let next = index.reduce((m, e) => Math.max(m, parseInt(e.code, 16)), 0xf10000) + 1;

const out: Record<string, string> = {};
for (const item of JSON.parse(readFileSync(listFile, "utf8")) as Omit<Entry, "code">[]) {
  let e = index.find((x) => x.id === item.id);
  if (!e) {
    e = { ...item, code: (next++).toString(16) };
    index.push(e);
  }
  // Cards: 384 px square; scenes: 960 px wide (labels are placed in %).
  const img = sharp(join(dir, `${item.id}.png`));
  await (item.kind === "scene" ? img.resize({ width: 960 }) : img.resize(384, 384, { fit: "cover" }))
    .webp({ quality: 80 })
    .toFile(join(lib, `${e.code}.webp`));
  out[item.id] = e.code;
}
writeFileSync(indexFile, JSON.stringify(index, null, 1) + "\n");
console.warn(JSON.stringify(out));
