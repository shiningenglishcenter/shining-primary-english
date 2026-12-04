import { z } from "zod";
import { EMOJI_CODE_PATTERN } from "@/features/practice/emoji";

/**
 * Practice is organised Programme → Level → Topic/Unit → Activity (D26).
 * One shared theme for every level (D27); codes match `public.levels.code`.
 */
/**
 * Programmes and their levels live in the database since migration 0033 (D55)
 * and are read through getLevelCatalog() (cached). DEFAULT_CATALOG is the
 * built-in copy: the fallback before 0033 and in unit tests.
 */
export type Program = { code: string; name: string; /** Topics are called "Unit". */ unit: boolean };
export type ProgramCode = string;
export type PracticeLevel = {
  code: string;
  slug: string;
  name: string;
  short: string;
  program: ProgramCode;
  unit: boolean;
};
export type LevelCatalog = { programs: Program[]; levels: PracticeLevel[] };

const lv = (code: string, slug: string, name: string, short: string, program: string, unit: boolean) =>
  ({ code, slug, name, short, program, unit }) satisfies PracticeLevel;

export const DEFAULT_CATALOG: LevelCatalog = {
  programs: [
    { code: "cambridge", name: "Cambridge", unit: false },
    { code: "global_success", name: "Global Success", unit: true },
  ],
  levels: [
    lv("STARTERS", "starters", "Starters", "Starters", "cambridge", false),
    lv("MOVERS", "movers", "Movers", "Movers", "cambridge", false),
    lv("FLYERS", "flyers", "Flyers", "Flyers", "cambridge", false),
    lv("GS1", "g1", "Global Success 1", "G1", "global_success", true),
    lv("GS2", "g2", "Global Success 2", "G2", "global_success", true),
    lv("GS3", "g3", "Global Success 3", "G3", "global_success", true),
    lv("GS4", "g4", "Global Success 4", "G4", "global_success", true),
    lv("GS5", "g5", "Global Success 5", "G5", "global_success", true),
  ],
};
/** The built-in levels (fallback); pages use the catalog from the database. */
export const PRACTICE_LEVELS: readonly PracticeLevel[] = DEFAULT_CATALOG.levels;
export const PROGRAMS: readonly Program[] = DEFAULT_CATALOG.programs;

export function levelsOf(program: ProgramCode, cat: LevelCatalog = DEFAULT_CATALOG): PracticeLevel[] {
  return cat.levels.filter((l) => l.program === program);
}
export function programOf(level: PracticeLevel, cat: LevelCatalog = DEFAULT_CATALOG): Program {
  return (
    cat.programs.find((p) => p.code === level.program) ?? cat.programs[0] ?? DEFAULT_CATALOG.programs[0]!
  );
}
/** Global Success (and any programme set to "unit") groups its topics as textbook units. */
export function topicNoun(level: PracticeLevel): string {
  return level.unit ? "Unit" : "Chủ đề";
}

export function levelBySlug(
  slug: string | null | undefined,
  cat: LevelCatalog = DEFAULT_CATALOG,
): PracticeLevel {
  return cat.levels.find((l) => l.slug === slug) ?? cat.levels[0] ?? DEFAULT_CATALOG.levels[0]!;
}
export function levelByCode(
  code: string | null | undefined,
  cat: LevelCatalog = DEFAULT_CATALOG,
): PracticeLevel | null {
  return cat.levels.find((l) => l.code === code) ?? null;
}

export const PRACTICE_KINDS = [
  "flashcards",
  "listen_choose",
  "look_choose",
  "match",
  "spell",
  "true_false",
  "fill_blank",
  "rearrange",
  "listen_type",
  "listening",
  "reading",
  "mixed",
  "match_meaning",
  "translate",
  "phonics",
  "write_answer",
  "listen_colour",
] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export const KIND_LABEL_VI: Record<PracticeKind, string> = {
  flashcards: "Thẻ từ",
  listen_choose: "Nghe và chọn hình",
  look_choose: "Nhìn hình chọn từ",
  match: "Nối từ với hình",
  spell: "Xếp chữ thành từ",
  true_false: "Đúng hay sai?",
  fill_blank: "Chọn từ điền vào câu",
  rearrange: "Sắp xếp thành câu",
  listen_type: "Nghe và viết từ",
  listening: "Nghe (video / audio)",
  reading: "Đọc hiểu",
  mixed: "Bài tổng hợp",
  match_meaning: "Nối từ với nghĩa tiếng Việt",
  translate: "Chọn nghĩa của câu",
  phonics: "Ngữ âm: chọn từ có âm",
  write_answer: "Nhìn / nghe và viết câu trả lời",
  listen_colour: "Nghe và tô màu",
};

/** Activity kinds by skill: the "+ Thêm bài" menu and the topic page (D56). */
export const KIND_GROUPS: {
  key: "vocab" | "sentence" | "listen_read" | "mixed";
  label: string;
  kinds: PracticeKind[];
}[] = [
  {
    key: "vocab",
    label: "Từ vựng",
    kinds: [
      "flashcards",
      "look_choose",
      "listen_choose",
      "match",
      "match_meaning",
      "spell",
      "listen_type",
      "phonics",
    ],
  },
  { key: "sentence", label: "Câu", kinds: ["true_false", "fill_blank", "rearrange", "translate"] },
  {
    key: "listen_read",
    label: "Nghe – đọc – viết",
    kinds: ["listening", "reading", "write_answer", "listen_colour"],
  },
  { key: "mixed", label: "Tổng hợp", kinds: ["mixed"] },
];
/** D65: how hard a kind of activity is, shown to pupils and teachers. */
export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTY_OF: Record<PracticeKind, Difficulty> = {
  flashcards: "easy",
  look_choose: "easy",
  listen_choose: "easy",
  match: "easy",
  match_meaning: "easy",
  spell: "medium",
  phonics: "medium",
  true_false: "medium",
  fill_blank: "medium",
  translate: "medium",
  listen_colour: "medium",
  listen_type: "hard",
  rearrange: "hard",
  reading: "hard",
  listening: "hard",
  write_answer: "hard",
  mixed: "hard",
};
export const DIFFICULTY_VI: Record<Difficulty, string> = { easy: "Dễ", medium: "Vừa", hard: "Thử thách" };
export const DIFFICULTY_EN: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Challenge",
};

export function kindGroupOf(kind: PracticeKind) {
  return KIND_GROUPS.find((g) => g.kinds.includes(kind)) ?? KIND_GROUPS[3]!;
}

/** Kinds that carry a list of sentence items (`{ items: [...] }`). */
export const SENTENCE_KINDS = ["true_false", "fill_blank", "rearrange", "translate"] as const;
export type SentenceKind = (typeof SENTENCE_KINDS)[number];
export function isSentenceKind(kind: PracticeKind): kind is SentenceKind {
  return (SENTENCE_KINDS as readonly PracticeKind[]).includes(kind);
}

/** What a step of a "mixed" activity may be: anything but another mixed activity. */
export const STEP_KINDS = PRACTICE_KINDS.filter((k): k is Exclude<PracticeKind, "mixed"> => k !== "mixed");
export type StepKind = (typeof STEP_KINDS)[number];

/** Word games draw from the topic's vocabulary; sentence games carry items. */
export const WORD_KINDS: readonly PracticeKind[] = [
  "flashcards",
  "listen_choose",
  "look_choose",
  "match",
  "spell",
  "listen_type",
  "match_meaning",
];

/** "Quick create" on a topic (A2, D40): the common word games, in play order. */
export const QUICK_WORD_KINDS: readonly PracticeKind[] = [
  "flashcards",
  "look_choose",
  "listen_choose",
  "match",
  "spell",
];
/** Fewest words with pictures for quick create (choose games show 3 options). */
export const QUICK_MIN_WORDS = 3;

const emoji = z.string().regex(EMOJI_CODE_PATTERN).nullable().optional();
const sentence = z.string().trim().min(1).max(200);
/** Optional teacher hint, shown after a wrong answer when hints are on (D29). */
const hint = z
  .string()
  .trim()
  .max(160)
  .optional()
  .transform((v) => v || undefined);
/** Seconds into the recording (listening questions only, D50). */
const at = z.number().int().min(0).max(36_000).optional();
/** Optional explanation in Vietnamese (grammar, meaning), shown after answering (D49). */
const explain = z
  .string()
  .trim()
  .max(400)
  .optional()
  .transform((v) => v || undefined);

/**
 * Per-activity play settings (D29; `practice_activities.settings`). Defaults:
 * hints on, move on after 3 wrong answers.
 */
/**
 * Listen and write (round 3, D46): how much of the word the child sees —
 * nothing, one box per letter (default, as before), some letters shown,
 * or letter tiles with a few extra letters.
 */
export const WRITE_HINTS = ["none", "slots", "some", "letters"] as const;
export type WriteHint = (typeof WRITE_HINTS)[number];
export const WRITE_HINT_VI: Record<WriteHint, string> = {
  none: "Không gợi ý",
  slots: "Số ô chữ: _ _ _",
  some: "Hiện vài chữ: c _ t",
  letters: "Cho sẵn các chữ cái (có chữ nhiễu)",
};

export const settingsSchema = z.object({
  hints: z.boolean().default(true),
  /** Show the teacher's explanations after each answer (D49). */
  explain: z.boolean().default(true),
  maxTries: z.number().int().min(1).max(5).default(3),
  writeHint: z.enum(WRITE_HINTS).default("slots"),
  /** Yes/No pictures (D48): "Yes"/"No", or a question with full answers ("Yes, it is."). */
  yesNo: z.enum(["short", "full"]).default("short"),
  /** Flashcards: show the British IPA under the word (D53; on for new flashcards since D69). */
  ipa: z.boolean().default(false),
});
export type PlaySettings = z.infer<typeof settingsSchema>;
export const DEFAULT_SETTINGS: PlaySettings = {
  ipa: false,
  hints: true,
  explain: true,
  maxTries: 3,
  writeHint: "slots",
  yesNo: "short",
};
/** Settings a new activity starts with (D69: flashcards show the IPA). */
export function defaultSettingsFor(kind: PracticeKind): Partial<PlaySettings> {
  return kind === "flashcards" ? { ipa: true } : {};
}

export function settingsOf(raw: unknown): PlaySettings {
  const r = settingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : DEFAULT_SETTINGS;
}

/** Points per question: right first time, right after a mistake, out of tries. */
export const POINTS = { first: 2, retry: 1, none: 0 } as const;

export const wordContentSchema = z.object({
  words: z.array(z.string().trim().min(1).max(80)).max(100).optional(),
  /** Review topics (D51): take the words of these topics (codes, same level) instead of this topic's. */
  units: z
    .array(z.string().regex(/^[a-z0-9-]{1,40}$/))
    .max(30)
    .optional(),
});
export const trueFalseItemSchema = z.object({ emoji, sentence, answer: z.boolean(), hint, explain });
export const fillBlankItemSchema = z
  .object({
    emoji,
    sentence: sentence.refine((s) => s.includes("___"), "Câu phải có chỗ trống ___"),
    answer: z.string().trim().min(1).max(60),
    options: z.array(z.string().trim().min(1).max(60)).min(2).max(4),
    hint,
    explain,
  })
  .refine((i) => i.options.includes(i.answer), "Đáp án đúng phải nằm trong các lựa chọn");
export const rearrangeItemSchema = z.object({
  emoji,
  hint,
  explain,
  sentence: sentence.refine(
    (s) => s.trim().split(/\s+/).length >= 2 && s.trim().split(/\s+/).length <= 10,
    "Câu từ 2 đến 10 từ",
  ),
});

/** "Choose the meaning" (D47): a sentence and its meaning among 2–4 choices. */
export const translateItemSchema = z
  .object({
    emoji,
    sentence,
    answer: z.string().trim().min(1).max(200),
    options: z.array(z.string().trim().min(1).max(200)).min(2).max(4),
    hint,
    explain,
  })
  .refine((i) => i.options.includes(i.answer), "Đáp án đúng phải nằm trong các lựa chọn");
/** en_vi: English sentence, Vietnamese choices; vi_en: the other way round. */
export const TRANSLATE_DIRECTIONS = ["en_vi", "vi_en"] as const;
export type TranslateDirection = (typeof TRANSLATE_DIRECTIONS)[number];

export const itemsSchemaByKind = {
  true_false: z.object({ items: z.array(trueFalseItemSchema).min(1).max(30) }),
  fill_blank: z.object({ items: z.array(fillBlankItemSchema).min(1).max(30) }),
  rearrange: z.object({ items: z.array(rearrangeItemSchema).min(1).max(30) }),
  translate: z.object({
    direction: z.enum(TRANSLATE_DIRECTIONS).default("en_vi"),
    items: z.array(translateItemSchema).min(1).max(30),
  }),
} as const;

// ------------------------------------------- listening / reading / mixed ---

/** A question about a passage or a recording: Yes/No, or pick one answer. */
export const quizItemSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tf"), emoji, sentence, answer: z.boolean(), hint, explain, at }),
  z
    .object({
      type: z.literal("mc"),
      at,
      emoji,
      question: sentence,
      answer: z.string().trim().min(1).max(80),
      options: z.array(z.string().trim().min(1).max(80)).min(2).max(4),
      hint,
      explain,
    })
    .refine((i) => i.options.includes(i.answer), "Đáp án đúng phải nằm trong các lựa chọn"),
]);
export type QuizItem = z.infer<typeof quizItemSchema>;
/** Video/audio questions: open this question once the recording reaches `at` seconds (D50). */
const quizItems = z.array(quizItemSchema).min(1, "Thêm ít nhất 1 câu hỏi").max(20);

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
/** Teacher-uploaded audio lives in the private `learning-media` bucket. */
export const AUDIO_PATH = /^practice\/[0-9a-f-]{36}\.(mp3|m4a|wav)$/;
export const AUDIO_MAX_BYTES = 10 * 1024 * 1024;
export const AUDIO_TYPES = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/wav": "wav",
} as const;

export const mediaSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("youtube"),
    videoId: z.string().regex(YOUTUBE_ID, "Link YouTube không hợp lệ"),
    start: z.number().int().min(0).max(36_000).optional(),
  }),
  z.object({
    source: z.literal("file"),
    path: z.string().regex(AUDIO_PATH),
    name: z.string().max(120).optional(),
  }),
]);
export type Media = z.infer<typeof mediaSchema>;

export const listeningContentSchema = z.object({
  media: mediaSchema,
  /** D50: questions open only after the pupil has watched/listened (to the end, or to each `at`). */
  gate: z.boolean().optional(),
  items: quizItems,
});
/**
 * A picture the questions are about (teacher feedback 3, D68): a scene from the
 * picture library with the characters' names placed on it (x, y in % of the
 * picture, the label's centre). Names are drawn by the app, never in the picture.
 */
export const sceneLabelSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên").max(20),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});
export const sceneSchema = z.object({
  picture: z.string().regex(EMOJI_CODE_PATTERN, "Chọn tranh"),
  labels: z.array(sceneLabelSchema).max(8),
});
export type Scene = z.infer<typeof sceneSchema>;

export const readingContentSchema = z
  .object({
    emoji,
    title: z.string().trim().max(80).optional(),
    /** With a scene the passage may be empty ("Look and read. Write yes or no."). */
    passage: z.string().trim().max(1500).default(""),
    scene: sceneSchema.optional(),
    items: quizItems,
  })
  .refine((c) => c.scene !== undefined || c.passage.length >= 20, {
    message: "Đoạn văn quá ngắn",
    path: ["passage"],
  });

/** Reads a YouTube video id (and start time) from a pasted link or a bare id. */
export function parseYouTube(input: string): { videoId: string; start?: number } | null {
  const raw = input.trim();
  if (YOUTUBE_ID.test(raw)) return { videoId: raw };
  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.searchParams.get("v");
    const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
    if (!id && m) id = m[1] ?? null;
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;
  const t = url.searchParams.get("t") ?? url.searchParams.get("start");
  const start = t ? parseStart(t) : undefined;
  return start ? { videoId: id, start } : { videoId: id };
}

function parseStart(t: string): number | undefined {
  if (/^\d+$/.test(t)) return Number(t);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m) return undefined;
  const sec = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return sec > 0 ? Math.min(sec, 36_000) : undefined;
}

// ------------------------------- phonics and exam-style kinds (D61, D62) ---

/** "Choose the word with the sound": each item lists the word that has it first in `options`. */
export const phonicsContentSchema = z.object({
  sound: z.string().trim().min(1, "Nhập âm, ví dụ /b/").max(20),
  /** How the sound is written, e.g. "b" or "ee, ea". */
  letters: z.string().trim().max(40).optional(),
  items: z
    .array(
      z
        .object({
          answer: z.string().trim().min(1).max(40),
          options: z.array(z.string().trim().min(1).max(40)).min(2).max(4),
          hint,
          explain,
        })
        .refine((i) => i.options.includes(i.answer), "Đáp án đúng phải nằm trong các lựa chọn"),
    )
    .min(1, "Thêm ít nhất 1 câu")
    .max(30),
});

/**
 * Cambridge-style "look/listen and write" (D62): a picture and a question,
 * or something read aloud (`say`), answered in one to three words. Any of
 * `answers` counts (e.g. "2" and "two").
 */
export const writeAnswerItemSchema = z.object({
  emoji,
  question: sentence,
  say: z.string().trim().max(400).optional(),
  answers: z.array(z.string().trim().min(1).max(60)).min(1, "Nhập đáp án").max(5),
  hint,
  explain,
});
export const writeAnswerContentSchema = z.object({
  items: z.array(writeAnswerItemSchema).min(1, "Thêm ít nhất 1 câu").max(30),
});

export const COLOURS = [
  "red",
  "blue",
  "green",
  "yellow",
  "orange",
  "pink",
  "purple",
  "brown",
  "black",
  "grey",
] as const;
export type Colour = (typeof COLOURS)[number];
export const COLOUR_VI: Record<Colour, string> = {
  red: "đỏ",
  blue: "xanh dương",
  green: "xanh lá",
  yellow: "vàng",
  orange: "cam",
  pink: "hồng",
  purple: "tím",
  brown: "nâu",
  black: "đen",
  grey: "xám",
};
/** "Listen and colour" (Cambridge Listening part 4, D62): find the thing that is read out and its colour. */
export const listenColourItemSchema = z
  .object({
    objects: z.array(z.string().regex(EMOJI_CODE_PATTERN)).min(2, "Ít nhất 2 hình").max(6),
    target: z.number().int().min(0).max(5),
    colour: z.enum(COLOURS),
    say: sentence,
    hint,
    explain,
  })
  .refine((i) => i.target < i.objects.length, "Chọn hình cần tô");
export const listenColourContentSchema = z.object({
  items: z.array(listenColourItemSchema).min(1, "Thêm ít nhất 1 câu").max(20),
});

export const MIXED_MAX_STEPS = 6;

/**
 * Validates one activity's content for its kind. Used by the editor's save
 * action and (for each step) by "mixed". Word kinds accept an optional word list.
 */
export function contentSchemaFor(kind: PracticeKind): z.ZodType {
  if (WORD_KINDS.includes(kind)) return wordContentSchema;
  if (isSentenceKind(kind)) return itemsSchemaByKind[kind];
  if (kind === "listening") return listeningContentSchema;
  if (kind === "reading") return readingContentSchema;
  if (kind === "phonics") return phonicsContentSchema;
  if (kind === "write_answer") return writeAnswerContentSchema;
  if (kind === "listen_colour") return listenColourContentSchema;
  return mixedContentSchema;
}

const stepSchema = z
  .object({ kind: z.enum(STEP_KINDS), content: z.record(z.string(), z.unknown()) })
  .transform((step, ctx) => {
    const r = contentSchemaFor(step.kind).safeParse(step.content);
    if (!r.success) {
      const issue = r.error.issues[0];
      ctx.addIssue({ code: "custom", message: issue?.message ?? "Nội dung chưa đúng", path: issue?.path });
      return z.NEVER;
    }
    return { kind: step.kind, content: r.data as Record<string, unknown> };
  });

export const mixedContentSchema = z.object({
  steps: z.array(stepSchema).min(2, "Bài tổng hợp cần ít nhất 2 chặng").max(MIXED_MAX_STEPS),
});
export type MixedStep = { kind: StepKind; content: Record<string, unknown> };

/** Fresh content for a new activity of this kind. */
export function emptyContentFor(kind: PracticeKind): Record<string, unknown> {
  if (WORD_KINDS.includes(kind)) return {};
  if (kind === "mixed") return { steps: [] };
  if (kind === "phonics") return { sound: "", items: [] };
  return { items: [] };
}

export type TrueFalseItem = z.infer<typeof trueFalseItemSchema>;
export type FillBlankItem = z.infer<typeof fillBlankItemSchema>;
export type RearrangeItem = z.infer<typeof rearrangeItemSchema>;

/** `image`: signed URL of a picture the teacher uploaded (A1); shown instead of the emoji. */
export type VocabWord = {
  word: string;
  meaningVi: string;
  emoji: string | null;
  image?: string | null;
  /** British IPA (D53), shown on flashcards when the activity asks for it. */
  ipa?: string | null;
};

/** Stars for one round: same thresholds as record_practice() in the database. */
export function starsFor(score: number, max: number): 0 | 1 | 2 | 3 {
  if (max <= 0) return 0;
  const r = score / max;
  if (r >= 0.9) return 3;
  if (r >= 0.7) return 2;
  if (r > 0) return 1;
  return 0;
}
