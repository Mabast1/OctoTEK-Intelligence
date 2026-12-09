-- OctoTEK artifact sharing. Run once in the Supabase SQL editor after 0001.
-- Only the login service (service role) touches this table: row level security is on with no policies.
create table if not exists public.octotek_artifacts (
  slug text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text,
  original_file_name text,
  source_content_type text not null check (source_content_type in ('text/html', 'text/markdown')),
  html text not null,
  byte_size integer not null,
  sealed_edit_token text not null,
  edit_token_hash text not null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (user_id, idempotency_key)
);
create index if not exists octotek_artifacts_user_updated
  on public.octotek_artifacts (user_id, updated_at desc);
alter table public.octotek_artifacts enable row level security;
revoke all on public.octotek_artifacts from anon, authenticated;
grant select, insert, update, delete on public.octotek_artifacts to service_role;
