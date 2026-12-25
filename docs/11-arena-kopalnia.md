# Arena krasnoludów: kopalnia

Decyzja (2026-12-15): **opcja C**, czyli prawdziwe 3D blisko planszy + panorama 360° w oddali.

## Koncepcja ✅ (decyzja autora 2026-12-15)

**Kamienna plansza zawieszona na żelaznych łańcuchach nad otchłanią szybu kopalni.**

## 🎯 Cel wyglądu: obraz koncepcyjny (2026-12-15)

![Koncept kopalni](obrazy/koncept-kopalnia.png)

To jest **wzór**, do którego dążymy. Najważniejsze cechy:
- **Kolory:** chłodna, turkusowo-niebieska głębia jaskini + ciepłe, pomarańczowe latarnie.
  Fioletowe i turkusowe kryształy.
- **Plansza:** jasne pola z **desek**, ciemne pola z **kamienia**, gruba **żelazna rama z nitami**,
  masywne **okucia w narożnikach** i **ogromne, rdzawe łańcuchy**.
- **Tło:** ogromna jaskinia: drewniane rusztowania i wieże wydobywcze, mosty, tory z wagonikami
  pełnymi złota, latarnie na różnych poziomach, kamienny łuk w oddali.
- **Styl:** ręcznie malowany, nasycone kolory (nie fotorealizm).

## Co już jest (`src/components/arena/MineArena.tsx`), wersja wg konceptu

- **Plansza:** jasne pola = **3 deski** (lekko nierówne, ze szczelinami), ciemne = **ciemny łupek**.
- **Gruba żelazna rama z nitami**, wystająca nad pola, **masywne okucia w narożnikach**.
- **Grube, rdzawe łańcuchy** z narożników w górę.
- Pod planszą **drewniana platforma z żelaznymi obręczami**.
- **Szyb kopalni** (fioletowo-brązowa skała), **drewniane pomosty z latarniami** na różnych głębokościach.
- **Kolory:** turkusowa głębia i mgła + ciepłe latarnie; **fioletowe i turkusowe kryształy**.
- Turkusowy blask z głębi podświetla platformę od spodu; żar i pył w powietrzu.
- Tekstury metalu: z ambientCG biorę tylko **fakturę** (wypukłości), kolor ustawiony ręcznie
  (oryginalne tekstury rdzy były za czerwone).

## Tło jaskini: obraz z ChatGPT (2026-12-15)

- Skybox AI okazał się za drogi. Autor zrobił **szeroki obraz (2:1) w ChatGPT** na podstawie konceptu:
  `public/arenas/kopalnia-tlo.jpg` (od 2026-12-16 nowe tło namalowane z góry, pod kątem kamery) (nazwa bez polskich znaków, bo z nimi przeglądarka nie wczytywała pliku na Macu).
- Zamysł autora: **plansza, figury i łańcuchy w 3D, a tło to obraz z ChatGPT rozciągnięty dookoła.**
- Gra **rozciąga jeden obraz na całe 360°** (walec, zachowane proporcje 2:1).
  Środek obrazu (otchłań z łukiem) jest **przed graczem**; krawędzie stykają się **za graczem**
  i są **płynnie przenikane** (prawa krawędź przechodzi w lustrzane odbicie lewej), więc nie widać linii.
- Zrezygnowaliśmy z moich ścian szybu, pomostów i kryształów 3D (są w obrazie).
  Zostały **światła** latarni i kryształów, żeby oświetlały planszę.
- Kod: `Backdrop` w `src/components/arena/MineArena.tsx`.
- Lepsza panorama w przyszłości: zamiana pliku na prawdziwą 360° (ten sam kod, inne ustawienie).

## Poprawka grafiki (2026-12-15)

Autor: „graficznie trochę słabo”. Zrobione:
- **Prawdziwe tekstury** (CC0, ambientCG) z mapami wypukłości: pola z chropowatej skały
  i ciemnego kamienia, rama z bruku, podest i ściany ze skały, dno z kamienistego gruntu,
  stemple z drewna z sękami. Pliki: `public/textures/`, ładowanie: `src/components/arena/pbr.ts`.
- **Efekty obrazu** (`src/components/PostEffects.tsx`): cienie w zakamarkach (AO), poświata (bloom)
  dla latarni, run, kryształów i iskier, korekcja kolorów, winieta, wygładzanie krawędzi.

Najwięcej jeszcze dadzą: panorama 360° i prawdziwe modele (stemple, wagonik itd.) z Meshy.
Na telefonie efekty obrazu mogą być za ciężkie, więc później ustawienie „jakość grafiki”.

## Do zrobienia przez autora

### 1. Panorama 360° (tło w oddali): POTRZEBNA (żeby było jak na koncepcie)

Ogromna jaskinia z rusztowaniami, mostami i światłami w oddali (jak na obrazku koncepcyjnym).
Opis do Skybox AI poniżej. Gra użyje jej jako tła za szybem.

Narzędzie do panoram, np. **Skybox AI** (Blockade Labs). Sprawdź w regulaminie,
czy darmowy plan pozwala użyć obrazu w grze. Opis:

```
A vast underground dwarven mine cavern, stylized hand-painted fantasy art,
deep turquoise and teal atmospheric depths, tall wooden mining scaffolding towers
and rope bridges at many levels, a natural stone arch in the distance,
mine cart rails with carts full of gold, warm orange lanterns scattered on every level,
glowing purple and turquoise crystals in the purple-brown rock walls,
bottomless abyss below, no characters, no text
```

Pobierz jako **JPG**, panorama **equirectangular** (proporcje 2:1), np. 4096×2048.
Plik wrzuć do `public/arenas/`.

### 2. Przedmioty w Meshy (Text to 3D, tekstura 1024, Remesh ok. 1 500–3 000 ścian)

Najbardziej przydadzą się teraz: **latarnia**, **kryształy**, **wagonik** (na pomoście),
**żelazne okucie narożnika płyty**, ewentualnie **drewniany pomost** jako model.

| Przedmiot | Opis do Meshy |
|---|---|
| Wagonik z rudą | `Stylized fantasy wooden mine cart with iron bands on small wheels, filled with gold ore and glowing blue crystals, hand-painted texture style, game asset, isolated single object` |
| Latarnia | `Stylized fantasy dwarven iron mining lantern with warm glowing glass, hand-painted texture style, game asset, isolated single object` |
| Kryształy | `Stylized fantasy cluster of glowing blue crystals growing from a rock, hand-painted texture style, game asset, isolated single object` |
| Kowadło | `Stylized fantasy dwarven iron anvil on a tree stump with a hammer, hand-painted texture style, game asset, isolated single object` |
| Beczki i skrzynie | `Stylized fantasy stack of wooden barrels and crates with iron bands, hand-painted texture style, game asset, isolated single object` |

Pliki wrzuć do `public/models/`. Claude rozstawi je wokół planszy (np. zamiast zastępczych kryształów).

## Tło pod stałą kamerę (2026-12-16)

Kamera jest nieruchoma i patrzy z góry pod kątem ok. 45°, więc tło musi być namalowane **z tej samej perspektywy**,
z **pustym, ciemnym środkiem** (tam stoi plansza 3D). Opis, który dał dobry wynik w ChatGPT (dołączony obrazek menu jako wzór stylu):

```
Create a background painting for a 3D fantasy chess game. Use the art style of the attached image: hand-painted, stylized fantasy game art, rich saturated colors, strong warm and cool lighting, painterly details.
Scene: the inside of a huge dwarven mine shaft, seen FROM ABOVE, looking DOWN at about a 45-degree angle into the depth (a high, downward-looking camera, not an eye-level view).
Composition: the CENTER (about 60% of the width, 15–85% of the height) stays EMPTY: only the dark abyss with a soft turquoise glow far below (a 3D chessboard goes there). Around the edges: rock walls going down, wooden scaffolding, platforms and ladders, mine rails with a cart, warm lanterns, purple crystals. Top: the far wall with walkways and small lights. Bottom: near rock edges falling into the abyss, turquoise glow, embers.
Do NOT include: chessboard, chess pieces, characters, chains, text, logos, symbols, UI, vignette frame.
Format: wide landscape, 16:9, high resolution.
```
Ten sam schemat posłuży dla aren pozostałych ras (zmienić tylko opis miejsca).

## Plansza: lewitująca skała (2026-12-16)

Plansza to kawał skały unoszący się nad otchłanią, na 4 łańcuchach (`MinePlatform` w `MineArena.tsx`):
- skała generowana w kodzie (`src/components/arena/rock.ts`, funkcja `makeRock`): płaski wierzch, kanciasty spód,
- pola wyrzeźbione w kamieniu (`StoneBoard` w `Board.tsx`): jasne = jasny kamień (faktura Rock030 bez koloru zdjęcia),
  ciemne = łupek Rock030, między polami żłobienia,
- kamienne obramowanie (`CarvedRim`) z przerwami tam, gdzie wchodzą mosty,
- małe odłamki skał obok (`FloatingRocks`),
- mosty z lewitujących kamiennych płyt (`Bridge`), kamienne słupki z latarenkami przy planszy.

## Brama, most i nowe pola (2026-12-25)

Zastępuje wcześniejsze mosty ze skał i pola ze zdjęć kamienia:
- **Brama krasnoludów** po każdej stronie (`src/components/arena/MineGate.tsx`): kamienny budynek na wiszącej skale,
  złoty młot nad drzwiami, w środku blask kuźni. Armia czeka w środku i wychodzi po kolei (`MINE_GATE`).
- **Kamienny most** ze złotymi wstawkami, słupkami i łańcuchami.
- **Pola** malowane w kodzie (`tiles.ts`): piaskowiec i łupek ze złotymi ćwiekami.
