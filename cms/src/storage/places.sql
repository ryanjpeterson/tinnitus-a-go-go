-- Cities and regions. A venue in Strapi picks its city from a list (place_id); the app reads and
-- writes the venue's city, region and country as text, as it always has. The two are kept the same:
-- a picked city fills in the text, and text from the app or an import finds its city, or adds it.
-- Runs after rules.sql (tagg_slugify). Safe to run again.

-- ── Matching ──

create or replace function strapi.place_key(input text) returns text language sql immutable as $$
  select coalesce(nullif(strapi.tagg_slugify(input), ''), lower(trim(coalesce(input, ''))))
$$;

create or replace function strapi.country_name(input text) returns text language sql immutable as $$
  select case
    when k in ('us', 'usa', 'unitedstates', 'unitedstatesofamerica') then 'United States'
    when k in ('ca', 'can', 'canada') then 'Canada'
    when k in ('gb', 'gbr', 'uk', 'unitedkingdom', 'greatbritain') then 'United Kingdom'
    when k in ('fr', 'fra', 'france') then 'France'
    when k in ('de', 'deu', 'germany') then 'Germany'
    when k in ('ru', 'rus', 'russia') then 'Russia'
    when k in ('ie', 'irl', 'ireland') then 'Ireland'
    when k in ('au', 'aus', 'australia') then 'Australia'
    when k in ('jp', 'jpn', 'japan') then 'Japan'
    when k in ('mx', 'mex', 'mexico') then 'Mexico'
    else nullif(trim(input), '')
  end from (select lower(regexp_replace(coalesce(input, ''), '[^A-Za-z]', '', 'g')) as k) x
$$;

-- Only to fill in names, codes and countries: a region is listed once a venue uses it.
create or replace function strapi.known_regions() returns table (code text, name text, country text) language sql immutable as $$
  select r.code, r.name, r.country from (values
    ('AB', 'Alberta', 'Canada'), ('BC', 'British Columbia', 'Canada'), ('MB', 'Manitoba', 'Canada'), ('NB', 'New Brunswick', 'Canada'),
    ('NL', 'Newfoundland and Labrador', 'Canada'), ('NS', 'Nova Scotia', 'Canada'), ('NT', 'Northwest Territories', 'Canada'),
    ('NU', 'Nunavut', 'Canada'), ('ON', 'Ontario', 'Canada'), ('PE', 'Prince Edward Island', 'Canada'), ('QC', 'Quebec', 'Canada'),
    ('SK', 'Saskatchewan', 'Canada'), ('YT', 'Yukon', 'Canada'),
    ('AL', 'Alabama', 'United States'), ('AK', 'Alaska', 'United States'), ('AZ', 'Arizona', 'United States'), ('AR', 'Arkansas', 'United States'),
    ('CA', 'California', 'United States'), ('CO', 'Colorado', 'United States'), ('CT', 'Connecticut', 'United States'), ('DE', 'Delaware', 'United States'),
    ('DC', 'District of Columbia', 'United States'), ('FL', 'Florida', 'United States'), ('GA', 'Georgia', 'United States'), ('HI', 'Hawaii', 'United States'),
    ('ID', 'Idaho', 'United States'), ('IL', 'Illinois', 'United States'), ('IN', 'Indiana', 'United States'), ('IA', 'Iowa', 'United States'),
    ('KS', 'Kansas', 'United States'), ('KY', 'Kentucky', 'United States'), ('LA', 'Louisiana', 'United States'), ('ME', 'Maine', 'United States'),
    ('MD', 'Maryland', 'United States'), ('MA', 'Massachusetts', 'United States'), ('MI', 'Michigan', 'United States'), ('MN', 'Minnesota', 'United States'),
    ('MS', 'Mississippi', 'United States'), ('MO', 'Missouri', 'United States'), ('MT', 'Montana', 'United States'), ('NE', 'Nebraska', 'United States'),
    ('NV', 'Nevada', 'United States'), ('NH', 'New Hampshire', 'United States'), ('NJ', 'New Jersey', 'United States'), ('NM', 'New Mexico', 'United States'),
    ('NY', 'New York', 'United States'), ('NC', 'North Carolina', 'United States'), ('ND', 'North Dakota', 'United States'), ('OH', 'Ohio', 'United States'),
    ('OK', 'Oklahoma', 'United States'), ('OR', 'Oregon', 'United States'), ('PA', 'Pennsylvania', 'United States'), ('RI', 'Rhode Island', 'United States'),
    ('SC', 'South Carolina', 'United States'), ('SD', 'South Dakota', 'United States'), ('TN', 'Tennessee', 'United States'), ('TX', 'Texas', 'United States'),
    ('UT', 'Utah', 'United States'), ('VT', 'Vermont', 'United States'), ('VA', 'Virginia', 'United States'), ('WA', 'Washington', 'United States'),
    ('WV', 'West Virginia', 'United States'), ('WI', 'Wisconsin', 'United States'), ('WY', 'Wyoming', 'United States')
  ) r (code, name, country)
$$;

create or replace function strapi.region_for(region_text text, country_text text) returns integer language plpgsql as $$
declare
  k text := strapi.place_key(region_text);
  land text := strapi.country_name(country_text);
  known record;
  rid integer;
begin
  if nullif(trim(region_text), '') is null then return null; end if;
  select id into rid from strapi.regions r
    where (strapi.place_key(r.name) = k or lower(r.code) = k) and (land is null or r.country is null or r.country = land)
    order by (r.country is not distinct from land) desc, id limit 1;
  if rid is not null then return rid; end if;
  select * into known from strapi.known_regions() r
    where (strapi.place_key(r.name) = k or lower(r.code) = k) and (land is null or r.country = land) limit 1;
  insert into strapi.regions (document_id, name, code, country, created_at, updated_at, published_at)
    values (gen_random_uuid()::text, coalesce(known.name, trim(region_text)), known.code, coalesce(known.country, land),
      now() at time zone 'UTC', now() at time zone 'UTC', now() at time zone 'UTC')
    returning id into rid;
  return rid;
end $$;

create or replace function strapi.city_for(city_text text, region_text text, country_text text) returns integer language plpgsql as $$
declare
  k text := strapi.place_key(city_text);
  land text := strapi.country_name(country_text);
  rid integer;
  found_ids integer[];
  cid integer;
begin
  if nullif(trim(city_text), '') is null then return null; end if;
  rid := strapi.region_for(region_text, country_text);
  if rid is null then
    -- No province given: the only city of that name, if there is just one.
    select array_agg(id) into found_ids from strapi.cities c
      where strapi.place_key(c.name) = k and (land is null or c.country is null or c.country = land);
    if cardinality(found_ids) = 1 then return found_ids[1]; end if;
    select id into cid from strapi.cities c
      where strapi.place_key(c.name) = k and region_id is null and c.country is not distinct from land;
  else
    select id into cid from strapi.cities c where strapi.place_key(c.name) = k and region_id = rid;
  end if;
  if cid is null then
    insert into strapi.cities (document_id, name, region_id, country, created_at, updated_at, published_at)
      values (gen_random_uuid()::text, trim(city_text), rid, land, now() at time zone 'UTC', now() at time zone 'UTC', now() at time zone 'UTC')
      returning id into cid;
  end if;
  return cid;
end $$;

-- ── Regions and cities fill in their own details ──

create or replace function strapi.region_details() returns trigger language plpgsql as $$
declare known record;
begin
  new.name := trim(new.name);
  new.code := nullif(upper(trim(new.code)), '');
  new.country := strapi.country_name(new.country);
  select * into known from strapi.known_regions() r
    where (strapi.place_key(r.name) = strapi.place_key(new.name) or r.code = upper(new.name)) and (new.country is null or r.country = new.country) limit 1;
  if found then
    if upper(new.name) = known.code then new.name := known.name; end if;
    new.code := coalesce(new.code, known.code);
    new.country := coalesce(new.country, known.country);
  end if;
  new.label := concat_ws(', ', new.name, new.country);
  return new;
end $$;
create or replace trigger region_details before insert or update on strapi.regions for each row execute function strapi.region_details();

create or replace function strapi.city_details() returns trigger language plpgsql as $$
declare r strapi.regions;
begin
  new.name := trim(new.name);
  new.country := strapi.country_name(new.country);
  if new.region_id is null then
    new.label := concat_ws(', ', new.name, new.country);
  else
    select * into r from strapi.regions where id = new.region_id;
    new.country := coalesce(r.country, new.country);
    new.label := concat_ws(', ', new.name, coalesce(r.code, r.name));
  end if;
  return new;
end $$;
create or replace trigger city_details before insert or update on strapi.cities for each row execute function strapi.city_details();

create unique index if not exists regions_name_uq on strapi.regions (strapi.place_key(name), coalesce(country, ''));
create unique index if not exists cities_name_uq on strapi.cities (strapi.place_key(name), coalesce(region_id, 0), coalesce(country, ''));
create unique index if not exists regions_document_id_uq on strapi.regions (document_id);
create unique index if not exists cities_document_id_uq on strapi.cities (document_id);
create index if not exists cities_region_id_idx on strapi.cities (region_id);
create index if not exists venues_place_id_idx on strapi.venues (place_id);

-- ── A venue's city: the pick and the text ──

-- Named to run before a_fill_slug, which uses the city.
create or replace function strapi.venue_place() returns trigger language plpgsql as $$
declare
  spot record;
  picked boolean;
  typed boolean;
begin
  if tg_op = 'INSERT' then
    picked := new.place_id is not null;
    typed := not picked;
  else
    picked := new.place_id is distinct from old.place_id;
    typed := not picked and (new.city, new.region, new.country) is distinct from (old.city, old.region, old.country);
  end if;
  if not picked and not typed then return new; end if;

  if typed then
    -- A renamed city passing its new name on is still the same city.
    if not exists (select 1 from strapi.cities c left join strapi.regions r on r.id = c.region_id where c.id = new.place_id
        and (c.name, coalesce(r.code, r.name), c.country) is not distinct from (new.city, new.region, new.country)) then
      new.place_id := strapi.city_for(new.city, new.region, new.country);
    end if;
    if new.place_id is null then
      new.country := strapi.country_name(new.country);
      return new;
    end if;
  end if;
  select c.name, coalesce(r.code, r.name) as region, c.country into spot
    from strapi.cities c left join strapi.regions r on r.id = c.region_id where c.id = new.place_id;
  new.city := spot.name;
  new.region := spot.region;
  new.country := spot.country;
  return new;
end $$;
create or replace trigger a_a_place before insert or update on strapi.venues for each row execute function strapi.venue_place();

create or replace function strapi.region_renamed() returns trigger language plpgsql as $$
begin
  update strapi.cities set label = null where region_id = new.id;
  return null;
end $$;
create or replace trigger region_renamed after update on strapi.regions for each row
  when ((old.name, old.code, old.country) is distinct from (new.name, new.code, new.country)) execute function strapi.region_renamed();

create or replace function strapi.city_renamed() returns trigger language plpgsql as $$
begin
  update strapi.venues v set city = new.name, region = (select coalesce(r.code, r.name) from strapi.regions r where r.id = new.region_id), country = new.country
    where place_id = new.id;
  return null;
end $$;
create or replace trigger city_renamed after update on strapi.cities for each row
  when ((old.name, old.label, old.region_id, old.country) is distinct from (new.name, new.label, new.region_id, new.country)) execute function strapi.city_renamed();

create or replace function strapi.place_in_use() returns trigger language plpgsql as $$
declare n integer;
begin
  if tg_table_name = 'cities' then select count(*) into n from strapi.venues where place_id = old.id;
  else select count(*) into n from strapi.cities where region_id = old.id; end if;
  if n > 0 then
    raise check_violation using message = 'still in use', constraint = 'tagg_place_in_use',
      detail = format('%s still has %s %s. Move %s first.', old.name, n,
        case when tg_table_name = 'cities' then case when n = 1 then 'venue' else 'venues' end else case when n = 1 then 'city' else 'cities' end end,
        case when n = 1 then 'it' else 'them' end);
  end if;
  return old;
end $$;
create or replace trigger place_in_use before delete on strapi.cities for each row execute function strapi.place_in_use();
create or replace trigger place_in_use before delete on strapi.regions for each row execute function strapi.place_in_use();

-- ── Former names, as text on the venue ──

create or replace function strapi.write_former_names(venue integer) returns void language sql as $$
  update strapi.venues v set former_names = n.names
  from (select (
    select string_agg(concat_ws(' ', a.name, case
        when a.active_from is not null or a.active_until is not null then format('(%s to %s)', coalesce(a.active_from::text, '?'), coalesce(a.active_until::text, 'now'))
        when a.notes is not null and a.notes <> 'Merged duplicate' then format('(%s)', a.notes) end), E'\n' order by a.active_from nulls last, a.id)
    from strapi.venue_aliases a join strapi.venues x on x.id = a.canonical_venue_id
    where a.canonical_venue_id = venue and lower(a.name) <> lower(x.name)) as names) n
  where v.id = venue and v.former_names is distinct from n.names
$$;

create or replace function strapi.alias_to_venue() returns trigger language plpgsql as $$
begin
  -- Not for a venue on its way out.
  if tg_op <> 'INSERT' and old.canonical_venue_id::text is distinct from current_setting('tagg.deleting_venue', true) then
    perform strapi.write_former_names(old.canonical_venue_id);
  end if;
  if tg_op <> 'DELETE' then perform strapi.write_former_names(new.canonical_venue_id); end if;
  return null;
end $$;
create or replace trigger alias_to_venue after insert or update or delete on strapi.venue_aliases for each row execute function strapi.alias_to_venue();

create or replace function strapi.venue_renamed() returns trigger language plpgsql as $$
begin
  perform strapi.write_former_names(new.id);
  return null;
end $$;
create or replace trigger venue_renamed after update on strapi.venues for each row when (old.name is distinct from new.name) execute function strapi.venue_renamed();

-- ── Tell the API ──

create or replace trigger announce_change after insert or update or delete or truncate on strapi.cities for each statement execute function strapi.announce_change();
create or replace trigger announce_change after insert or update or delete or truncate on strapi.regions for each statement execute function strapi.announce_change();

-- ── What's already there: venues with a province first, so the others can match their city ──

do $$
declare v record;
begin
  for v in select id, city, region, country from strapi.venues where place_id is null and nullif(trim(city), '') is not null
    order by (nullif(trim(region), '') is null), id loop
    update strapi.venues set place_id = strapi.city_for(v.city, v.region, v.country) where id = v.id;
  end loop;
end $$;
select strapi.write_former_names(id) from strapi.venues;
