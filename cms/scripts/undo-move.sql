-- Puts the app's original tables back, as they were when Strapi took over.
-- Anything added or changed since then is NOT in them: it stays in the
-- `strapi_undone` schema (renamed from `strapi`, nothing is deleted).
--
-- Stop the app first, run this, then check out the version before Strapi:
--   docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 < cms/scripts/undo-move.sql
begin;

do $$
declare r record;
begin
  if to_regclass('legacy.concerts') is null then
    raise exception 'There are no original tables in the legacy schema, so there is nothing to put back.';
  end if;
  if to_regnamespace('strapi_undone') is not null then
    raise exception 'strapi_undone already exists from an earlier undo. Rename or drop it first.';
  end if;

  -- The views that stand in for the tables (their write triggers go with them).
  for r in select c.relname from pg_class c join pg_class l on l.relname = c.relname
           where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
             and l.relnamespace = 'legacy'::regnamespace and l.relkind = 'r' loop
    execute format('drop view public.%I', r.relname);
  end loop;

  alter schema strapi rename to strapi_undone;

  for r in select c.relname from pg_class c where c.relnamespace = 'legacy'::regnamespace and c.relkind = 'r' loop
    execute format('alter table legacy.%I set schema public', r.relname);
  end loop;
  for r in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'legacy'::regnamespace loop
    execute format('alter function %s set schema public', r.sig);
  end loop;
end $$;

drop schema legacy;
commit;
