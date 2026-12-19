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
- **Potwierdzanie e-maila wyłączone** (decyzja autora, 2026-12-19): darmowa wysyłka Supabase dostarcza e-maile tylko
  członkom zespołu projektu, więc inni gracze nie mogliby dokończyć rejestracji. Konto działa od razu po założeniu,
  logowanie e-mailem i hasłem z każdego urządzenia. Minusy: nikt nie sprawdza, czy e-mail jest prawdziwy, i nie ma
  odzyskiwania hasła (w razie potrzeby autor pomaga ręcznie w panelu Supabase).
- Test na prawdziwym serwerze (konto testowe założone i usunięte): rejestracja, profil i ranking działają;
  obcy nie widzą imion i nazwisk, nie mogą dopisać wyników; pseudonimy są publiczne.

## Własna skrzynka do wysyłki (SMTP): na później, przed wydaniem
Autor odłożył to na później. Opcje z darmowym planem (limity orientacyjne, sprawdzić przy podłączaniu):
- **Brevo**: ok. 300 dziennie, nie wymaga własnej domeny (wystarczy potwierdzić adres nadawcy).
- **Resend**: ok. 3000 miesięcznie, wymaga własnej domeny (bez niej wyśle tylko do autora).
- **Mailjet**: ok. 6000 miesięcznie, najlepiej z domeną.
- Gmail: odradzany (prywatny adres autora, ryzyko blokady konta).
Plan: kupić domenę (np. `fantasychess.pl`, kilkadziesiąt zł rocznie, przyda się też na stronę i politykę prywatności),
podłączyć Resend albo Brevo, włączyć z powrotem potwierdzanie e-maila i dodać „Nie pamiętam hasła”.

## Do zrobienia później
- Wpisywanie wyników przez serwer gry online (razem z trybem Online).
- Logowanie przez Google / Apple (wygodniejsze na telefonie).
- Własna skrzynka do wysyłania e-maili (darmowa wysyłka Supabase ma mały limit wiadomości na godzinę).
- Polityka prywatności (RODO) przed wydaniem: jakie dane zbieramy, usuwanie konta.
