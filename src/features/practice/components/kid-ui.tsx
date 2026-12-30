import Image from "next/image";
import { emojiSrc, isLibraryPicture } from "@/features/practice/emoji";
import { cn } from "@/lib/utils";

/** Sunny, the SHINING sun from the logo, as the children's guide. */
export function Sunny({
  mood = "happy",
  size = 72,
  className,
}: {
  mood?: "happy" | "cheer" | "think";
  size?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className={className}>
      <g stroke="#F28C1B" strokeWidth="8" strokeLinecap="round">
        <path d="M60 6v14" />
        <path d="M22 22l10 10" />
        <path d="M98 22l-10 10" />
        <path d="M6 60h14" />
        <path d="M100 60h14" />
      </g>
      <circle cx="60" cy="64" r="34" fill="#FFC61A" />
      {mood === "cheer" ? (
        <>
          <path
            d="M42 58 Q48 51 54 58"
            stroke="#3A3A3C"
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M66 58 Q72 51 78 58"
            stroke="#3A3A3C"
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M44 70 Q60 90 76 70 Z" fill="#3A3A3C" />
        </>
      ) : (
        <>
          <circle cx="48" cy="58" r="5" fill="#3A3A3C" />
          <circle cx="72" cy="58" r="5" fill="#3A3A3C" />
          {mood === "think" ? (
            <path d="M50 76 H70" stroke="#3A3A3C" strokeWidth="4.5" strokeLinecap="round" />
          ) : (
            <path
              d="M47 72 Q60 84 73 72"
              stroke="#3A3A3C"
              strokeWidth="4.5"
              fill="none"
              strokeLinecap="round"
            />
          )}
        </>
      )}
      <circle cx="40" cy="70" r="5" fill="#FF9F80" opacity=".8" />
      <circle cx="80" cy="70" r="5" fill="#FF9F80" opacity=".8" />
    </svg>
  );
}

/** The brand wordmark lives with the other brand parts; re-exported for the kid screens. */
export { Wordmark } from "@/components/brand/logo";

export function Pic({
  code,
  image,
  size = 64,
  alt = "",
  className,
  fill,
}: {
  code: string | null | undefined;
  /**
   * A library picture (square, with a background) in a round holder: fill the
   * holder as a circle instead of sitting on top of it. Emoji are unchanged.
   */
  fill?: number;
  /** Uploaded picture (signed URL, A1): wins over the emoji. */
  image?: string | null;
  size?: number;
  alt?: string;
  className?: string;
}) {
  if (image) {
    return (
      // A short-lived signed Storage URL: not for the image optimiser.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={alt}
        width={size}
        height={size}
        draggable={false}
        className={cn("pointer-events-none aspect-square rounded-2xl object-contain select-none", className)}
      />
    );
  }
  const src = emojiSrc(code);
  if (src && isLibraryPicture(code)) {
    const px = fill ?? size;
    return (
      <Image
        src={src}
        alt={alt}
        width={px}
        height={px}
        unoptimized
        draggable={false}
        className={cn(
          "pointer-events-none object-cover select-none",
          fill ? "rounded-full" : "rounded-[22%]",
          className,
        )}
      />
    );
  }
  if (!src) return <span style={{ width: size, height: size }} className={cn("inline-block", className)} />;
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      draggable={false}
      className={cn("pointer-events-none select-none", className)}
    />
  );
}

function StarIcon({ on, size }: { on: boolean; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
        className={on ? "fill-k-star" : "fill-k-star-off"}
      />
    </svg>
  );
}

/** `label` is the spoken text, in the student's language (e.g. t.starsOf(value)). */
export function Stars({
  value,
  of = 3,
  size = 18,
  label,
  className,
}: {
  value: number;
  of?: number;
  size?: number;
  label: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={label}>
      {Array.from({ length: of }, (_, i) => (
        <StarIcon key={i} on={i < value} size={size} />
      ))}
    </span>
  );
}

export function StarBadge({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-k-surface px-3.5 py-1.5 text-lg font-black text-k-ink shadow-[0_3px_0_var(--k-line)]">
      <StarIcon on size={22} />
      <span data-testid="star-total">{value}</span>
    </span>
  );
}

/** "This/These …" → a hand pointing close by; "That/Those …" → pointing far away (C1, D45). */
export function pointOf(sentence: string): "near" | "far" | null {
  const s = sentence.trim();
  if (/^(this|these)\b/i.test(s)) return "near";
  if (/^(that|those)\b/i.test(s)) return "far";
  return null;
}

const HAND = "1f449"; // 👉

/** A picture with a pointing hand: next to it for "this", across the frame for "that". */
export function PointPic({
  code,
  size,
  point,
}: {
  code: string | null | undefined;
  size: number;
  point: "near" | "far" | null;
}) {
  if (!point || !code) return <Pic code={code} size={size} />;
  const near = point === "near";
  // Same square as a plain picture: the object shrinks to make room for the hand.
  const thing = Math.round(size * (near ? 0.78 : 0.46));
  const hand = Math.round(size * (near ? 0.44 : 0.38));
  return (
    <span
      className="relative inline-block"
      style={{ width: size, height: size }}
      data-testid="point-pic"
      data-point={point}
    >
      <span className="absolute top-0 right-0">
        <Pic code={code} size={thing} />
      </span>
      {near ? null : (
        <span
          aria-hidden="true"
          className="absolute rotate-[-35deg] border-t-4 border-dotted border-k-soft/50"
          style={{ left: hand * 0.8, width: size * 0.42, top: size * 0.55 }}
        />
      )}
      <span className="absolute bottom-0 left-0 -rotate-[30deg]">
        <Pic code={HAND} size={hand} />
      </span>
    </span>
  );
}
