# Arena krasnoludów: kopalnia

Decyzja (2026-12-15): **opcja C**, czyli prawdziwe 3D blisko planszy + panorama 360° w oddali.

## Co już jest (zrobione w kodzie, bez plików)

Plik: `src/components/arena/MineArena.tsx`, tekstury malowane w kodzie: `src/components/arena/textures.ts`.

- Plansza z **kamiennych płyt** (jasne i ciemne, z pęknięciami), 4 warianty płyt.
- **Ciemna kamienna rama** z brązową krawędzią i **świecącymi runami**.
- **Skalny podest** pod planszą, dno jaskini, skalne ściany.
- **5 drewnianych stempli kopalnianych** z latarniami (4 dają prawdziwe, migoczące światło).
  Nic nie stoi z przodu, żeby nie zasłaniać planszy.
- **Świecące kryształy** (niebieskie) przy ścianach.
- **Pył** unoszący się w powietrzu, ciepłe światło, mgła w głębi.
- Kamera nie może się oddalić poza jaskinię.

Arena jest wybierana według rasy **białych** (`src/game/arenas.ts`). Rasy bez areny mają „Salę treningową”.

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

### 1. Panorama 360° (tło w oddali)

Narzędzie do panoram, np. **Skybox AI** (Blockade Labs). Sprawdź w regulaminie,
czy darmowy plan pozwala użyć obrazu w grze. Opis:

```
Interior of a vast underground dwarven mine cavern, rough rock walls,
wooden support beams and scaffolding, glowing orange lanterns, mine cart rails
disappearing into dark tunnels, veins of gold and glowing blue crystals in the rock,
distant forges with warm light, stylized hand-painted fantasy art,
warm torchlight, deep atmospheric darkness, no characters, no text
```

Pobierz jako **JPG**, panorama **equirectangular** (proporcje 2:1), np. 4096×2048.
Plik wrzuć do `public/arenas/`.

### 2. Przedmioty w Meshy (Text to 3D, tekstura 1024, Remesh ok. 1 500–3 000 ścian)

| Przedmiot | Opis do Meshy |
|---|---|
| Wagonik z rudą | `Stylized fantasy wooden mine cart with iron bands on small wheels, filled with gold ore and glowing blue crystals, hand-painted texture style, game asset, isolated single object` |
| Latarnia | `Stylized fantasy dwarven iron mining lantern with warm glowing glass, hand-painted texture style, game asset, isolated single object` |
| Kryształy | `Stylized fantasy cluster of glowing blue crystals growing from a rock, hand-painted texture style, game asset, isolated single object` |
| Kowadło | `Stylized fantasy dwarven iron anvil on a tree stump with a hammer, hand-painted texture style, game asset, isolated single object` |
| Beczki i skrzynie | `Stylized fantasy stack of wooden barrels and crates with iron bands, hand-painted texture style, game asset, isolated single object` |

Pliki wrzuć do `public/models/`. Claude rozstawi je wokół planszy (np. zamiast zastępczych kryształów).
