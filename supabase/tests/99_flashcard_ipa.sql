-- IPA on flashcards by default (0045, D69)
begin;

select tests.ok((public.health_check() ->> 'schema_version')::int >= 45, 'schema version 45 or later');
select tests.ok(not exists (select 1 from public.practice_activities
  where kind = 'flashcards' and coalesce((settings->>'ipa')::boolean, false) = false),
  'every flashcards activity shows the IPA');

rollback;
