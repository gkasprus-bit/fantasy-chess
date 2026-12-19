# Technologia, czyli z czego budujemy grę

## Decyzja ✅ (ustalone 2026-12-12)

Gra w **pełnym 3D** (kamera zza planszy), zbudowana jako aplikacja webowa w **React**,
a na końcu zapakowana w aplikację na telefon.

| Narzędzie | Do czego | Kiedy |
|---|---|---|
| **Node.js** | „Silnik”, na którym działają wszystkie poniższe narzędzia | od razu |
| **React + TypeScript** | Cała aplikacja: menu, przyciski, ekrany | od razu |
| **Vite** | Uruchamia grę na komputerze i „składa” ją do wydania | od razu |
| **React Three Fiber + Drei** | Scena 3D: plansza, postacie, światło, kamera | od razu |
| **chess.js** | Pilnuje zasad szachów. Wersja przypięta na sztywno (1.4.0), bo silnik używa jego funkcji wewnętrznych | Etap 1 |
| **Własny silnik** (`src/game/ai/`) | Przeciwnik komputerowy. Nie Stockfish: jego licencja GPL wymusza otwarty kod i koliduje z App Store | Etap 4 (zrobione) |
| **Stockfish na serwerze** (`supabase/functions/engine/`) | Tylko poziom Ekstremalny: gra wysyła pozycję, serwer odpowiada ruchem (ok. 1–2,5 s). Bez internetu gra przechodzi na Trudny | 2026-12-19 |
| **Capacitor** | Zamienia grę w aplikację na Androida i iPhone'a | Etap 6 |
| **@react-three/postprocessing** | Efekty obrazu: poświata, cienie w zakamarkach, winieta | od teraz |
| **Supabase** | Konta graczy i gra online (gotowy serwer do wynajęcia) | Etap 7 |

## Dlaczego tak? (prostym językiem)

- **React**: aplikację składa się z „klocków” (komponentów). Autor projektu lubi Reacta.
- **React Three Fiber**: to Three.js (najpopularniejsze narzędzie 3D w przeglądarce)
  w wersji dla Reacta. Plansza i postacie to też „klocki”.
- **Vite zamiast Next.js**: Next.js jest do stron z serwerem (sklepy, blogi).
  Aplikacja na telefon nie ma serwera, więc Next.js tylko by przeszkadzał.
  Vite to lekkie „opakowanie” dla Reacta. Kod piszemy w zwykłym React.
- **Bez Godot/Unity**: wymagałyby klikania w dużym edytorze przez autora.
  Tu Claude może napisać całą grę sam, a autor testuje w przeglądarce.

## Zasada budowy kodu (ważne na przyszłość)

Ruch na planszy zawsze przechodzi przez **jedno miejsce** w kodzie, niezależnie
od tego, kto go wykonał (gracz, komputer, przeciwnik online). Dzięki temu
gra z komputerem i gra online dadzą się później łatwo dołożyć.

## Grafika 3D

Modele postaci w formacie **GLB/glTF** (standardowy format 3D dla przeglądarek).
Na start są proste figurki zastępcze, a potem prawdziwe postacie (szczegóły w [04-grafika.md](04-grafika.md)).
Postacie muszą być „lekkie” (low-poly), bo na telefonie jest naraz 32 figury.

## Płynność gry (pomiar z 2026-12-15)

- Najwięcej kosztuje: **ostrość obrazu** i efekt **ambient occlusion**. Tło kopalni prawie nic.
- Ostrość jest ograniczona do 1,5 (`src/game/quality.ts`), na niskiej grafice do 1.
- Przycisk „Grafika: wysoka / niska”: niska wyłącza ambient occlusion i wygładzanie krawędzi.
  Telefony (ekran dotykowy) startują na niskiej.
- Tekstury modeli: maks. 1024 punkty, JPEG. Skrypt: `python3 narzedzia/zmniejsz-modele.py`
  (zmniejsza tylko nowe pliki, oryginały kopiuje do `modele-zrodlowe/`, poza gitem).
- Kamera **obraca się** wokół planszy (od 2026-12-16 znowu; przez chwilę była stała). Startuje za białymi,
  na pionowym ekranie wyżej i dalej. Obiektyw 34° (węższy niż zwykle, mniej zniekształceń).
- Tło kopalni to obraz na walcu 360° (`kopalnia-panorama.jpg`), szew wygładzony w kodzie.
- Plansza to 2 sklejone kształty (deski, kamienie), a nie 128 osobnych. Powtarzalne drobiazgi (nity, kropki ruchów)
  rysujemy hurtem (instancing). Cel: jak najmniej osobnych elementów na klatkę (pomiar: `__gl.info` w trybie dev).
- Filtrów nasycenia i kontrastu nie używamy: razem robiły czarne plamy na prawdziwej karcie graficznej.

## Jak będzie wyglądał folder projektu (plan)

```
szachy/
├── index.html        ← punkt startowy aplikacji
├── package.json      ← lista użytych narzędzi
├── src/              ← kod gry (React)
│   ├── components/   ← „klocki”: plansza, figury, menu
│   └── game/         ← logika gry (zasady, ruchy)
├── public/models/    ← modele 3D postaci
└── docs/             ← ta dokumentacja
```
