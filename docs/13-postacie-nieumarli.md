# Postacie nieumarłych: opisy do Meshy

Opisy do wklejenia w **tryb Agenta** w Meshy, po jednej figurze naraz (tak jak przy krasnoludach).

## Pomysł na rasę

Nieumarli to armia z cmentarza i krypty: **kości, szara skóra, podarte całuny, rdza,
fioletowe tkaniny i upiorna zielona poświata** (oczy, runy, pęknięcia).

Ważne, żeby było **własne**, a nie jak u Blizzarda (Plaga, Opuszczeni, Król Lisz):
- **bez lodu i niebieskiej poświaty** (to znak Króla Lisza), u nas poświata jest **zielona**,
- **bez zszywanych tłustych potworów z tasakiem** (abominacje),
- **bez elfiej łuczniczki w kapturze** (to wygląd Sylwany).

| Figura | Postać | Znak szachowy | Szkielet |
|---|---|---|---|
| Pionek | **Pełzacz**: trup chodzący na czworakach jak pająk | najmniejszy i najniższy | czworonóg |
| Wieża | **Grobowiec**: golem z nagrobków i kości | wieżyczka krypty z blankami na plecach | człowiek |
| Skoczek | **Kościany rumak**: szkielet konia z jeźdźcem w kapturze | koń | czworonóg |
| Goniec | **Kapłan grobów**: zgarbiony kapłan | wysoka spiczasta czapka z kości | człowiek |
| Hetman | **Królowa Całunu**: wysoka, smukła, z welonem | korona z czarnych cierni | człowiek |
| Król | **Król Kurhanu**: wielki szkielet w zbroi | największa korona, najwyższy | człowiek |

Wysokości w grze (ustawia Claude): pionek 0,55, wieża 1,0, skoczek 1,05, goniec 1,05, hetman 1,15, król 1,3.

## Ustawienia (tak samo jak przy krasnoludach)

- Obrazek **Nano Banana**, 3D **Meshy 7.5**, tekstura **1024**, low-poly.
- Jako **referencję stylu** dołącz obrazek któregoś krasnoluda, żeby styl był ten sam.
- **Puste dłonie, bez broni.** Broń robimy osobno (lista na dole).
- **Pionek i skoczek** to czworonogi: przy riggingu wybierz **zwierzę czteronożne (quadruped)**,
  tak jak przy baranie. Reszta: zwykły szkielet człowieka (**Mixamo**).
- Pobieranie: **glb**, szkielet **Mixamo**, **Z skórą**, animacje **„Wszystko dodane”**, **Pojedynczy plik**.
- Przy baranie Meshy dał tylko chód i bieg. Jeśli w bibliotece animacji są **Idle, Attack, Death**
  dla czworonogów, dodaj je. Jeśli nie ma, gra użyje ruchów zastępczych.

## Pionek: Pełzacz

```
Create a 3D game character for a mobile chess game: the PAWN piece of an undead army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a gaunt undead corpse that crawls on all fours like a spider.
Its arms and legs are unnaturally long and thin, bent at sharp angles,
with elbows and knees raised high above its body like spider legs.
The body stays low to the ground, the head looks forward.
Grey-green skin stretched over bones, ragged burial wrappings,
glowing green eyes and an open jaw. Small and creepy, but readable from far away.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing on all four limbs, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 6,000 polygons

Animation requirements:
- rig it as a four-legged creature (quadruped)
- animations: idle, walk (spider-like crawl), attack (lunge and bite), death (collapses)

Export: one GLB file with the model, the skeleton and all animations.
```

## Wieża: Grobowiec

```
Create a 3D game character for a mobile chess game: the ROOK piece of an undead army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a bulky golem built from old gravestones, bones and rusted iron chains,
held together by glowing green cracks of necromantic energy.
On its back and shoulders stands the top of a small stone crypt tower
with battlements, so it clearly reads as a chess rook.
Huge stone fists, no weapon. Glowing green eyes in a skull-shaped stone head.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk (heavy steps), attack (punch with both fists),
  hit reaction, death (crumbles and falls)

Export: one GLB file with the model, the skeleton and all animations.
```

## Skoczek: Kościany rumak

```
Create a 3D game character for a mobile chess game: the KNIGHT piece of an undead army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a skeletal warhorse with a mane and tail of ghostly green flames,
wearing rusted armor plates and a tattered dark-purple saddle cloth.
On its back sits a skeleton rider in a hooded, ragged cloak,
holding the reins with both hands, no weapon.
The horse is the main shape, so it clearly reads as a chess knight.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing on four legs, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it as a four-legged animal (quadruped)
- animations: idle, walk, attack (rearing up or kick), death (falls over)

Export: one GLB file with the model, the skeleton and all animations.
```

## Goniec: Kapłan grobów

```
Create a 3D game character for a mobile chess game: the BISHOP piece of an undead army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a hunched undead grave priest, skeletal face with glowing green eyes,
wearing long tattered dark-purple robes with rusted bronze trim
and a tall pointed ceremonial hat made of bone plates,
with a glowing green rune on the front, so it clearly reads as a chess bishop.
Small bones and old keys hang from his belt. Empty bony hands, no staff, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- robes end above the ankles, feet visible
- no base or pedestal under the feet
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (casting a spell with both hands),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Hetman: Królowa Całunu

```
Create a 3D game character for a mobile chess game: the QUEEN piece of an undead army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a tall, slender undead queen with pale grey skin and a bony face,
partly hidden behind a torn black lace veil, glowing green eyes.
She wears a crown of black thorns and a long tattered funeral gown
in black and dark purple, with a high bone collar.
Slim silhouette and the crown make her clearly read as a chess queen.
Empty hands, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- gown ends above the ankles, feet visible
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (sweeping strike with one arm),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Król: Król Kurhanu

```
Create a 3D game character for a mobile chess game: the KING piece of an undead army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a huge armored skeleton king, the tallest piece of the army.
Heavy rusted black-bronze armor with skull motifs, a torn royal cloak in deep purple,
and a large crown of iron spikes fused to his skull. Glowing green eyes
and a faint green glow from inside the ribcage. Empty hands, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (heavy two-handed overhead swing),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Broń (Text to 3D, bez rigu, tekstura 1024, potem Remesh ok. 1 500)

> **Już niepotrzebne (2026-12-25):** broń jest zrobiona w kodzie, patrz [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md).

Pionek, wieża i skoczek walczą bez broni (pazury, pięści, kopyta).

- **Goniec:** kostur z wiszącą latarnią pełną zielonych dusz
  ```
  A stylized hand-painted undead priest staff: a crooked dark wooden staff
  with bone decorations and an old iron lantern hanging from the top,
  glowing green inside. Game asset, no base, original design.
  ```
- **Hetman:** długa kosa
  ```
  A stylized hand-painted undead queen scythe: a long black handle wrapped in
  tattered purple cloth, a curved rusted blade with glowing green runes.
  Game asset, no base, original design.
  ```
- **Król:** ciężki dwuręczny buzdygan z głowicą z nagrobka
  ```
  A stylized hand-painted two-handed grave mace: a long iron handle
  and a heavy head made of a carved gravestone bound with rusted iron bands,
  with faint glowing green cracks. Game asset, no base, original design.
  ```
