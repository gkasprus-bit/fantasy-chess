# Dziennik projektu

Krótki zapis każdej sesji: co zrobiliśmy i co dalej. Najnowsze wpisy na górze.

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

**Do decyzji przez autora:**
- Jaka frakcja gra czarnymi (orkowie / nieumarli / mroczne elfy / inna)?

**Następny krok:**
- Git, czyli zapisywanie wersji projektu (Claude to zaproponował).
- Wybór figury przy promocji pionka.
- Etap 2: wygoda na telefonie.
