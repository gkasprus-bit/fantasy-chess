# Grafika postaci

Gra jest w **3D**, więc potrzebujemy **modeli 3D** (nie płaskich rysunków).
Każda rasa ma 6 postaci (pionek, wieża, skoczek, goniec, hetman, król).
Przy 4 rasach to **24 modele**. Kolor drużyny (białe/czarne) dokładamy w grze,
więc nie trzeba robić każdej postaci dwa razy.

> Uwaga: część poniżej o rysunkach PNG pochodzi z czasu, gdy gra miała być 2D.
> Dla 3D zasady są te same, tylko zamiast PNG potrzebujemy plików **GLB**.

## Test krasnoluda-pionka (2026-12-12)

Pierwszy krasnolud jest **zbudowany w kodzie z prostych brył** (kule, walce, stożki):
broda, hełm z rogami, topór, tarcza w kolorze drużyny. To nie jest docelowa grafika,
tylko sprawdzenie wielkości, kamery i ogólnego wrażenia. Wynik: na planszy wygląda czytelnie,
a telefon nie powinien mieć problemu.

**Następny test:** prawdziwy model z generatora AI 3D (np. Meshy, Tripo).
Autor musi założyć tam konto (Claude nie ma dostępu do tych stron),
wygenerować postać i zapisać plik **.glb** w folderze `public/models/`.
Claude wczyta go do gry w miejsce krasnoluda z brył.
Instrukcja krok po kroku: [08-meshy-instrukcja.md](08-meshy-instrukcja.md).

## Pierwszy prawdziwy model (2026-12-15)

- Krasnolud z **Meshy** (agent, obrazek Nano Banana, 3D: Meshy 7.5), 5000 ścian,
  szkielet w standardzie **Mixamo**, na razie **bez animacji**.
- Plik: `public/models/Meshy_AI_dwarf_warrior_rigged_20261212_animate.glb` (13,9 MB).
  Ścieżki do modeli są wpisane w `src/game/models.ts`.
- AI **pominęło topór i tarczę**. Dodamy je jako osobne modele „w dłoni”
  (lepiej dla animacji, a tarcza może mieć kolor drużyny).
- Gra sama skaluje model do wysokości ok. 0,85 pola i stawia go na środku podstawki.
- Do poprawy przed telefonem: tekstury są 4096 px, więc trzeba je zmniejszyć (np. do 1024).

## Topór i tarcza: za ciężkie (2026-12-15)

Pierwsze wersje z Meshy (Image to 3D) nie zostały odchudzone:
topór **782 000 ścian / 31,5 MB**, tarcza **1 111 000 ścian / 40,2 MB**.
Cel: topór ok. **1 500** ścian, tarcza ok. **1 000**, tekstury **1024**.
Przy przedmiotach trzeba w Meshy użyć **Remesh** (albo low-poly) przed pobraniem.

Po **Remesh** w Meshy (opcja „Naprawił” = stała liczba ścian, „Zwyczaj” = własna liczba):
topór i tarcza mają po **1 500 ścian** (~10 MB każdy, tekstury wciąż 4096).

## Jak broń jest przypięta do postaci

> **Nieaktualne od 2026-12-25.** Broń jest teraz robiona w kodzie, patrz [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md).

- W `src/game/models.ts` każda postać może mieć listę przedmiotów (`attachments`):
  plik, **kość** szkieletu (np. `mixamorigRightHand`), wielkość, punkt chwytu, przesunięcie i obrót.
- Przedmiot jest „dzieckiem” kości, więc rusza się razem z ręką w każdej animacji.
- Krasnolud-pionek: **topór** w prawej dłoni (skierowany do przodu, ostrze pionowo),
  **tarcza** na zewnętrznej stronie lewego przedramienia.
- Ustawienia dobrane na zbliżeniach z automatycznej przeglądarki (parametr `?cam=` w adresie,
  działa tylko w trybie deweloperskim).

## Najważniejsza zasada: tylko własne lub legalne grafiki

Nie wolno brać obrazków z World of Warcraft, Hearthstone itp. (ani z Google Grafika).
Należą do firmy Blizzard. Użycie ich w grze, zwłaszcza w sklepie z aplikacjami,
grozi usunięciem gry i problemami prawnymi.
Możemy za to robić **własne postacie w podobnym klimacie**. Sam styl
(kolorowe, malowane fantasy) nie jest niczyją własnością.

## Skąd wziąć grafiki: 3 drogi

### 1. Grafiki tymczasowe (na start, za darmo)
Proste symbole albo darmowe obrazki, żeby zbudować i przetestować grę.
Potem tylko podmieniamy pliki.

### 2. Generowanie przez AI
Narzędzia typu Midjourney, Leonardo, DALL·E i podobne.
- **Plus:** szybko i tanio, łatwo próbować wielu wersji.
- **Minus:** trudno uzyskać 12 postaci w **identycznym stylu**; trzeba poprawiać.
- **Uwaga:** sprawdź regulamin narzędzia, czy pozwala na użycie w grze na sprzedaż.
- W poleceniu dla AI **nie wpisuj nazw innych gier**. Opisz styl własnymi słowami, np.:
  > „stylized hand-painted fantasy dwarf warrior, chunky proportions, big axe,
  > bold colors, game character, plain background”

### 3. Grafik (artysta) na zlecenie
Np. przez Fiverr, ArtStation, polskie grupy grafików na Facebooku.
- **Plus:** najlepsza jakość i spójny styl, pełne prawa do grafik.
- **Minus:** koszt (orientacyjnie od kilkuset do kilku tysięcy zł za komplet).
- Pamiętaj, żeby w umowie było **przeniesienie praw** do użycia w grze.

**Rekomendacja:** zacząć od drogi 1, potem spróbować drogi 2, a jeśli gra się
spodoba, zamówić docelowe grafiki u artysty (droga 3).

## Wymagania techniczne dla rysunków (dla grafika albo AI)

- format **PNG z przezroczystym tłem**,
- rozmiar co najmniej **512 × 512 px** każda postać,
- postać widoczna cała, lekko z przodu i z boku,
- figury muszą być **łatwe do rozróżnienia na małym ekranie**
  (król wyraźnie inny niż hetman, pionek najmniejszy).

## Lista postaci do zrobienia

Patrz tabelki w [01-wizja-gry.md](01-wizja-gry.md).
