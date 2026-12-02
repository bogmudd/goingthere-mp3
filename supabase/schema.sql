-- Leaderboard for the Going There game.
-- Paste this into Supabase > SQL Editor and press Run.

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  initials    text        not null check (initials ~ '^[A-Z0-9]{3}$'),
  score       integer     not null check (score between 1 and 9999),
  created_at  timestamptz not null default now()
);

create index if not exists scores_top_idx on public.scores (score desc, created_at asc);

-- Lock the table: row level security on, and no policies.
-- Nobody can read or write it with the public key; only the Vercel function
-- (which uses the secret key) can.
alter table public.scores enable row level security;
