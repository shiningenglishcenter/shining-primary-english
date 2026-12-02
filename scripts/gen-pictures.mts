/**
 * Generates textbook-style pictures (.claude/skills/textbook-pictures/STYLE.md)
 * through the Topview legacy API (Text2Image). The key is injected by the
 * environment's network proxy; nothing secret lives here.
 *
 *   node scripts/gen-pictures.mts <jobs.json> <out dir> [--max-credits 5] [--dry]
 *
 * jobs.json: [{ "id": "board", "type": "card" | "scene", "subject": "..." }]
 * Each picture is saved as <out>/<id>.png with <id>.json (prompt, task, cost).
 * A job whose prompt is unchanged and whose .png exists is skipped, so
 * re-running never pays twice. Book content: keep jobs and output outside the
 * repo (content/private or a scratch folder).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "https://api.topview.ai";
const UID = process.env.TOPVIEW_UID ?? "";
const MODEL = process.env.PICTURE_MODEL ?? "Nano Banana 2.1";

const STYLE =
  "Illustration in the style of a primary-school English exam picture: clean even dark outlines around every shape, " +
  "flat bright colours with soft cel shading, natural child proportions (not chibi), friendly simple faces, " +
  "varied hair and skin colours. Absolutely no text, letters, numbers, signs or logos anywhere. ";
const TYPES = {
  card: {
    aspectRatio: "1:1",
    frame: (s: string) =>
      `A single picture card: ${s}, large and centred, filling most of the card, on a plain very light blue background that fills the whole image edge to edge, no border, no frame, no card edge, nothing else.`,
  },
  scene: {
    aspectRatio: "4:3",
    frame: (s: string) =>
      `${s} Characters are full body, clearly apart, each doing one clear action, with clear empty space above each head.`,
  },
} as const;

type Job = { id: string; type: keyof typeof TYPES; subject: string };

const [jobsFile, out] = process.argv.slice(2);
const flag = (n: string) => process.argv.indexOf(`--${n}`);
const maxCredits = flag("max-credits") > 0 ? Number(process.argv[flag("max-credits") + 1]) : 5;
const dry = flag("dry") > 0;
if (!jobsFile || !out || !UID) {
  console.error(
    "usage: TOPVIEW_UID=… node scripts/gen-pictures.mts <jobs.json> <out dir> [--max-credits N] [--dry]",
  );
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const headers = {
  "Topview-Uid": UID,
  "Content-Type": "application/json",
  Authorization: "Bearer proxy-injected", // replaced by the proxy
};
async function api(method: string, path: string, body?: unknown) {
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (j.code !== "200") throw new Error(`${path}: ${j.code} ${j.message}`);
  return j.result;
}

const jobs = (JSON.parse(readFileSync(jobsFile, "utf8")) as Job[]).map((j) => {
  const t = TYPES[j.type];
  const prompt = STYLE + t.frame(j.subject);
  const hash = createHash("sha256")
    .update(MODEL + t.aspectRatio + prompt)
    .digest("hex")
    .slice(0, 16);
  const meta = join(out, `${j.id}.json`);
  const done =
    existsSync(join(out, `${j.id}.png`)) &&
    existsSync(meta) &&
    JSON.parse(readFileSync(meta, "utf8")).hash === hash;
  return { ...j, prompt, hash, aspectRatio: t.aspectRatio, done };
});
const todo = jobs.filter((j) => !j.done);
const est = await api("POST", "/v1/agent/topview/generation/credit/estimate", {
  taskType: "text_to_image",
  model: MODEL,
  resolution: "1K",
  generateCount: 1,
});
const cost = todo.length * est.estimatedPayableCredits;
console.warn(
  `${todo.length} to make (${jobs.length - todo.length} cached), ~${cost} credits (max ${maxCredits})`,
);
if (dry || !todo.length) process.exit(0);
if (cost > maxCredits) {
  console.error("over --max-credits; nothing generated");
  process.exit(1);
}

// A few at a time: the shared pool queues the rest anyway, and a failure costs less.
const BATCH = 8;
let spent = 0;
for (let start = 0; start < todo.length; start += BATCH) {
  const tasks = await Promise.all(
    todo.slice(start, start + BATCH).map(async (j) => {
      const r = await api("POST", "/v1/common_task/text2image/task/submit", {
        model: MODEL,
        prompt: j.prompt,
        aspectRatio: j.aspectRatio,
        resolution: "1K",
        generateCount: 1,
      });
      return { j, taskId: r.taskId as string };
    }),
  );
  for (const { j, taskId } of tasks) {
    let res;
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      res = await api("GET", `/v1/common_task/text2image/task/query?taskId=${taskId}`);
      if (!["init", "running", "pending", "queued"].includes(res.status)) break;
    }
    const url = res?.images?.[0]?.filePath;
    if (res?.status !== "success" || !url) {
      console.error(`${j.id}: ${res?.status} ${res?.errorMsg ?? ""}`);
      continue;
    }
    writeFileSync(join(out, `${j.id}.png`), Buffer.from(await (await fetch(url)).arrayBuffer()));
    writeFileSync(
      join(out, `${j.id}.json`),
      JSON.stringify({ hash: j.hash, model: MODEL, prompt: j.prompt, taskId, cost: res.costCredit }, null, 1),
    );
    spent += res.costCredit ?? 0;
    console.warn(`${j.id}: ok`);
  }
}
console.warn(`spent ${spent} credits`);
