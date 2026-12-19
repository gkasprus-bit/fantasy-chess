-- Fantasy Chess: the chess clock for online games (run after online.sql). Safe to run again.
-- Each player has a time budget (e.g. 10 minutes). The referee subtracts the thinking time after every move;
-- a player whose time runs out loses ("timeout").
alter table public.matches add column if not exists time_ms int not null default 600000;
alter table public.matches add column if not exists white_ms int;
alter table public.matches add column if not exists black_ms int;
-- When the player to move started thinking (the clock of that side runs from here)
alter table public.matches add column if not exists turn_started timestamptz;

-- Wins on time in the statistics (the ranking view is rebuilt because it lists the statistics' columns)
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
create view public.player_ranking with (security_invoker = true) as
select s.*, rank() over (order by s.wins desc, s.losses asc) as place
from public.player_stats s;
grant select on public.player_stats, public.player_ranking to anon, authenticated;
