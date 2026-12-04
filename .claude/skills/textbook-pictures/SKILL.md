---
name: textbook-pictures
description: Make textbook-style pictures (Cambridge YLE exam look) for SHINING practice content — picture cards and scene pictures with named characters — cheaply and consistently, then add them to the picture library. Use when a unit needs new or better pictures.
---

# Textbook pictures

Style and prompt patterns: `STYLE.md` (read it; don't look at the books again).
Decision: ARCHITECTURE.md D68. Owner rules: Vietnamese, short answers, cheapest path,
show the owner before changing data, book content never in the repo.

## Steps (one unit at a time)

1. **Pick what needs a picture** — run the `content-review` skill first; only items it
   flags (plus one scene per unit) get new pictures. Reuse library pictures
   (`content/pictures/index.json`) before making new ones.
2. **Write a jobs file** outside the repo (scratchpad or `content/private`):
   `[{ "id": "board", "type": "card", "subject": "a big blank green board" }]`.
   Cards = one subject; scenes = 3–5 named people, one action each, things the
   questions will ask about (count them: "exactly three rulers").
3. **Make ONE sample first** and show the owner; continue only when approved.
4. **Generate the rest**:
   `NODE_USE_ENV_PROXY=1 TOPVIEW_UID=<uid> node scripts/gen-pictures.mts jobs.json <out> --max-credits N`
   (`--dry` prints the cost; unchanged prompts are never paid twice; model via
   `PICTURE_MODEL`, default Nano Banana 2.1 = 0.25 credit). The API key is injected
   by the environment proxy for api.topview.ai.
5. **Check cheaply**: one small contact sheet (sharp) — not each image. Typical faults:
   text in the picture, an object drawn as something else, frames. Regenerate only those.
   Character portraits can be cropped from the scene (free, same faces).
6. **Review page** for the owner: old picture → new picture, numbered (Artifact).
7. **Add to the library**: `node scripts/add-pictures.mts <png dir> list.json`
   (ids + English/Vietnamese search words) → codes `f1xxx` (5 hex digits; Unicode stops at 10ffff, so never longer). Commit `content/pictures`.
8. **Apply**: SQL that swaps picture codes only where the row is unchanged
   (`where … and emoji = '<old>'` / `and content = '<old json>'::jsonb`), new scene
   activities as **draft**. Book units → private SQL file sent to the owner; run it only
   after the deploy that contains the new pictures.
