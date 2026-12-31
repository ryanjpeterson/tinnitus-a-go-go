-- What makes the admin's forms simple while the app keeps its own tables:
--   * your status, ticket and notes sit on the show, and follow concert_attendees;
--   * flyers and photos are Strapi media, and follow the app's object keys;
--   * the setlist.fm setlists are written out on the show, to read only.
-- Changes from the app or the worker are carried over here. Changes from a Strapi form are
-- carried over by forms.js, once the whole form is saved. Safe to run again.
-- '/tagg-media/' is replaced by the bucket's address (install.js).

-- ── Rows Strapi adds to a link table itself have only the two ids ──

create or replace function strapi.fill_link() returns trigger language plpgsql as $$
begin
  new.document_id := coalesce(new.document_id, gen_random_uuid()::text);
  new.created_at := coalesce(new.created_at, now() at time zone 'UTC');
  new.updated_at := coalesce(new.updated_at, new.created_at);
  new.published_at := coalesce(new.published_at, new.created_at);
  if tg_table_name = 'concert_artists' then new.role := coalesce(new.role, 'support'); end if;
  return new;
end $$;
create or replace trigger a_fill_link before insert on strapi.concert_artists for each row execute function strapi.fill_link();
create or replace trigger a_fill_link before insert on strapi.photo_artists for each row execute function strapi.fill_link();

-- ── Your status, ticket and notes ──

create or replace function strapi.account_id() returns integer language sql stable as $$
  select id from strapi.users where is_admin order by created_at, id limit 1
$$;

create or replace function strapi.attendance_to_show() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.user_id = strapi.account_id() and old.concert_id::text is distinct from current_setting('tagg.deleting_show', true) then
      update strapi.concerts set my_status = null, ticket_price = null, ticket_currency = null, personal_notes = null
       where id = old.concert_id and my_status is not null;
    end if;
    return null;
  end if;
  if new.user_id = strapi.account_id() then
    update strapi.concerts set my_status = new.status, ticket_price = new.ticket_price_paid / 100.0,
      ticket_currency = new.ticket_price_currency, personal_notes = new.personal_notes
     where id = new.concert_id
       and (my_status, ticket_price, ticket_currency, personal_notes)
           is distinct from (new.status, new.ticket_price_paid / 100.0, new.ticket_price_currency, new.personal_notes);
  end if;
  return null;
end $$;
create or replace trigger attendance_to_show after insert or update or delete on strapi.concert_attendees
  for each row execute function strapi.attendance_to_show();

create or replace function strapi.show_to_attendance() returns trigger language plpgsql as $$
declare
  account integer := strapi.account_id();
  cents integer := round(new.ticket_price * 100);
begin
  if new.my_status is null or account is null then return null; end if;
  if tg_op = 'UPDATE' and (new.my_status, new.ticket_price, new.ticket_currency, new.personal_notes)
     is not distinct from (old.my_status, old.ticket_price, old.ticket_currency, old.personal_notes) then return null; end if;
  if exists (select 1 from strapi.concert_attendees where concert_id = new.id and user_id = account) then
    update strapi.concert_attendees set status = new.my_status, ticket_price_paid = cents, ticket_price_currency = nullif(new.ticket_currency, ''),
      personal_notes = nullif(new.personal_notes, ''), updated_at = now() at time zone 'UTC',
      attended_confirmed_at = case when new.my_status = 'attended' then coalesce(attended_confirmed_at, now() at time zone 'UTC') else attended_confirmed_at end
     where concert_id = new.id and user_id = account
       and (status, ticket_price_paid, coalesce(ticket_price_currency, ''), coalesce(personal_notes, ''))
           is distinct from (new.my_status, cents, coalesce(new.ticket_currency, ''), coalesce(new.personal_notes, ''));
  else
    insert into public.concert_attendees (user_id, concert_id, status, ticket_price_paid, ticket_price_currency, personal_notes, attended_confirmed_at)
    values ((select document_id::uuid from strapi.users where id = account), new.document_id::uuid, new.my_status::public.attendance_status, cents,
      nullif(new.ticket_currency, ''), nullif(new.personal_notes, ''), case when new.my_status = 'attended' then now() end);
  end if;
  return null;
end $$;
create or replace trigger show_to_attendance after insert or update on strapi.concerts
  for each row execute function strapi.show_to_attendance();

-- ── Images: one media entry per stored file ──

create or replace function strapi.media_url(key text) returns text language sql immutable as $$ select '/tagg-media/' || key $$;
create or replace function strapi.media_key(url text) returns text language sql immutable as $$
  select case when starts_with(url, '/tagg-media/') then substr(url, length('/tagg-media/') + 1) end
$$;
create or replace function strapi.media_mime(key text) returns text language sql immutable as $$
  select case lower(substring(key from '\.([^./]+)$'))
    when 'png' then 'image/png' when 'webp' then 'image/webp' when 'gif' then 'image/gif' when 'svg' then 'image/svg+xml'
    when 'heic' then 'image/heic' when 'heif' then 'image/heif' when 'mp4' then 'video/mp4' when 'm4v' then 'video/x-m4v'
    when 'mov' then 'video/quicktime' when 'mpeg' then 'video/mpeg' when 'webm' then 'video/webm' else 'image/jpeg' end
$$;

create or replace function strapi.media_file(key text, title text, variants jsonb default null, w integer default null, h integer default null) returns integer
language plpgsql as $$
declare
  fid integer;
  thumb text := variants->>'thumb';
  small jsonb := case when thumb is null then null else jsonb_build_object('thumbnail', jsonb_build_object('url', strapi.media_url(thumb),
    'hash', regexp_replace(thumb, '\.[^./]+$', ''), 'ext', substring(thumb from '\.[^./]+$'), 'mime', strapi.media_mime(thumb),
    'name', 'thumbnail', 'path', null, 'size', 0, 'width', 200, 'height', 200)) end;
begin
  select id into fid from strapi.files where url = strapi.media_url(key) order by id limit 1;
  if fid is null then
    insert into strapi.files (document_id, name, hash, ext, mime, size, url, provider, folder_path, width, height, formats, created_at, updated_at, published_at)
    values (gen_random_uuid()::text, left(title, 200) || coalesce(substring(key from '\.[^./]+$'), ''), regexp_replace(key, '\.[^./]+$', ''),
      substring(key from '\.[^./]+$'), strapi.media_mime(key), 0, strapi.media_url(key), 'aws-s3', '/', w, h, small,
      now() at time zone 'UTC', now() at time zone 'UTC', now() at time zone 'UTC')
    returning id into fid;
  else
    update strapi.files set formats = coalesce(nullif(formats, 'null'::jsonb), small), width = coalesce(width, w), height = coalesce(height, h)
     where id = fid and (formats, width, height) is distinct from (coalesce(nullif(formats, 'null'::jsonb), small), coalesce(width, w), coalesce(height, h));
  end if;
  return fid;
end $$;

-- An entry nothing uses any more leaves the media library, with the small versions Strapi made of it.
create or replace function strapi.drop_media(fid integer) returns void language plpgsql as $$
begin
  if exists (select 1 from strapi.files_related_mph where file_id = fid) then return; end if;
  insert into public.storage_orphans (key)
    select distinct k from (
      select strapi.media_key(f.value->>'url') k from strapi.files x,
        jsonb_each(case when jsonb_typeof(x.formats) = 'object' then x.formats else '{}'::jsonb end) f where x.id = fid) s
    where k like 'strapi/%' and not exists (select 1 from public.storage_orphans o where o.key = k);
  delete from strapi.files where id = fid;
end $$;

-- Point one image field at a key (null: at nothing).
create or replace function strapi.place_image(kind text, row_id integer, field_name text, key text, title text,
  variants jsonb default null, w integer default null, h integer default null) returns void
language plpgsql as $$
declare
  fid integer := case when key is not null then strapi.media_file(key, title, variants, w, h) end;
  gone integer[];
begin
  with d as (delete from strapi.files_related_mph where related_type = kind and related_id = row_id and field = field_name
               and file_id is distinct from fid returning file_id)
  select array_agg(file_id) into gone from d;
  if fid is not null and not exists (select 1 from strapi.files_related_mph
       where related_type = kind and related_id = row_id and field = field_name and file_id = fid) then
    insert into strapi.files_related_mph (file_id, related_id, related_type, field, "order") values (fid, row_id, kind, field_name, 1);
  end if;
  perform strapi.drop_media(g) from unnest(gone) g;
end $$;

-- Arguments: Strapi's type, its image field, the key's column.
create or replace function strapi.key_to_image() returns trigger language plpgsql as $$
declare
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
begin
  if tg_op = 'UPDATE' and n->>tg_argv[2] is not distinct from o->>tg_argv[2] and tg_argv[0] <> 'api::photo.photo' then return null; end if;
  if tg_op = 'INSERT' and n->>tg_argv[2] is null then return null; end if;
  perform strapi.place_image(tg_argv[0], (coalesce(n, o)->>'id')::int, tg_argv[1], n->>tg_argv[2],
    coalesce(n->>'slug', n->>'label', n->>'name', 'image'), case when jsonb_typeof(n->'variants') = 'object' then n->'variants' end,
    case when tg_argv[0] = 'api::photo.photo' then (n->>'width')::int end, case when tg_argv[0] = 'api::photo.photo' then (n->>'height')::int end);
  return null;
end $$;
create or replace trigger key_to_image after insert or update or delete on strapi.concerts
  for each row execute function strapi.key_to_image('api::show.show', 'flyer', 'flyer_key');
create or replace trigger key_to_image after insert or update or delete on strapi.event_series
  for each row execute function strapi.key_to_image('api::festival.festival', 'flyer', 'flyer_key');
create or replace trigger key_to_image after insert or update or delete on strapi.artists
  for each row execute function strapi.key_to_image('api::artist.artist', 'image', 'image_key');
create or replace trigger key_to_image after insert or update or delete on strapi.venues
  for each row execute function strapi.key_to_image('api::venue.venue', 'image', 'image_key');

-- A show's gallery is its photos.
create or replace function strapi.photo_to_gallery(p strapi.photos) returns void language plpgsql as $$
declare
  fid integer := (select id from strapi.files where url = strapi.media_url(p.object_key) order by id limit 1);
  pos float := coalesce(p.set_order + 1, 1000000 + p.id);
begin
  delete from strapi.files_related_mph where file_id = fid and related_type = 'api::show.show' and field = 'gallery'
    and related_id is distinct from p.concert_id;
  if fid is null or p.concert_id is null then return; end if;
  update strapi.files_related_mph set "order" = pos where file_id = fid and related_type = 'api::show.show' and field = 'gallery' and related_id = p.concert_id;
  if not found then
    insert into strapi.files_related_mph (file_id, related_id, related_type, field, "order") values (fid, p.concert_id, 'api::show.show', 'gallery', pos);
  end if;
end $$;
create or replace function strapi.photo_media() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' then
    if tg_op = 'DELETE' or new.object_key is distinct from old.object_key then
      delete from strapi.files_related_mph where related_type = 'api::show.show' and field = 'gallery' and related_id = old.concert_id
        and file_id in (select id from strapi.files where url = strapi.media_url(old.object_key));
    end if;
  end if;
  if tg_op = 'DELETE' then
    perform strapi.place_image('api::photo.photo', old.id, 'image', null, null);
    return null;
  end if;
  perform strapi.place_image('api::photo.photo', new.id, 'image', new.object_key, coalesce(new.label, 'photo'),
    case when jsonb_typeof(new.variants) = 'object' then new.variants end, new.width, new.height);
  perform strapi.photo_to_gallery(new);
  return null;
end $$;
create or replace trigger photo_media after insert or update or delete on strapi.photos
  for each row execute function strapi.photo_media();

-- Deleted or replaced in the media library: the app must not keep pointing at the old file.
create or replace function strapi.media_changed() returns trigger language plpgsql as $$
declare
  was text := strapi.media_key(old.url);
  now_key text := case when tg_op = 'UPDATE' then strapi.media_key(new.url) end;
begin
  if was is null or was = now_key then return null; end if;
  update strapi.concerts set flyer_key = now_key, flyer_hash = null where flyer_key = was;
  update strapi.event_series set flyer_key = now_key, flyer_hash = null where flyer_key = was;
  update strapi.artists set image_key = now_key where image_key = was;
  update strapi.venues set image_key = now_key where image_key = was;
  if now_key is null then delete from strapi.photos where object_key = was;
  else update strapi.photos set object_key = now_key, variants = null, content_hash = null where object_key = was; end if;
  return null;
end $$;
create or replace trigger media_deleted after delete on strapi.files for each row execute function strapi.media_changed();
create or replace trigger media_replaced after update of url on strapi.files for each row execute function strapi.media_changed();

-- ── Setlists from setlist.fm, as text on the show ──

create or replace function strapi.write_setlists(show integer) returns void language plpgsql as $$
declare
  written text;
begin
  -- A show on its way out takes its setlists with it.
  if show is null or show::text = current_setting('tagg.deleting_show', true) then return; end if;
  select string_agg(coalesce(a.name, 'Unknown artist') || coalesce(' (setlist.fm ' || s.setlistfm_id || ')', '')
      || coalesce(E'\n' || l.lines, E'\nNo songs listed'), E'\n\n' order by ca.set_order nulls last, a.name, s.id)
    into written
    from strapi.setlists s
    left join strapi.artists a on a.id = s.artist_id
    left join strapi.concert_artists ca on ca.concert_id = s.concert_id and ca.artist_id = s.artist_id
    left join lateral (
      select string_agg(case when x.set_name is distinct from x.before and coalesce(x.set_name, '') <> '' then x.set_name || E'\n' else '' end
          || x.n || '. ' || x.song_name
          || case when x.is_cover then ' (' || coalesce(nullif(x.cover_artist, '') || ' cover', 'cover') || ')' else '' end
          || coalesce(' [' || nullif(x.notes, '') || ']', ''), E'\n' order by x.n) as lines
        from (select g.*, row_number() over (order by g.position, g.id) as n, lag(g.set_name) over (order by g.position, g.id) as before
                from strapi.setlist_songs g where g.setlist_id = s.id) x
    ) l on true
   where s.concert_id = show;
  update strapi.concerts set setlistfm = written where id = show and setlistfm is distinct from written;
end $$;

create or replace function strapi.setlist_to_show() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' then perform strapi.write_setlists(old.concert_id); end if;
  if tg_op <> 'DELETE' then perform strapi.write_setlists(new.concert_id); end if;
  return null;
end $$;
create or replace trigger setlist_to_show after insert or update or delete on strapi.setlists
  for each row execute function strapi.setlist_to_show();

-- Once per statement: a setlist's songs arrive together.
create or replace function strapi.songs_to_show() returns trigger language plpgsql as $$
begin
  perform strapi.write_setlists(c) from (select distinct s.concert_id c from changed g join strapi.setlists s on s.id = g.setlist_id) t;
  return null;
end $$;
create or replace trigger songs_added after insert on strapi.setlist_songs
  referencing new table as changed for each statement execute function strapi.songs_to_show();
create or replace trigger songs_changed after update on strapi.setlist_songs
  referencing new table as changed for each statement execute function strapi.songs_to_show();
create or replace trigger songs_removed after delete on strapi.setlist_songs
  referencing old table as changed for each statement execute function strapi.songs_to_show();

create or replace function strapi.artist_to_setlists() returns trigger language plpgsql as $$
begin
  perform strapi.write_setlists(c) from (select distinct concert_id c from strapi.setlists where artist_id = new.id) t;
  return null;
end $$;
create or replace trigger artist_to_setlists after update on strapi.artists
  for each row when (new.name is distinct from old.name) execute function strapi.artist_to_setlists();

-- ── What's already there ──

select strapi.write_setlists(id) from strapi.concerts;

update strapi.concerts c set my_status = a.status, ticket_price = a.ticket_price_paid / 100.0, ticket_currency = a.ticket_price_currency, personal_notes = a.personal_notes
  from strapi.concert_attendees a where a.concert_id = c.id and a.user_id = strapi.account_id()
   and (c.my_status, c.ticket_price, c.ticket_currency, c.personal_notes) is distinct from (a.status, a.ticket_price_paid / 100.0, a.ticket_price_currency, a.personal_notes);
select strapi.place_image('api::show.show', id, 'flyer', flyer_key, coalesce(slug, 'flyer')) from strapi.concerts where flyer_key is not null;
select strapi.place_image('api::festival.festival', id, 'flyer', flyer_key, slug) from strapi.event_series where flyer_key is not null;
select strapi.place_image('api::artist.artist', id, 'image', image_key, slug) from strapi.artists where image_key is not null;
select strapi.place_image('api::venue.venue', id, 'image', image_key, slug) from strapi.venues where image_key is not null;
select strapi.place_image('api::photo.photo', id, 'image', object_key, coalesce(label, 'photo'),
  case when jsonb_typeof(variants) = 'object' then variants end, width, height), strapi.photo_to_gallery(p) from strapi.photos p;
