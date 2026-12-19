# Konta, profile i ranking (serwer Supabase)

## Ustalenia autora (2026-12-19)
- Dane trzymamy na serwerze **Supabase** (darmowy plan): konta, profile, ranking. Przyda się też do gry online.
- Do rankingu i statystyk liczą się **tylko partie online** (gra online jeszcze nie istnieje, więc na razie wszędzie są zera).
- W rankingu widać **pseudonim**. Imię i nazwisko są prywatne: widzi je tylko właściciel na swoim profilu.

## Co jest w grze
- Menu główne: przyciski **Profil** i **Ranking**.
- **Profil**: logowanie e-mailem i hasłem albo zakładanie konta (pseudonim, imię, nazwisko, e-mail, hasło).
  Po zalogowaniu: pseudonim, imię i nazwisko, miejsce w rankingu, wygrane (w tym przez szach-mat i przez poddanie),
  przegrane, remisy, opuszczone partie (rozłączenie, porzucenie) i **wykres wygranych i przegranych w czasie**
  (z podglądem po najechaniu i z tabelą zamiast wykresu). Można zmienić dane i się wylogować.
- **Ranking**: wszyscy gracze, kolejność: więcej wygranych wyżej, przy równych mniej przegranych. Twój wiersz podświetlony.

## Jak to jest zbudowane
- Baza danych: `supabase/schema.sql` (wklejany raz w Supabase → SQL Editor → Run).
  - `players`: pseudonimy (widoczne dla wszystkich), `player_private`: imię i nazwisko (tylko właściciel),
  - `games`: wyniki partii online, z powodem (`checkmate`, `resignation`, `disconnection`, `abandonment`, ...).
    **Gracze nie mogą sami wpisywać wyników** (żeby nikt nie dopisał sobie zwycięstw): wpisze je przyszły serwer gry online.
  - widoki `player_stats` (liczenie statystyk) i `player_ranking` (miejsce w rankingu).
  - nowe konto od razu dostaje profil (wyzwalacz `handle_new_user`).
- Kod gry: `src/online/supabase.ts` (połączenie), `src/components/online/` (ekrany i wykres).
- Adres serwera i klucz publiczny: w `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) i jako
  „zmienne repozytorium” na GitHubie (dla strony na GitHub Pages). Klucz publiczny może być jawny: chronią
  zasady w bazie. **Klucza „secret” / „service_role” nigdy nie wklejamy do gry ani na czat.**

## Jak podłączyć serwer (jednorazowo)
1. Konto na https://supabase.com → „New project” (nazwa np. `fantasy-chess`, region Europe, hasło do bazy zapisz u siebie).
2. SQL Editor → New query → wklej `supabase/schema.sql` → Run.
3. Project Settings → API (albo „Connect”): skopiuj **Project URL** i klucz **publishable / anon**.
4. Authentication → URL Configuration: Site URL = `https://gkasprus-bit.github.io/fantasy-chess/`,
   w Redirect URLs dodaj też `http://localhost:5173/` (linki potwierdzające z e-maili).
5. Claude wpisuje adres i klucz do `.env.local` i do zmiennych repozytorium na GitHubie.

## Stan podłączenia (2026-12-19)
- Projekt Supabase: „gkasprus-bit's Project”, adres `https://tkvooauipbicjnhnijvc.supabase.co`.
- Claude zrobił przez narzędzie Supabase (CLI, logowanie autora w terminalu: `npx -y supabase@latest login`):
  wgrał `schema.sql`, ustawił Site URL i Redirect URLs, wpisał adres i klucz publiczny do `.env.local`
  i do zmiennych repozytorium na GitHubie. Gra i strona łączą się z serwerem (sprawdzone).
- Zmiany bazy przez CLI: `npx -y supabase@latest db query --remote=tkvooauipbicjnhnijvc --yes -f supabase/schema.sql`.
- **Do decyzji autora:** potwierdzanie e-maila jest włączone, a darmowa wysyłka Supabase wysyła e-maile tylko
  do członków zespołu projektu. Inni gracze nie dostaną linku i nie dokończą rejestracji. Wyjście: wyłączyć
  potwierdzanie (Authentication → Sign In / Providers → Email → „Confirm email”) albo podłączyć własną skrzynkę (SMTP).

## Do zrobienia później
- Wpisywanie wyników przez serwer gry online (razem z trybem Online).
- Logowanie przez Google / Apple (wygodniejsze na telefonie).
- Własna skrzynka do wysyłania e-maili (darmowa wysyłka Supabase ma mały limit wiadomości na godzinę).
- Polityka prywatności (RODO) przed wydaniem: jakie dane zbieramy, usuwanie konta.
