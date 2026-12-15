# Animacje postaci

## Jak to działa (prostym językiem)

Żeby postać mogła się ruszać, potrzebuje **szkieletu** (tzw. **rig**): niewidzialnych „kości”
w środku modelu. **Animacja** to zapis, jak te kości się ruszają (np. zamach toporem).

Plik **GLB** może zawierać naraz: model, szkielet i animacje. Gra wybiera, którą animację odtworzyć.

## Jakich animacji potrzebuje każda postać

| Animacja | Kiedy |
|---|---|
| **Idle** (spoczynek) | Stoi na polu i lekko oddycha, rozgląda się |
| **Walk** (chód) | Idzie na nowe pole |
| **Attack** (atak) | Bije figurę przeciwnika |
| **Hit / Death** (trafienie / śmierć) | Zostaje zbita i pada |
| *(opcjonalnie)* **Victory** | Mat: zwycięska armia się cieszy |

## Scenariusz bicia (np. pionek bije pionka)

1. Atakujący **obraca się** w stronę ofiary.
2. **Podchodzi** do niej (animacja chodu).
3. **Atak**: zamach toporem, iskry, dźwięk uderzenia.
4. Ofiara **pada** (animacja śmierci), potem znika w obłoczku pyłu.
5. Atakujący **wchodzi na pole** i wraca do spoczynku.

Uwaga szachowa: pionek bije **na ukos** (po skosie do przodu), nie prosto przed siebie.
Animacja będzie więc atakiem po skosie.

Całość ok. 2 sekund. Będzie przełącznik **„szybkie animacje / bez animacji”**
(przyda się w grze online i z zegarem).

## Skąd wziąć animacje

1. **Meshy**: po wygenerowaniu modelu umie dodać szkielet (**Rig**) i animacje
   (według dokumentacji: chód, bieg i biblioteka gotowych ruchów). Do sprawdzenia, czy ma atak toporem.
2. **Mixamo** (darmowe, od firmy Adobe): automatycznie dodaje szkielet
   i ma tysiące gotowych animacji (ataki bronią, trafienia, śmierci, radość).
   Można ich używać w grach. Wymaga darmowego konta Adobe.
3. **Animator na zlecenie**: dla wyjątkowych postaci (np. smok, golem).

## Ważny trik: wspólne animacje

Postacie **człekokształtne** (krasnolud, ork, elf, szkielet) mogą mieć ten sam
rodzaj szkieletu. Wtedy **jeden zestaw animacji pasuje do wszystkich**: nie trzeba
animować każdej postaci osobno. Osobne animacje potrzebne tylko dla nietypowych
postaci (np. golem, krasnolud na baranie).

## Plan

1. Najpierw: krasnolud z Meshy **bez animacji**, sprawdzamy wygląd w grze.
2. Potem: szkielet i animacje dla tego jednego krasnoluda (spoczynek, chód, atak, śmierć).
3. Test: **pionek-krasnolud bije pionka-krasnoluda**, cały scenariusz z iskrami.
4. Gdy test się spodoba, robimy tak samo z kolejnymi postaciami.

W kodzie: React Three Fiber + `useAnimations` z biblioteki Drei odtwarza animacje z plików GLB.
