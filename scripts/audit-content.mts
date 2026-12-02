/**
 * Content review, step 1 (teacher feedback on pictures): finds pictures that
 * likely don't show the meaning, without looking at images. Reads the v2
 * packs (content/v2, and content/private when present) and prints a report.
 *
 *   node scripts/audit-content.mts [--unit <code>] [--level <file stem>]
 *
 * Checks (one line per finding, grouped by unit):
 *   dup      two different words / answers share one picture in a unit
 *   none     a word or Yes/No sentence has no picture
 *   action   an activity word ("fishing", "play the …", "free time") shown
 *            by an object, not a person doing it
 *   subject  a Yes/No sentence about a person ("He is …", "Grace is …")
 *            shown by an object only — a scene picture would fit better
 */
import { createRequire } from "node:module";
import type { Unit } from "../content/v2/types.mts";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

type EmojiInfo = { label: string; vi: string; group: number };
const en = require("emojibase-data/en/data.json") as {
  emoji: string;
  label: string;
  group?: number;
  hexcode: string;
}[];
const vi = new Map(
  (require("emojibase-data/vi/data.json") as { hexcode: string; label: string }[]).map((e) => [
    e.hexcode,
    e.label,
  ]),
);
const info = new Map<string, EmojiInfo>();
for (const e of en) {
  const i = { label: e.label, vi: vi.get(e.hexcode) ?? "", group: e.group ?? -1 };
  info.set(e.emoji, i);
  info.set(e.emoji.replace(/️/g, ""), i);
}
const name = (emoji: string) => {
  const i = info.get(emoji) ?? info.get(emoji.replace(/️/g, ""));
  return i ? `${emoji} ${i.label} / ${i.vi}` : emoji || "(không có hình)";
};
/** Emoji groups 0–1 = smileys, people & body: a person (or body part) is shown. */
const isPerson = (emoji: string) => {
  const i = info.get(emoji) ?? info.get(emoji.replace(/️/g, ""));
  return i !== undefined && (i.group === 0 || i.group === 1);
};

const ACTION =
  /^(play|go|do|have|make|ride|fly|read|watch|listen|draw|paint|sing|dance|swim|cook|take)\b|ing$|^free time$|^hobb/i;
const PERSON_SUBJECT =
  /^(?!(?:This|That|These|Those|It|There)\b)(he|she|they|i|we|you|my \w+|his \w+|her \w+|[A-Z][a-z]+(?: and [A-Z][a-z]+)?) (is|are|am|can|has|have|likes?|'s)\b/;

const split = (line: string) => line.split("|").map((s) => s.trim());

async function loadUnits(): Promise<[pack: string, units: Unit[]][]> {
  const { PACKS, BOOK_PACKS } = await import("./content-v2-lib.mts");
  const out: [string, Unit[]][] = [];
  for (const [, mod] of [...PACKS, ...BOOK_PACKS]) {
    const stem = mod.split("/").pop()!.replace(".mts", "");
    if (opt("level") && opt("level") !== stem) continue;
    try {
      const m = await import(new URL(mod, new URL("./content-v2-lib.mts", import.meta.url)).href);
      const pack =
        m.default ?? m.PACK ?? Object.values(m).find((v) => typeof v === "object" && v && "units" in v);
      if (pack?.units) out.push([stem, pack.units as Unit[]]);
    } catch {
      // content/private is missing outside the owner's machine.
    }
  }
  return out;
}

type Finding = { check: string; where: string; text: string; picture: string };

export function auditUnit(u: Unit): Finding[] {
  const f: Finding[] = [];
  const byPic = new Map<string, Set<string>>();
  const see = (pic: string, word: string) => {
    if (!pic) return;
    if (!byPic.has(pic)) byPic.set(pic, new Set());
    byPic.get(pic)!.add(word.toLowerCase());
  };
  for (const line of u.words) {
    const [word, , pic] = split(line);
    see(pic, word);
    if (!pic) f.push({ check: "none", where: "word", text: word, picture: "" });
    else if (ACTION.test(word) && !isPerson(pic))
      f.push({ check: "action", where: "word", text: word, picture: pic });
  }
  for (const line of u.fill) {
    const [pic, sentence, answer] = split(line);
    see(pic, answer);
    if (!pic) f.push({ check: "none", where: "fill", text: sentence, picture: "" });
    else if (ACTION.test(answer) && !isPerson(pic))
      f.push({ check: "action", where: "fill", text: `${sentence} → ${answer}`, picture: pic });
  }
  for (const line of u.tf) {
    const [pic, sentence] = split(line);
    if (!pic) f.push({ check: "none", where: "tf", text: sentence, picture: "" });
    else if (PERSON_SUBJECT.test(sentence) && !isPerson(pic))
      f.push({ check: "subject", where: "tf", text: sentence, picture: pic });
  }
  for (const [pic, words] of byPic) {
    // "fishing" and "go fishing" are one meaning; different words are not.
    const roots = new Set([...words].map((w) => w.replace(/^(play|go|do) (the )?/, "")));
    if (roots.size > 1) f.push({ check: "dup", where: "unit", text: [...words].join(" / "), picture: pic });
  }
  return f;
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const lines: string[] = [];
  for (const [stem, units] of await loadUnits()) {
    for (const u of units) {
      if (opt("unit") && opt("unit") !== u.code) continue;
      const found = auditUnit(u);
      if (!found.length) continue;
      lines.push(`\n## ${stem} / ${u.code} — ${u.en}`);
      for (const x of found) lines.push(`- [${x.check}] ${x.where}: ${x.text} — ${name(x.picture)}`);
    }
  }
  console.warn(lines.join("\n") || "Không có gì cần xem.");
}
