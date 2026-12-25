# Postacie mrocznych elfów: opisy do Meshy

Opisy do wklejenia w **tryb Agenta** w Meshy, po jednej figurze naraz (tak jak przy innych rasach).

## Pomysł na rasę

Mroczne elfy to smukła, elegancka i groźna rasa z podziemnych pałaców z czarnego kamienia.
Kolory: **czarny obsydian, fiolet i srebro**, fioletowe kryształy. Skóra **jasnoszara jak popiół**,
włosy **białe lub srebrne**, oczy fioletowe (ze źrenicami).

Ważne, żeby było **własne**, a nie jak nocne elfy z WoW:
- **bez fioletowej ani niebieskiej skóry** i bez świecących oczu bez źrenic,
- **bez bardzo długich uszu** sterczących do tyłu (zwykłe, spiczaste elfie uszy),
- **bez pantery jako wierzchowca, bez półksiężyców, sów, opasek na oczy, rogów i skrzydeł**
  (to znaki nocnych elfów i Illidana).

| Figura | Postać | Znak szachowy | Szkielet |
|---|---|---|---|
| Pionek | **Strażniczka cienia**: smukła wojowniczka z zakrytą twarzą | najmniejsza | człowiek |
| Wieża | **Obsydianowy strażnik**: żywy posąg z czarnego kamienia | smukła elfia wieżyczka na ramionach | człowiek |
| Skoczek | **Jeździec na kryształorogu**: czarny koń z fioletowym kryształowym rogiem | koń | czworonóg |
| Goniec | **Wyrocznia**: czarodziej w długich szatach | wysokie spiczaste nakrycie głowy ze srebra | człowiek |
| Hetman | **Pani Cieni**: wysoka królowa w sukni i zbroi | korona ze srebrnych cierni | człowiek |
| Król | **Król Cieni**: najwyższy, w czarno-srebrnej zbroi | największa korona | człowiek |

Wysokości w grze (ustawia Claude): pionek 0,85, wieża 1,0, skoczek 1,05, goniec 1,05, hetman 1,15, król 1,3.

## Ustawienia (tak samo jak przy innych rasach)

- Obrazek **Nano Banana**, 3D **Meshy 7.5**, tekstura **1024**, low-poly.
- Jako **referencję stylu** dołącz obrazek któregoś krasnoluda, żeby styl był ten sam.
- **Puste dłonie, bez broni.** Broń robimy osobno (lista na dole).
- **Skoczek** to czworonóg: przy riggingu wybierz **zwierzę czteronożne (quadruped)**.
  Reszta: zwykły szkielet człowieka (**Mixamo**).
- Pobieranie: **glb**, szkielet **Mixamo**, **Z skórą**, animacje **„Wszystko dodane”**, **Pojedynczy plik**.
- Dodawaj z biblioteki animacji, co się da: **Idle, Walk, Attack, Hit, Death**.
  Na razie większość postaci ma tylko chód i bieg, a im więcej animacji, tym żywsza gra.

## Pionek: Strażniczka cienia

```
Create a 3D game character for a mobile chess game: the PAWN piece of a dark elf army.
Same art style as my dwarf characters: stylized, chunky proportions, hand-painted.

Character: a slim dark elf warrior woman with pale ash-grey skin,
long white hair in a tight braid and pointed elf ears of normal length.
A dark-violet cloth mask covers the lower half of her face, violet eyes with pupils.
She wears light black lacquered armor with silver filigree and a short dark-violet cape.
Empty hands, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (quick sword slash), hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Wieża: Obsydianowy strażnik

```
Create a 3D game character for a mobile chess game: the ROOK piece of a dark elf army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a tall living statue carved from polished black obsidian,
with silver inlays and glowing violet crystals growing from its joints.
Its shoulders and head form the top of a slender elven watchtower
with pointed battlements, so it clearly reads as a chess rook.
Huge stone fists, no weapon. A smooth mask-like face with violet light in the eyes.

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
  hit reaction, death (cracks and falls)

Export: one GLB file with the model, the skeleton and all animations.
```

## Skoczek: Jeździec na kryształorogu

```
Create a 3D game character for a mobile chess game: the KNIGHT piece of a dark elf army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a slender black horse with a long silver-white mane
and a single sharp violet crystal horn on its forehead,
wearing elegant black and silver armor plates.
On its back sits a dark elf rider with pale ash-grey skin and white hair,
in black armor and a dark-violet cloak, holding the reins with both hands, no weapon.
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

## Goniec: Wyrocznia

```
Create a 3D game character for a mobile chess game: the BISHOP piece of a dark elf army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a dark elf oracle with pale ash-grey skin, long silver hair
and pointed elf ears of normal length, violet eyes with pupils.
He wears long flowing black and dark-violet robes with silver embroidery
and a tall pointed silver headdress shaped like a spearhead,
with a violet crystal on the front, so it clearly reads as a chess bishop.
Small violet crystals hang from his belt. Empty hands, no staff, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- robes end above the ankles, feet visible
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (casting a spell with both hands),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Hetman: Pani Cieni

```
Create a 3D game character for a mobile chess game: the QUEEN piece of a dark elf army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a tall, elegant dark elf queen with pale ash-grey skin,
long silver-white hair in a high braid and pointed elf ears of normal length,
violet eyes with pupils. She wears a black and dark-violet gown
combined with sleek silver armor on the shoulders and chest,
and a crown of silver thorns with violet gems.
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
- animations: idle, walk, attack (spear thrust), hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Król: Król Cieni

```
Create a 3D game character for a mobile chess game: the KING piece of a dark elf army.
Same art style as my dwarf characters: stylized, chunky, hand-painted.

Character: a tall, proud dark elf king, the tallest piece of the army,
with pale ash-grey skin, long white hair and pointed elf ears of normal length,
violet eyes with pupils. He wears ornate black plate armor with silver filigree
and violet crystals, a long dark-violet cloak with a high collar,
and a tall spiked silver crown. No blindfold, no horns, no wings.
Empty hands, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (heavy two-handed sword swing),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Broń (Text to 3D, bez rigu, tekstura 1024, potem Remesh ok. 1 500)

> **Już niepotrzebne (2026-12-25):** broń jest zrobiona w kodzie, patrz [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md).

Wieża i koń skoczka walczą bez broni.

- **Pionek:** krótka zakrzywiona szabla
  ```
  A stylized hand-painted dark elf short sabre: a slim curved black steel blade
  with silver edges and a violet crystal in the hilt. Game asset, no base, original design.
  ```
- **Goniec:** kostur z kryształem
  ```
  A stylized hand-painted dark elf oracle staff: a slim black staff with silver spirals
  and a large floating violet crystal held in silver claws at the top.
  Game asset, no base, original design.
  ```
- **Hetman:** smukła włócznia z zakrzywionym ostrzem
  ```
  A stylized hand-painted dark elf queen spear: a long slim black shaft with silver rings
  and a long curved silver blade with a violet crystal at its base.
  Game asset, no base, original design.
  ```
- **Król:** dwuręczny miecz
  ```
  A stylized hand-painted dark elf two-handed greatsword: a long slightly curved
  black steel blade with silver runes, an ornate silver crossguard with violet crystals.
  Game asset, no base, original design.
  ```
