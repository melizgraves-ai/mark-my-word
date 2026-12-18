-- Mark My Word — Supabase schema
-- Paste this entire file into your Supabase SQL Editor (Project → SQL Editor → New query → Run)
-- It is idempotent: safe to re-run if you make changes.

-- ─────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────
create table if not exists reading_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  book text not null,
  chapter integer not null,
  verse_start integer,
  verse_end integer,
  note text,
  read_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  ref text,
  body text not null,
  mood text,
  tags text[],
  entry_date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists thoughts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  body text not null,
  reference text,
  created_at timestamptz not null default now()
);

create table if not exists prayers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  category text,
  status text default 'Active',
  answered_note text,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null,
  title text not null,
  description text,
  topic text,
  habit text,
  status text default 'active',
  start_date date,
  end_date date,
  accountability text default 'med',
  data jsonb,
  created_at timestamptz not null default now()
);

create table if not exists verse_notes (
  user_id uuid references auth.users(id) on delete cascade not null,
  verse_key text not null,
  note text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, verse_key)
);

create table if not exists book_status (
  user_id uuid references auth.users(id) on delete cascade not null,
  book text not null,
  status text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, book)
);

create table if not exists user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────────────────
-- Row Level Security (RLS) — users only see their own rows
-- ─────────────────────────────────────────
alter table reading_log enable row level security;
alter table journal enable row level security;
alter table thoughts enable row level security;
alter table prayers enable row level security;
alter table plans enable row level security;
alter table verse_notes enable row level security;
alter table book_status enable row level security;
alter table user_settings enable row level security;

-- Drop existing policies so this is safe to re-run
drop policy if exists "own reading_log" on reading_log;
drop policy if exists "own journal" on journal;
drop policy if exists "own thoughts" on thoughts;
drop policy if exists "own prayers" on prayers;
drop policy if exists "own plans" on plans;
drop policy if exists "own verse_notes" on verse_notes;
drop policy if exists "own book_status" on book_status;
drop policy if exists "own user_settings" on user_settings;

create policy "own reading_log"  on reading_log  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own journal"      on journal      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own thoughts"     on thoughts     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own prayers"      on prayers      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own plans"        on plans        for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own verse_notes"  on verse_notes  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own book_status"  on book_status  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own user_settings" on user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─────────────────────────────────────────
-- Indexes for common queries
-- ─────────────────────────────────────────
create index if not exists reading_log_user_date on reading_log(user_id, read_at desc);
create index if not exists journal_user_date on journal(user_id, entry_date desc);
create index if not exists thoughts_user_date on thoughts(user_id, created_at desc);
create index if not exists prayers_user_status on prayers(user_id, status);
create index if not exists plans_user_status on plans(user_id, status);
