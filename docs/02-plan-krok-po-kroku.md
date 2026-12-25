# Plan krok po kroku

Robimy grę **małymi krokami**. Po każdym kroku mamy coś, co działa i co można
zobaczyć. Odhaczamy `[x]`, gdy krok jest skończony.

---

## Etap 0: Przygotowanie (już zaczęte)

- [x] Folder projektu `szachy` na komputerze
- [x] Pierwsza prosta szachownica w przeglądarce (`index.html`)
- [x] Folder `docs` z opisem projektu
- [x] Wybór stacku (patrz [03-technologia.md](03-technologia.md))
- [x] Decyzja: gra w 3D, widok zza planszy
- [x] Instalacja Node.js na komputerze autora
- [x] Założenie projektu React + Vite + React Three Fiber
- [x] Pierwsza plansza 3D z kamerą zza planszy (figury zastępcze z prostych brył)
- [x] Decyzja: kilka ras do wyboru, mogą się powtarzać (patrz [01-wizja-gry.md](01-wizja-gry.md))
- [x] Git: zapisywanie wersji projektu
- [x] Menu startowe: wybór trybu gry i rasy dla każdego gracza

## Etap 1: Szachy, które działają naprawdę

Cel: gra pilnuje zasad, zanim zajmiemy się wyglądem.

- [x] Figury ruszają się tylko zgodnie z zasadami
- [x] Podświetlanie pól, na które można się ruszyć
- [x] Szach, mat, pat, roszada, bicie w przelocie
- [x] Promocja pionka z wyborem figury
- [x] Na zmianę: białe, czarne
- [x] Przycisk „Nowa gra”
- [x] Cofnij ruch, Poddaj się i zapis niedokończonej partii offline („Dokończ partię” w menu) (2026-12-19)
- [x] Autor przetestował i zaakceptował pierwszą wersję 3D („na początek pasuje”)

**Co robisz Ty:** otwierasz stronę i grasz, zgłaszasz, co nie działa.

## Etap 2: Wygląd na telefon

- [x] Plansza dopasowuje się do ekranu telefonu (kamera inaczej w pionie i w poziomie)
- [x] Wygodne dotykanie palcem (2026-12-19: przeciąganie figur, obrót kamery nie „klika”, stuknięcie w figurę zasłaniającą zieloną kropkę trafia w kropkę)
- [x] Możliwość otwarcia gry na telefonie (przez internet, bez sklepu): GitHub Pages, https://gkasprus-bit.github.io/fantasy-chess/

## Etap 3: Grafika fantasy (najprzyjemniejsza część)

- [x] Test: krasnolud-pionek zbudowany w kodzie z prostych brył (`src/components/models/DwarfPawn.tsx`)
- [x] Test: prawdziwy model krasnoluda z Meshy wczytany z pliku GLB (2026-12-15)
- [x] Topór i tarcza jako osobne modele, trzymane w dłoniach (2026-12-15)
- [x] ~~Tarcza w kolorze drużyny~~ niepotrzebne: strony zawsze grają różnymi rasami (2026-12-16)
- [x] Odchudzenie modeli dla telefonu (tekstury 1024 JPEG, skrypt `narzedzia/zmniejsz-modele.py`; razem 11 MB)
- [x] Ustawienie jakości grafiki (wysoka / niska) i ograniczona ostrość obrazu
- [x] ~~Kolor drużyny na postaciach~~ niepotrzebne: różne rasy po obu stronach
- [x] 4 areny (po jednej na rasę): [x] kopalnia (krasnoludy), [x] cmentarz (nieumarli), [x] obóz wojenny (orkowie), [x] zamek (mroczne elfy); [x] obrazy tła z ChatGPT dla obozu i zamku
  - [x] Kopalnia krasnoludów: 3D w kodzie (2026-12-15), patrz [11-arena-kopalnia.md](11-arena-kopalnia.md)
  - [ ] Kopalnia: lepsza panorama 360° (autor: później)
  - [x] Kopalnia: lewitująca skała, mosty z płyt, wejście armii
  - [x] Cmentarz: armie wychodzą z dwóch krypt (zamiast wchodzić z boków)
  - [ ] Cmentarz: ocena autora, ewentualnie namalowane niebo
  - [x] Wszystkie areny w jednym, „rzeźbionym i malowanym” stylu (2026-12-25)
  - [x] Cmentarz i zamek elfów: więcej ozdób i światła (2026-12-25)
  - [x] Szachownice, drogi, wyjścia armii i podłoże na wszystkich arenach (2026-12-25)
- [x] Nowe zasady ras: zakaz tej samej rasy po obu stronach, bez przyciemniania,
      arena rasy, która zaczyna (patrz [01-wizja-gry.md](01-wizja-gry.md))
- [x] Docelowe modele: 6 postaci × liczba ras (4 rasy = 24 modele)
  - Nieumarli (opisy w 13-postacie-nieumarli.md): [x] pionek (bez animacji), [x] wieża, [x] skoczek (bez szkieletu), [x] goniec, [x] hetman, [x] król
  - Orkowie (16-postacie-orkowie.md, przez API): [x] pionek, [x] wieża, [x] skoczek (posąg, dzik bez szkieletu), [x] goniec, [x] hetman, [x] król
  - Mroczne elfy (opisy w 14-postacie-mroczne-elfy.md, wszystko przez API z pełnymi animacjami): [x] pionek (łucznik), [x] wieża, [x] skoczek, [x] goniec, [x] hetman, [x] król
  - Krasnoludy: [x] pionek, [x] król z mieczem dwuręcznym, [x] hetman, [x] goniec (tylko chód), [x] skoczek (baran; tylko chód i bieg), [x] wieża (golem; brak animacji spoczynku i śmierci)
- [x] Broń dla wszystkich 24 postaci, 4 rodzaje obrażeń i jeden styl postaci (2026-12-25, patrz [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md))
- [x] Animacje krasnoluda-pionka: spoczynek, chód, atak, śmierć (patrz [09-animacje.md](09-animacje.md))
- [x] Animacje dla pozostałych starszych postaci (krasnoludy, nieumarli: często tylko chód), przez Meshy API (2026-12-19: pożyczone od elfów i orków, bez kredytów; zostały pionek i skoczek nieumarłych)
- [x] „Reżyseria” ruchów w kodzie: chód, podejście, atak, upadek ofiary, wejście na pole (2026-12-15)
- [x] Zastępcze animacje dla modeli bez animacji (wypad do przodu, przewrócenie się, zniknięcie)
- [x] Skoczek przeskakuje łukiem
- [x] Przełącznik „Animacje: normalne / szybkie / wyłączone”
- [x] Prawdziwe animacje krasnoluda z Meshy: spoczynek, chód, atak, śmierć (brak „trafienia”)
- [x] Usunięte podstawki i okręgi; czarne postacie są przyciemnione
- [x] Iskry, pył i dźwięki przy biciu (2026-12-15), przycisk „Dźwięk: wł./wył.”
- [x] Trafione postacie krwawią (2026-12-25)

## Etap 4: Gra z komputerem

- [x] Przeciwnik komputerowy (2026-12-17): **własny silnik** zamiast Stockfisha (licencja GPL blokowałaby App Store)
- [x] Poziomy trudności: łatwy, średni, trudny
- [x] Gra czarnymi przeciwko komputerowi (2026-12-19: przycisk „Grasz: białymi / czarnymi”)
- [x] Ocena siły poziomów (2026-12-19, testy Claude'a: `19-poziomy-komputera.md`)
- [x] Poziom Ekstremalny: Stockfish na serwerze (2026-12-19)
- [ ] Autor gra na każdym poziomie i mówi, czy pasują (ew. poziom pośredni)

## Konta, profile i ranking

- [x] Ekrany Profil i Ranking, wykres wygranych i przegranych (2026-12-19)
- [x] Schemat bazy danych (`supabase/schema.sql`)
- [x] Projekt w Supabase założony przez autora i podłączony do gry (2026-12-19)
- [x] Rejestracja dla wszystkich: potwierdzanie e-maila wyłączone (2026-12-19)
- [ ] Przed wydaniem: domena + własna skrzynka (SMTP), potwierdzanie e-maila z powrotem, „Nie pamiętam hasła”
- [x] Wyniki partii online zapisywane przez serwer (2026-12-19)

## Etap 5: Dźwięk i szlif

- [x] Dźwięki ruchu i bicia (tworzone w kodzie)
- [x] Dźwięk szacha (2026-12-19: róg bojowy; przy macie róg i gong)
- [x] Muzyka w tle (2026-12-19: osobny motyw menu i każdej areny, przycisk Muzyka)
- [x] Menu główne (obraz władców ras) i wybór rasy (portale)
- [x] Ustawienia w menu (2026-12-19: muzyka, dźwięki z suwakami głośności, animacje, grafika, licznik FPS)

## Etap 6: Prawdziwa aplikacja w sklepie

- [ ] Zamiana strony w aplikację na Androida i iPhone'a
- [ ] Konto deweloperskie Google Play (jednorazowo ok. 25 USD)
- [ ] Konto Apple Developer (ok. 99 USD rocznie, potrzebny komputer Mac, który już masz)
- [ ] Publikacja

## Etap 7: Gra przez internet (zrobione 2026-12-19, szczegóły w 18-gra-online.md)

Propozycja (do potwierdzenia): gotowa usługa **Supabase**, która daje konta graczy,
bazę danych i przesyłanie ruchów na żywo, więc nie trzeba stawiać własnego serwera.

- [x] Konta graczy (logowanie) (2026-12-19, Supabase)
- [x] Zaproszenie znajomego (6-znakowy kod) (2026-12-19)
- [x] Przesyłanie ruchów na żywo (2026-12-19)
- [x] Sprawdzanie ruchów na serwerze (sędzia w funkcji Supabase) (2026-12-19)
- [x] Wznowienie gry po zamknięciu strony („Wróć do gry”), rozłączenie = możliwość odebrania zwycięstwa
- [x] Wyszukiwanie przypadkowego przeciwnika („Szybka gra”) (2026-12-19)
- [x] Zegar szachowy i przegrana na czas (2026-12-19, online)
- [x] Propozycja remisu (2026-12-19)
- [x] Zaproszenie przez link (2026-12-19, przycisk Udostępnij / Kopiuj link)

**Ważne od początku:** kod gry piszemy tak, żeby ruch „przychodził” z jednego miejsca,
niezależnie od tego, czy wykonał go gracz, komputer, czy przeciwnik z internetu.
Dzięki temu gra online da się później łatwo dołożyć.

---

**Następny krok:** Etap 1, czyli prawdziwe zasady szachów.
