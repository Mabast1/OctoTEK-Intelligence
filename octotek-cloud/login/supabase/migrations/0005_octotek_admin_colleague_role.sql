-- OctoTEK admin portal: show the role badge a colleague shows in the app. Run once in the Supabase
-- SQL editor after 0004. The app now sends roleShown (the badge it shows, picked from the name or
-- SOUL.md when nobody typed one); role is only the typed override, so most colleagues had none.

create or replace function public.octotek_admin_user(p_user_id uuid) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  result jsonb;
  colleague_list jsonb := '[]'::jsonb;
begin
  select jsonb_build_object(
    'id', u.id,
    'email', u.email,
    'name', coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name',
                     u.raw_user_meta_data ->> 'user_name'),
    'providers', coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb),
    'created_at', u.created_at,
    'last_sign_in_at', u.last_sign_in_at,
    'email_confirmed_at', u.email_confirmed_at,
    'banned_until', u.banned_until,
    'is_staff', exists (select 1 from public.octotek_staff s where s.user_id = u.id),
    'identities', coalesce((select jsonb_agg(jsonb_build_object(
        'provider', i.provider,
        'email', i.identity_data ->> 'email',
        'username', i.identity_data ->> 'user_name',
        'created_at', i.created_at,
        'last_sign_in_at', i.last_sign_in_at) order by i.created_at)
      from auth.identities i where i.user_id = u.id), '[]'::jsonb),
    'mfa', coalesce((select jsonb_agg(jsonb_build_object(
        'type', f.factor_type, 'status', f.status, 'created_at', f.created_at) order by f.created_at)
      from auth.mfa_factors f where f.user_id = u.id), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object(
        'relay_host', d.device_key like 'relay:%', 'label', d.label, 'os', d.os, 'app_version', d.app_version, 'channel', d.channel,
        'first_seen_at', d.first_seen_at, 'last_seen_at', d.last_seen_at,
        'last_relay_at', d.last_relay_at, 'last_connector_at', d.last_connector_at)
        order by d.last_seen_at desc)
      from public.octotek_devices d where d.user_id = u.id), '[]'::jsonb),
    'settings', (select jsonb_build_object(
        'revision', s.revision,
        'keys', (select count(*) from jsonb_object_keys(s.settings)),
        'updated_at', s.updated_at)
      from public.octotek_user_settings s where s.user_id = u.id),
    'share_links', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', a.slug, 'title', a.title, 'type', a.source_content_type, 'bytes', a.byte_size,
        'created_at', a.created_at, 'updated_at', a.updated_at, 'expires_at', a.expires_at)
        order by a.updated_at desc)
      from public.octotek_artifacts a where a.user_id = u.id), '[]'::jsonb)
  ) into result
  from auth.users u where u.id = p_user_id;

  if result is null then
    return null;
  end if;

  if to_regclass('public.octotek_user_colleagues') is not null then
    execute
      'select coalesce(jsonb_agg(jsonb_build_object(
          ''name'', c.data ->> ''name'', ''role'', coalesce(c.data ->> ''roleShown'', c.data ->> ''role''),
          ''agent'', c.data ->> ''agent'', ''updated_at'', c.updated_at)
          order by c.updated_at desc), ''[]''::jsonb)
         from public.octotek_user_colleagues c
        where c.user_id = $1 and not c.deleted'
      into colleague_list using p_user_id;
    result := result || jsonb_build_object('colleagues', colleague_list);
  else
    result := result || jsonb_build_object('colleagues', null);
  end if;

  return result;
end;
$$;
revoke all on function public.octotek_admin_user(uuid) from public, anon, authenticated;
grant execute on function public.octotek_admin_user(uuid) to service_role;
