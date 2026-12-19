-- Fantasy Chess: draw offers in online games (run after clock.sql). Safe to run again.
-- Who is offering a draw right now ('white' / 'black'; empty = nobody). A move cancels the offer.
alter table public.matches add column if not exists draw_offer text check (draw_offer in ('white', 'black'));
-- At which move the last offer was made: one offer per move, so nobody can keep asking
alter table public.matches add column if not exists draw_offer_ply int;
-- Who made that last offer (the one-offer-per-move rule is for him only, not for the opponent)
alter table public.matches add column if not exists draw_offer_by text check (draw_offer_by in ('white', 'black'));
