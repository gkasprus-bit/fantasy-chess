# Licencje i źródła materiałów

Spis wszystkiego, czego nie zrobiliśmy sami od zera. Ważne przed wydaniem gry.

| Co | Skąd | Licencja | Uwagi |
|---|---|---|---|
| Tekstury kamienia, skały, gruntu, drewna (`public/textures/`) | [ambientCG](https://ambientcg.com) | **CC0**: wolno wszędzie, także komercyjnie, bez podawania autora | Travertine009, Marble006, PavingStones142, Rock030, Ground068, Wood098, Metal064, Rust009 (1K JPG) |
| Modele 3D postaci i broni (`public/models/`) | Meshy (generowane przez autora) | zależy od planu Meshy: darmowy = **CC BY 4.0** (trzeba podać „Meshy”), płatny = pełne prawa | przed wydaniem: płatny plan albo „Modele: Meshy” w napisach |
| Biblioteka `@supabase/supabase-js` (połączenie z serwerem) | Supabase | **MIT**: wolno wszędzie, także komercyjnie | konta i ranking |
| Obrazy menu (`public/menu/menu-tlo.jpg`, `wybor-rasy.jpg`) | ChatGPT (OpenAI), wygenerowane przez autora | jak tło kopalni: **sprawdzić warunki przed wydaniem** | |
| Czcionki Cinzel i Cinzel Decorative (pakiety `@fontsource/cinzel`, `@fontsource/cinzel-decorative`) | The Cinzel Project Authors | SIL Open Font License 1.1: wolno używać w grze, także płatnej | https://github.com/NDISCOVER/Cinzel |
| Tło kopalni (`public/arenas/kopalnia-panorama.jpg`) | ChatGPT (OpenAI), wygenerowane przez autora | wg regulaminu OpenAI prawa do wyników ma użytkownik; **sprawdzić aktualne warunki przed wydaniem** | |
| Tło cmentarza (`public/arenas/cmentarz-panorama.jpg`) | ChatGPT (OpenAI), wygenerowane przez autora | jak wyżej: **sprawdzić warunki przed wydaniem** | |
| Dźwięki (też róg przy szachu, gong przy macie) | zrobione w kodzie (`src/game/sound.ts`) | nasze | |
| Muzyka (4 motywy) | komponowana na bieżąco w kodzie (`src/game/music.ts`), bez plików | nasza | |
| Efekty cząsteczkowe, tekstury runiczne | zrobione w kodzie | nasze | |
| Biblioteki programistyczne (React, Three.js, chess.js itd.) | npm | MIT i podobne, wolne | |
| Stockfish (poziom Ekstremalny) | Stockfish.js 19 lite z npm, **tylko na serwerze** (`supabase/functions/engine/`) | **GPL v3**: cały folder funkcji `engine` jest na GPL, z plikiem `COPYING.txt` i linkami do źródeł. Gra (`src/`) nie zawiera Stockfisha, więc jej GPL nie dotyczy | ✔ |
