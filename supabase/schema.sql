-- Fantasy Chess: database for accounts, profiles and the ranking (Supabase / PostgreSQL).
-- How to use: Supabase → SQL Editor → New query → paste this whole file → Run. Safe to run once.

-- Public part of a profile: everyone may see the nickname (shown in the ranking).
create table if not exists public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 3 and 20),
  created_at timestamptz not null default now()
);

-- Private part: first and last name, visible only to the owner.
create table if not exists public.player_private (
  id uuid primary key references public.players (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  last_name text not null check (char_length(last_name) between 1 and 60)
);

-- Finished online games. Only the game server will add rows (players can't write results themselves,
-- so nobody can give himself fake wins). Until online play exists, this table stays empty.
create table if not exists public.games (
  id bigint generated always as identity primary key,
  white uuid references public.players (id) on delete set null,
  black uuid references public.players (id) on delete set null,
  winner text not null check (winner in ('white', 'black', 'draw')),
  reason text not null check (reason in (
    'checkmate', 'resignation', 'timeout', 'disconnection', 'abandonment',
    'stalemate', 'agreement', 'repetition', 'insufficient_material', 'fifty_moves')),
  white_race text,
  black_race text,
  finished_at timestamptz not null default now()
);
create index if not exists games_white on public.games (white);
create index if not exists games_black on public.games (black);

-- Who may read and write what ("row level security")
alter table public.players enable row level security;
alter table public.player_private enable row level security;
alter table public.games enable row level security;

drop policy if exists "nicknames are public" on public.players;
create policy "nicknames are public" on public.players for select using (true);
drop policy if exists "change own nickname" on public.players;
create policy "change own nickname" on public.players for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "see own names" on public.player_private;
create policy "see own names" on public.player_private for select using (auth.uid() = id);
drop policy if exists "change own names" on public.player_private;
create policy "change own names" on public.player_private for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "results are public" on public.games;
create policy "results are public" on public.games for select using (true);

-- A new account gets its profile straight away, from the data given when signing up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.players (id, nickname) values (new.id, new.raw_user_meta_data ->> 'nickname');
  insert into public.player_private (id, first_name, last_name)
    values (new.id, new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data ->> 'last_name');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Statistics of every player, counted from the games. (The ranking view is dropped first: it lists these columns.)
drop view if exists public.player_ranking;
create or replace view public.player_stats with (security_invoker = true) as
select
  p.id,
  p.nickname,
  count(g.id) filter (where (g.white = p.id and g.winner = 'white') or (g.black = p.id and g.winner = 'black')) as wins,
  count(g.id) filter (where ((g.white = p.id and g.winner = 'white') or (g.black = p.id and g.winner = 'black')) and g.reason = 'checkmate') as wins_checkmate,
  count(g.id) filter (where ((g.white = p.id and g.winner = 'white') or (g.black = p.id and g.winner = 'black')) and g.reason = 'resignation') as wins_resignation,
  count(g.id) filter (where (g.white = p.id and g.winner = 'black') or (g.black = p.id and g.winner = 'white')) as losses,
  count(g.id) filter (where g.winner = 'draw') as draws,
  count(g.id) filter (where ((g.white = p.id and g.winner = 'black') or (g.black = p.id and g.winner = 'white')) and g.reason = 'disconnection') as left_disconnection,
  count(g.id) filter (where ((g.white = p.id and g.winner = 'black') or (g.black = p.id and g.winner = 'white')) and g.reason = 'abandonment') as left_abandonment,
  count(g.id) filter (where ((g.white = p.id and g.winner = 'white') or (g.black = p.id and g.winner = 'black')) and g.reason = 'timeout') as wins_timeout
from public.players p
left join public.games g on g.white = p.id or g.black = p.id
group by p.id, p.nickname;

-- The ranking: more wins = higher; with equal wins, fewer losses first.
create view public.player_ranking with (security_invoker = true) as
select s.*, rank() over (order by s.wins desc, s.losses asc) as place
from public.player_stats s;

-- Access for the game (the website / app). Written out on purpose, so it works even when the project
-- does not grant access to new tables automatically. The rules above still decide which rows.
grant usage on schema public to anon, authenticated;
grant select on public.players, public.games to anon, authenticated;
grant update (nickname) on public.players to authenticated;
grant select on public.player_private to authenticated;
grant update (first_name, last_name) on public.player_private to authenticated;
grant select on public.player_stats, public.player_ranking to anon, authenticated;
-- The server side (service_role) writes results of online games
grant select, insert on public.games to service_role;
grant usage, select on all sequences in schema public to service_role;
