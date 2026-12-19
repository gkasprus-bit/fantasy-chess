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

## Zegar szachowy (od 2026-12-19)
- Każdy gracz ma pulę czasu: **szybka gra 10 min**, gra ze znajomym **5, 10 albo 15 min** (wybiera zakładający).
  Bez dodawania czasu za ruch.
- Na górze ekranu dwa zegary: „Ty” i pseudonim przeciwnika. Ten, który leci, świeci; poniżej 30 s robi się czerwony,
  w ostatnich 10 s pokazuje dziesiąte części sekundy.
- **Pierwszy ruch** każdej strony nie zabiera czasu z zegara (armie dopiero wchodzą na planszę), ale musi paść
  w ciągu **90 s (białe)** / **60 s (czarne)**. Inaczej to przegrana na czas.
- Gdy zegar dojdzie do zera, gra prosi sędziego o zakończenie; sędzia liczy czas **swoim** zegarem.
  Wygrywa przeciwnik, chyba że ma za mało figur do mata (sam król, król z gońcem albo skoczkiem): wtedy remis.
- Czas przesłania ruchu przez internet (ok. 0,3–0,4 s) liczy się do czasu ruszającego się gracza.
- W profilu wygrane mają teraz też „na czas”.

## Propozycja remisu (od 2026-12-19)
- W trakcie partii przycisk **„Zaproponuj remis”** pod zegarami. Przeciwnik widzi „Przeciwnik proponuje remis”
  z przyciskami **Przyjmij / Odrzuć**. Po odrzuceniu proponujący widzi „Przeciwnik odrzucił remis”.
- Propozycja znika po wykonaniu ruchu. Każdy gracz może zaproponować remis **raz na ruch** (żeby nie męczyć przeciwnika).
- Jeśli obaj zaproponują remis, to znaczy, że się zgadzają: remis od razu. Powód w wyniku: „zgoda obu graczy”.

## Zaproszenie przez link (od 2026-12-19)
- „Gra ze znajomym” pokazuje teraz **link** (np. `…/fantasy-chess/?gra=ABC123`) z przyciskami **Udostępnij**
  (na telefonie otwiera listę aplikacji: Messenger, WhatsApp, SMS…) i **Kopiuj link**. Kod nadal jest pod spodem.
- Znajomy klika link → gra otwiera się od razu w poczekalni z zaproszeniem → wybiera rasę → **„Dołącz do znajomego”**.
  Niezalogowany najpierw się loguje, a „Wstecz” wraca do zaproszenia.
- Ta sama rasa już nie blokuje dołączenia na kod: dołączający dostaje losowo inną rasę i komunikat.

## Jak to działa (dla Claude'a)
- Tabela `matches` (`supabase/online.sql`): host, kolory, rasy, status (waiting/active/finished/cancelled),
  pozycja (FEN), lista ruchów, licznik ruchów `ply`, ostatni znak życia każdego gracza, wynik i powód.
  Gracze widzą tylko swoje partie i **niczego nie zapisują sami**.
- **Sędzia**: funkcja na serwerze `supabase/functions/match/index.ts` (Supabase Edge Function, Deno, chess.js 1.4.0).
  Akcje: `quick`, `create`, `join`, `cancel`, `move` (sprawdza turę, legalność i `ply`), `resign`, `leave`,
  `heartbeat` (co 15 s), `claim` (po 60 s ciszy przeciwnika), `flag` (koniec czasu; sędzia sprawdza sam),
  `poll`, `offer_draw` / `accept_draw` / `decline_draw` (kolumny `draw_offer`, `draw_offer_ply`, `draw_offer_by`
  w `supabase/draw.sql`; ruch czyści propozycję). Zegar: kolumny `time_ms`, `white_ms`, `black_ms`, `turn_started` (`supabase/clock.sql`); każda odpowiedź
  sędziego ma pole `now`, z którego gra liczy różnicę zegarów urządzenia i serwera. Koniec partii (mat, pat, powtórzenie, 50 ruchów,
  za mało materiału, poddanie, opuszczenie, rozłączenie) zapisuje **jeden** wiersz w `games`.
- Na żywo: Supabase Realtime (zmiany w `matches` przychodzą od razu). Gra animuje ruchy przeciwnika po kolei;
  jeśli pozycja się rozjedzie, wczytuje pozycję z serwera bez animacji (`loadMoves`).
- Kod gry: `src/online/match.ts` (połączenie, `useOnlineMatch`), `src/components/online/OnlineLobby.tsx`,
  `OnlineHud.tsx`; w `App.tsx` tryb `online`.
- Wgrywanie zmian na serwer:
  - baza: `npx -y supabase@latest db query --remote=tkvooauipbicjnhnijvc --yes -f supabase/online.sql`
    (potem `supabase/clock.sql` i `supabase/draw.sql`)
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
- Zegar (bezpośrednio na serwerze): pierwsze ruchy bez odliczania, 3 s myślenia → 4:56,6, za wczesne „czas minął”
  odrzucone, brak pierwszego ruchu przez 91 s → przegrana na czas, wygrana „na czas” w statystykach.
  Zrzut ekranu: zegary widoczne nad planszą, grający czarnymi ma kamerę od swojej strony.
- Remis (serwer): podwójna propozycja odrzucona, odrzucenie, drugi raz w tym samym ruchu zablokowany, ruch czyści
  propozycję, przyjęcie i wzajemna propozycja = remis „zgoda obu graczy”, remisy w statystykach.
- Link (przeglądarka, telefon): skopiowany link otwiera poczekalnię z zaproszeniem, logowanie wraca do niej,
  dołączenie z tą samą rasą działa (zmiana rasy z komunikatem), propozycja → odrzucenie → propozycja drugiej strony
  → przyjęcie: obaj widzą „Remis, zgoda obu graczy”.
- **Nie testowane jeszcze na żywo:** odbieranie zwycięstwa po rozłączeniu i opuszczenie gry przez Menu
  (ta sama ścieżka zapisu wyniku co poddanie).

## Do zrobienia później
- Wygląd poczekalni i okien (autor: na koniec projektu).
