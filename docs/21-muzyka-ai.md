# Muzyka z generatora AI

Do tej pory muzykę „gra” kod (`src/game/music.ts`). Autor chce zamienić ją na utwory z generatora
muzyki AI (np. Suno, Udio). Każdy utwór dostaje osobny opis. Opisy są po angielsku, bo generatory
rozumieją angielski najlepiej.

## Zasady dla każdego utworu

- **Instrumental**, bez śpiewu. W Suno zaznacz „Instrumental”.
- Długość **2–3 minuty**. Utwór będzie grał w kółko, więc nie powinien mieć wielkiego finału.
- Muzyka ma być **tłem do myślenia** nad ruchem: bez głośnych uderzeń co chwilę.
- **Bez nazw gier i kompozytorów** w opisie (np. „jak w WoW”). Generatory często tego nie przyjmą,
  a muzyka ma być nasza.
- **Licencja:** do gry, która będzie w sklepie, potrzebny jest **płatny plan** generatora (darmowe plany
  zwykle nie pozwalają na użycie komercyjne). Sprawdź to przed generowaniem utworów „na serio”.
- Z każdego opisu wygeneruj 2–4 wersje i wybierz najlepszą.
- Gotowe pliki (mp3) wrzuć do folderu `modele-zrodlowe/muzyka/` z nazwami jak niżej. Claude je zmniejszy,
  podłączy i dopilnuje, żeby płynnie zapętlały się.

## Opisy

### 1. Menu główne (`menu.mp3`)

> Epic fantasy orchestral main theme, heroic and inviting, warm brass fanfare melody, sweeping strings,
> choir pads, gentle timpani, sense of adventure before a great battle, medium tempo, polished
> video game soundtrack, instrumental, loopable

### 2. Kopalnia krasnoludów (`kopalnia.mp3`)

> Dwarven mountain hall fantasy music, deep male choir humming, low brass, steady war drums,
> hammered anvil percussion, cello ostinato, echo of a vast underground cavern, proud and sturdy,
> slow to medium tempo, instrumental, loopable background music

### 3. Cmentarz nieumarłych (`cmentarz.mp3`)

> Dark gothic fantasy ambience, haunted graveyard at night, eerie music box melody, low strings,
> distant church bells, whispering choir, slow pulsing drums, cold wind, ominous but calm,
> slow tempo, instrumental, loopable background music

### 4. Obóz wojenny orków (`oboz.mp3`)

> Tribal orc war camp fantasy music, heavy tribal drums, deep throat chanting, raw horns, war cries in
> the distance, crackling fire, primal and aggressive but steady groove, low brass stabs, medium tempo,
> instrumental, loopable background music

### 5. Zamek mrocznych elfów (`zamek.mp3`)

> Dark elf castle at night fantasy music, mysterious and elegant, harp arpeggios, ethereal female
> choir without words, shimmering crystal bells, violet magical atmosphere, soft low strings,
> subtle dark synth pads, slow tempo, instrumental, loopable background music

### 6. Sala treningowa (`sala.mp3`), gdy żadna rasa nie ma swojej areny

> Calm medieval fantasy music, lute and flute melody, soft strings, light hand percussion, cozy tavern
> warmth, thoughtful and relaxed, medium tempo, instrumental, loopable background music

## Dodatkowo (niekoniecznie)

- **Wygrana** (`wygrana.mp3`, 5–10 s): *short triumphant fantasy orchestral victory fanfare, brass and choir, instrumental*
- **Przegrana** (`przegrana.mp3`, 5–10 s): *short sad fantasy orchestral defeat sting, low strings and solo horn, instrumental*
