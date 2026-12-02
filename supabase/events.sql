-- Usage counts for the stats dashboard. Run each of the three statements ON ITS OWN in Supabase > SQL Editor.

-- 1
create table if not exists public.events (
  id         bigint generated always as identity primary key,
  type       text not null,
  label      text not null default '',
  device     text,
  country    text,
  created_at timestamptz not null default now()
);

-- 2
create index if not exists events_type_idx on public.events (type, created_at);

-- 3  lock it: row level security on, no policies (only the Vercel functions can touch it)
alter table public.events enable row level security;
