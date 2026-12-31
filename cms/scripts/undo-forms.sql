-- Before going back to an earlier version of the Strapi forms (README → Schema changes).
-- Stop cms and worker first. Shows, artists, flyers and photos all stay; only the rules that
-- copy them into Strapi's form fields go. The next version up makes them again.
begin;
drop function if exists strapi.fill_link(), strapi.attendance_to_show(), strapi.show_to_attendance(), strapi.key_to_image(),
  strapi.photo_media(), strapi.media_changed(), strapi.photo_to_gallery(strapi.photos), strapi.drop_media(integer),
  strapi.place_image(text, integer, text, text, text, jsonb, integer, integer), strapi.media_file(text, text, jsonb, integer, integer),
  strapi.media_mime(text), strapi.media_key(text), strapi.media_url(text), strapi.account_id(),
  strapi.write_setlists(integer), strapi.setlist_to_show(), strapi.songs_to_show(), strapi.artist_to_setlists() cascade;
delete from strapi.files_related_mph where related_type like 'api::%';
delete from strapi.strapi_core_store_settings where key = 'tagg_forms_version' or key like 'plugin_content_manager_configuration_content_types::api::%';
-- Cities and regions: a venue keeps its city, province and country as text.
drop function if exists strapi.place_key(text), strapi.country_name(text), strapi.known_regions(), strapi.region_for(text, text), strapi.city_for(text, text, text),
  strapi.region_details(), strapi.city_details(), strapi.venue_place(), strapi.region_renamed(), strapi.city_renamed(), strapi.place_in_use(),
  strapi.write_former_names(integer), strapi.alias_to_venue(), strapi.venue_renamed() cascade;
commit;
