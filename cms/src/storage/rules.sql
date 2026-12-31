-- The show rules, on Strapi's own tables, so edits in /admin and in the app both follow them.
-- Moved here from cms/drizzle/0015, 0016 and 0018. Safe to run again.

-- Same rules as slugify() in packages/shared.
create or replace function strapi.tagg_slugify(input text) returns text
language sql immutable as $$
  select left(trim(both '-' from regexp_replace(
    lower(regexp_replace(normalize(coalesce(input, ''), NFKD), '[\u0300-\u036f]', '', 'g')),
    '[^a-z0-9]+', '-', 'g')), 96)
$$;

create or replace function strapi.festival_brand(name text) returns text
language sql immutable as $$
  select nullif(trim(regexp_replace(coalesce(name, ''), '\s+(\d{4}|[IVXLC]+)$', '')), '')
$$;

-- ── Blank slugs and keys (the admin can leave them empty; the app always sends them) ──

create or replace function strapi.fill_slug() returns trigger
language plpgsql as $$
declare
  j jsonb := to_jsonb(new);
  base text;
  candidate text;
  n int := 1;
  taken boolean;
begin
  if coalesce(new.slug, '') = '' then
    base := coalesce(nullif(strapi.tagg_slugify(concat_ws(' ', j->>'name', j->>'city')), ''), tg_table_name);
    candidate := base;
    loop
      execute format('select exists (select 1 from strapi.%I where slug = $1 and id is distinct from $2)', tg_table_name)
        into taken using candidate, new.id;
      exit when not taken;
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
    new.slug := candidate;
  end if;
  return new;
end $$;
create or replace trigger a_fill_slug before insert or update on strapi.artists for each row execute function strapi.fill_slug();
create or replace trigger a_fill_slug before insert or update on strapi.venues for each row execute function strapi.fill_slug();
create or replace trigger a_fill_slug before insert or update on strapi.venue_aliases for each row execute function strapi.fill_slug();
create or replace trigger a_fill_slug before insert or update on strapi.event_series for each row execute function strapi.fill_slug();

-- A cleared text box is an empty string; these have to be unique or absent.
create or replace function strapi.blank_mbid() returns trigger language plpgsql as $$
begin new.mbid := nullif(trim(new.mbid), ''); return new; end $$;
create or replace trigger a_blank_mbid before insert or update on strapi.artists for each row execute function strapi.blank_mbid();
create or replace function strapi.blank_setlistfm_id() returns trigger language plpgsql as $$
begin new.setlistfm_id := nullif(trim(new.setlistfm_id), ''); return new; end $$;
create or replace trigger a_blank_setlistfm_id before insert or update on strapi.setlists for each row execute function strapi.blank_setlistfm_id();

-- ── Lineups: a headliner and co-headliners never share one (checked at commit) ──

create or replace function strapi.concert_artists_check_billing() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from strapi.concert_artists where concert_id = new.concert_id and role = 'headliner')
     and exists (select 1 from strapi.concert_artists where concert_id = new.concert_id and role = 'co_headliner') then
    raise exception 'A lineup cannot have both a headliner and co-headliners (concert %)', new.concert_id
      using errcode = 'check_violation';
  end if;
  return null;
end $$;
drop trigger if exists concert_artists_check_billing on strapi.concert_artists;
create constraint trigger concert_artists_check_billing
  after insert or update on strapi.concert_artists
  deferrable initially deferred
  for each row execute function strapi.concert_artists_check_billing();

-- ── headliner_hint: the headliner; else the co-headliners joined with " & "; else the top of the bill ──

create or replace function strapi.concert_headliner_hint(cid integer) returns text
language sql stable as $$
  select coalesce(
    (select a.name from strapi.concert_artists ca join strapi.artists a on a.id = ca.artist_id
      where ca.concert_id = cid and ca.role = 'headliner' limit 1),
    (select string_agg(a.name, ' & ' order by ca.set_order nulls last, a.name)
       from strapi.concert_artists ca join strapi.artists a on a.id = ca.artist_id
      where ca.concert_id = cid and ca.role = 'co_headliner'),
    (select a.name from strapi.concert_artists ca join strapi.artists a on a.id = ca.artist_id
      where ca.concert_id = cid order by ca.set_order nulls last, a.name limit 1)
  )
$$;

create or replace function strapi.refresh_hint(cid integer) returns void
language plpgsql as $$
begin
  if cid is null or cid::text = current_setting('tagg.deleting_show', true) then return; end if;
  update strapi.concerts set headliner_hint = strapi.concert_headliner_hint(cid)
   where id = cid and headliner_hint is distinct from strapi.concert_headliner_hint(cid);
end $$;

create or replace function strapi.concert_artists_refresh_hint() returns trigger
language plpgsql as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then perform strapi.refresh_hint(old.concert_id); end if;
  if tg_op in ('INSERT', 'UPDATE') then perform strapi.refresh_hint(new.concert_id); end if;
  return null;
end $$;
create or replace trigger concert_artists_refresh_hint
  after insert or update or delete on strapi.concert_artists
  for each row execute function strapi.concert_artists_refresh_hint();

create or replace function strapi.artists_renamed() returns trigger
language plpgsql as $$
begin
  perform strapi.refresh_hint(concert_id) from strapi.concert_artists where artist_id = new.id;
  update strapi.concert_artists set label = null where artist_id = new.id;
  update strapi.setlists set label = null where artist_id = new.id;
  return null;
end $$;
create or replace trigger artists_renamed
  after update on strapi.artists
  for each row when (old.name is distinct from new.name)
  execute function strapi.artists_renamed();

-- ── Type, venue and slug, set on every show write ──

create or replace function strapi.concerts_derive() returns trigger
language plpgsql as $$
declare
  base text;
  candidate text;
  n int := 1;
begin
  new.type := case when new.event_series_id is null then 'concert' else 'festival_day' end;
  -- Always from the lineup, whatever a form sent.
  new.headliner_hint := case when tg_op = 'INSERT' then null else strapi.concert_headliner_hint(new.id) end;

  -- Joining a festival: no venue of its own → the festival's.
  if new.event_series_id is not null and new.venue_id is null then
    new.venue_id := (select venue_id from strapi.event_series where id = new.event_series_id);
  end if;

  if tg_op = 'INSERT' or coalesce(new.slug, '') = ''
     or new.date is distinct from old.date
     or new.event_series_id is distinct from old.event_series_id
     or new.headliner_hint is distinct from old.headliner_hint
     or new.venue_id is distinct from old.venue_id then
    if new.event_series_id is not null then
      base := (select slug from strapi.event_series where id = new.event_series_id);
      -- Another set already holds this festival date: name this one by its headliner.
      if exists (select 1 from strapi.concerts c where c.event_series_id = new.event_series_id
                   and c.date = new.date and c.id <> new.id
                   and c.slug = base || '-' || new.date::text)
         and nullif(strapi.tagg_slugify(new.headliner_hint), '') is not null then
        base := base || '-' || strapi.tagg_slugify(new.headliner_hint);
      end if;
    else
      base := coalesce(
        nullif(strapi.tagg_slugify(new.headliner_hint), ''),
        (select slug from strapi.venues where id = new.venue_id),
        'show'
      );
    end if;
    base := coalesce(base, 'show') || '-' || new.date::text;
    candidate := base;
    while exists (select 1 from strapi.concerts where slug = candidate and id <> new.id) loop
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
    new.slug := candidate;
  end if;
  return new;
end $$;
create or replace trigger concerts_derive
  before insert or update on strapi.concerts
  for each row execute function strapi.concerts_derive();

-- A renamed festival or venue renames the slugs built from it.
create or replace function strapi.event_series_reslug_days() returns trigger
language plpgsql as $$
begin
  update strapi.concerts set slug = null where event_series_id = new.id;
  return null;
end $$;
create or replace trigger event_series_reslug_days
  after update on strapi.event_series
  for each row when (old.slug is distinct from new.slug)
  execute function strapi.event_series_reslug_days();

create or replace function strapi.venues_reslug_shows() returns trigger
language plpgsql as $$
begin
  update strapi.concerts set slug = null
   where venue_id = new.id and event_series_id is null and headliner_hint is null;
  return null;
end $$;
create or replace trigger venues_reslug_shows
  after update on strapi.venues
  for each row when (old.slug is distinct from new.slug)
  execute function strapi.venues_reslug_shows();

-- ── Festivals: brand from the name; dates, venue and year follow the shows; gone with the last one ──

create or replace function strapi.event_series_fill_brand() returns trigger
language plpgsql as $$
begin
  if new.brand is null or new.brand = '' then
    new.brand := strapi.festival_brand(new.name);
  end if;
  return new;
end $$;
create or replace trigger event_series_fill_brand
  before insert or update of name, brand on strapi.event_series
  for each row execute function strapi.event_series_fill_brand();

create or replace function strapi.concerts_widen_festival() returns trigger
language plpgsql as $$
begin
  if new.event_series_id is not null then
    update strapi.event_series es set
      start_date = least(coalesce(es.start_date, new.date), new.date),
      end_date   = greatest(coalesce(es.end_date, es.start_date, new.date), new.date),
      venue_id   = coalesce(es.venue_id, new.venue_id),
      year       = coalesce(es.year, extract(year from least(coalesce(es.start_date, new.date), new.date))::int)
    where es.id = new.event_series_id
      and (es.start_date is null or new.date < es.start_date
           or new.date > coalesce(es.end_date, es.start_date)
           or (es.venue_id is null and new.venue_id is not null)
           or es.year is null);
  end if;
  return null;
end $$;
create or replace trigger concerts_widen_festival
  after insert or update of date, event_series_id, venue_id on strapi.concerts
  for each row execute function strapi.concerts_widen_festival();

create or replace function strapi.event_series_deleting() returns trigger
language plpgsql as $$
begin
  perform set_config('tagg.deleting_festival', old.id::text, true);
  return old;
end $$;
create or replace trigger event_series_deleting
  before delete on strapi.event_series
  for each row execute function strapi.event_series_deleting();

create or replace function strapi.concerts_remove_empty_festival() returns trigger
language plpgsql as $$
declare
  fk text;
  fh text;
begin
  -- Not while the festival itself is being deleted (its shows are just let go).
  if old.event_series_id is null or old.event_series_id::text = current_setting('tagg.deleting_festival', true) then
    return null;
  end if;
  if tg_op = 'UPDATE' and new.event_series_id is not distinct from old.event_series_id then
    return null;
  end if;
  if exists (select 1 from strapi.concerts where event_series_id = old.event_series_id) then
    return null;
  end if;

  select flyer_key, flyer_hash into fk, fh from strapi.event_series where id = old.event_series_id;
  if fk is not null then
    if tg_op = 'UPDATE' and new.flyer_key is null then
      update strapi.concerts set flyer_key = fk, flyer_hash = fh where id = new.id;
    else
      insert into public.storage_orphans (key) select fk where not exists (select 1 from public.storage_orphans where key = fk);
    end if;
  end if;
  delete from strapi.event_series where id = old.event_series_id;
  return null;
end $$;
create or replace trigger concerts_remove_empty_festival
  after update of event_series_id or delete on strapi.concerts
  for each row execute function strapi.concerts_remove_empty_festival();

-- ── Readable names for rows that have none, so relation lists in the admin make sense ──

create or replace function strapi.set_label() returns trigger
language plpgsql as $$
declare
  j jsonb := to_jsonb(new);
  artist text := (select name from strapi.artists where id = (j->>'artist_id')::int);
  show text := (select slug from strapi.concerts where id = coalesce((j->>'concert_id')::int,
    (select concert_id from strapi.photos where id = (j->>'photo_id')::int)));
begin
  new.label := left(concat_ws(' · ', coalesce(artist, j->>'status', j->>'kind'), show), 255);
  return new;
end $$;
create or replace trigger z_set_label before insert or update on strapi.concert_artists for each row execute function strapi.set_label();
create or replace trigger z_set_label before insert or update on strapi.concert_attendees for each row execute function strapi.set_label();
create or replace trigger z_set_label before insert or update on strapi.photos for each row execute function strapi.set_label();
create or replace trigger z_set_label before insert or update on strapi.photo_artists for each row execute function strapi.set_label();
create or replace trigger z_set_label before insert or update on strapi.setlists for each row execute function strapi.set_label();
create or replace trigger z_set_label before insert or update on strapi.setlist_lookups for each row execute function strapi.set_label();

create or replace function strapi.concerts_relabel() returns trigger
language plpgsql as $$
begin
  update strapi.concert_artists set label = null where concert_id = new.id;
  update strapi.concert_attendees set label = null where concert_id = new.id;
  update strapi.photos set label = null where concert_id = new.id;
  update strapi.setlists set label = null where concert_id = new.id;
  return null;
end $$;
create or replace trigger concerts_relabel
  after update on strapi.concerts
  for each row when (old.slug is distinct from new.slug)
  execute function strapi.concerts_relabel();

-- ── Tell the API when the data changes, so it clears its cache (app/lib/cache.ts) ──
-- Not on sessions, logs and job records: pages don't show them and they change on every visit.

create or replace function strapi.announce_change() returns trigger
language plpgsql as $$
begin
  perform pg_notify('tagg_changed', '');
  return null;
end $$;
do $$
declare t text;
begin
  foreach t in array array['users', 'artists', 'venues', 'venue_aliases', 'event_series', 'concerts', 'concert_artists', 'concert_attendees',
    'photos', 'photo_artists', 'setlists', 'setlist_songs', 'site_copy'] loop
    execute format('create or replace trigger announce_change after insert or update or delete or truncate on strapi.%I
      for each statement execute function strapi.announce_change()', t);
  end loop;
end $$;
