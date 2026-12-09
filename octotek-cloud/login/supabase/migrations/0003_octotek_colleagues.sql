-- Synced colleagues (bots): one row per colleague, readable and writable only by its owner.
-- Run once in the Supabase SQL editor after 0001 and 0002.
create table if not exists public.octotek_user_colleagues (
  user_id uuid not null references auth.users (id) on delete cascade,
  sync_id text not null check (sync_id ~ '^[a-z0-9-]{8,64}$'),
  -- When the owner last changed it, as the app stamped it (epoch ms). Newest wins.
  updated_at_ms bigint not null,
  deleted boolean not null default false,
  -- The app's hash of `data`, so a computer can tell what changed without downloading it.
  hash text not null default '',
  data jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, sync_id),
  constraint octotek_user_colleagues_size check (pg_column_size(data) < 4194304)
);
alter table public.octotek_user_colleagues enable row level security;
revoke all on public.octotek_user_colleagues from anon;
grant select, insert, update, delete on public.octotek_user_colleagues to authenticated;

drop policy if exists "own colleagues: read" on public.octotek_user_colleagues;
create policy "own colleagues: read" on public.octotek_user_colleagues
  for select using (auth.uid() = user_id);
drop policy if exists "own colleagues: insert" on public.octotek_user_colleagues;
create policy "own colleagues: insert" on public.octotek_user_colleagues
  for insert with check (auth.uid() = user_id);
drop policy if exists "own colleagues: update" on public.octotek_user_colleagues;
create policy "own colleagues: update" on public.octotek_user_colleagues
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own colleagues: delete" on public.octotek_user_colleagues;
create policy "own colleagues: delete" on public.octotek_user_colleagues
  for delete using (auth.uid() = user_id);

-- Saves only a newer change than the stored one; otherwise returns the stored row so the app can
-- take it instead. A delete keeps the row (deleted, no data) so other computers hear about it.
create or replace function public.octotek_save_colleague(
  p_sync_id text,
  p_updated_at_ms bigint,
  p_deleted boolean,
  p_hash text,
  p_data jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  current_row public.octotek_user_colleagues;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select * into current_row from public.octotek_user_colleagues
    where user_id = uid and sync_id = p_sync_id for update;

  if found and current_row.updated_at_ms >= p_updated_at_ms then
    return jsonb_build_object('status', 'stale', 'sync_id', current_row.sync_id,
      'updated_at_ms', current_row.updated_at_ms, 'deleted', current_row.deleted,
      'hash', current_row.hash, 'data', current_row.data);
  end if;

  insert into public.octotek_user_colleagues (user_id, sync_id, updated_at_ms, deleted, hash, data)
    values (uid, p_sync_id, p_updated_at_ms, p_deleted, coalesce(p_hash, ''),
      case when p_deleted then null else p_data end)
    on conflict (user_id, sync_id) do update
      set updated_at_ms = excluded.updated_at_ms,
          deleted = excluded.deleted,
          hash = excluded.hash,
          data = excluded.data,
          updated_at = now()
    returning * into current_row;
  return jsonb_build_object('status', 'saved', 'sync_id', current_row.sync_id,
    'updated_at_ms', current_row.updated_at_ms, 'deleted', current_row.deleted,
    'hash', current_row.hash, 'data', current_row.data);
end;
$$;

revoke all on function public.octotek_save_colleague(text, bigint, boolean, text, jsonb) from public, anon;
grant execute on function public.octotek_save_colleague(text, bigint, boolean, text, jsonb) to authenticated;
