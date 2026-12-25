# Postacie krasnoludów: opisy do Meshy

Opisy do wklejenia w **tryb Agenta** w Meshy, po jednej figurze naraz.
Pionek już jest (krasnolud z toporem i tarczą).

## Zasady dla wszystkich figur

- **Rozpoznawalność na planszy:** każda figura ma znak jak w szachach
  (wieża: blanki, skoczek: wierzchowiec, goniec: wysoka spiczasta czapka, hetman: korona i smukła sylwetka,
  król: największa korona i najwyższa postać).
- **Ten sam styl** co pionek. Najlepiej dołącz w Meshy obrazek pionka jako **referencję**
  (przycisk „+” / dodaj obraz w okienku agenta), jeśli agent na to pozwala.
- **Puste dłonie, bez broni** (oprócz golema i jeźdźca). Broń robimy osobno, tak jak topór pionka
  (wtedy ładniej się rusza w animacjach).
- Ustawienia: obrazek **Nano Banana**, 3D **Meshy 7.5**, tekstura **1024**, low-poly.
- Pobieranie: **glb**, szkielet **Mixamo**, **Z skórą**, animacje **„Wszystko dodane”**, **Pojedynczy plik**.

Wysokości w grze (ustawia Claude): pionek 0,85, wieża 1,0, skoczek 1,0, goniec 1,05, hetman 1,15, król 1,25.

## Wieża: kamienny golem

**Zrobione (2026-12-15).** Plik `Meshy_AI_Dwarf_Rook_Golem_Rigged_20261215_animate.glb`, wysokość w grze 1,05.
Animacje w pliku: Walking, Running, Punch_Forward_with_Both_Fists. Brakuje: Idle (spoczynek) i śmierci.

```
Create a 3D game character for a mobile chess game: the ROOK piece of a dwarf army.
Same art style as my dwarf warrior pawn: stylized, chunky, hand-painted.

Character: a bulky stone golem built by dwarves, made of grey stone blocks
held together by bronze bands, with glowing orange runes carved into its chest.
Its head and shoulders form the top of a castle tower with battlements,
so it clearly reads as a chess rook. Huge stone fists, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal under the feet
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (heavy punch), hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Skoczek: krasnolud na górskim baranie

**Zrobione (2026-12-15).** Plik `Meshy_AI_Dwarf_Ram_Knight_Rig_20261215_animate.glb`, wysokość 1,0,
szkielet czworonoga. Animacje: Walking, Running. Brakuje: spoczynku, ataku, śmierci.

```
Create a 3D game character for a mobile chess game: the KNIGHT piece of a dwarf army.
Same art style as my dwarf warrior pawn: stylized, chunky, hand-painted.

Character: a dwarf rider with a red braided beard and a horned helmet, sitting
in a saddle on a big mountain ram with huge curled horns and thick fur.
The rider holds the reins with both hands, no weapon.
The ram is the main shape, so it clearly reads as a chess knight.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing on four legs, facing forward
- no base or pedestal
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it as a four-legged animal (quadruped)
- animations: idle, walk, attack (rearing up or headbutt), death (falls over)

Export: one GLB file with the model, the skeleton and all animations.
```

Uwaga: przy zwierzętach Meshy może mieć mniej animacji (np. tylko chód).
Brakujące zastąpi gra (wypad do przodu, przewrócenie się).

## Goniec: runiczny kapłan

```
Create a 3D game character for a mobile chess game: the BISHOP piece of a dwarf army.
Same art style as my dwarf warrior pawn: stylized, chunky, hand-painted.

Character: a dwarf rune priest with a long grey braided beard, wearing long
dark-blue robes with bronze trim and a tall pointed ceremonial hat
with a glowing orange rune on the front, so it clearly reads as a chess bishop.
Rune stones hang from his belt. Empty hands, no staff, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal under the feet
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 8,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (casting a spell with both hands),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Hetman: królowa-wojowniczka

```
Create a 3D game character for a mobile chess game: the QUEEN piece of a dwarf army.
Same art style as my dwarf warrior pawn: stylized, chunky, hand-painted.

Character: a proud dwarf warrior queen, sturdy and strong, with long braided
copper hair, ornate steel and gold armor, a short red cape, and a tall elegant
golden crown with pointed tips, so she clearly reads as a chess queen.
Empty hands, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal under the feet
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 10,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (powerful two-handed swing),
  hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Król: stary król krasnoludów

```
Create a 3D game character for a mobile chess game: the KING piece of a dwarf army.
Same art style as my dwarf warrior pawn: stylized, chunky, hand-painted.

Character: an old, broad-shouldered dwarf king with a very long white beard
braided with gold rings, heavy gold and steel armor, a long royal red cape
with fur collar, and a large massive gold crown with a tall central spike,
the biggest crown in the army, so he clearly reads as a chess king.
Empty hands, no weapon.

Style: hand-painted textures, bold saturated colors,
original design (not based on any existing game).

Model requirements:
- full body, standing in A-pose, facing forward
- no base or pedestal under the feet
- fully textured, texture size 1024
- lightweight for mobile: remesh to about 10,000 polygons

Animation requirements:
- rig it with a standard humanoid skeleton (Mixamo)
- animations: idle, walk, attack (heavy overhead strike), hit reaction, death (falls down)

Export: one GLB file with the model, the skeleton and all animations.
```

## Stan (2026-12-15)

- **Król** w grze: 10 000 ścian, 6 animacji (z „trafieniem”: `Hit_Reaction_1`), wysokość 1,25.
- **Miecz dwuręczny króla**: po Remesh 1 500 ścian, w prawej dłoni, ostrze do przodu.
  Uwaga: w pliku miecza rękojeść jest „u góry” (odwrotnie niż topór), stąd inny `grip` i obrót w `models.ts`.

## Broń do zrobienia potem (Text to 3D, bez rigu, tekstura 1024, Remesh ok. 1 500)

> **Już niepotrzebne (2026-12-25):** broń jest zrobiona w kodzie, patrz [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md).

- **Hetman:** młot bojowy (war hammer)
- **Król:** ciężki młot lub berło
- **Goniec:** kostur z runicznym kamieniem (rune staff)
