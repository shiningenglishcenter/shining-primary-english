# Picture style (Cambridge YLE look)

Reference: *Cambridge English Young Learners sample papers, volume 2* (public PDF on
cambridgeenglish.org). Looked at once (Starters Listening Parts 1 and 3, Reading and
Writing Part 2); this file is what we keep, so nobody needs to look again.
Draw ORIGINAL pictures in a similar style: never copy a scene, character or layout.

## Look

- Clean, even, dark outline (medium weight) around every shape.
- Flat bright colours with soft cel shading; blue sky, green grass, warm skin tones,
  varied hair and skin colours.
- Natural child proportions (not chibi, no huge heads); friendly faces, simple eyes.
- Everyday settings: park, beach, river, playground, classroom, kitchen, living room.
- Animals may be playful (a crocodile playing the guitar is fine).
- No text, letters, numbers or logos in the picture. Names are added by the app.

## Picture types

| Type | Used for | Frame | Prompt pattern |
|---|---|---|---|
| card | a word, a picture option, a single-sentence Yes/No | 1:1 | one subject (person doing the action, or the object) in the centre, plain solid pastel background, square framed card |
| scene | Yes/No about a picture, "listen and draw lines", reading passages | 4:3 | one outdoor/indoor scene, 3–5 people clearly apart, each doing one different action, full body, space above each head for a name label |
| black & white | "colour" tasks (later) | 1:1 / 4:3 | same line art, no colour fill |

## Rules that save credits

- Prompts are built from these patterns by `scripts/gen-pictures.mts`; don't hand-write them.
- One action per person; say the count ("exactly three children").
- Say the action with the body part when it matters ("kicking the ball with his foot").
- Generate 1 image per prompt; regenerate only items the reviewer rejects.
- Model: Topview legacy API, "Nano Banana 2", 1K (0.4 credit per image, 2026-12).
