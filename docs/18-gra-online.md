# Gra online

## Jak się gra
1. Menu → **Online** (trzeba być zalogowanym: inaczej przycisk „Zaloguj się” prowadzi do profilu).
2. Wybierz swoją rasę.
3. **Szybka gra**: serwer łączy z kimś, kto czeka (najpierw z kimś o innej rasie). Jeśli obaj wybraliście tę samą
   rasę, dołączający dostaje losowo inną i widzi komunikat „Przeciwnik też wybrał rasę…”. Jeśli nikt nie czeka,
   czekasz Ty; gra co 2,5 s sprawdza, czy ktoś inny też nie czeka (dwie osoby klikające jednocześnie się znajdą).
   Rasa na start w poczekalni jest losowa.
   **Gra ze znajomym**: dostajesz 6-znakowy kod; znajomy wybiera inną rasę → wpisuje kod → **Dołącz**.
4. Kolory losuje serwer. Arena = rasa białych (jak zawsze). Przed partią jest zwykłe wejście armii.
5. W grze: „Twój ruch” / „Ruch przeciwnika”, na dole Twoja rasa i pseudonim przeciwnika.
   **Poddaj się** (z pytaniem „na pewno?”). **Menu** w trakcie partii = porażka przez opuszczenie gry (z ostrzeżeniem).
6. Jeśli przeciwnik nie daje znaku życia: po 20 s napis „Przeciwnik nie odpowiada…”, po 60 s przycisk
   **Odbierz zwycięstwo** (wygrana przez rozłączenie).
7. Koniec: okno „Zwycięstwo! / Porażka / Remis” z powodem i przyciski Menu / Zagraj jeszcze raz.
   Wynik od razu trafia do profilu i rankingu.
8. Po zamknięciu strony w trakcie partii: Online → **Wróć do gry** (pozycja wczytuje się z serwera).

## Jak to działa (dla Claude'a)
- Tabela `matches` (`supabase/online.sql`): host, kolory, rasy, status (waiting/active/finished/cancelled),
  pozycja (FEN), lista ruchów, licznik ruchów `ply`, ostatni znak życia każdego gracza, wynik i powód.
  Gracze widzą tylko swoje partie i **niczego nie zapisują sami**.
- **Sędzia**: funkcja na serwerze `supabase/functions/match/index.ts` (Supabase Edge Function, Deno, chess.js 1.4.0).
  Akcje: `quick`, `create`, `join`, `cancel`, `move` (sprawdza turę, legalność i `ply`), `resign`, `leave`,
  `heartbeat` (co 15 s), `claim` (po 60 s ciszy przeciwnika). Koniec partii (mat, pat, powtórzenie, 50 ruchów,
  za mało materiału, poddanie, opuszczenie, rozłączenie) zapisuje **jeden** wiersz w `games`.
- Na żywo: Supabase Realtime (zmiany w `matches` przychodzą od razu). Gra animuje ruchy przeciwnika po kolei;
  jeśli pozycja się rozjedzie, wczytuje pozycję z serwera bez animacji (`loadMoves`).
- Kod gry: `src/online/match.ts` (połączenie, `useOnlineMatch`), `src/components/online/OnlineLobby.tsx`,
  `OnlineHud.tsx`; w `App.tsx` tryb `online`.
- Wgrywanie zmian na serwer:
  - baza: `npx -y supabase@latest db query --remote=tkvooauipbicjnhnijvc --yes -f supabase/online.sql`
  - sędzia: `npx -y supabase@latest functions deploy match --remote=tkvooauipbicjnhnijvc --use-api --no-verify-jwt --yes`
- Uwaga: w projekcie wyłączone jest automatyczne nadawanie uprawnień do nowych tabel, więc każda nowa tabela
  potrzebuje jawnych `grant` (także dla `service_role`, z którego korzysta sędzia).

## Sprawdzone (2026-12-19, dwa testowe konta, potem usunięte)
- Szybka gra krasnoludy kontra orkowie: mat w 4 ruchach, obaj gracze dostali właściwy wynik.
- Gra na kod nieumarli kontra mroczne elfy: poddanie, właściwy wynik.
- Profil i ranking od razu pokazały wyniki (1 wygrana, 1 przegrana, wykres).
- Poprawka po teście autora z kolegą (obaj mieli domyślnych Krasnoludów i szybka gra ich nie łączyła):
  ta sama rasa już nie blokuje, akcja `poll` (późniejszy dołącza do wcześniejszego), losowa rasa na start.
  Test: dwóch graczy z Krasnoludami klika jednocześnie → oboje w grze po 2–6 s, jeden dostaje inną rasę z komunikatem.
- **Nie testowane jeszcze na żywo:** odbieranie zwycięstwa po rozłączeniu i opuszczenie gry przez Menu
  (ta sama ścieżka zapisu wyniku co poddanie).

## Do zrobienia później
- Zegar szachowy (np. 10 minut na gracza) i przegrana na czas: teraz można grać bez limitu.
- Propozycja remisu.
- Wygląd poczekalni i okien (autor: na koniec projektu).
