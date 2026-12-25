# Dziennik projektu

Krótki zapis każdej sesji: co zrobiliśmy i co dalej. Najnowsze wpisy na górze.

---

## 2026-12-25: broń dla każdej postaci, atak dopasowany do obrażeń, jeden styl

- Autor: każdy typ postaci ma mieć swoją broń, atak ma pasować do obrażeń, a postacie mają wyglądać na narysowane
  w jednym stylu. Zrobione w kodzie, bez kredytów. Pełny opis: [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md).
- **Broń:** 24 zestawy, wszystkie „wyrzeźbione” w tym samym stylu co areny. Zastąpiły też starą broń z Meshy.
- **Obrażenia:** cięcie, zmiażdżenie, przebicie i magia. Każde ma inny błysk, ranę, krew, dźwięk i odrzut ofiary.
  Im ważniejsza figura, tym mocniejszy cios. Broń trafia dokładnie w chwili, gdy pojawia się rana.
- **Gońcy** rzucają zaklęcia z daleka (pocisk w kolorze rasy). Dzik orków i pionek nieumarłych skaczą na wroga.
- **Styl:** wspólna jasność, kolory i światło dla wszystkich modeli; elfy i nieumarli mają większe głowy i dłonie.
- Sprawdzone na komputerze: 24 postacie w spoczynku, ataku i upadku, bicia każdego rodzaju, animacje szybkie i wyłączone,
  wejście armii, okno wielkości telefonu. Płynność jak przed zmianami, bez szarpnięcia przy pierwszym ciosie.
  **Na prawdziwym telefonie nie mierzone, a dźwięków Claude nie może usłyszeć, więc musi je ocenić autor.**

## 2026-12-25: szachownice, drogi, wyjścia armii i podłoże

- Autor: dopracować ścieżki, miejsca, z których wychodzą armie, szachownicę i całe otoczenie. Zrobione w kodzie.
- **Szachownice** (`src/components/arena/tiles.ts`, `Board.tsx`): każda arena ma własną, malowaną: deski z gwoździami
  (orkowie), popękane płyty nagrobne z mchem (nieumarli), kamień ze złotymi ćwiekami (krasnoludy), marmur ze srebrną
  linią (elfy). Pola mają zaokrąglone brzegi. W rogach pól są **litery i cyfry**, czytelne z obu stron.
  Podświetlenie barwi pole, ale zostawia widoczne pęknięcia i słoje. Mocniejsze kolory podświetleń i kropek ruchu.
- **Drogi** (`Roads.tsx`): orkowie z bali z pochodniami, cmentarz z płyt i krzywych krawężników z czaszkami, elfy ze
  srebrnymi krawężnikami i kryształami przy dywanach.
- **Wyjścia:** orkowie z ognistego przejścia w bramie, nieumarli z zielonej mgły za uchylonymi drzwiami krypty, wokół
  portali elfów krążą odłamki kryształów (`DoorGlow` w `painted.tsx`).
- **Kopalnia** (`MineGate.tsx`): zamiast skał w powietrzu jest kamienny most i **brama krasnoludów** z blaskiem kuźni.
  Armia wychodzi z bramy po kolei (ustawienia: `MINE_GATE` w `choreography.ts`).
- **Podłoże** obozu i cmentarza malowane w kodzie (`ground.ts`) zamiast zdjęcia ziemi. Obóz orków i kopalnia jaśniejsze.
  Skrzynie orków nie stoją już na drodze.
- Sprawdzone na komputerze: wejście armii na 4 arenach, ruchy i bicie w oknie wielkości telefonu, podświetlenia, szach-mat.
  Płynność taka sama jak przed zmianami (porównane obok siebie). **Na prawdziwym telefonie nie mierzone.**

## 2026-12-25: trafione postacie krwawią

- Autor: postacie mają krwawić, gdy dostają obrażenia. Zrobione w kodzie (bez Meshy, bez kredytów), dla wszystkich figur:
  - krople tryskają z rany w stronę, w którą poszedł cios, potem jeszcze trzy słabsze razy, gdy postać pada;
  - na ciele pojawiają się krwawe ślady (`src/components/models/wounds.ts`);
  - na planszy zostają plamy i kałuża, znikają po ok. 5 sekundach (`src/components/Blood.tsx`);
  - cichy, mokry dźwięk przy trafieniu.
- **Kolory** (`blood` w `src/game/races.ts`, wyjątki w `models.ts`): krasnoludy, orkowie i elfy ciemnoczerwona, nieumarli
  zielona maź, golem krasnoludów roztopiona skała, obsydianowy strażnik elfów fioletowa magia.
- Ofiara leży 0,25 s dłużej, a atakujący czeka obok, zanim wejdzie na pole. Iskier jest mniej, żeby nie zasłaniały krwi.
- Przy animacjach wyłączonych krew też jest (krótki rozbryzg i plama).
- Sprawdzone na komputerze: bicie w walce wręcz i z łuku, golemy, animacje wyłączone, okno wielkości telefonu; podczas
  bicia ponad 110 FPS. **Na prawdziwym telefonie nie mierzone.**
- **Do pamiętania przy wydaniu:** krew podnosi kategorię wiekową w sklepach (ankieta wiekowa). Można dodać wyłącznik krwi.

## 2026-12-25: więcej ozdób i światła u nieumarłych i mrocznych elfów

- Autor: te dwie areny wydawały się puste i ciemne. Wszystko nowe zrobione w kodzie (bez Meshy, bez kredytów).
- **Cmentarz** (`GraveyardProps.tsx`): dwa kamienne posągi kostuch z kosami, studnia dusz z zielonym ogniem, wiszące
  latarnie, otwarte trumny, wielkie żebra, stosy kości ze świecami, ruiny łuków, świecące grzyby, kępy trawy, mgła.
  Jaśniejsza ziemia i mocniejszy księżyc.
- **Zamek elfów** (`ElfProps.tsx`): nowa posadzka z fioletowych płyt ze srebrem (stara była prawie czarna), dwa posągi
  strażników z mieczami, fontanna ze świecącą wodą, drzewa z fioletowymi liśćmi, srebrne lampy, kryształy, rabaty ze
  świecącymi kwiatami, sztandary z półksiężycem. Dużo mocniejsze światło.
- **Plamy światła** pod lampami to namalowane krążki (`GlowPools` w `painted.tsx`), a nie prawdziwe lampy. Prawdziwe
  lampy mocno obciążają telefon, więc nowych nie dodawać bez potrzeby.
- Sprawdzone na komputerze: wejście armii na obu arenach, ruchy i bicie na wszystkich czterech w oknie wielkości
  telefonu, płynność ponad 100 FPS. **Na prawdziwym telefonie nie mierzone.**

## 2026-12-25: wszystkie areny w stylu nowych namiotów

- Autor: „wyszło zajebiście, teraz dostosuj każdy model tak jak ten”. Przebudowane wszystkie rzeczy zrobione w kodzie
  na czterech arenach (bez Meshy, bez kredytów). Figury (modele z Meshy) się nie zmieniły.
- **Obóz orków:** palisada z grubych pali z linami i czaszkami, bramy-wieże z ogniem i rogatą czaszką, rzeźbione totemy,
  wiszące sztandary ze znakiem klanu, ogniska, skrzynie, beczki, stojaki z bronią, podest z bali z kłami.
- **Cmentarz:** cztery rodzaje grobów, powykręcane drzewa z latarniami, krypty z bloków z dachem z łupku i zielonym ogniem,
  płot ze słupami, ołtarz ze schodami i świecami, ścieżki z płyt.
- **Kopalnia:** obramowanie ze złotymi wstawkami, kute kotwice łańcuchów, latarnie przy mostach, kryształy.
- **Zamek elfów:** kolumny z kolcami i kryształem, portale z cierniami i klejnotami, balustrada z półksiężycami,
  misy z fioletowym ogniem, dywany.
- **Wspólne narzędzia:** `src/components/arena/sculpt.ts` (bryły: bale, bloki, rogi, czaszki, kamienie, kryształy) i
  `painted.tsx` (malowana tekstura, rysunkowy ogień, wiele kopii naraz). Nowe rzeczy na arenach budować tymi narzędziami.
- Sprawdzone: wejście armii na każdej arenie, ruchy i bicie w oknie wielkości telefonu, płynność na komputerze 56–60 FPS.
  Najcięższa jest arena orków. **Na prawdziwym telefonie nie mierzone.**
- Program `gh` (wysyłanie na GitHuba) przeniesiony na stałe do `~/.local/bin/gh`.

## 2026-12-25: nowe namioty orków

- Autor: namioty „za bardzo kwadratowe”, mają być bardziej w stylu dużych gier fantasy. Zrobione od nowa w kodzie
  (`src/components/arena/OrcTent.tsx`), na wzór namiotów namalowanych na panoramie obozu: okrągłe, czerwone płótno,
  dach wygięty do góry w szpic, postrzępiony brzeg, wielkie kły przy wejściu, czaszka, rogi na szczycie, liny z kołkami,
  kamienie, blask ognia w środku. Tekstura „malowana” w kodzie: pociągnięcia pędzla, grube szwy, łaty, znak klanu.
- Namioty nie wchodzą już na sztandary, totemy i ogniska. 3 rysowania na wszystkie 12 namiotów, na komputerze 60 FPS
  (na telefonie nie mierzone).
- **Muzyka:** autor robi utwory w ACE Music i podeśle wszystkie linki naraz. Utwór do menu jest już pobrany
  (`modele-zrodlowe/muzyka/menu.mp3`, tylko na komputerze autora). Do gry w sklepie nadają się darmowe utwory
  tylko z modelu **ACE-Step v1.5** (regulamin, punkt 4.2). Autor ma sprawdzić, którym modelem powstał utwór do menu.

## 2026-12-19 (noc): wygoda gry

- **Wygodne dotykanie palcem** (punkt z etapu 2):
  - figurę można **przeciągnąć** palcem na pole (pole pod palcem świeci). Zwykłe stuknięcia działają jak dawniej;
  - obrót kamery palcem, który kończy się na figurze, **nie liczy się już jako kliknięcie** (wcześniej potrafił zaznaczyć figurę);
  - gdy figura jest zaznaczona, stuknięcie w wysoką postać, która zasłania zieloną kropkę za sobą, wykonuje ruch na tę kropkę.
- **Cofnij** (lewy dolny róg, offline): z komputerem cofa Twój ruch i odpowiedź komputera, na jednym telefonie ostatni ruch.
- **Poddaj się** offline: okno „Koniec partii” z przyciskami Menu i Nowa gra.
- **Zapis partii offline**: po każdym ruchu partia zapisuje się w pamięci telefonu. Po zamknięciu strony w menu jest
  przycisk „Dokończ partię” (tryb, rasy, poziom, numer ruchu). Po macie, pacie, remisie albo poddaniu zapis znika.
- Sprawdzone automatycznie w przeglądarce o rozmiarze telefonu: przeciągnięcie e2→e4, stuknięcia skoczek g1→f3, obrót
  kamery bez zaznaczenia, cofnięcie 2 półruchów, odświeżenie strony i dokończenie partii, poddanie się.
- Kod: `PlayArea` w `src/components/Scene.tsx` (dotyk), `src/game/savedGame.ts` (zapis), `undo`/`pick`/`canPick` w `useChessGame`.

## 2026-12-19 (noc): drobne poprawki

- **Namioty w obozie orków** wyglądały jak gładkie stożki. Przerobione w kodzie (bez Meshy): 8 tyczek krzyżuje się
  nad dachem i wystaje ponad niego, skóra jest naciągnięta płasko między tyczkami i lekko faluje, brzeg podnosi się
  między tyczkami, jest otwarte wejście z odchyloną połą i ciemnym wnętrzem, sznur wiąże tyczki pod czubkiem.
  Skóry są malowane w kodzie (obrazek rysowany w przeglądarce): łaty w różnych brązach, zszycia, błoto na dole,
  sadza na górze i czerwone znaki wojenne. Wejścia patrzą mniej więcej w stronę planszy. Nadal 3 rysowania na wszystkie namioty.

- Ranking: usunięty dopisek „(wkrótce)” przy „Liczą się tylko partie online”, bo gra online już działa.
- Przy poziomach komputera widać przybliżoną siłę w punktach Elo (np. „Średni · ok. 1100 Elo”), też w napisie pod planszą.
- **Roszada:** autor zgłosił, że „nie da się zrobić roszady”. Sprawdzone: król → pole g1/c1 działało, ale kliknięcie
  króla, a potem **własnej wieży** tylko zaznaczało wieżę. Teraz to też robi roszadę (jak w aplikacjach szachowych),
  a na wieży pojawia się kropka podpowiedzi.

## 2026-12-19 (noc): animacje skoczka nieumarłych, ruch zastępczy, tła aren

- **Skoczek nieumarłych** dostał szkielet czworonoga przez Meshy API (nowe polecenie `szkielet`, 5 kredytów);
  chód własny, stanie, skok i śmierć pożyczone od wierzchowca elfów. Sprawdzone na zbliżeniach (chód, skok, upadek na bok).
- **Pionek nieumarłych**: próba się nie udała (Meshy dał ogólny szkielet bez chodu, 5 kredytów pobrane).
  Dzika orków nie próbowaliśmy trzeci raz (ten sam problem). Zamiast tego **ruch zastępczy w kodzie** dla postaci
  bez chodu: podskakiwanie i kołysanie w marszu, lekkie oddychanie w miejscu (`Piece.tsx`). **Zostały 23 kredyty.**
- **Tła obozu i zamku** od autora wstawione (obraz 4 razy wokół, środek na wprost). Szczegóły: `20-areny-orkow-i-elfow.md`.

## 2026-12-19 (noc): areny orków i mrocznych elfów

- Autor wybrał: orkowie, **obóz wojenny** (palisada, bramy, namioty, totemy, sztandary, ogniska, zmierzch); elfy,
  **fioletowy zamek nocą** (marmurowy taras, kolumny z kryształami, wieże, portale, księżyc). Szczegóły: `20-areny-orkow-i-elfow.md`.
- Nowe plansze: deski (orkowie) i biało-fioletowy kamień (elfy). Armie wychodzą z bram / wyłaniają się z portali
  (wspólny mechanizm „drzwi” z kryptami). Nowe motywy muzyki: obóz (bębny wojenne) i zamek (chór, harfa).
- Problemy po drodze: obóz był cały czerwony i ciemny (za czerwone światło i mgła) → jaśniejsze, cieplejsze światło;
  ogień wyglądał jak białe plamy → ciemniejsze kolory płomieni; marmur z tekstury to czarny marmur, więc jasne
  pola wyszły szare → jasne pola z trawertynu.
- Tło w oddali na razie namalowane w kodzie; autor ma wygenerować dwa obrazy w ChatGPT (opisy w `20-...md`).

## 2026-12-19 (noc): poziom Ekstremalny (Stockfish na serwerze)

- Autor chciał poziom, „którego ogra tylko kilka osób na świecie”, i wybrał Stockfisha na serwerze (żeby licencja
  GPL nie dotyczyła gry). Nowa funkcja `engine` w Supabase: Stockfish 19 lite (WebAssembly), siła 2850 Elo,
  ok. 1 s na ruch. W grze poziom „Ekstremalny” w przycisku „Poziom”; bez internetu komputer gra na Trudnym z komunikatem.
- Problem po drodze: silnik normalnie wczytuje swój plik z dysku albo z sieci, czego serwer nie umie → plik silnika
  jest zapisany w kodzie funkcji i podawany silnikowi bezpośrednio z pamięci.
- Sprawdzone: lokalnie, na serwerze i w przeglądarce (także bez internetu). Szczegóły: `19-poziomy-komputera.md`.

## 2026-12-19 (noc): ustawienia w menu i ocena poziomów komputera

- **Ustawienia:** nowy przycisk „Ustawienia” w menu głównym i jeden przycisk „⚙ Ustawienia” w grze (zamiast
  czterech w rogu). W środku: muzyka i dźwięki (wł./wył. + suwak głośności), animacje (normalne / szybkie /
  wyłączone), grafika (wysoka / niska), licznik FPS (domyślnie wyłączony). Wszystko zapamiętywane na urządzeniu
  (`src/game/settings.ts`, `src/components/SettingsPanel.tsx`). Na telefonie „Ustawienia” w drugim rzędzie menu.
- **Ocena poziomów:** partie między poziomami i zadania taktyczne, wyniki w `19-poziomy-komputera.md`.
  Każdy poziom wygrywa z niższym 100% partii; Średni nie widzi matów w 2, Trudny rozwiązuje wszystko.
- Próba pomiaru prawdziwego rankingu Stockfishem (tylko do testów) — uruchomienie zablokowane przez zabezpieczenia.

## 2026-12-19 (noc): dźwięk szacha i muzyka

- **Szach:** po ruchu, który daje szacha, dwa krótkie sygnały rogu bojowego. **Szach-mat:** długi, niski róg i gong.
  Grają po zakończeniu animacji ruchu i tylko przy włączonym dźwięku.
- **Muzyka** bez plików: mały „kompozytor” w kodzie (`src/game/music.ts`) gra akordy, harfę, melodię, bębny
  i dzwony, a melodię dobiera losowo w tonacji, więc nigdy nie powtarza się dokładnie. Motywy:
  menu (podniosły, flet), kopalnia (niskie bębny, róg, „kowadło”), cmentarz (chór, dzwony, bez bębnów),
  sala treningowa (lżejsza harfa). Przejścia z płynnym wyciszeniem. Muzyka i dźwięki milkną, gdy gra jest w tle.
- Przycisk **Muzyka: wł./wył.** w menu głównym (lewy górny róg) i w grze; gra pamięta ustawienia dźwięku i muzyki.
- Sprawdzone: głośność każdego motywu zmierzona na 40-sekundowym nagraniu (równa, bez przesterowania),
  mat w przeglądarce bez błędów. **Brzmienia nie da się sprawdzić bez słuchania: ocenia autor.**

## 2026-12-19 (wieczór): propozycja remisu i zaproszenie przez link

- **Remis:** przycisk „Zaproponuj remis” pod zegarami; przeciwnik ma „Przyjmij / Odrzuć”. Raz na ruch na gracza,
  ruch kasuje propozycję, wzajemna propozycja = zgoda. Na serwerze: `supabase/draw.sql` + nowe akcje sędziego.
- **Link:** gra ze znajomym daje link `…?gra=KOD` z przyciskami Udostępnij / Kopiuj link. Kliknięty link otwiera
  poczekalnię z zaproszeniem („Dołącz do znajomego”), także po zalogowaniu. Ta sama rasa przy dołączaniu nie blokuje.
- Problem po drodze: po odrzuceniu remisu blokował się przycisk także odrzucającemu → limit jest teraz osobny dla
  każdego gracza (`draw_offer_by`).
- Sprawdzone: zasady na serwerze i cały scenariusz w przeglądarce (komputer + telefon). Konta testowe usunięte.

## 2026-12-19 (wieczór): zegar szachowy online

- Sędzia z wyborem figury przy promocji wgrany na serwer (promocja działa już też online).
- **Zegar:** szybka gra 10 min na gracza, gra ze znajomym 5 / 10 / 15 min. Dwa zegary nad planszą, przegrana
  na czas (albo remis, gdy zwycięzca nie ma czym dać mata). Pierwszy ruch nie zabiera czasu, ale musi paść
  w 90 s (białe) / 60 s (czarne). Szczegóły: `18-gra-online.md`.
- Na serwerze: nowe kolumny w `matches` (`supabase/clock.sql`), statystyka „wygrane na czas”, nowa wersja sędziego.
- Problem po drodze: test pokazał, że powitanie i wejście armii zjadają ~20 s z minuty na pierwszy ruch białych
  → białe dostały 90 s.
- Sprawdzone na serwerze dwoma testowymi kontami (potem usunięte) — wszystkie zasady zegara działają.

## 2026-12-19 (wieczór): promocja pionka i gra czarnymi z komputerem

- **Promocja z wyborem:** gdy pionek dojdzie do końca planszy, na dole ekranu pojawia się okienko „W kogo ma się
  zmienić?” (hetman, wieża, goniec, skoczek albo „Anuluj”). Działa na jednym telefonie, z komputerem i online
  (wybór idzie do sędziego na serwerze; komputer zawsze wybiera hetmana). Plik: `src/components/PromotionPicker.tsx`.
- **Gra czarnymi z komputerem:** na ekranie wyboru ras nowy przycisk „Grasz: białymi / czarnymi”. Najpierw wybierasz
  swoją rasę, potem rasę komputera. Grając czarnymi, komputer zaczyna, a kamera staje za twoimi figurami
  (online też: kto gra czarnymi, ma kamerę od strony czarnych).
- Sprawdzone w przeglądarce: zamiana pionka w skoczka, komputer jako białe zagrał pierwszy ruch, przyciski mieszczą się na telefonie.
- Arena to nadal dom rasy grającej białymi (np. Krasnoludy czarnymi przeciw Orkom → Sala treningowa).

## 2026-12-19 (wieczór): poprawka szybkiej gry

- Autor testował szybką grę z kolegą: nie mogli się znaleźć. Przyczyna: obaj mieli domyślnie wybranych Krasnoludów,
  a szybka gra łączyła tylko różne rasy. Poprawki: ta sama rasa nie blokuje (dołączający dostaje losowo inną
  i komunikat), czekający sami się odnajdują (`poll` co 2,5 s), rasa na start losowa. Sprawdzone dwoma kontami testowymi.

## 2026-12-19 (wieczór): znaczek logowania w menu

- W prawym górnym rogu menu głównego: ikona gracza z **zieloną kropką i pseudonimem** (zalogowany) albo szary
  napis **„Niezalogowany”**. Kliknięcie otwiera profil. Odświeża się sam po zalogowaniu i wylogowaniu
  (`src/components/online/LoginBadge.tsx`). Na telefonie menu przesunięte niżej, żeby znaczek nie zasłaniał tytułu.

## 2026-12-19 (wieczór): gra online

- Autor: „rób grę online, wygląd na koniec”. Zrobione: szybka gra (losowy przeciwnik z inną rasą), gra ze znajomym
  na kod, ruchy na żywo z animacjami, **sędzia na serwerze** (sprawdza każdy ruch, sam zapisuje wynik),
  Poddaj się, opuszczenie gry = porażka, odbieranie zwycięstwa po 60 s ciszy przeciwnika, powrót do przerwanej partii.
  Szczegóły i polecenia do wgrywania: `18-gra-online.md`.
- Problem po drodze: sędzia nie miał uprawnień do tabel (w projekcie wyłączone automatyczne uprawnienia) → dopisane `grant`.
- Test na prawdziwym serwerze dwoma testowymi kontami: mat i poddanie dały właściwe wyniki w obu oknach,
  profil i ranking od razu się zaktualizowały. Konta i partie testowe usunięte.

## 2026-12-19 (później): konta, profile i ranking

- Autor chce rankingu wszystkich graczy i profilu ze statystykami i wykresem. Decyzje autora: **serwer Supabase**,
  liczą się **tylko partie online** (później), w rankingu **pseudonim** (imię i nazwisko prywatne).
- Zrobione: baza (`supabase/schema.sql`), ekrany Profil i Ranking w menu, wykres wygranych i przegranych w czasie
  (kolory sprawdzone skryptem pod kątem daltonizmu), wersja na telefon. Szczegóły: `17-konta-profile-ranking.md`.
- Sprawdzone na udawanym serwerze z testowymi danymi (formularz, profil, wykres z podglądem, ranking, telefon).
- Autor założył projekt; Claude wgrał bazę, ustawił adresy logowania i podłączył grę i stronę (CLI Supabase).
  Gra i strona łączą się z serwerem. Potwierdzanie e-maila wyłączone (decyzja autora), własna skrzynka SMTP
  i domena odłożone na czas przed wydaniem. Rejestracja sprawdzona na prawdziwym serwerze (konto testowe usunięte).

## 2026-12-19: pożyczanie animacji (bez kredytów Meshy)

- Autor: wiele modeli nie ma animacji, czy da się je wziąć z innych modeli? **Da się** dla postaci z podobnym szkieletem.
- Wszystkie człekokształtne postacie z Meshy mają kości o tych samych nazwach (Mixamo), ale **inaczej ustawione
  w spoczynku** (modele z API: metry, obrócony szkielet; ze strony: centymetry). Zwykłe skopiowanie wykręciłoby
  kończyny, więc `components/models/retarget.ts` liczy dla każdej kości stałą poprawkę z obu póz spoczynkowych.
  Biodra dostają ruch przeskalowany do wzrostu postaci, reszta zachowuje własne proporcje.
- W `models.ts` pole `borrow` (dawca). Pożyczane są tylko fazy, których model nie ma (stanie, atak, trafienie, śmierć):
  - krasnoludy: pionek ← orkowy pionek (trafienie), hetman ← elfi hetman, goniec ← orkowy szaman, golem ← orkowa wieża,
    skoczek-baran ← elfi wierzchowiec (podobny czworonożny szkielet);
  - nieumarli: golem ← elfia wieża, goniec ← elfi goniec, hetman ← orkowy hetman, król ← orkowy król.
- Sprawdzone na zrzutach: postawa, ataki, trafienia i śmierci wyglądają naturalnie, bez wykręconych kończyn.
- **Nie da się** tak poratować: pionka nieumarłych (własny szkielet „pająka”, nie ma od kogo pożyczyć),
  skoczka nieumarłych i dzika orków (w ogóle nie mają szkieletu). Na nie trzeba kredytów Meshy albo nowego szkieletu.

## 2026-12-17: gra z komputerem

- Autor wybrał **własny silnik** zamiast Stockfisha: Stockfish ma licencję GPL (cały kod gry musiałby być otwarty,
  Apple zwykle odrzuca takie aplikacje). Nasz silnik gra na poziomie amatora, wystarczy dla zwykłych graczy.
- Jak działa (`src/game/ai/engine.ts`): przeszukiwanie alfa-beta z pogłębianiem, ocena = materiał + tabele
  „gdzie figura lubi stać” (osobne dla króla w końcówce), po ostatnim ruchu dolicza wymiany do końca.
  Liczy w tle (`worker.ts`, Web Worker), więc animacje się nie tną.
- Poziomy: **Łatwy** (1 ruch do przodu, sporo losowości, potrafi podstawić figurę), **Średni** (2 ruchy + wymiany),
  **Trudny** (tyle, ile zdąży w ok. 2 s, zwykle 4 ruchy). Trochę losowości, żeby partie się nie powtarzały.
- Test silnika: znajduje mata w 1 i w 2, bierze wiszącą królową, gra sensowny debiut.
- W menu: „Z komputerem” → wybierasz swoją rasę, potem rasę komputera i poziom (przycisk „Poziom: …”).
  Gracz ma białe (arena = jego rasa). Komputer myśli min. 0,7 s i czeka, aż skończy się animacja.
  W czasie ruchu komputera nie da się ruszać figurami. Napis na górze: „Twój ruch” / „Komputer myśli…”.
- Telefon: przyciski pod portalami w dwóch rzędach, karty ras trochę mniejsze.
- `chess.js` przypięty na sztywno do 1.4.0 (silnik korzysta z jego wewnętrznych funkcji, które mogą się zmienić).

## 2026-12-16 (później): wyjście z krypt na cmentarzu

- Autor: na cmentarzu postacie mają **wychodzić z krypt**, a nie wchodzić z boków.
- Zrobione: zamiast jednej krypty są **dwie**, daleko za planszą: lewa dla białych, prawa dla czarnych.
  Postacie czekają ukryte w środku. Po „Welcome Losers” wychodzą po kolei przez zielone drzwi (co 0,4 s),
  schodzą z cokołu i idą kamienną ścieżką obok ołtarza. Potem wchodzą rampą na planszę i rozchodzą się na swoje pola.
- Marsz z krypt jest trochę szybszy niż po mostach, bo droga jest dłuższa. Całe wejście trwa ok. 15 s.
- Kod: `EntranceStyle` (`'bridges'` lub `'crypts'`) w `choreography.ts`, ustawienia krypt w `CRYPTS`
  i trasa w `cryptPath()`. Punkty trasy mają teraz wysokość (ziemia jest niżej niż plansza).
  Arena mówi, jakie ma wejście (`entrance` w `arenas.ts`). W kopalni wszystko po staremu (sprawdzone).
- Autor: plansza na cmentarzu za ciemna → mocniejszy księżyc i światło otoczenia, cieplejsza lampa nad ołtarzem
  i nowy **snop księżycowego światła** (reflektor) z góry prosto na planszę.
- Projekt wysłany na **GitHub**: prywatne repozytorium https://github.com/gkasprus-bit/fantasy-chess (gałąź `main`).
  Program `gh` był pobrany tylko do folderu tymczasowego; jeśli zniknie, do kolejnych wysyłek trzeba go pobrać
  i zalogować ponownie (`gh auth login --web`, kod wpisuje autor na github.com/login/device).
- Gra działa w przeglądarce: **https://gkasprus-bit.github.io/fantasy-chess/** (GitHub Pages, repozytorium publiczne).
  Po każdym wysłaniu na `main` GitHub sam buduje i publikuje grę (`.github/workflows/pages.yml`, ok. 1 min).
  Ścieżki plików z `public/` idą przez `asset()` (`src/assetUrl.ts`), bo strona jest pod `/fantasy-chess/`.
- Na GitHubie pojawił się zapis od **Rafała** (testowa linijka w `docs/01-wizja-gry.md`, sprawdzał dostęp do edycji).
  Zostawiona; autor zdecyduje, czy ją usunąć.
- **Licznik FPS** w lewym górnym rogu gry (na telefonie pod przyciskami): zielony od 50, żółty 30–49, czerwony poniżej 30
  (`src/components/FpsCounter.tsx`).
- **Namalowane tło cmentarza** (autor z ChatGPT): `public/arenas/cmentarz-panorama.jpg`, oryginał PNG w `modele-zrodlowe/arenas/`.
  Pierwsza wersja (obraz na walcu jak w kopalni) wyglądała dziwnie: z góry dolna krawędź obrazu i brzeg ziemi
  układały się w łuk, a ścianka mgły dawała płaski pas. Poprawka:
  - obraz jest **niebem „w nieskończoności”** (`arena/SkyPanorama.tsx`): rysowany pierwszy, za wszystkim, porusza się
    razem z kamerą, więc horyzont jest prosty z każdej strony i wysokości;
  - namalowany horyzont jest **6° poniżej linii oczu**, bo kamera patrzy w dół na planszę: inaczej ruin nie byłoby widać;
  - obraz obiega niebo **2 razy** (ruiny wyglądają na dalekie, nie olbrzymie; obu kopii nie widać naraz);
  - **ziemia 3D za płotem robi się przezroczysta** (od 33 do 52 m) i przechodzi w namalowaną mglistą ziemię z obrazu.
  Księżyc i gwiazdy z kodu usunięte, bo są namalowane. Kopalnia dalej ma obraz na walcu (`arena/Backdrop.tsx`).

### Stan na koniec sesji (czytaj najpierw)

**Działa:**
- 4 rasy z kompletem 6 figur: krasnoludy (autor w Meshy), nieumarli (autor), mroczne elfy i orkowie (Claude przez Meshy API).
  Elfy i orkowie mają pełne animacje z wariantami (losowanymi), pionki elfów to łucznicy z łukiem.
- Zasady ras: bez tej samej rasy po obu stronach, czarne bez przyciemniania, arena = rasa białych.
- Areny: **kopalnia** (krasnoludy: lewitująca skała z wyrzeźbioną szachownicą na 4 łańcuchach, mosty z kamiennych płyt,
  kołysanie, tło 360° `kopalnia-panorama.jpg`) i **cmentarz** (nieumarli, cały w kodzie). Reszta ras: „Sala treningowa”.
- Start meczu: wczytywanie → „WELCOME LOSERS” → wejście armii (kopalnia: po mostach, cmentarz: z krypt) → „LET THE WAR BEGIN!”.
- Menu z obrazów autora (ekran główny + wybór ras w portalach), nazwa **Fantasy Chess**, ozdobne przyciski
  (złote ramki, zawijasy, kamienie), czcionki Cinzel Decorative / Cinzel. Kamera obraca się (bez przesuwania).
- Optymalizacja: ok. 150 elementów na klatkę, przycisk „Grafika: wysoka/niska”, tekstury modeli 1024.
- Meshy API: `narzedzia/meshy.mjs` (klucz w `.env.local`, poza gitem). **Zostały 23 kredyty** (stan z 2026-12-19, noc).

**Do zrobienia (aktualna lista z 2026-12-19, kolejność do decyzji autora; wygląd na koniec):**
- Rozgrywka: ~~promocja pionka z wyborem figury~~, ~~gra czarnymi z komputerem~~ (zrobione), ~~ocena siły poziomów komputera~~ (zrobione, `19-poziomy-komputera.md`),
  ~~zegar szachowy online~~ (zrobione), ~~propozycja remisu~~, ~~zaproszenie przez link~~ (zrobione), ~~dźwięk szacha~~, ~~muzyka~~ (zrobione), ~~ustawienia w menu~~ (zrobione),
  test na żywo: odebranie zwycięstwa po rozłączeniu i wyjście z partii online przez Menu.
- Grafika (na koniec): ~~areny orków i mrocznych elfów~~ (zrobione, z obrazami tła), lepsza panorama kopalni, wygląd poczekalni online i okien,
  ~~animacje skoczka nieumarłych~~ (zrobione), pionek nieumarłych i dzik orków (tylko ruch zastępczy w kodzie, Meshy nie umie ich uzbroić w szkielet), broń elfów, styl elfów bliżej WoW
  (Meshy: zostały 23 kredyty).
- Przed wydaniem: domena, własna skrzynka do e-maili (SMTP) + potwierdzanie e-maila + „Nie pamiętam hasła”,
  logowanie Google/Apple (opcjonalnie), polityka prywatności (RODO) i usuwanie konta, licencje (Meshy, obrazy
  z ChatGPT), aplikacja na telefon (Capacitor), konta Google Play (ok. 25 USD) i Apple (ok. 99 USD/rok), publikacja.

**Jak Claude sprawdza:** skrypty Playwright w `narzedzia/zrzuty/` (opis w ich README).

**Zrobione:**
- Autor: poprawki krasnoludów później, teraz **kolejna rasa: nieumarli**.
- Autor zdecydował: **pionki nieumarłych to trupy chodzące na czworakach, powyginane jak pająki**.
- Claude zaproponował resztę (do oceny autora): wieża **Grobowiec** (golem z nagrobków z wieżyczką krypty),
  skoczek **Kościany rumak** (szkielet konia z jeźdźcem), goniec **Kapłan grobów**,
  hetman **Królowa Całunu**, król **Król Kurhanu**. Poświata zielona, nie lodowa (żeby nie przypominać Blizzarda).
- Opisy do Meshy: `13-postacie-nieumarli.md`.

- Autor wrzucił 4 modele, wszystkie w grze (tekstury zmniejszone skryptem):
  - **hetman krasnoludów** (ruda, z koroną): chód, bieg, atak (cięcie), spoczynek,
  - **goniec krasnoludów** (kapłan run): tylko chód i bieg,
  - **wieża nieumarłych** (Grobowiec): chód, bieg, cios pięściami,
  - **pionek nieumarłych** (Pełzacz, jak pająk): wygląda świetnie, ale **nie ma żadnych animacji**
    i ma nietypowy szkielet (nie Mixamo, nie czworonóg), więc na razie sunie i pada zastępczo.
- Naprawiony błąd: przy niektórych postaciach (goniec, król) pojawiała się **wielka biała kula**.
  To kilka pikseli w brodzie odbijało światło z prawie nieskończoną jasnością, a efekt poświaty
  robił z nich kulę. Jasność postaci jest teraz ograniczona (`limitBrightness.ts`).
- Krasnoludy mają już wszystkie 6 figur.
- Autor wrzucił resztę nieumarłych: **goniec, hetman, król** (tylko chód i bieg) i **skoczek**
  (bez szkieletu, porusza się jak posąg). **Nieumarli mają wszystkie 6 figur.**
- Opisy do Meshy dla **mrocznych elfów**: `14-postacie-mroczne-elfy.md` (popielata skóra, białe włosy,
  czarny obsydian, fiolet i srebro; celowo inaczej niż nocne elfy z WoW).

- Autor zapytał, czy Claude może sam robić modele w Meshy. Tak, przez **API** (wymaga planu Pro).
  Opis, koszty (ok. 50 kredytów za postać) i numery animacji: `15-meshy-api.md`.
  Przygotowany plik `.env.local` na klucz (poza gitem). Autor wkleja tam klucz sam, nie na czacie.

- Autor utworzył klucz API (pierwszy był widoczny na zrzucie ekranu, więc go usunął i zrobił nowy).
  Claude napisał program `narzedzia/meshy.mjs` (polecenia: kredyty, biblioteka, obrazek, postac, animacje).
- **Pierwsza postać zrobiona w całości przez Claude'a:** pionek mrocznych elfów (Strażniczka cienia).
  Obrazek 6 kredytów + model, szkielet i 5 animacji 50 kredytów. Ma **wszystkie animacje**:
  spoczynek, chód, cięcie, reakcję na trafienie i śmierć. Bicie w grze sprawdzone. Kredytów zostało 810.

- Autor: każda figura ma mieć inny atak, a pionki elfów **strzelają z łuku**; ataki nie mogą się ciągle powtarzać.
  - Gra losuje wariant animacji przy każdym ataku, trafieniu i śmierci (jeśli model ma kilka).
  - **Łucznicy** (`ranged` w `models.ts`) strzelają ze swojego pola, strzała leci łukiem, potem idą na pole ofiary.
    Stoją bokiem przy strzale (`aimTurn: -90`), bo animacje celują lewą ręką z łukiem.
  - Pionek elfów dostał nowe animacje (3 strzały, 2 trafienia, 3 upadki) i **łuk** (`elfy-luk.glb`) w lewej dłoni.
  - Szkielety z API liczą w metrach, a te ze strony w centymetrach; przypinanie broni działa teraz z oboma.
- Gotowe obrazki pozostałych elfów w `meshy-robocze/` (wieża i król poprawione: bez złączonych pięści, bez postumentu).

- Autor: pionek „elegancko wyszedł”. Claude zrobił przez API **pozostałe 5 elfów naraz** (ok. 313 kredytów):
  - wieża (Obsydianowy strażnik): uderzenie w ziemię, cios pięściami, seria ciosów,
  - skoczek (kryształoróg): chód konia, skok drapieżnika na wroga, 3 upadki zwierząt,
  - goniec (Wyrocznia): 4 zaklęcia, porażenie prądem,
  - hetman (Pani Cieni): pchnięcie, cięcie z dołu, podwójny atak,
  - król (Król Cieni): mocne cięcie, cios z wyskoku, seria, zwykły atak.
  Każdy ma też 2–3 reakcje na trafienie i upadki. **Mroczne elfy mają wszystkie 6 figur.** Zostało 395 kredytów.
- Dziennik zadań Meshy to teraz `narzedzia/meshy-zadania.jsonl` (dopisywanie linii, bezpieczne przy wielu zadaniach naraz).

- Autor: broń później, teraz **orkowie**. Ważne: **wszystko w stylu WoW / Hearthstone** (elfy trochę odbiegają,
  na razie zostają). Claude dodał do programu obrazki ze **wzorem stylu** (krasnoludy z gry, `narzedzia/styl/`)
  i zrobił 6 obrazków orków (hetman poprawiony, bo wyszedł zbyt męski). Opis: `16-postacie-orkowie.md`.
  Zostało 353 kredyty.

- Autor: zrobić wszystkich orków, ale z mniejszą liczbą animacji (7 na postać).
  Wszystkie **6 modeli 3D orków powstało**, ale szkielety się nie udały: **klucz API osiągnął swój limit kredytów**
  (na koncie zostało 168). U dzika Meshy nie rozpoznał szkieletu czworonoga (trzeba powtórzyć, 5 kredytów).
  Nowe polecenie `dokoncz` w programie: szkielet + animacje dla modelu, który już jest (bez płacenia za model).

- Autor podniósł limit klucza. **Orkowie gotowi:** pionek (topór: 2 ciosy), wieża (uderzenie w ziemię, kopnięcie),
  goniec (2 zaklęcia), hetman (seria, wirujący atak), król (zamach młotem, seria); każdy z trafieniem i 2 upadkami.
  **Dzik (skoczek)** drugi raz bez rozpoznanego szkieletu, więc na razie jest posągiem. Zostały 33 kredyty.
- **Wszystkie 4 rasy mają komplet 6 figur.**

- **Nowe zasady ras wprowadzone:** w menu nie da się wybrać tej samej rasy po obu stronach (druga jest „zajęta”),
  czarne nie są już przyciemniane (pełne kolory), menu pokazuje arenę białych.

- **Optymalizacja** (gra zaczęła się ciąć). Pomiar: gra rysowała **454 osobne elementy na klatkę**
  (telefony lubią ok. 100–150). Zmiany:
  - **stała kamera** (pomysł autora): bez obracania, ustawia się sama do ekranu poziomego i pionowego,
  - tło kopalni to teraz **jeden płaski obraz za planszą** (bez walca 360°, bez szwów),
  - plansza sklejona w 2 kształty zamiast 128 (kolory podświetleń w rogach kształtu), kropki ruchów i nity
    rysowane hurtem, klikanie pól przez niewidzialną powierzchnię,
  - usunięte niewidoczne rzeczy (dno szybu, mgiełki w głębi).
  Wynik: **454 → ok. 150 elementów na klatkę**, na niskiej grafice stałe 60 klatek nawet na bardzo ostrym ekranie.

- Autor: plansza wyglądała „pod kątem”. Kamera ma teraz **wąski obiektyw z daleka** (kąt 28° zamiast 45°),
  więc daleka krawędź planszy jest prawie tak szeroka jak bliska.
- **Nowe menu** z obrazków autora (ChatGPT): `public/menu/menu-tlo.jpg` (ekran główny z władcami ras wokół planszy)
  i `public/menu/wybor-rasy.jpg` (cztery portale). Wybór: najpierw białe klikają portal, potem czarne;
  nazwy ras na tabliczkach, znaczki „Białe/Czarne”, rasa białych zablokowana dla czarnych, na górze arena.
  Na telefonie pionowo portale układają się w siatkę 2×2.

- Autor: dalej źle wyglądało. Powód: stare tło było namalowane z boku (na wysokości oczu), a kamera patrzy
  z góry. Claude napisał opis dla ChatGPT (widok z góry pod kątem 45°, pusty ciemny środek na planszę).
  **Nowe tło** od autora: `public/arenas/kopalnia-tlo.jpg` (oryginał w `modele-zrodlowe/kopalnia-tlo-z-gory.png`).
  Usunięte przednie łańcuchy (szły prosto w kamerę i przecinały boki ekranu).

- Autor: nadal źle, plansza nie wygląda, jakby wisiała; **kamera ma się znowu obracać**. Zrobione:
  - obracanie kamery wróciło (bez przesuwania, z ograniczonym oddalaniem i kątem),
  - tło znów dookoła (stary obraz kopalni z boku na walcu 360°, `kopalnia-panorama.jpg`; obraz „z góry” nieużywany,
    oryginał w `modele-zrodlowe/`),
  - plansza z platformą, ramą, 4 łańcuchami, figurami i efektami **delikatnie się kołysze** (`Sway` w `Scene.tsx`),
  - pod planszą poświata i warstwy mgły w głębi otchłani (`Abyss`), przy obracaniu widać głębię.
  Arena dzieli się teraz na otoczenie (`MineArena`) i część wiszącą (`MinePlatform`).

- Autor: „jest lepiej”, panorama kiedyś później. **Ozdobne przyciski** w menu, wyborze rasy i w grze:
  podwójna złota ramka, złote zawijasy po bokach, fioletowe kamienie u góry i na dole (rysunki SVG wpisane w CSS,
  `index.css`, sekcja „Ornate buttons”). Na wąskich ekranach przyciski trochę mniejsze.
- Poprawki pionu: szerszy obiektyw na telefonie trzymanym pionowo (plansza się mieści), miękka poświata otchłani.

- Autor: **nowa nazwa gry: „Fantasy Chess”**. Tytuł w menu w tym samym stylu co przyciski: złote litery,
  zawijasy po bokach, ozdobna linia z fioletowym kamieniem pod spodem. Tytuł karty przeglądarki też zmieniony.

- **Wejście armii po mostach:** w kopalni do planszy prowadzą dwa drewniane mosty linowe (lewy dla białych,
  prawy dla czarnych, między dwoma pierwszymi rzędami każdej strony). Przed meczem armie stoją w kolumnie
  na moście, wmaszerowują na planszę i każda figura skręca na swoje pole (najdalsze idą pierwsze).
  Ok. 9 s; przy „Animacje: szybkie” krócej, przy „wyłączone” bez wejścia. Ruchy są zablokowane do końca wejścia.
  Kod: `planEntrance` i `ENTRANCE` w `choreography.ts`, `Bridge` w `MineArena.tsx`, `entrance` w `arenas.ts`.

- Autor: przy wczytywaniu armie były już w połowie drogi. Teraz: najpierw ekran **„Wczytywanie armii…”**
  z paskiem postępu, gdy wszystko wczytane: duży złoty napis **„WELCOME LOSERS”** (ok. 2,6 s),
  a dopiero potem armie ruszają z mostów (do tego czasu stoją w kolumnach). Tak przy każdym nowym meczu.
  Kod: `Welcome.tsx`, `beginEntrance` w `useChessGame.ts`.
- **Czcionki fantasy:** tytuły, przyciski, tabliczki ras i napisy w **Cinzel Decorative** (wielkie, zdobione litery);
  drobne podpisy (np. „Wkrótce”) w spokojniejszym **Cinzel**. Darmowe (licencja SIL OFL), dołączone do gry (pakiety `@fontsource`), działają bez internetu.
- Gdy armie staną na polach: napis **„Let the war begin!”** (w tym samym stylu). Na arenie bez mostów od razu po powitaniu.

- **Plansza jako lewitująca skała:** zamiast drewnianej platformy z żelazną ramą jest kawał skały
  (płaski wierzch, postrzępiony spód zwężający się w szpic, generowany w kodzie: `arena/rock.ts`).
  Szachownica wyrzeźbiona w kamieniu: jasne pola z jasnego kamienia z żyłkami, ciemne z łupka, żłobienia między polami,
  kamienne obramowanie z przerwami na mosty. Łańcuchy zostały (żelazne kotwy w rogach skały).
  Obok unoszą się małe odłamki skał. Poprawki: skała matowa i rysowana z obu stron (wcześniej prześwitywała).

- Autor: skała „idealnie”. **Mosty w tym samym stylu:** zamiast desek i lin ścieżka z lewitujących kamiennych płyt
  (każda to mały kawałek skały, wszystkie płyty mostu sklejone w jeden kształt), przy planszy kamienne słupki z latarenkami.

- Autor: „zajebiście wyszło”. **Druga arena: cmentarz nieumarłych** (gdy nieumarli grają białymi), cała zrobiona w kodzie
  (`arena/GraveyardArena.tsx`): wyrzeźbiona plansza na kamiennym ołtarzu z dwoma stopniami i świecami w rogach,
  dwie kamienne ścieżki do wejścia armii, ok. 70 krzywych nagrobków i krzyży, martwe drzewa, krypta z zielonym
  blaskiem w drzwiach (za czarnymi), żelazny płot, nocne niebo z gwiazdami i księżycem, mgła, zielone ogniki i światła.
  Lekcja: z tekstur bierzemy tylko kolor i nierówności (bez mapy połysku), inaczej kamień i ziemia wyglądają na mokre.

**Następny krok:**
- Animacje dla starszych postaci, broń dla elfów, poprawa stylu elfów, szkielet dzika (gdy będą kredyty).
- Broń dla elfów (kostur gońca, włócznia hetmana, miecz króla), ok. 30 kredytów za sztukę.
- Animacje dla starszych postaci (krasnoludy, nieumarli).

_(wcześniej tego dnia:)_
- Reszta mrocznych elfów przez API (ok. 56 kredytów za postać, za zgodą autora).
- Można też dorobić animacje starym postaciom (nowy szkielet przez API, ok. 20 kredytów za postać).

## 2026-12-15 (wieczór): golem i płynność gry

**Zrobione:**
- Autor zrobił **wieżę krasnoludów: kamiennego golema** (bije pięściami, bez broni).
  Jest w grze, wysokość 1,05. Ma animacje: chód, bieg, cios obiema pięściami.
  Nie ma animacji spoczynku ani śmierci: stoi nieruchomo, a przy biciu pada animacją zastępczą.
- Autor: gra chodzi ciężko i podejrzewał tło. **Pomiar pokazał, że to nie tło**
  (wyłączenie tła dało tylko +2 klatki). Prawdziwe przyczyny:
  1. gra rysowała obraz w pełnej ostrości ekranu (na telefonie 3× więcej punktów w każdą stronę),
  2. efekt cieni w zakamarkach (ambient occlusion) był najdroższy,
  3. tekstury modeli były ogromne (do 4096 punktów, golem ważył 40 MB).
- Poprawki:
  - ostrość obrazu ograniczona do 1,5 (na oko różnicy nie widać),
  - nowy przycisk **„Grafika: wysoka / niska”**; telefony startują na niskiej
    (bez cieni w zakamarkach i bez wygładzania krawędzi),
  - skrypt `narzedzia/zmniejsz-modele.py` zmniejsza tekstury modeli do 1024 (JPEG).
    Modele razem: **105 MB → 11 MB**. Oryginały leżą w `modele-zrodlowe/` (tylko na tym komputerze, nie w git),
  - tło kopalni zamienione z PNG (2,4 MB) na JPG (0,7 MB).
- Wynik na mocnym Macu z bardzo ostrym ekranem: **12 → 48 klatek na sekundę** (wysoka),
  **60** (niska, czyli maksimum).
- Przy okazji znaleziony błąd: na prawdziwej karcie graficznej podświetlone pola i jasne miejsca tła
  miały **czarne plamy**. Winne były dwa filtry koloru (nasycenie i kontrast) działające razem.
  Usunięte, plamy zniknęły.

- Autor: miecz króla za mały. Powiększony o ok. połowę (0,62 → 0,95 wysokości króla).
  Rękojeść przesunięta głębiej w dłoń (w stronę palców), bo leżała na nadgarstku.
- Autor zrobił **skoczka: krasnoluda na baranie górskim** (szkielet czworonoga). W grze, wysokość 1,0.
  Plik zmniejszony 35,6 MB → 2,1 MB. Ma tylko chód i bieg; skok nad figurami działa.
  Brakuje: spoczynku, ataku, śmierci (atak i upadek zastępcze).

**Następny krok:**
- Autor sprawdza, czy gra chodzi płynnie (i jak wygląda „Grafika: niska”).
- Kolejne krasnoludy: hetman, goniec, skoczek. Po pobraniu z Meshy Claude zmniejszy tekstury skryptem.
- Golemowi można dorobić w Meshy animację **spoczynku (Idle)** i **śmierci**, wtedy będzie żywszy.

## 2026-12-15

**Zrobione:**
- Autor zrobił w **Meshy** pierwszego prawdziwego krasnoluda (pionek): 5000 ścian,
  szkielet Mixamo, bez animacji, bez broni (AI ją pominęło).
- Model wczytany do gry: krasnoludzkie pionki to teraz prawdziwe postacie 3D.
  Gra sama dopasowuje wielkość. Podczas wczytywania widać krasnoluda z brył.
- Powstały instrukcje: `08-meshy-instrukcja.md` (z doświadczeniami) i `09-animacje.md`.
- Ustalone: animacje z Meshy albo z Mixamo (szkielet zgodny z Mixamo).

- Autor: krasnolud „super”. Decyzja: **4 areny** (po jednej na rasę), ale **później**.
  Teraz priorytet: dopracowanie postaci, animacje i reszta.
- Zrobiona **reżyseria ruchów**: postacie chodzą, obracają się, skoczek skacze,
  przy biciu atakujący podchodzi i uderza, ofiara pada i znika (animacje zastępcze,
  dopóki model nie ma własnych). Przełącznik szybkości animacji.
- Gra sama rozpozna animacje w pliku GLB po nazwach i je odtworzy.

- Autor dodał w Meshy animacje i podmienił plik modelu. Animacje działają w grze
  (spoczynek, chód, atak, śmierć), szczegóły w `09-animacje.md`.
- Autor: **usunąć podstawki** (dziwnie sunęły pod idącą postacią). Zrobione:
  kolor drużyny to teraz cienki okrąg na polu, znika podczas ruchu.

- Autor wrzucił topór i tarczę, ale są **za ciężkie** (782 tys. i 1,1 mln ścian), więc trzeba je odchudzić.
- Autor: **usunąć okręgi** wokół postaci. Zrobione: zamiast tego czarne postacie są przyciemnione.

- Autor odchudził broń w Meshy (Remesh, po 1 500 ścian). Claude przypiął **topór do prawej dłoni**
  i **tarczę do lewego przedramienia**; broń rusza się razem z animacjami.

- Zrobione **efekty bicia**: błysk i iskry przy trafieniu, pył przy upadku, obłok przy znikaniu,
  dźwięki (świst, brzęk, tąpnięcie, kroki) stworzone w kodzie. Przycisk dźwięku.
- Tryb zwolnionego tempa `?slow=10` do sprawdzania animacji na zrzutach.

- Efekty zaakceptowane („pasuje na razie”).
- Powstały opisy do Meshy dla reszty krasnoludów (`10-postacie-krasnoludy.md`).
- **Król krasnoludów w grze** (z animacją trafienia). Miecz dwuręczny za ciężki, czeka na Remesh.

- Decyzja autora **na przyszłość**: ta sama rasa nie gra przeciwko sobie, postacie w jednym
  (oryginalnym) kolorze, walka na arenie rasy, która zaczyna. Zapisane w `01-wizja-gry.md`.

- Miecz króla odchudzony (1 500 ścian) i przypięty do prawej dłoni.

- Autor: większa plansza, za szybki chód, król za duży. Zrobione: pola 1,3× większe,
  stałe tempo chodu (dłuższy ruch = dłużej), kroki dopasowane do tempa.

- Autor: przed kolejnymi figurami zrobić **pierwszą arenę** (kopalnia krasnoludów), wybrał opcję C
  (3D blisko planszy + panorama w oddali). Zrobiona część 3D w kodzie: kamienna plansza z runami,
  skalny podest, stemple z migoczącymi latarniami, kryształy, pył. Arena wg rasy białych.

- Autor: „graficznie trochę słabo”. Zrobione: prawdziwe tekstury CC0 (ambientCG) i efekty obrazu
  (poświata, AO, winieta, korekcja kolorów). Plansza wygląda teraz jak kuta w skale.

- Autor: „dalej nie ma klimatu kopalni”, nowa koncepcja: **kamienna plansza zawieszona na łańcuchach
  nad otchłanią kopalni**. Zrobione: wisząca płyta ze skalnym spodem, 4 łańcuchy, szyb z pomostami
  i latarniami na różnych głębokościach, kryształy, żar i poświata z głębi.

- Autor pokazał **obraz koncepcyjny** (zapisany: `docs/obrazy/koncept-kopalnia.png`) jako cel.
  Zrobione wg niego: plansza z desek i łupku, żelazna rama z nitami, okucia, grube łańcuchy,
  drewniana platforma, turkusowa głębia, fioletowe i turkusowe kryształy. Pobrane tekstury metalu (CC0).

- Skybox AI za drogi; autor zrobił **tło jaskini w ChatGPT**. Claude owinął je wokół sceny
  (z lustrzanym odbiciem), usunął własne ściany szybu. Arena wygląda teraz bardzo blisko konceptu.

**Następny krok:**
- Wrócić do postaci: hetman, goniec, skoczek, wieża (krasnoludy).
- Ewentualnie przedmioty z Meshy blisko planszy.
- Kolejne figury: hetman, goniec, skoczek, wieża.
- Zmniejszenie tekstur (4096 → 1024) przed testem na telefonie.
- Topór i tarcza jako osobne modele.
- Zmniejszenie tekstur modelu dla telefonu.

---

## 2026-12-12

**Zrobione:**
- Powstał plik `index.html`: prosta szachownica w przeglądarce
  (figury można przesuwać, ale gra jeszcze nie pilnuje zasad).
- Ustalony pomysł: gra mobilna, szachy w klimacie fantasy (malowany styl),
  każda figura to postać. **Pionki białych = krasnoludy.**
- Ustalona technologia: strona internetowa (HTML/CSS/JS), później aplikacja przez Capacitor.
- Powstał folder `docs` z całą dokumentacją.

- Autor zdecydował: gra ma być **w 3D**, z widokiem zza planszy jak przy prawdziwej szachownicy.
- **Stack ustalony:** React + TypeScript, Vite, React Three Fiber + Drei, chess.js,
  Stockfish, Capacitor, a później Supabase do gry online (szczegóły w `03-technologia.md`).
  Next.js odrzucony, bo do aplikacji na telefon bez serwera nic nie wnosi.

- Zainstalowany Node.js (Mac z procesorem Apple M4, arm64).
- Założony projekt: React + TypeScript + Vite + React Three Fiber + chess.js.
- Stara płaska szachownica przeniesiona do `prototyp/szachownica-2d.html`.
- **Pierwsza wersja 3D działa:** plansza z ramą, kamera zza białych, obracanie kamery,
  figury zastępcze z prostych brył (białe kremowo-złote, czarne ciemne z fioletem),
  płynny ruch figur, pełne zasady szachów (szach, mat, pat, roszada, bicie w przelocie),
  promocja na razie zawsze na hetmana.
- Kod: logika w `src/game/useChessGame.ts` (funkcja `makeMove` to jedyne miejsce
  wykonywania ruchów), wygląd w `src/components/` (`Scene`, `Board`, `Piece`).

- **Git** założony, pierwszy zapis wersji. Autor zapisów: dane autora projektu (tylko w tym repo).
- Autor zdecydował: **kilka ras**, każdy gracz wybiera swoją, mogą się powtarzać.
  Armie odróżnia **kolor drużyny** (białe: kremowo-złote, czarne: ciemno-czerwone).
- Autor zdecydował: **3 tryby gry**: na jednym telefonie, z komputerem, online.
- Zrobione **menu startowe**: wybór trybu (działa „na jednym telefonie”, reszta „wkrótce”)
  i wybór rasy (Krasnoludy, Orkowie, Nieumarli, Mroczne elfy) dla białych i czarnych.
- Zrobiony **test krasnoluda-pionka** z prostych brył w kodzie. Pozostałe figury
  to zastępcze bryły w kolorach rasy.
- Dodane „otoczenie” sceny, żeby metal błyszczał.
- Claude używa automatycznej przeglądarki (Playwright, w folderze tymczasowym) do zrzutów ekranu gry,
  żeby sam sprawdzać, jak wygląda 3D.

**Do decyzji przez autora:**
- Wygląd postaci dla orków, nieumarłych i mrocznych elfów (do wymyślenia).

**Następny krok:**
- Autor ocenia krasnoluda testowego.
- Test prawdziwego modelu AI: autor robi krasnoluda w Meshy według `08-meshy-instrukcja.md`
  i wrzuca `krasnolud-pionek.glb` do `public/models/`, a Claude go wczytuje.
- Wybór figury przy promocji pionka.
- Etap 2: wygoda na telefonie.
