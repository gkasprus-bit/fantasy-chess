# Skrypty Claude'a do sprawdzania gry (zrzuty ekranu, pomiary)

Claude sprawdza wygląd i działanie gry automatyczną przeglądarką (**Playwright**), bo sam nie widzi ekranu autora.
Skrypty potrzebują działającej gry (`npm run dev`, adres http://localhost:5173) i Playwrighta zainstalowanego
w folderze tymczasowym (nie w projekcie):

```
cd <folder tymczasowy> && npm init -y && npm install playwright && npx playwright install chromium
```
Potem skopiuj tam te skrypty i uruchamiaj z tego folderu. Przeglądarka z kartą graficzną (Metal) daje prawdziwe kolory i pomiary:
`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`.

| Skrypt | Co robi |
|---|---|
| `view.mjs out.png szer wys "Rasa białych" "Rasa czarnych"` | menu → wybór ras → gra, zrzut po wejściu armii |
| `view-cam.mjs` | jak wyżej, ale z kamerą z `CAM="px,py,pz,tx,ty,tz"` (tryb dev `?cam=`) |
| `welcome.mjs` | sprawdza kolejność startu: wczytywanie → „Welcome Losers” → marsz → „Let the war begin!” |
| `perf2.mjs` | klatki na sekundę, liczba elementów na klatkę (draw calls), trójkąty |
| `click.mjs` | klika pionka i pole, sprawdza, czy ruch się wykonał |
| `shoot.mjs prefix "cam" slow czasy ruchy` | zwolnione tempo (`?slow=`) i zrzuty w wybranych chwilach bicia |
| `montage.mjs`, `stack.mjs` | sklejają kilka zrzutów w jeden obrazek (ścieżki do plików pomocniczych trzeba dostosować) |

W trybie deweloperskim gra udostępnia: `window.__game` (stan i ruchy), `window.__gl`, `__scene`, `__camera`.
