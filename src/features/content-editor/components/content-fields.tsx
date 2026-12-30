"use client";

import { useConfirm } from "@/components/ui/confirm-dialog";
import { useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { codeToEmoji, EMOJI_CODE_PATTERN, emojiSrc, emojiToCode } from "@/features/practice/emoji";
import {
  AUDIO_MAX_BYTES,
  AUDIO_TYPES,
  isSentenceKind,
  KIND_LABEL_VI,
  MIXED_MAX_STEPS,
  parseYouTube,
  STEP_KINDS,
  WORD_KINDS,
  COLOURS,
  COLOUR_VI,
  emptyContentFor,
  type Colour,
  type Media,
  type PracticeKind,
  type Scene,
} from "@/features/practice/model";
import { createClient } from "@/lib/supabase/browser";
import { toYesNoQuestion } from "@/features/practice/round";
import { EmojiPickerButton } from "@/features/content-editor/components/emoji-picker";
import { ScenePicture } from "@/features/practice/components/player";

/**
 * Per-kind content editors for one practice activity. Each edits a plain
 * object; `serializeContent` tidies it for the save action, which validates
 * it again on the server (model.ts `contentSchemaFor`).
 */

export type Content = Record<string, unknown>;
export type TopicWord = { word: string; emoji: string | null };

export function toCode(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const c = EMOJI_CODE_PATTERN.test(v.toLowerCase()) ? v.toLowerCase() : emojiToCode(v);
  return EMOJI_CODE_PATTERN.test(c) ? c : null;
}

const box = "flex flex-col gap-3 rounded-lg border border-line p-4";

// ------------------------------------------------------------ dispatcher ---

export function ContentFields({
  kind,
  content,
  onChange,
  topicWords,
}: {
  kind: PracticeKind;
  content: Content;
  onChange: (c: Content) => void;
  topicWords: TopicWord[];
}) {
  if (WORD_KINDS.includes(kind)) {
    return (
      <>
        {Array.isArray(content.units) && content.units.length ? (
          <p className="rounded-md bg-sky-soft px-3 py-2 text-sm" data-testid="review-units">
            Bài ôn tập: lấy từ vựng của {(content.units as string[]).join(", ")}.
          </p>
        ) : null}
        <WordPicker
          topicWords={topicWords}
          value={Array.isArray(content.words) ? (content.words as string[]) : []}
          onChange={(words) =>
            onChange({
              ...(content.units ? { units: content.units } : {}),
              ...(words.length ? { words } : {}),
            })
          }
        />
      </>
    );
  }
  if (isSentenceKind(kind)) {
    const items = (
      <SentenceItems
        kind={kind}
        items={(content.items as SentenceDraft[] | undefined) ?? []}
        onChange={(items) => onChange({ ...content, items })}
      />
    );
    if (kind !== "translate") return items;
    const direction = content.direction === "vi_en" ? "vi_en" : "en_vi";
    return (
      <div className="flex flex-col gap-4">
        <fieldset className={box} data-testid="translate-direction">
          <legend className="px-1 text-sm font-semibold">Chiều dịch</legend>
          <YesNo
            name="direction"
            value={direction === "en_vi"}
            onChange={(en) => onChange({ ...content, direction: en ? "en_vi" : "vi_en" })}
            yes="Câu tiếng Anh → chọn nghĩa tiếng Việt"
            no="Câu tiếng Việt → chọn câu tiếng Anh"
          />
        </fieldset>
        {items}
      </div>
    );
  }
  if (kind === "phonics") return <PhonicsFields content={content} onChange={onChange} />;
  if (kind === "write_answer") return <WriteAnswerFields content={content} onChange={onChange} />;
  if (kind === "listen_colour") return <ListenColourFields content={content} onChange={onChange} />;
  if (kind === "listening") {
    return (
      <div className="flex flex-col gap-4">
        <MediaField
          value={(content.media as Media | undefined) ?? null}
          onChange={(media) => onChange({ ...content, media: media ?? undefined })}
        />
        <label className="flex items-start gap-2 text-sm" data-testid="listening-gate">
          <input
            type="checkbox"
            checked={content.gate === true}
            onChange={(e) => onChange({ ...content, gate: e.target.checked })}
            className="mt-0.5 size-4 accent-ink"
          />
          <span>
            Học sinh xem/nghe hết bài mới mở câu hỏi. Câu nào có “mốc giây” thì mở khi video/audio chạy đến
            mốc đó (dùng được cả khi không bật ô này).
          </span>
        </label>
        <QuizItems
          items={(content.items as QuizDraft[] | undefined) ?? []}
          onChange={(items) => onChange({ ...content, items })}
          help="Câu hỏi về nội dung bài nghe, theo đúng thứ tự trong bài."
          timed
        />
      </div>
    );
  }
  if (kind === "reading") {
    return (
      <div className="flex flex-col gap-4">
        <fieldset className={box} data-testid="passage-editor">
          <legend className="px-1 text-sm font-semibold">Đoạn văn</legend>
          <div className="flex flex-wrap items-center gap-2">
            <ItemEmoji
              value={(content.emoji as string | null | undefined) ?? null}
              onChange={(emoji) => onChange({ ...content, emoji })}
            />
            <Input
              value={(content.title as string | undefined) ?? ""}
              onChange={(e) => onChange({ ...content, title: e.target.value })}
              placeholder="Tiêu đề (không bắt buộc), ví dụ: My pet"
              aria-label="Tiêu đề đoạn văn"
              maxLength={80}
              className="min-w-48 flex-1"
            />
          </div>
          <textarea
            value={(content.passage as string | undefined) ?? ""}
            onChange={(e) => onChange({ ...content, passage: e.target.value })}
            placeholder={"Hello! My name is Lan. I have a cat. It is black and white…"}
            aria-label="Đoạn văn"
            maxLength={1500}
            rows={6}
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-base"
            data-testid="passage-input"
          />
          <p className="text-xs text-ink-soft">
            3–8 câu ngắn là vừa. Tối đa 1500 ký tự. Học sinh xem đoạn văn ở trên mỗi câu hỏi. Bài có tranh thì
            có thể để trống đoạn văn (dạng “Look and read. Yes or no?”).
          </p>
        </fieldset>
        <SceneFields
          scene={(content.scene as SceneDraft | undefined) ?? null}
          onChange={(scene) => onChange({ ...content, scene })}
        />
        <QuizItems
          items={(content.items as QuizDraft[] | undefined) ?? []}
          onChange={(items) => onChange({ ...content, items })}
          help="Câu hỏi về đoạn văn hoặc tranh: Đúng/Sai hoặc chọn 1 đáp án."
        />
      </div>
    );
  }
  return (
    <MixedSteps
      steps={(content.steps as StepDraft[] | undefined) ?? []}
      onChange={(steps) => onChange({ steps })}
      topicWords={topicWords}
    />
  );
}

/** Tidies editor drafts into the stored shape (trimmed text, emoji codes). */
export function serializeContent(kind: PracticeKind, content: Content): Content {
  if (WORD_KINDS.includes(kind)) {
    const words = Array.isArray(content.words) ? (content.words as string[]) : [];
    // Review activities (D51) keep the topics they draw words from.
    const units = Array.isArray(content.units) && content.units.length ? { units: content.units } : {};
    return { ...units, ...(words.length ? { words } : {}) };
  }
  if (isSentenceKind(kind)) {
    const items = ((content.items as SentenceDraft[] | undefined) ?? []).map((i) =>
      normaliseSentence(kind, i),
    );
    if (kind === "translate") return { direction: content.direction === "vi_en" ? "vi_en" : "en_vi", items };
    return { items };
  }
  if (kind === "phonics") return serializePhonics(content);
  if (kind === "write_answer") return serializeWriteAnswer(content);
  if (kind === "listen_colour") return serializeListenColour(content);
  const items = ((content.items as QuizDraft[] | undefined) ?? []).map(normaliseQuiz);
  if (kind === "listening") {
    return {
      ...(content.media ? { media: content.media } : {}),
      ...(content.gate ? { gate: true } : {}),
      items,
    };
  }
  if (kind === "reading") {
    const title = String(content.title ?? "").trim();
    return {
      emoji: toCode(String(content.emoji ?? "")) ?? (content.emoji as string | null | undefined) ?? null,
      ...(title ? { title } : {}),
      passage: String(content.passage ?? "").trim(),
      ...serializeScene(content.scene as SceneDraft | null | undefined),
      items,
    };
  }
  return {
    steps: ((content.steps as StepDraft[] | undefined) ?? []).map((s) => ({
      kind: s.kind,
      content: serializeContent(s.kind, s.content),
    })),
  };
}

// ----------------------------------------------------------------- scene ---

type SceneDraft = { picture: string | null; labels: { name: string; x: number; y: number }[] };

function serializeScene(scene: SceneDraft | null | undefined): { scene?: Scene } {
  const picture = scene?.picture ? (toCode(scene.picture) ?? scene.picture) : null;
  if (!picture) return {};
  const labels = scene!.labels
    .map((l) => ({ name: l.name.trim(), x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10 }))
    .filter((l) => l.name);
  return { scene: { picture, labels } };
}

/**
 * The picture the questions are about (D68): pick a scene, type the names,
 * then tap the picture to place the selected name.
 */
function SceneFields({
  scene,
  onChange,
}: {
  scene: SceneDraft | null;
  onChange: (s: SceneDraft | null) => void;
}) {
  const [active, setActive] = useState(0);
  const labels = scene?.labels ?? [];
  const picture = scene?.picture ? (toCode(scene.picture) ?? scene.picture) : null;
  const set = (next: Partial<SceneDraft>) => onChange({ picture: scene?.picture ?? null, labels, ...next });
  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!labels[active]) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
    set({ labels: labels.map((l, i) => (i === active ? { ...l, x, y } : l)) });
  };
  return (
    <fieldset className={box} data-testid="scene-editor">
      <legend className="px-1 text-sm font-semibold">Tranh (không bắt buộc)</legend>
      <div className="flex flex-wrap items-center gap-2">
        <ItemEmoji value={scene?.picture ?? null} onChange={(code) => set({ picture: code })} />
        <span className="text-xs text-ink-soft">Chọn một tranh cảnh trong thư viện hình.</span>
        {scene?.picture ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            Bỏ tranh
          </Button>
        ) : null}
      </div>
      {picture ? (
        <>
          <div className="flex flex-col gap-2">
            {labels.map((l, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="scene-label"
                  checked={active === i}
                  onChange={() => setActive(i)}
                  aria-label={`Chọn tên ${i + 1} để đặt lên tranh`}
                  className="size-4 accent-ink"
                />
                <Input
                  value={l.name}
                  onChange={(e) =>
                    set({ labels: labels.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })
                  }
                  onFocus={() => setActive(i)}
                  placeholder="Tên, ví dụ: Eva"
                  aria-label={`Tên ${i + 1}`}
                  maxLength={20}
                  className="h-9 max-w-48"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => set({ labels: labels.filter((_, j) => j !== i) })}
                  aria-label={`Xoá tên ${i + 1}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
            {labels.length < 8 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="self-start"
                onClick={() => {
                  set({ labels: [...labels, { name: "", x: 50, y: 10 }] });
                  setActive(labels.length);
                }}
              >
                <Plus className="size-4" aria-hidden="true" /> Thêm tên
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-ink-soft">
            Chọn một tên rồi bấm lên tranh, chỗ đặt tên (phía trên đầu nhân vật).
          </p>
          <div onClick={place} className="cursor-crosshair" data-testid="scene-place">
            <ScenePicture scene={{ picture, labels: labels.filter((l) => l.name.trim()) }} />
          </div>
        </>
      ) : null}
    </fieldset>
  );
}

// ----------------------------------------------------------- word picker ---

function WordPicker({
  topicWords,
  value,
  onChange,
}: {
  topicWords: TopicWord[];
  value: string[];
  onChange: (words: string[]) => void;
}) {
  return (
    <fieldset className={box} data-testid="word-picker">
      <legend className="px-1 text-sm font-semibold">Từ dùng trong bài</legend>
      <p className="text-sm text-ink-soft">
        Không chọn từ nào = dùng tất cả từ có hình của chủ đề. Mỗi lần chơi, hệ thống lấy ngẫu nhiên tối đa 8
        từ.
      </p>
      <div className="flex flex-wrap gap-2">
        {topicWords.map((w) => {
          const on = value.includes(w.word);
          return (
            <label
              key={w.word}
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${on ? "border-ink bg-sun-soft" : "border-line bg-surface"}`}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={(e) =>
                  onChange(e.target.checked ? [...value, w.word] : value.filter((x) => x !== w.word))
                }
                className="size-4 accent-ink"
              />
              {emojiSrc(w.emoji) ? (
                <Image src={emojiSrc(w.emoji)!} alt="" width={22} height={22} unoptimized />
              ) : null}
              {w.word}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

// -------------------------------------------------------- sentence items ---

type SentenceDraft = {
  emoji?: string | null;
  sentence: string;
  answer?: boolean | string;
  options?: string[];
  hint?: string;
  explain?: string;
};

const SENTENCE_HELP: Record<string, string> = {
  true_false: "Mỗi câu: một hình, một câu tiếng Anh, và câu đó đúng hay sai với hình.",
  fill_blank: "Viết ___ (3 dấu gạch dưới) ở chỗ trống. Nhập đáp án đúng và 2 đáp án sai.",
  rearrange: "Viết câu đúng, hệ thống tự xáo trộn các từ cho học sinh sắp xếp (2–10 từ).",
  translate: "Mỗi câu: câu gốc, nghĩa đúng và 2 nghĩa sai (gần giống để học sinh phải đọc kỹ).",
};

function SentenceItems({
  kind,
  items,
  onChange,
}: {
  kind: PracticeKind;
  items: SentenceDraft[];
  onChange: (items: SentenceDraft[]) => void;
}) {
  const update = (i: number, patch: Partial<SentenceDraft>) =>
    onChange(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  return (
    <fieldset className={box} data-testid="item-editor">
      <legend className="px-1 text-sm font-semibold">Câu hỏi ({items.length})</legend>
      <p className="text-sm text-ink-soft">{SENTENCE_HELP[kind]}</p>
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className="flex flex-col gap-2 rounded-lg bg-paper p-3" data-testid="item-row">
            <ItemHeader n={i + 1} onRemove={() => onChange(items.filter((_, k) => k !== i))}>
              <ItemEmoji value={it.emoji ?? null} onChange={(emoji) => update(i, { emoji })} />
            </ItemHeader>
            <Input
              value={it.sentence}
              onChange={(e) => update(i, { sentence: e.target.value })}
              placeholder={
                kind === "fill_blank"
                  ? "A ___ can swim."
                  : kind === "translate"
                    ? "I have got a cat."
                    : "This is a dog."
              }
              aria-label={`Câu ${i + 1}`}
              maxLength={200}
            />
            {kind === "true_false" ? (
              <>
                <YesNo
                  name={`answer-${i}`}
                  value={it.answer === true}
                  onChange={(answer) => update(i, { answer })}
                  yes="Đúng với hình (Yes)"
                  no="Sai với hình (No)"
                />
                <FullAnswerPreview sentence={it.sentence} answer={it.answer === true} />
              </>
            ) : null}
            {kind === "fill_blank" || kind === "translate" ? (
              <div className="grid gap-2 sm:grid-cols-3">
                <Input
                  value={typeof it.answer === "string" ? it.answer : ""}
                  onChange={(e) => update(i, { answer: e.target.value })}
                  placeholder={kind === "translate" ? "Nghĩa đúng" : "Đáp án đúng"}
                  aria-label={`Đáp án đúng câu ${i + 1}`}
                  className="border-leaf"
                />
                {[0, 1].map((k) => (
                  <Input
                    key={k}
                    value={wrongOptions(it)[k] ?? ""}
                    onChange={(e) => {
                      const wrong = [...wrongOptions(it)];
                      wrong[k] = e.target.value;
                      update(i, { options: [typeof it.answer === "string" ? it.answer : "", ...wrong] });
                    }}
                    placeholder={`Đáp án sai ${k + 1}`}
                    aria-label={`Đáp án sai ${k + 1} câu ${i + 1}`}
                  />
                ))}
              </div>
            ) : null}
            <HintInput n={i + 1} value={it.hint ?? ""} onChange={(hint) => update(i, { hint })} />
            <ExplainInput n={i + 1} value={it.explain ?? ""} onChange={(explain) => update(i, { explain })} />
          </li>
        ))}
      </ol>
      <AddButton
        onClick={() =>
          onChange([
            ...items,
            kind === "true_false"
              ? { emoji: null, sentence: "", answer: true }
              : kind === "fill_blank" || kind === "translate"
                ? { emoji: null, sentence: "", answer: "", options: ["", "", ""] }
                : { emoji: null, sentence: "" },
          ])
        }
      />
    </fieldset>
  );
}

/** What pupils see when the activity uses full answers (D48). */
function FullAnswerPreview({ sentence, answer }: { sentence: string; answer: boolean }) {
  if (!sentence.trim()) return null;
  const f = toYesNoQuestion(sentence);
  return (
    <p className="text-xs text-ink-soft" data-testid="full-answer-preview">
      {f ? (
        <>
          Kiểu trả lời đầy đủ: <span className="font-semibold text-ink">{f.question}</span> →{" "}
          <span className="font-semibold text-leaf">{answer ? f.yes : f.no}</span>
        </>
      ) : (
        "Kiểu trả lời đầy đủ: câu này chưa đổi được thành câu hỏi, sẽ hiện nút Yes / No."
      )}
    </p>
  );
}

function wrongOptions(it: SentenceDraft): string[] {
  const answer = typeof it.answer === "string" ? it.answer : "";
  const opts = it.options ?? [];
  const rest = opts.filter((o, i) => !(i === 0 && o === answer));
  return [rest[0] ?? "", rest[1] ?? ""];
}

function emojiCode(e: string | null | undefined): string | null {
  return e ? (toCode(e) ?? e) : null;
}

function hintOf(it: { hint?: string; explain?: string }): { hint?: string; explain?: string } {
  const h = it.hint?.trim();
  const e = it.explain?.trim();
  return { ...(h ? { hint: h } : {}), ...(e ? { explain: e } : {}) };
}

function normaliseSentence(kind: PracticeKind, it: SentenceDraft) {
  const emoji = emojiCode(it.emoji);
  const sentence = it.sentence.trim();
  if (kind === "true_false") return { emoji, sentence, answer: it.answer === true, ...hintOf(it) };
  if (kind === "fill_blank" || kind === "translate") {
    const answer = typeof it.answer === "string" ? it.answer.trim() : "";
    const wrong = wrongOptions(it)
      .map((o) => o.trim())
      .filter(Boolean);
    return { emoji, sentence, answer, options: [answer, ...wrong], ...hintOf(it) };
  }
  return { emoji, sentence, ...hintOf(it) };
}

// ------------------------------------------------------------ quiz items ---

type QuizDraft =
  | {
      type: "tf";
      emoji?: string | null;
      sentence: string;
      answer: boolean;
      hint?: string;
      explain?: string;
      at?: number;
    }
  | {
      type: "mc";
      emoji?: string | null;
      question: string;
      answer: string;
      options: string[];
      hint?: string;
      explain?: string;
      at?: number;
    };

/** "1:20" / "80" → 80 seconds; "" → undefined (D50). */
function parseAt(v: string): number | undefined {
  const m = v.trim().match(/^(?:(\d{1,3}):)?(\d{1,4})$/);
  if (!m) return undefined;
  return Number(m[1] ?? 0) * 60 + Number(m[2]);
}
function formatAt(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
const atOf = (it: { at?: number }) => (typeof it.at === "number" ? { at: it.at } : {});

function normaliseQuiz(it: QuizDraft) {
  const emoji = emojiCode(it.emoji);
  if (it.type === "tf") {
    return { type: "tf", emoji, sentence: it.sentence.trim(), answer: it.answer, ...hintOf(it), ...atOf(it) };
  }
  const answer = it.answer.trim();
  const wrong = it.options
    .slice(1)
    .map((o) => o.trim())
    .filter(Boolean);
  return {
    type: "mc",
    emoji,
    question: it.question.trim(),
    answer,
    options: [answer, ...wrong],
    ...hintOf(it),
    ...atOf(it),
  };
}

function QuizItems({
  items,
  onChange,
  help,
  timed = false,
}: {
  items: QuizDraft[];
  onChange: (items: QuizDraft[]) => void;
  help: string;
  /** Listening: each question may open at a time in the recording (D50). */
  timed?: boolean;
}) {
  const set = (i: number, item: QuizDraft) => onChange(items.map((it, k) => (k === i ? item : it)));
  return (
    <fieldset className={box} data-testid="quiz-editor">
      <legend className="px-1 text-sm font-semibold">Câu hỏi ({items.length})</legend>
      <p className="text-sm text-ink-soft">{help}</p>
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className="flex flex-col gap-2 rounded-lg bg-paper p-3" data-testid="item-row">
            <ItemHeader n={i + 1} onRemove={() => onChange(items.filter((_, k) => k !== i))}>
              <ItemEmoji value={it.emoji ?? null} onChange={(emoji) => set(i, { ...it, emoji })} />
              <span className="text-xs text-ink-soft">(hình không bắt buộc)</span>
              {timed ? (
                <label className="ml-auto flex items-center gap-1 text-xs text-ink-soft">
                  Mở ở
                  <Input
                    defaultValue={it.at === undefined ? "" : formatAt(it.at)}
                    onChange={(e) => set(i, { ...it, at: parseAt(e.target.value) })}
                    placeholder="1:20"
                    aria-label={`Mốc thời gian câu ${i + 1}`}
                    className="h-8 w-16 px-2 text-center text-sm"
                    inputMode="numeric"
                  />
                </label>
              ) : null}
            </ItemHeader>
            {it.type === "tf" ? (
              <>
                <Input
                  value={it.sentence}
                  onChange={(e) => set(i, { ...it, sentence: e.target.value })}
                  placeholder="Lan has a black cat."
                  aria-label={`Câu ${i + 1}`}
                  maxLength={200}
                />
                <YesNo
                  name={`quiz-${i}`}
                  value={it.answer}
                  onChange={(answer) => set(i, { ...it, answer })}
                  yes="Đúng theo bài (Yes)"
                  no="Sai theo bài (No)"
                />
              </>
            ) : (
              <>
                <Input
                  value={it.question}
                  onChange={(e) => set(i, { ...it, question: e.target.value })}
                  placeholder="What colour is the cat?"
                  aria-label={`Câu hỏi ${i + 1}`}
                  maxLength={200}
                />
                <div className="grid gap-2 sm:grid-cols-3">
                  {[0, 1, 2].map((k) => (
                    <Input
                      key={k}
                      value={k === 0 ? it.answer : (it.options[k] ?? "")}
                      onChange={(e) => {
                        const options = [it.answer, it.options[1] ?? "", it.options[2] ?? ""];
                        options[k] = e.target.value;
                        set(i, { ...it, answer: options[0]!, options });
                      }}
                      placeholder={k === 0 ? "Đáp án đúng" : `Đáp án sai ${k}`}
                      aria-label={k === 0 ? `Đáp án đúng câu ${i + 1}` : `Đáp án sai ${k} câu ${i + 1}`}
                      className={k === 0 ? "border-leaf" : undefined}
                      maxLength={80}
                    />
                  ))}
                </div>
              </>
            )}
            <HintInput n={i + 1} value={it.hint ?? ""} onChange={(hint) => set(i, { ...it, hint })} />
            <ExplainInput
              n={i + 1}
              value={it.explain ?? ""}
              onChange={(explain) => set(i, { ...it, explain })}
            />
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <AddButton
          label="Thêm câu Đúng/Sai"
          onClick={() => onChange([...items, { type: "tf", emoji: null, sentence: "", answer: true }])}
        />
        <AddButton
          label="Thêm câu chọn đáp án"
          onClick={() =>
            onChange([...items, { type: "mc", emoji: null, question: "", answer: "", options: ["", "", ""] }])
          }
        />
      </div>
    </fieldset>
  );
}

// ----------------------------------------------------------------- media ---

function MediaField({ value, onChange }: { value: Media | null; onChange: (m: Media | null) => void }) {
  const [link, setLink] = useState(
    value?.source === "youtube"
      ? `https://youtu.be/${value.videoId}${value.start ? `?t=${value.start}` : ""}`
      : "",
  );
  const [linkError, setLinkError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const applyLink = (text: string) => {
    setLink(text);
    if (!text.trim()) {
      setLinkError(null);
      if (value?.source === "youtube") onChange(null);
      return;
    }
    const yt = parseYouTube(text);
    setLinkError(yt ? null : "Không đọc được link. Dán link dạng youtube.com/watch?v=… hoặc youtu.be/…");
    if (yt) onChange({ source: "youtube", ...yt });
  };

  const upload = async (file: File) => {
    setUploadError(null);
    const ext = AUDIO_TYPES[file.type as keyof typeof AUDIO_TYPES];
    if (!ext) return setUploadError("Chỉ nhận file mp3, m4a hoặc wav.");
    if (file.size > AUDIO_MAX_BYTES) return setUploadError("File lớn hơn 10 MB. Hãy cắt ngắn hoặc nén lại.");
    setUploading(true);
    const path = `practice/${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient()
      .storage.from("learning-media")
      .upload(path, file, { contentType: file.type, upsert: false });
    setUploading(false);
    if (error) return setUploadError("Không tải lên được. Vui lòng thử lại.");
    setLink("");
    setLinkError(null);
    onChange({ source: "file", path, name: file.name.slice(0, 120) });
  };

  return (
    <fieldset className={box} data-testid="media-editor">
      <legend className="px-1 text-sm font-semibold">Bài nghe</legend>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Link YouTube
        <Input
          value={link}
          onChange={(e) => applyLink(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=…"
          aria-invalid={linkError ? true : undefined}
          data-testid="youtube-input"
        />
      </label>
      {linkError ? <p className="text-sm text-berry">{linkError}</p> : null}
      <p className="text-center text-xs font-semibold text-ink-soft">— hoặc —</p>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Tải file audio của thầy cô (mp3, m4a, wav · tối đa 10 MB)
        <span className="flex items-center gap-2">
          <input
            type="file"
            accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,.mp3,.m4a,.wav"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
            className="text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-surface file:px-3 file:py-1.5"
            data-testid="audio-input"
          />
          {uploading ? <Loader2 className="size-4 animate-spin" aria-label="Đang tải lên" /> : null}
        </span>
      </label>
      {uploadError ? <p className="text-sm text-berry">{uploadError}</p> : null}
      <p className="text-sm" data-testid="media-current">
        {value?.source === "youtube" ? (
          <>
            Đang dùng video YouTube <code>{value.videoId}</code>
            {value.start ? ` (bắt đầu từ giây ${value.start})` : ""}.
          </>
        ) : value?.source === "file" ? (
          <span className="inline-flex items-center gap-1">
            <Upload className="size-4" aria-hidden="true" /> Đang dùng file: {value.name ?? "audio"}
          </span>
        ) : (
          <span className="text-ink-soft">Chưa có bài nghe.</span>
        )}
      </p>
    </fieldset>
  );
}

// ----------------------------------------------------------------- mixed ---

type StepDraft = { kind: Exclude<PracticeKind, "mixed">; content: Content };

function MixedSteps({
  steps,
  onChange,
  topicWords,
}: {
  steps: StepDraft[];
  onChange: (steps: StepDraft[]) => void;
  topicWords: TopicWord[];
}) {
  const [nextKind, setNextKind] = useState<StepDraft["kind"]>("listen_choose");
  const [dialog, ask] = useConfirm();
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const copy = [...steps];
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    onChange(copy);
  };
  return (
    <div className="flex flex-col gap-4" data-testid="mixed-editor">
      {dialog}
      <p className="text-sm text-ink-soft">
        Ghép 2–{MIXED_MAX_STEPS} chặng thành một bài, ví dụ: Nghe chọn hình → Đọc hiểu → Sắp xếp câu → Nghe và
        viết từ. Mỗi chặng lấy tối đa 3 câu (dạng Nối: 1 lượt). Sao tính chung cho cả bài.
      </p>
      <ol className="flex flex-col gap-4">
        {steps.map((step, i) => (
          <li key={i} className="rounded-lg border-2 border-sky-soft p-3" data-testid="mixed-step">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-md bg-sky-soft px-2 py-1 text-sm font-semibold">
                Chặng {i + 1}: {KIND_LABEL_VI[step.kind]}
              </span>
              <span className="ml-auto flex gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} aria-label="Lên">
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} aria-label="Xuống">
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-berry"
                  onClick={async () => {
                    if (
                      await ask({
                        title: `Xoá chặng ${i + 1}?`,
                        body: "Chặng và các câu của nó bị xoá khi bấm Lưu.",
                      })
                    )
                      onChange(steps.filter((_, k) => k !== i));
                  }}
                  aria-label={`Xoá chặng ${i + 1}`}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </span>
            </div>
            <ContentFields
              kind={step.kind}
              content={step.content}
              topicWords={topicWords}
              onChange={(content) => onChange(steps.map((s, k) => (k === i ? { ...s, content } : s)))}
            />
          </li>
        ))}
      </ol>
      {steps.length < MIXED_MAX_STEPS ? (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={nextKind}
            onChange={(e) => setNextKind(e.target.value as StepDraft["kind"])}
            aria-label="Dạng của chặng mới"
            className="w-auto"
          >
            {STEP_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL_VI[k]}
              </option>
            ))}
          </Select>
          <AddButton
            label="Thêm chặng"
            onClick={() => onChange([...steps, { kind: nextKind, content: emptyContentFor(nextKind) }])}
          />
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- pieces ---

function ItemHeader({
  n,
  onRemove,
  children,
}: {
  n: number;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const [dialog, ask] = useConfirm();
  return (
    <div className="flex items-center gap-2">
      {dialog}
      <span className="text-sm font-semibold text-ink-soft">Câu {n}</span>
      {children}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="ml-auto text-berry"
        onClick={async () => {
          if (await ask({ title: `Xoá câu ${n}?`, body: "Câu bị xoá khi bấm Lưu." })) onRemove();
        }}
        aria-label={`Xoá câu ${n}`}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}

function YesNo({
  name,
  value,
  onChange,
  yes,
  no,
}: {
  name: string;
  value: boolean;
  onChange: (v: boolean) => void;
  yes: string;
  no: string;
}) {
  return (
    <div className="flex gap-4 text-sm">
      {[true, false].map((v) => (
        <label key={String(v)} className="flex items-center gap-2">
          <input
            type="radio"
            name={name}
            checked={value === v}
            onChange={() => onChange(v)}
            className="size-4 accent-ink"
          />
          {v ? yes : no}
        </label>
      ))}
    </div>
  );
}

function HintInput({ n, value, onChange }: { n: number; value: string; onChange: (v: string) => void }) {
  return (
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="💡 Gợi ý khi học sinh làm sai (không bắt buộc), ví dụ: Nhìn màu của con mèo"
      aria-label={`Gợi ý câu ${n}`}
      maxLength={160}
      className="text-sm"
    />
  );
}

function ExplainInput({ n, value, onChange }: { n: number; value: string; onChange: (v: string) => void }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="📘 Giải thích sau khi trả lời (không bắt buộc), ví dụ: Dùng “an” trước từ bắt đầu bằng a, e, i, o, u."
      aria-label={`Giải thích câu ${n}`}
      maxLength={400}
      rows={2}
      className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm"
    />
  );
}

function AddButton({ onClick, label = "Thêm câu" }: { onClick: () => void; label?: string }) {
  return (
    <div>
      <Button type="button" variant="outline" onClick={onClick}>
        <Plus aria-hidden="true" />
        {label}
      </Button>
    </div>
  );
}

function ItemEmoji({ value, onChange }: { value: string | null; onChange: (code: string | null) => void }) {
  const [text, setText] = useState(value && EMOJI_CODE_PATTERN.test(value) ? codeToEmoji(value) : "");
  const src = emojiSrc(toCode(text));
  return (
    <span className="flex items-center gap-2">
      <Input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(toCode(e.target.value));
        }}
        aria-label="Emoji của câu"
        placeholder="🐶"
        className="h-10 w-16 px-2 text-center text-xl"
        autoComplete="off"
      />
      <span className="flex size-10 items-center justify-center rounded-md border border-line bg-surface">
        {src ? <Image src={src} alt="" width={30} height={30} unoptimized /> : null}
      </span>
      <EmojiPickerButton
        size="sm"
        onPick={(code) => {
          setText(codeToEmoji(code));
          onChange(code);
        }}
      />
    </span>
  );
}

// ------------------------------------------- phonics and exam kinds (D61, D62) ---

type PhonicsDraft = { answer: string; options: string[]; hint?: string; explain?: string };

function PhonicsFields({ content, onChange }: { content: Content; onChange: (c: Content) => void }) {
  const items = (content.items as PhonicsDraft[] | undefined) ?? [];
  const set = (next: PhonicsDraft[]) => onChange({ ...content, items: next });
  const update = (i: number, patch: Partial<PhonicsDraft>) =>
    set(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  return (
    <div className="flex flex-col gap-4" data-testid="phonics-editor">
      <fieldset className={box}>
        <legend className="px-1 text-sm font-semibold">Âm luyện</legend>
        <div className="flex flex-wrap gap-2">
          <Input
            value={String(content.sound ?? "")}
            onChange={(e) => onChange({ ...content, sound: e.target.value })}
            placeholder="/b/"
            aria-label="Âm"
            maxLength={20}
            className="w-32"
          />
          <Input
            value={String(content.letters ?? "")}
            onChange={(e) => onChange({ ...content, letters: e.target.value })}
            placeholder="Cách viết, ví dụ: b"
            aria-label="Cách viết âm"
            maxLength={40}
            className="w-56"
          />
        </div>
        <p className="text-xs text-ink-soft">
          Mỗi câu: 1 từ có âm này và 2 từ không có. Học sinh chạm vào từ để nghe, chọn từ có âm.
        </p>
      </fieldset>
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className={box}>
            <ItemHeader n={i + 1} onRemove={() => set(items.filter((_, k) => k !== i))}>
              {null}
            </ItemHeader>
            <div className="grid gap-2 sm:grid-cols-3">
              <Input
                value={it.answer}
                onChange={(e) =>
                  update(i, { answer: e.target.value, options: [e.target.value, ...it.options.slice(1)] })
                }
                placeholder="Từ có âm (bag)"
                aria-label={`Từ có âm, câu ${i + 1}`}
              />
              {[1, 2].map((k) => (
                <Input
                  key={k}
                  value={it.options[k] ?? ""}
                  onChange={(e) => {
                    const options = [...it.options];
                    options[k] = e.target.value;
                    update(i, { options });
                  }}
                  placeholder={k === 1 ? "Từ khác (cat)" : "Từ khác (dog)"}
                  aria-label={`Từ khác ${k}, câu ${i + 1}`}
                />
              ))}
            </div>
          </li>
        ))}
      </ol>
      <AddButton onClick={() => set([...items, { answer: "", options: ["", "", ""] }])} />
    </div>
  );
}

function serializePhonics(content: Content): Content {
  const letters = String(content.letters ?? "").trim();
  const items = ((content.items as PhonicsDraft[] | undefined) ?? []).map((it) => {
    const answer = it.answer.trim();
    const others = it.options
      .slice(1)
      .map((o) => o.trim())
      .filter(Boolean);
    return { answer, options: [answer, ...others], ...hintOf(it) };
  });
  return { sound: String(content.sound ?? "").trim(), ...(letters ? { letters } : {}), items };
}

type WriteDraft = {
  emoji?: string | null;
  question: string;
  say?: string;
  answers: string[];
  hint?: string;
  explain?: string;
};

function WriteAnswerFields({ content, onChange }: { content: Content; onChange: (c: Content) => void }) {
  const items = (content.items as WriteDraft[] | undefined) ?? [];
  const set = (next: WriteDraft[]) => onChange({ ...content, items: next });
  const update = (i: number, patch: Partial<WriteDraft>) =>
    set(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  return (
    <div className="flex flex-col gap-4" data-testid="write-answer-editor">
      <p className="text-sm text-ink-soft">
        Dạng đề Cambridge: nhìn hình (hoặc nghe câu được đọc) rồi viết 1–3 từ. Nhiều đáp án đúng thì cách nhau
        bằng dấu “/”, ví dụ: <code>two / 2</code>.
      </p>
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className={box}>
            <ItemHeader n={i + 1} onRemove={() => set(items.filter((_, k) => k !== i))}>
              <ItemEmoji value={it.emoji ?? null} onChange={(emoji) => update(i, { emoji })} />
            </ItemHeader>
            <Input
              value={it.question}
              onChange={(e) => update(i, { question: e.target.value })}
              placeholder="How many cats are there?"
              aria-label={`Câu hỏi ${i + 1}`}
              maxLength={200}
            />
            <Input
              value={it.say ?? ""}
              onChange={(e) => update(i, { say: e.target.value })}
              placeholder="Câu được đọc cho học sinh nghe (không bắt buộc)"
              aria-label={`Câu đọc ${i + 1}`}
              maxLength={400}
            />
            <Input
              value={it.answers.join(" / ")}
              onChange={(e) => update(i, { answers: e.target.value.split("/").map((x) => x.trimStart()) })}
              placeholder="two / 2"
              aria-label={`Đáp án câu ${i + 1}`}
            />
          </li>
        ))}
      </ol>
      <AddButton onClick={() => set([...items, { emoji: null, question: "", answers: [""] }])} />
    </div>
  );
}

function serializeWriteAnswer(content: Content): Content {
  return {
    items: ((content.items as WriteDraft[] | undefined) ?? []).map((it) => {
      const say = (it.say ?? "").trim();
      return {
        emoji: emojiCode(it.emoji),
        question: it.question.trim(),
        ...(say ? { say } : {}),
        answers: it.answers.map((a) => a.trim()).filter(Boolean),
        ...hintOf(it),
      };
    }),
  };
}

type ColourDraft = {
  objects: string[];
  target: number;
  colour: Colour;
  say: string;
  hint?: string;
  explain?: string;
};

const graphemes = (text: string) =>
  [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)]
    .map((g) => g.segment)
    .filter((g) => g.trim());

function ListenColourFields({ content, onChange }: { content: Content; onChange: (c: Content) => void }) {
  const items = (content.items as ColourDraft[] | undefined) ?? [];
  const set = (next: ColourDraft[]) => onChange({ ...content, items: next });
  const update = (i: number, patch: Partial<ColourDraft>) =>
    set(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  return (
    <div className="flex flex-col gap-4" data-testid="listen-colour-editor">
      <p className="text-sm text-ink-soft">
        Dạng đề Cambridge (Listening part 4): học sinh nghe câu, chạm đúng hình rồi chọn đúng màu.
      </p>
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className={box}>
            <ItemHeader n={i + 1} onRemove={() => set(items.filter((_, k) => k !== i))}>
              {null}
            </ItemHeader>
            <Input
              value={it.objects.map((o) => (EMOJI_CODE_PATTERN.test(o) ? codeToEmoji(o) : o)).join("")}
              onChange={(e) => update(i, { objects: graphemes(e.target.value).slice(0, 6) })}
              placeholder="Dán 2–6 emoji: 🪁⚽🚲🐈"
              aria-label={`Các hình, câu ${i + 1}`}
              className="text-2xl"
            />
            <div className="flex flex-wrap items-center gap-2 text-sm">
              Tô hình
              <Select
                value={String(it.target)}
                onChange={(e) => update(i, { target: Number(e.target.value) })}
                aria-label={`Hình cần tô, câu ${i + 1}`}
                className="w-24"
              >
                {it.objects.map((o, k) => (
                  <option key={k} value={k}>
                    {EMOJI_CODE_PATTERN.test(o) ? codeToEmoji(o) : o}
                  </option>
                ))}
              </Select>
              màu
              <Select
                value={it.colour}
                onChange={(e) => update(i, { colour: e.target.value as Colour })}
                aria-label={`Màu, câu ${i + 1}`}
                className="w-40"
              >
                {COLOURS.map((c) => (
                  <option key={c} value={c}>
                    {c} ({COLOUR_VI[c]})
                  </option>
                ))}
              </Select>
            </div>
            <Input
              value={it.say}
              onChange={(e) => update(i, { say: e.target.value })}
              placeholder="Can you see the kite? Colour it blue."
              aria-label={`Câu đọc, câu ${i + 1}`}
              maxLength={200}
            />
          </li>
        ))}
      </ol>
      <AddButton onClick={() => set([...items, { objects: [], target: 0, colour: "red", say: "" }])} />
    </div>
  );
}

function serializeListenColour(content: Content): Content {
  return {
    items: ((content.items as ColourDraft[] | undefined) ?? []).map((it) => ({
      objects: it.objects.map((o) => (EMOJI_CODE_PATTERN.test(o) ? o : (toCode(o) ?? o))),
      target: it.target,
      colour: it.colour,
      say: it.say.trim(),
      ...hintOf(it),
    })),
  };
}
