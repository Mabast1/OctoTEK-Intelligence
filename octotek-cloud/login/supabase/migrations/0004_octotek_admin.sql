-- OctoTEK super admin portal. Run once in the Supabase SQL editor after 0001 and 0002
-- (0003, colleague sync, is optional: the portal shows colleagues only once that table exists).
--
-- Everything here is read by the login service with the secret key only: row level security is
-- on with no policies, and the functions can only be called by service_role. The portal never
-- reads chat contents, setting values, colleague personality files or shared page contents.

-- Staff who may open the portal. Add someone (after they have signed in to OctoTEK once):
--   insert into public.octotek_staff (user_id, email)
--     select id, email from auth.users where email = 'someone@octotek.io';
create table if not exists public.octotek_staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'super_admin' check (role in ('super_admin')),
  note text,
  added_at timestamptz not null default now()
);
alter table public.octotek_staff enable row level security;
revoke all on public.octotek_staff from anon, authenticated;
grant select, insert, update, delete on public.octotek_staff to service_role;

-- Computers that use an account, keyed by the app's install id. The app reports its version, OS
-- and computer name when it refreshes its sign-in; connector tokens mark when the GitHub connector
-- was last used from that computer. Phone relay tokens name a relay host, not an install, so they
-- get their own row keyed 'relay:<host id>'.
create table if not exists public.octotek_devices (
  user_id uuid not null references auth.users (id) on delete cascade,
  device_key text not null,
  label text,
  os text,
  app_version text,
  channel text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_relay_at timestamptz,
  last_connector_at timestamptz,
  primary key (user_id, device_key),
  constraint octotek_devices_key check (char_length(device_key) between 1 and 128),
  constraint octotek_devices_label check (label is null or char_length(label) <= 256),
  constraint octotek_devices_os check (os is null or char_length(os) <= 64),
  constraint octotek_devices_version check (app_version is null or char_length(app_version) <= 64),
  constraint octotek_devices_channel check (channel is null or char_length(channel) <= 32)
);
create index if not exists octotek_devices_last_seen on public.octotek_devices (last_seen_at desc);
alter table public.octotek_devices enable row level security;
revoke all on public.octotek_devices from anon, authenticated;
grant select, insert, update, delete on public.octotek_devices to service_role;

-- What staff looked at or did in the portal.
create table if not exists public.octotek_admin_audit (
  id bigint generated always as identity primary key,
  staff_user_id uuid not null,
  staff_email text not null,
  action text not null,
  target_user_id uuid,
  detail text,
  at timestamptz not null default now()
);
create index if not exists octotek_admin_audit_at on public.octotek_admin_audit (at desc);
alter table public.octotek_admin_audit enable row level security;
revoke all on public.octotek_admin_audit from anon, authenticated;
grant select, insert on public.octotek_admin_audit to service_role;

-- Records a device check-in. Fields left null keep their stored value.
create or replace function public.octotek_record_device(
  p_user_id uuid,
  p_device_key text,
  p_label text default null,
  p_os text default null,
  p_app_version text default null,
  p_channel text default null,
  p_kind text default 'seen'
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.octotek_devices as d
    (user_id, device_key, label, os, app_version, channel, last_relay_at, last_connector_at)
  values (
    p_user_id, p_device_key, left(p_label, 256), left(p_os, 64), left(p_app_version, 64),
    left(p_channel, 32),
    case when p_kind = 'relay' then now() end,
    case when p_kind = 'connector' then now() end
  )
  on conflict (user_id, device_key) do update set
    label = coalesce(excluded.label, d.label),
    os = coalesce(excluded.os, d.os),
    app_version = coalesce(excluded.app_version, d.app_version),
    channel = coalesce(excluded.channel, d.channel),
    last_seen_at = now(),
    last_relay_at = coalesce(excluded.last_relay_at, d.last_relay_at),
    last_connector_at = coalesce(excluded.last_connector_at, d.last_connector_at);
end;
$$;
revoke all on function public.octotek_record_device(uuid, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.octotek_record_device(uuid, text, text, text, text, text, text)
  to service_role;

-- Number of colleagues per user, or none when colleague sync (0003) is not installed yet.
create or replace function public.octotek_admin_colleague_counts()
returns table (user_id uuid, colleagues bigint, last_update timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  if to_regclass('public.octotek_user_colleagues') is null then
    return;
  end if;
  return query execute
    'select user_id, count(*) filter (where not deleted), max(updated_at)
       from public.octotek_user_colleagues group by user_id';
end;
$$;
revoke all on function public.octotek_admin_colleague_counts() from public, anon, authenticated;
grant execute on function public.octotek_admin_colleague_counts() to service_role;

-- Overview numbers for the portal's first page.
create or replace function public.octotek_admin_overview() returns jsonb
language sql
security definer
set search_path = public, auth
as $$
  select jsonb_build_object(
    'users', (select count(*) from auth.users where deleted_at is null),
    'new_7d', (select count(*) from auth.users
                where deleted_at is null and created_at > now() - interval '7 days'),
    'new_30d', (select count(*) from auth.users
                 where deleted_at is null and created_at > now() - interval '30 days'),
    'active_7d', (select count(distinct id) from (
        select id from auth.users where last_sign_in_at > now() - interval '7 days'
        union
        select user_id from public.octotek_devices where last_seen_at > now() - interval '7 days'
      ) a),
    'devices', (select count(*) from public.octotek_devices where device_key not like 'relay:%'),
    'relay_users', (select count(distinct user_id) from public.octotek_devices
                     where last_relay_at is not null),
    'connector_users', (select count(distinct user_id) from public.octotek_devices
                         where last_connector_at is not null),
    'sync_users', (select count(*) from public.octotek_user_settings),
    'share_links', (select count(*) from public.octotek_artifacts where expires_at > now()),
    'versions', coalesce((select jsonb_agg(jsonb_build_object('name', v, 'count', n) order by n desc, v)
        from (select coalesce(app_version, 'unknown') v, count(*) n from public.octotek_devices
               where last_seen_at > now() - interval '30 days' and device_key not like 'relay:%'
               group by 1) x), '[]'::jsonb),
    'systems', coalesce((select jsonb_agg(jsonb_build_object('name', o, 'count', n) order by n desc, o)
        from (select coalesce(os, 'unknown') o, count(*) n from public.octotek_devices
               where last_seen_at > now() - interval '30 days' and device_key not like 'relay:%'
               group by 1) x), '[]'::jsonb),
    'sign_in_methods', coalesce((select jsonb_agg(jsonb_build_object('name', p, 'count', n) order by n desc, p)
        from (select provider p, count(distinct user_id) n from auth.identities group by 1) x), '[]'::jsonb)
  );
$$;
revoke all on function public.octotek_admin_overview() from public, anon, authenticated;
grant execute on function public.octotek_admin_overview() to service_role;

-- One page of users, newest first, optionally filtered by email or name.
create or replace function public.octotek_admin_users(
  p_search text default null,
  p_limit integer default 50,
  p_offset integer default 0
) returns jsonb
language sql
security definer
set search_path = public, auth
as $$
  with matched as (
    select u.*
      from auth.users u
     where u.deleted_at is null
       and (coalesce(p_search, '') = ''
            or u.email ilike '%' || p_search || '%'
            or (u.raw_user_meta_data ->> 'full_name') ilike '%' || p_search || '%'
            or (u.raw_user_meta_data ->> 'name') ilike '%' || p_search || '%'
            or (u.raw_user_meta_data ->> 'user_name') ilike '%' || p_search || '%')
  ),
  colleagues as (select * from public.octotek_admin_colleague_counts())
  select jsonb_build_object(
    'total', (select count(*) from matched),
    'users', coalesce((select jsonb_agg(row order by created_at desc) from (
      select m.created_at, jsonb_build_object(
        'id', m.id,
        'email', m.email,
        'name', coalesce(m.raw_user_meta_data ->> 'full_name', m.raw_user_meta_data ->> 'name',
                         m.raw_user_meta_data ->> 'user_name'),
        'providers', coalesce(m.raw_app_meta_data -> 'providers', '[]'::jsonb),
        'created_at', m.created_at,
        'last_sign_in_at', m.last_sign_in_at,
        'banned_until', m.banned_until,
        'devices', (select count(*) from public.octotek_devices d
                     where d.user_id = m.id and d.device_key not like 'relay:%'),
        'last_seen_at', (select max(last_seen_at) from public.octotek_devices d where d.user_id = m.id),
        'app_version', (select app_version from public.octotek_devices d
                         where d.user_id = m.id and d.app_version is not null
                         order by last_seen_at desc limit 1),
        'colleagues', (select c.colleagues from colleagues c where c.user_id = m.id),
        'share_links', (select count(*) from public.octotek_artifacts a
                         where a.user_id = m.id and a.expires_at > now())
      ) as row
      from matched m
      order by m.created_at desc
      limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
    ) page), '[]'::jsonb)
  );
$$;
revoke all on function public.octotek_admin_users(text, integer, integer) from public, anon, authenticated;
grant execute on function public.octotek_admin_users(text, integer, integer) to service_role;

-- Everything the portal shows about one person. No setting values, colleague files, page
-- contents or tokens: only names, counts and dates.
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
          ''name'', c.data ->> ''name'', ''role'', c.data ->> ''role'',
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
