-- =============================================================================
-- 0045 IPA ON FLASHCARDS BY DEFAULT (ARCHITECTURE D69)
--   * Every flashcards activity shows the British IPA under the word (the
--     teacher can still switch it off per activity). Teachers' open drafts of
--     flashcards get the same setting, so publishing a draft keeps it on.
--   * New flashcards start with it on (src/features/practice/model.ts).
--   * The words' IPA itself is data: supabase/private/vocab_ipa.sql (generated
--     by scripts/ipa-sql.mts) fills only empty IPA.
-- Safe to re-run.
-- =============================================================================

update public.practice_activities
set settings = settings || '{"ipa": true}'::jsonb
where kind = 'flashcards' and coalesce((settings->>'ipa')::boolean, false) = false;

update public.activity_drafts d
set settings = d.settings || '{"ipa": true}'::jsonb
from public.practice_activities a
where a.id = d.activity_id and a.kind = 'flashcards'
  and coalesce((d.settings->>'ipa')::boolean, false) = false;

create or replace function public.health_check()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('db', 'ok', 'schema_version', 45);
$$;
