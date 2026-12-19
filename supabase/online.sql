-- Fantasy Chess: online games (run after schema.sql). Safe to run again.
-- Players never write here themselves: every change goes through the "match" function (supabase/functions/match),
-- which checks the rules of chess, so a modified game can't cheat.

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  -- Invite code for playing with a friend (null for quick games)
  code text unique,
  -- Quick game: waiting for any opponent
  quick boolean not null default false,
  white uuid references public.players (id) on delete set null,
  black uuid references public.players (id) on delete set null,
  white_race text,
  black_race text,
  -- The player who created the match (waits for an opponent)
  host uuid references public.players (id) on delete cascade,
  host_race text not null,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished', 'cancelled')),
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  -- Every move so far: [{ "from": "e2", "to": "e4", "san": "e4" }, ...]
  moves jsonb not null default '[]'::jsonb,
  ply int not null default 0,
  -- Last sign of life from each player (to notice a lost connection)
  white_seen timestamptz,
  black_seen timestamptz,
  winner text check (winner in ('white', 'black', 'draw')),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists matches_waiting on public.matches (status, quick) where status = 'waiting';

alter table public.matches enable row level security;
-- A player sees only his own matches (the function sees everything)
drop policy if exists "see own matches" on public.matches;
create policy "see own matches" on public.matches for select
  using (auth.uid() = white or auth.uid() = black or auth.uid() = host);
grant select on public.matches to authenticated;

-- Live updates: the game is told at once when a match changes (opponent's move)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'matches') then
    alter publication supabase_realtime add table public.matches;
  end if;
end $$;

-- The referee (server function) works with the "service_role": it needs full access to matches and results
grant select, insert, update, delete on public.matches to service_role;
grant select, insert on public.games to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.players to service_role;
