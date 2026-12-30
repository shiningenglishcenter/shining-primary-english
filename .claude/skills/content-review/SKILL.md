---
name: content-review
description: Review SHINING practice units for pictures that don't fit the meaning (shared pictures, actions shown by objects, missing pictures, Yes/No sentences about people with an object picture) and plan fixes. Use before making new pictures or when teachers report confusing pictures.
---

# Content review

Cheap first: scripts find candidates, the model only reads short text lists.

1. **Scope**: published units only (drafts are old topic packs). Read the DB read-only
   (Supabase REST via the proxy; paginate, max 1000 rows per page) or the packs:
   `node scripts/audit-content.mts --level <pack> --unit <code>` (v2 packs; book packs
   when `content/private` exists).
2. **Findings** — `dup` (two answers share a picture), `none` (no picture),
   `action` (an activity word shown by an object), `subject` (a Yes/No sentence about a
   person with an object picture). Leave listening items whose hint depends on the
   recording.
3. **Decide per item** (text only, no image viewing): keep / other emoji / library
   picture / new card / scene question. One scene per unit: a picture with named
   characters for "Look and read. Yes or no?" (reading activity with `scene`).
4. Hand over to the `textbook-pictures` skill to make and apply the pictures.
