# Wizja gry

(tu rafał, robię test czy mam dostęp do edytowania w repozytorium na GH. Przy mergu jak będzie konflikt można usunąć tę linijkę. Pozdrów Grześka.)

## W jednym zdaniu

Klasyczne szachy na telefon, w których każda figura to bajkowa postać
w stylu fantasy, z kolorową, „malowaną” grafiką i efektami przy ruchach i biciach.

## Styl graficzny

Inspiracja: klimat gier takich jak World of Warcraft, Warcraft 3 czy Hearthstone, czyli:

- grube, wyraźne kształty i lekko przesadzone proporcje (duże dłonie, duże bronie),
- ciepłe, nasycone kolory,
- wygląd „ręcznie malowany”,
- drewno, kamień, złote okucia, magiczne światło.

**Ważne:** to tylko *inspiracja klimatem*. Postacie, nazwy i rysunki muszą być
**nasze własne**. Nie kopiujemy bohaterów, logo ani grafik z gier Blizzarda,
bo to ich własność i nie wolno tego używać w swojej grze
(więcej o tym w [04-grafika.md](04-grafika.md)).

## Zasady gry

Na start zwykłe, pełne zasady szachowe, bez zmian. Postacie zmieniają tylko
**wygląd**, nie sposób ruchu. Dodatkowe zasady (np. specjalne umiejętności)
można rozważyć później, jako osobny tryb.

## ✅ Zasady ras (decyzja 2026-12-15, wprowadzone 2026-12-16)

Zastępuje wcześniejsze ustalenie „rasy mogą się powtarzać”:

1. **Ta sama rasa nie może grać przeciwko sobie** (np. krasnoludy kontra krasnoludy jest zabronione).
2. Dlatego **kolor postaci zostaje jeden, oryginalny**: znika przyciemnianie armii czarnych
   (`tint` w `TEAM`, plik `src/game/races.ts`). Armie odróżnia sama rasa.
3. **Walka toczy się na arenie rasy, która zaczyna** (białe).

Wprowadzone: w menu rasa wybrana przez drugą stronę jest zablokowana („zajęta”), przyciemnianie usunięte,
pod wyborem białych widać, na jakiej arenie toczy się walka.

## Rasy ✅ (ustalone 2026-12-12)

- Jest **kilka ras**. **Każdy gracz sam wybiera swoją** przed grą.
- **Rasy mogą się powtarzać**, np. białe i czarne mogą obie grać orkami.
- Żeby przy tej samej rasie odróżnić armie, każda strona ma **kolor drużyny**:
  - **Białe**: kremowy z **złotym** obramowaniem,
  - **Czarne**: ciemny z **czerwonym** obramowaniem.
  **Postacie czarnych są przyciemnione** (decyzja 2026-12-15: bez okręgów na polu),
  później kolor drużyny będzie też na tarczach (i może na sztandarach, pelerynach).
  **Bez podstawek** (decyzja 2026-12-15): podstawka sunąca pod idącą postacią wyglądała dziwnie.
  Figury zastępcze są malowane w kolorze drużyny.
- Postacie stoją twarzą do przeciwnika (gracz widzi swoje figury od tyłu, a wrogie od przodu).

Rasy na start (w kodzie: `src/game/races.ts`):

| Rasa | Klimat |
|---|---|
| **Krasnoludy** | brody, hełmy z rogami, topory, złoto i stal |
| **Orkowie** (postacie: [16-postacie-orkowie.md](16-postacie-orkowie.md)) | zielona skóra, kolce, czerwień i ciemne żelazo |
| **Nieumarli** (arena: cmentarz) | kości, upiorna zielona poświata (postacie: [13-postacie-nieumarli.md](13-postacie-nieumarli.md)) |
| **Mroczne elfy** | smukłe, fiolet i srebro (postacie: [14-postacie-mroczne-elfy.md](14-postacie-mroczne-elfy.md)) |

### Krasnoludy: postacie (propozycja)

| Figura | Postać |
|---|---|
| Pionek | Krasnolud z toporem i okrągłą tarczą ✅ (jest wersja testowa) |
| Wieża | Kamienny golem z blankami wieży na głowie i ramionach |
| Skoczek | Krasnolud jadący na górskim baranie |
| Goniec | Runiczny kapłan w wysokiej spiczastej czapce |
| Hetman | Królowa-wojowniczka w smukłej koronie (młot osobno) |
| Król | Stary król z białą brodą i największą koroną (młot/berło osobno) |

Opisy do Meshy: [10-postacie-krasnoludy.md](10-postacie-krasnoludy.md).

Postacie dla pozostałych ras: do wymyślenia.

## Tryby gry ✅ (ustalone 2026-12-12)

Na pewno będą trzy:
1. **Na jednym telefonie**: dwie osoby na zmianę (działa).
2. **Z komputerem**: gra przeciwko telefonowi (Etap 4).
3. **Online**: z innym graczem przez internet (Etap 7).

## Areny ✅ (ustalone 2026-12-15, do zrobienia później)

- Będą **4 areny**, po jednej dla każdej rasy (tak jak 4 drużyny).
- Plansza i otoczenie zmienią się na pasujące do tematu.
- **Krasnoludy: kamienna plansza na łańcuchach nad otchłanią szybu kopalni** (zrobione, wersja 1).
- Kolejność: **najpierw postacie i animacje**, areny później.

## Co jeszcze może być w grze (pomysły na później)

- animacje ataku przy biciu figury,
- dźwięki i muzyka.

## Otwarte decyzje

- [x] Rasy: wybór dla każdego gracza, mogą się powtarzać ✅
- [ ] Nazwa gry
- [x] Widok: **pełne 3D**, kamera zza planszy, tak jakby gracz siedział przy prawdziwej szachownicy ✅ (ustalone 2026-12-12)
