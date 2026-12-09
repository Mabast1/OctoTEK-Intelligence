-- OctoTEK sign-in and settings sync. Run once in the Supabase SQL editor (or `supabase db push`).

-- Desktop sign-in requests, held while the browser signs in (about 15 minutes at most).
-- Only the service role touches these tables: row level security is on with no policies.
create table if not exists public.octotek_auth_requests (
  id text primary key,
  client_id text not null,
  redirect_uri text not null,
  state text not null,
  code_challenge text not null,
  nonce text not null,
  local_profile_id text not null,
  supabase_verifier text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.octotek_auth_requests enable row level security;
-- Newer projects no longer expose new tables to the API by default, so grant explicitly.
revoke all on public.octotek_auth_requests from anon, authenticated;
grant select, insert, update, delete on public.octotek_auth_requests to service_role;

-- One-time codes the browser hands back to the app (about 2 minutes). The Supabase session
-- inside is sealed with OCTOTEK_CODE_SECRET, so a database read alone cannot use it.
create table if not exists public.octotek_auth_codes (
  code_hash text primary key,
  client_id text not null,
  redirect_uri text not null,
  code_challenge text not null,
  sealed_session text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.octotek_auth_codes enable row level security;
revoke all on public.octotek_auth_codes from anon, authenticated;
grant select, insert, update, delete on public.octotek_auth_codes to service_role;

-- Synced settings: one row per user, readable and writable only by that user.
create table if not exists public.octotek_user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revision integer not null default 0,
  settings jsonb not null default '{}'::jsonb,
  updated_at_map jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint octotek_user_settings_size check (pg_column_size(settings) < 262144)
);
alter table public.octotek_user_settings enable row level security;
revoke all on public.octotek_user_settings from anon;
grant select, insert, update, delete on public.octotek_user_settings to authenticated;

drop policy if exists "own settings: read" on public.octotek_user_settings;
create policy "own settings: read" on public.octotek_user_settings
  for select using (auth.uid() = user_id);
drop policy if exists "own settings: insert" on public.octotek_user_settings;
create policy "own settings: insert" on public.octotek_user_settings
  for insert with check (auth.uid() = user_id);
drop policy if exists "own settings: update" on public.octotek_user_settings;
create policy "own settings: update" on public.octotek_user_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own settings: delete" on public.octotek_user_settings;
create policy "own settings: delete" on public.octotek_user_settings
  for delete using (auth.uid() = user_id);

-- Saves only when the caller saw the latest revision; otherwise returns the current copy so the
-- app can merge and retry. Runs as the caller, so the policies above still apply.
create or replace function public.octotek_save_settings(
  base_revision integer,
  new_settings jsonb,
  new_updated_at_map jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  current_row public.octotek_user_settings;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select * into current_row from public.octotek_user_settings where user_id = uid for update;

  if not found then
    if base_revision <> 0 then
      return jsonb_build_object('status', 'conflict', 'revision', 0,
        'settings', '{}'::jsonb, 'updated_at_map', '{}'::jsonb);
    end if;
    insert into public.octotek_user_settings (user_id, revision, settings, updated_at_map)
      values (uid, 1, new_settings, new_updated_at_map)
      returning * into current_row;
    return jsonb_build_object('status', 'saved', 'revision', current_row.revision,
      'settings', current_row.settings, 'updated_at_map', current_row.updated_at_map);
  end if;

  if current_row.revision <> base_revision then
    return jsonb_build_object('status', 'conflict', 'revision', current_row.revision,
      'settings', current_row.settings, 'updated_at_map', current_row.updated_at_map);
  end if;

  update public.octotek_user_settings
    set revision = revision + 1,
        settings = new_settings,
        updated_at_map = new_updated_at_map,
        updated_at = now()
    where user_id = uid
    returning * into current_row;
  return jsonb_build_object('status', 'saved', 'revision', current_row.revision,
    'settings', current_row.settings, 'updated_at_map', current_row.updated_at_map);
end;
$$;

revoke all on function public.octotek_save_settings(integer, jsonb, jsonb) from public, anon;
grant execute on function public.octotek_save_settings(integer, jsonb, jsonb) to authenticated;

-- Clears expired sign-in leftovers. Schedule hourly with pg_cron (Database > Cron in Supabase):
--   select cron.schedule('octotek-auth-cleanup', '0 * * * *', 'select public.octotek_auth_cleanup()');
create or replace function public.octotek_auth_cleanup() returns void
language sql
security definer
set search_path = public
as $$
  delete from public.octotek_auth_requests where expires_at < now();
  delete from public.octotek_auth_codes where expires_at < now();
$$;
revoke all on function public.octotek_auth_cleanup() from public, anon, authenticated;
