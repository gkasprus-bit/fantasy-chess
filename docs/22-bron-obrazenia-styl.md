# Broń, obrażenia i wspólny styl postaci

Zrobione 2026-12-25, w całości w kodzie (bez Meshy, bez kredytów).

## Kto czym walczy

| Figura | Krasnoludy | Orkowie | Nieumarli | Mroczne elfy |
|---|---|---|---|---|
| Pionek | topór i tarcza (cięcie) | tasak (cięcie) | kościane pazury (cięcie) | łuk (przebicie) |
| Wieża | runiczne rękawice (zmiażdżenie) | kolczaste pięści (zmiażdżenie) | nagrobki na pięściach (zmiażdżenie) | kryształowe pięści (zmiażdżenie) |
| Skoczek | lanca (przebicie) | włócznia z kłami (przebicie) | kosa (cięcie) | glewia (przebicie) |
| Goniec | kostur z runą (magia, błękit) | kostur z czaszką (magia, ogień) | latarnia dusz (magia, zieleń) | kostur z kryształem (magia, fiolet) |
| Hetman | młot (zmiażdżenie) | dwa zakrzywione ostrza (cięcie) | dwa sierpy (cięcie) | szabla i sztylet (cięcie) |
| Król | miecz dwuręczny (cięcie) | wielki młot (zmiażdżenie) | maczuga z czaszką (zmiażdżenie) | miecz dwuręczny (cięcie) |

## Co robi który cios

| Rodzaj | Błysk | Ciało ofiary | Krew | Dźwięk |
|---|---|---|---|---|
| **Cięcie** | jasny łuk ostrza (hetman i król: dwa) | trzy skośne rany | szeroki wachlarz | zgrzyt ostrza |
| **Zmiażdżenie** | gwiazda, fala po planszy, odłamki | wielkie ciemne plamy, najmocniejszy odrzut | ciężkie krople dookoła | głuchy huk i sypiące się kamyki |
| **Przebicie** | smuga na wylot | jedna głęboka rana ze strużką | wąski strumień | syk i stuknięcie |
| **Magia** | lecący pocisk, wybuch w kolorze zaklęcia | spalone ciało z żarzącymi się brzegami | prawie wcale | narastający ton i wybuch |

- **Siła** (`POWER`): pionek 0,8, skoczek 1, goniec 1,05, wieża 1,3, hetman 1,4, król 1,5. Większa siła to większy błysk,
  więcej krwi, dalszy odrzut i głośniejszy cios. To tylko wygląd: **zasady szachów się nie zmieniają.**
- **Gońcy rzucają zaklęcie ze swojego pola** (jak łucznicy elfów), a potem idą na pole ofiary.
- Długa broń bije z większej odległości (`REACH`), żeby postacie nie wchodziły w siebie.
- Każda animacja ataku ma zmierzony moment uderzenia (`IMPACT`). Gra dopasowuje do niego tempo, więc broń trafia
  dokładnie wtedy, gdy pojawia się rana.

## Wspólny styl

`src/components/models/style.ts` „przemalowuje” wszystkie postacie tak samo:
- mierzy jasność i kolory modelu i zbliża je do wspólnych wartości (ciemne elfy, orkowie i nieumarli są jaśniejsi),
- wygładza drobny szum, zostają duże malowane kształty,
- zamiast czerni daje ciemny odcień głównego koloru postaci,
- góra postaci jaśniejsza, stopy ciemniejsze, delikatne światło na brzegach, metal mniej lustrzany.

Szczupłe postacie (`chunky` w `models.ts`: elfy i nieumarli) mają trochę większe głowy i dłonie, żeby pasowały do
krępych krasnoludów i orków.

## Gdzie co zmienić

| Co | Plik |
|---|---|
| kto ma jaką broń, rozmiar, pochylenie, siła, zasięg, moment ciosu | `src/game/weapons.ts` |
| kształty broni | `src/components/models/weaponShapes.ts` |
| trzymanie broni w dłoni (kość, kostur pionowo, lanca jeźdźca) | `src/components/models/arm.ts` |
| błyski, pociski, odłamki / smuga za bronią | `src/components/Strikes.tsx` / `src/components/models/Trail.tsx` |
| rany / krew / dźwięki | `models/wounds.ts` / `Blood.tsx` / `src/game/sound.ts` |

**Strona podglądu** (tylko podczas pracy nad grą): `http://localhost:5173/narzedzia/podglad.html` pokazuje wszystkie
24 postacie. Czas przesuwa skrypt (`window.__advance(ms)`), opis ustawień jest na górze `narzedzia/podglad.tsx`.
Z dopiskiem `?raw=1` widać modele bez wspólnego stylu.

Dawna broń z Meshy (topór, tarcza, miecz, łuk) została w `public/models/`, ale gra już jej nie wczytuje.
