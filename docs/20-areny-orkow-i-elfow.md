# Areny orków i mrocznych elfów (2026-12-19)

Decyzja autora: orkowie, **obóz wojenny**; elfy, **fioletowy zamek nocą**. Obie areny są zrobione w kodzie jak cmentarz
(3D przy planszy), a daleko jest niebo w nieskończoności (`SkyPanorama`). Dopóki autor nie wygeneruje obrazów,
niebo jest **namalowane w kodzie** (`paintedSky`: kolory, poświata, gwiazdy, sylwetki gór).

## Obóz wojenny orków (`src/components/arena/OrcArena.tsx`)
- Plansza z **desek** (jasne i opalone), na drewnianym podeście z belkami i **żelaznymi kolcami**,
  **kosze z ogniem** w rogach, rampy z desek.
- Wokół: **palisada** z zaostrzonych pali, dwie **bramy** z wieżyczkami, czaszkami i pochodniami (armie wychodzą
  z bram), namioty ze skór, 4 **totemy** z czaszkami i rogami, 4 czerwone **sztandary** falujące na wietrze,
  2 wielkie **ogniska** z iskrami. Zmierzch: pomarańczowo-czerwone niebo.
- Muzyka: bębny wojenne i róg (`camp` w `src/game/music.ts`).

## Zamek mrocznych elfów (`src/components/arena/ElfArena.tsx`)
- Plansza z **białego i fioletowo-czarnego kamienia** (połysk), na podwyższeniu z czarnego marmuru
  ze srebrną obwódką, **kryształowe kosze** w rogach.
- Taras z fioletowych płyt ze srebrem (od 2026-12-25; posągi, fontanna, drzewa i lampy są w `ElfProps.tsx`) z **balustradą**, 6 smukłych **kolumn ze świecącymi kryształami**, za tarasem
  **wieże zamku** z fioletowymi oknami, latające fioletowe iskierki. Noc z dużym księżycem.
- Armie **wyłaniają się z dwóch portali** (srebrny pierścień z wirującym fioletowym światłem): figura rośnie z niczego.
- Muzyka: chór, harfa i flet (`castle`).

## Wspólne
- Wejście armii: krypty, bramy i portale to jeden mechanizm (`DoorEntrance`, `doorPath` w `src/game/choreography.ts`),
  różnią się tylko ustawieniami (`CRYPTS`, `GATES`, `PORTALS`). Portale: `appear` = figura rośnie przez 0,7 s.
- Szybkość: dalekie płomienie i kryształy świecą bez własnej lampy (mniej świateł = szybciej na telefonie).
  Na komputerze Claude'a 60 FPS na obu arenach.

## Obrazy tła (autor, ChatGPT), wstawione 2026-12-19
- `public/arenas/oboz-panorama.jpg` i `zamek-panorama.jpg` (oryginały PNG w `modele-zrodlowe/arenas/`).
- Na tych obrazach wieże i sztandary są namalowane blisko, więc obraz obiega niebo **4 razy** (`copies={4}`,
  wszystko o połowę mniejsze niż przy 2) i jest przesunięty o pół obrazu (`offset={0.5}`): środek obrazu
  (twierdza / miasto) jest na wprost gracza, a styk krawędzi z boku. Horyzont na obrazach: ok. 65% od góry.
- W zamku usunięte wieże 3D: zasłaniały dużo ładniejsze namalowane miasto.

## Opisy użyte w ChatGPT
Tak jak przy cmentarzu: **szeroki obraz 2:1** (np. 2048×1024), horyzont trochę poniżej środka (ok. 53% od góry),
dolna część to płaska, zamglona ziemia (bez dużych obiektów na dole), **lewa i prawa krawędź pasują do siebie**.
Gotowe pliki wrzuć do `public/arenas/` jako `oboz-panorama.png` i `zamek-panorama.png` (Claude przerobi na JPG).

Opis dla obozu orków:
```
A wide 2:1 seamless panoramic background for a fantasy game, hand-painted stylized art (chunky, saturated,
painterly like a classic fantasy strategy game, but original). Dusk over a vast orc war encampment seen from
inside it: in the distance jagged dark mountains and a crude fortress of dark timber and iron spikes on a hill,
countless campfire lights and smoke columns rising, red war banners on tall poles, watchtowers of lashed logs.
Sky: fiery orange and red sunset fading to dark purple at the top, a few early stars. The horizon sits slightly
below the middle of the image; the lower part is a flat, dusty, smoky plain with no large objects.
No characters, no text, the left and right edges must match seamlessly.
```

Opis dla zamku elfów:
```
A wide 2:1 seamless panoramic background for a fantasy game, hand-painted stylized art (chunky, saturated,
painterly like a classic fantasy strategy game, but original). Night view from a high castle terrace of the dark
elves: in the distance a gothic city of slender black spires with violet glowing windows and crystal tips,
floating violet crystals, a huge pale moon with a soft halo, deep blue-violet starry sky, misty purple mountains
and a valley far below. The horizon sits slightly below the middle of the image; the lower part is soft purple
mist and clouds with no large objects. No characters, no text, the left and right edges must match seamlessly.
```
