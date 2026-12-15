# Instrukcja: krasnolud-pionek w Meshy

**Meshy** to strona internetowa, która z opisu słownego albo obrazka robi **model 3D**.
Tu zrobimy pierwszego prawdziwego krasnoluda do gry.

Informacje o cenach i licencji sprawdzone 2026-12-12. Mogą się zmienić, więc patrz na stronę
[meshy.ai/pl/pricing](https://www.meshy.ai/pl/pricing).

---

## Zanim zaczniesz: koszty i licencja (ważne!)

| Plan | Cena | Kredyty | Licencja |
|---|---|---|---|
| **Free** (darmowy) | 0 zł | ok. 100 / miesiąc | **CC BY 4.0**: wolno użyć w grze, ale trzeba podać, że model zrobił Meshy; modele są publiczne |
| **Pro** | ok. 20 USD / miesiąc | ok. 1000 / miesiąc | modele prywatne, pełne prawo do użytku komercyjnego |

- **Na test wystarczy plan darmowy.**
- Niektóre recenzje piszą, że na darmowym planie pobieranie plików jest ograniczone.
  Jeśli Meshy nie pozwoli pobrać pliku, napisz do Claude, wtedy zdecydujemy, co dalej.
- Przed wydaniem gry w sklepie warto przejść na płatny plan (albo podać „Modele: Meshy”
  w napisach końcowych gry, jeśli zostaniemy przy darmowym).

---

## Krok 1: Załóż konto

1. Wejdź na **meshy.ai**.
2. Kliknij **Sign up / Zarejestruj się** (prawy górny róg).
3. Najprościej: **Continue with Google**, czyli logowanie kontem Google.

## Wariant A: tryb Agenta (rozmowa z AI w Meshy)

Meshy ma tryb **Agent**: piszesz do niego jak do czatu, a on sam robi model.
Wklej w okienko agenta tę wiadomość (wersja z animacjami, uzgodniona 2026-12-12):

```
Create a 3D game character for a mobile chess game (it will be the pawn piece).

Character: a stylized fantasy dwarf warrior, short and stocky, with a big braided
red beard, a horned steel helmet, a one-handed axe in his right hand and a plain
round wooden shield (no emblem) on his left arm. Chunky proportions, oversized
hands and weapon.

Style: hand-painted textures, bold saturated colors, original design
(not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal under the feet
- fully textured
- lightweight for mobile: remesh to about 5,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton
- add these animations: idle (breathing), walk, attack (axe swing),
  hit reaction, death (falls down)
- keep the axe and shield attached to the hands during animations

Export:
- one GLB file that contains the model, the skeleton and all animations
- also a GLB of the model without animations, as a backup
```

**Wybór modelu obrazka (Nano Banana / GPT Image):** agent najpierw rysuje obrazek
postaci, a potem robi z niego 3D. Rekomendacja: **Nano Banana w najwyższej wersji**
(np. „Pro”), bo dobrze trzyma ten sam styl przy kolejnych postaciach. Jeśli wynik
się nie podoba, spróbuj **GPT Image w najwyższej wersji**. Ważne, żeby dla wszystkich
postaci używać potem **tego samego** modelu (spójny styl).

Potem: wybierz najładniejszą wersję (patrz Krok 4, co sprawdzić),
pobierz plik **GLB** (Krok 7) i wrzuć go do gry (Krok 8).
Jeśli agent o coś dopyta albo nie umie czegoś zrobić (np. remesh),
dokończ to ręcznie według kroków poniżej.

## Wariant B: ręcznie, krok po kroku

## Krok 2: Wybierz „Text to 3D” (z tekstu na 3D)

1. Po zalogowaniu znajdź opcję **Text to 3D**.
2. Zobaczysz pole do wpisania opisu (tzw. **prompt**).

## Krok 3: Wklej opis krasnoluda

Skopiuj **cały** tekst poniżej i wklej w pole opisu
(po angielsku, bo AI rozumie go najlepiej):

```
Stylized fantasy dwarf warrior, short and stocky, big braided red beard,
horned steel helmet, one-handed axe in right hand, plain round wooden shield
on left arm, chunky proportions, oversized hands and weapon,
hand-painted texture style, bold saturated colors, game character,
full body, standing in A-pose, facing forward, plain background
```

Jeśli jest pole **Negative prompt** (czego NIE chcemy), wpisz:

```
realistic, photo, text, logo, emblem, extra limbs, base, pedestal
```

**Dlaczego tak?**
- *„plain round wooden shield”*: tarcza bez herbu, bo kolor drużyny dodamy w grze.
- *„A-pose”*: postać stoi z lekko rozłożonymi rękami. Dzięki temu później łatwo dodać animacje.
- *„no base, pedestal”*: bez podstawki, bo podstawkę w kolorze drużyny robi już gra.
- **Nie wpisuj nazw innych gier** (WoW, Warcraft, Hearthstone).
  Opisujemy styl własnymi słowami, a postać ma być nasza.

## Krok 4: Ustawienia i generowanie

1. Jeśli jest wybór modelu AI, wybierz **najnowszy** (z najwyższym numerem wersji).
2. Jeśli jest przełącznik **Pose**, włącz go i wybierz **A-Pose**.
3. Kliknij **Generate**. Trwa to ok. minuty.
4. Meshy może pokazać kilka wersji. **Wybierz najładniejszą**. Sprawdź, czy:
   - widać twarz i brodę,
   - ma dwie ręce, dwie nogi, topór i tarczę (AI czasem robi dziwactwa),
   - z daleka jest czytelna (pomyśl: mała figurka na szachownicy w telefonie).
5. Jeśli nic się nie podoba, kliknij generowanie jeszcze raz (kosztuje kredyty)
   albo lekko zmień opis.
6. Jeśli model jest szary/bez kolorów, użyj opcji **Texture**, żeby go pomalować.

## Krok 5: Odchudź model (Remesh)

Telefon musi naraz pokazać 32 figury, więc model musi być „lekki”.

1. Znajdź opcję **Remesh**.
2. Ustaw liczbę wielokątów (**polycount / face count**) na ok. **5 000**.
3. Zatwierdź.

## Krok 6: Szkielet i animacje („Rig” i „Animate”)

1. Kliknij **Rig** i wybierz postać **człekokształtną (humanoid)**.
2. W **Animate** wybierz: spoczynek (idle), chód (walk), atak bronią (attack),
   trafienie (hit), śmierć (death). Jeśli którejś nie ma, pomiń ją, bo dodamy ją później (np. z Mixamo).
3. Pobierz wersję **z animacjami** jako GLB (Krok 7).

## Krok 7: Pobierz plik

1. Kliknij **Download**.
2. Wybierz format **GLB** (to ważne, nie FBX, nie OBJ).
3. Plik zapisze się w folderze **Pobrane**.

## Krok 8: Wrzuć plik do gry

1. Zmień nazwę pliku na: **`krasnolud-pionek.glb`**
   (kliknij plik w Finderze, naciśnij Enter, wpisz nazwę, Enter).
2. Przeciągnij plik do folderu projektu: `szachy/public/models/`.
   - Możesz go przeciągnąć prosto do VS Code: w panelu po lewej
     rozwiń `public`, potem upuść plik na folder `models`.
3. Napisz do Claude: **„model krasnoluda jest w public/models”**.
4. Claude uruchomi skrypt `narzedzia/zmniejsz-modele.py`: zmniejsza tekstury w pliku do 1024 punktów
   (JPEG), bo Meshy czasem daje 4096, a to spowalnia grę. Oryginał trafia do `modele-zrodlowe/`.

Claude wczyta go do gry w miejsce krasnoluda z brył, dopasuje wielkość
i zrobi zrzut ekranu, żebyście mogli porównać.

---

## Broń: topór i tarcza (osobne modele)

W Meshy użyj **Text to 3D** (to przedmioty, więc **bez** rigu i animacji).
Rozmiar tekstury **1024**, low-poly **„mniej”**, pobierz jako **GLB**.

Topór:
```
Stylized fantasy one-handed dwarven battle axe, single wide steel blade
with simple engraved runes, short wooden handle wrapped in leather,
hand-painted texture style, bold saturated colors, game asset,
isolated single object, plain background
```

Tarcza:
```
Stylized fantasy round wooden shield, wooden planks with a steel rim
and a steel boss in the center, no emblem, plain painted surface,
hand-painted texture style, bold saturated colors, game asset,
isolated single object, plain background
```

Pliki wrzuć do `public/models/`. Tarcza jest gładka, bo kolor drużyny nałoży gra.

## Doświadczenia z pierwszego modelu (2026-12-15)

- Agent pyta o model obrazka: wybraliśmy **Nano Banana**.
- Ekran „Obraz do 3D”: Model **Meshy 7.5**, tekstura PBR, **Dodaj low-poly: zaznaczone**.
  Low-poly ma tylko wybór **„mniej” / „więcej” ścian**: wybraliśmy „mniej” (wyszło 5000).
- **Rozmiar tekstury:** następnym razem ustaw **1024** (zostało 4096, plik wyszedł ciężki).
- Rig: sprawdź, czy postać patrzy do przodu i stoi na zielonej linii. Znaczniki:
  podbródek pod ustami (nie na środku brody), pachwina tam, gdzie zaczynają się nogi.
- Pobieranie: **format glb**, szablon szkieletu **Mixamo**, „Zaprogramowana postać” wyłączona,
  **Skóra: Z skórą**, animacje: „Wszystko dodane” (jeśli są).
- AI potrafi pominąć broń z opisu, więc broń robimy osobno.

## Ściągawka

| Po angielsku w Meshy | Co to znaczy |
|---|---|
| Text to 3D | Z opisu robi model 3D |
| Image to 3D | Z obrazka robi model 3D |
| Prompt | Opis tego, co chcesz dostać |
| Negative prompt | Czego NIE chcesz |
| Texture | Pomalowanie modelu |
| Remesh | Uproszczenie/odchudzenie modelu |
| Polycount / faces | Liczba wielokątów (im mniej, tym lżej dla telefonu) |
| Rig | Dodanie szkieletu (potrzebne do animacji) |
| Animate | Dodanie ruchu (chód, atak) |
| Credits | „Waluta” w Meshy, zużywana przy każdym generowaniu |
