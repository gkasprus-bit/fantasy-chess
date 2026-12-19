# Funkcja „engine”: Stockfish na serwerze (poziom Ekstremalny)

- `stockfish-glue.ts` i `stockfish-wasm.ts`: Stockfish.js 19 lite (jednowątkowy) z paczki npm `stockfish` 19.0.2,
  zapisany jako moduły (kod silnika bez zmian). Kod źródłowy: https://github.com/nmrugg/stockfish.js
  i https://github.com/official-stockfish/Stockfish.
- `engine.ts`, `index.ts`: nasz kod uruchamiający silnik.
- **Licencja całego tego folderu: GNU GPL v3** (`COPYING.txt`). Stockfish działa tylko na serwerze;
  gra (folder `src/`) go nie zawiera i ma własny silnik.
- Pliki silnika odtwarza skrypt z dziennika sesji 2026-12-19 (pobranie paczki npm `stockfish@19.0.2`,
  `bin/stockfish-19-lite-single.js` → `stockfish-glue.ts` (środek funkcji `e`), `.wasm` → base64).
