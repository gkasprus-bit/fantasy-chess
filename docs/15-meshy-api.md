# Meshy przez API: Claude robi modele sam

API to „wejście dla programów”: program Claude'a wysyła polecenia prosto do Meshy, zamiast klikać na stronie.
Dokumentacja Meshy: https://docs.meshy.ai/en (stan z 2026-12-16).

## Dostęp

- API wymaga planu **Pro lub wyższego** (plany Free i Starter nie mogą tworzyć kluczy).
- Klucz tworzy się na stronie https://www.meshy.ai/developers/keys (pokazuje się tylko raz, skopiuj go od razu).
- Klucz jest jak hasło. **Nie wklejamy go na czacie ani do dokumentów.** Leży w pliku `.env.local`
  w folderze projektu (`MESHY_API_KEY=...`). Ten plik jest w `.gitignore`, więc nigdy nie trafi do gita.
- W ustawieniach klucza można ustawić **miesięczny limit kredytów**. Warto, dla bezpieczeństwa.

## Jak Claude robi jedną postać

1. **Obrazek** z opisu (Nano Banana, 3 kredyty). Claude pokazuje go autorowi, a autor akceptuje albo prosi o poprawki.
2. **Model 3D z obrazka** (meshy-7.5, tekstura 2K, od razu odchudzony do ok. 8 000 ścian, poza A, 30 kredytów).
3. **Szkielet**: człowiek (Mixamo) albo **czworonóg**, oba są możliwe (5 kredytów). Dostajemy też chód i bieg.
4. **Animacje** z biblioteki, kilka naraz w jednym pliku (3 kredyty za każdą). Na przykład: Idle, atak,
   reakcja na trafienie, śmierć.
5. Pobranie pliku, zmniejszenie tekstur skryptem, dodanie do gry i zrzut ekranu do oceny.

**Koszt jednej postaci: ok. 50 kredytów** (obrazek 3 + model 30 + szkielet 5 + 4 animacje 12).
Cała rasa (6 postaci) to ok. 300 kredytów, a broń ok. 35 kredytów za sztukę.
Przed każdą partią Claude podaje koszt i czeka na zgodę.

## Przydatne numery animacji (z biblioteki Meshy)

| Numer | Nazwa | Do czego |
|---|---|---|
| 0 | Idle | spoczynek |
| 4 | Attack | atak bronią |
| 97 | Left_Slash | cięcie |
| 242 | Charged_Slash | mocne cięcie |
| 214 | Punch_Forward_with_Both_Fists | cios pięściami (golemy) |
| 178 | Hit_Reaction | reakcja na trafienie |
| 8 | Dead | śmierć |
| 187 | Knock_Down | upadek |

Dla czworonogów są osobne animacje (np. koń, pies, kot). Claude sprawdzi ich numery w bibliotece przed użyciem.

## Program

`narzedzia/meshy.mjs` (opis poleceń na górze pliku). Przykład:
```
node narzedzia/meshy.mjs obrazek elfy-pionek "<opis>"
node narzedzia/meshy.mjs postac elfy-pionek meshy-robocze/elfy-pionek-1.png biped "0,21,219,178,8"
```
Obrazki i surowe modele lądują w `meshy-robocze/` (poza gitem). Numery zadań i zużyte kredyty
w `narzedzia/meshy-zadania.json`, dzięki czemu można później dodać animacje bez robienia modelu od nowa.

Sprawdzone na pionku elfów: plik z animacjami zawiera model, szkielet Mixamo i wszystkie wybrane animacje
(nazwy jak w bibliotece, np. Idle, Walk_Fight_Forward, Right_Hand_Sword_Slash, Hit_Reaction, Dead). Gra rozpoznaje je sama.

Przedmioty (broń): `node narzedzia/meshy.mjs przedmiot elfy-luk "<opis>"` (ok. 30 kredytów, 1 500 ścian).

**Ważne:** szkielety z API są w **metrach** (na stronie Meshy były w centymetrach). Kod przypinania broni
sam to przelicza, a pozycję broni nadal podajemy w centymetrach.

Animacje strzelania z łuku (224, 225, 226 Archery_Shot) celują w lewo od postaci, więc łucznik
obraca się bokiem do celu (`aimTurn: -90` w `models.ts`).

## Gdy coś się nie uda w połowie

`node narzedzia/meshy.mjs dokoncz <nazwa> <biped|quadruped> "<numery animacji>"` robi szkielet i animacje
dla modelu, który już powstał (bierze jego numer z dziennika zadań). Błąd `credit_limit_reached` oznacza
limit ustawiony na kluczu (do zmiany na stronie kluczy Meshy), a nie brak kredytów na koncie.

## Szkielet dla modelu zrobionego na stronie Meshy (2026-12-19)

`node narzedzia/meshy.mjs szkielet <nazwa> <plik.glb> <biped|quadruped>` wysyła sam plik modelu (bez numeru
zadania), 5 kredytów. Zapisuje model ze szkieletem i chodem (`public/models/<nazwa>.glb`), bieg w `meshy-robocze/`.
- Udało się: **skoczek nieumarłych** (kościany rumak) jako czworonóg → `nieumarli-skoczek.glb`.
- Nie udało się: **pionek nieumarłych** (pełzający trup). Zadanie „udane” (kredyty pobrane), ale Meshy dał tylko
  ogólny szkielet `joint_01…joint_69` bez chodu, tak jak wcześniej przy dziku orków. **Wniosek:** jeśli Meshy nie
  rozpozna czworonoga, i tak bierze 5 kredytów; dla dziwnych kształtów najpierw „Rigging Check” (1 kredyt).

## Uwagi

- Model `meshy-7` do **tworzenia kształtu** znika 31.12.2026. Używamy `meshy-7.5` (do tekstur `meshy-7` zostaje).
- Pliki z wynikami są dostępne do pobrania tylko przez kilka dni, więc Claude pobiera je od razu.
- Limity planu Pro: 10 zadań naraz.
