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

## Co już działa w kodzie (2026-12-15)

- **Reżyseria ruchów** (`src/game/choreography.ts`): w każdej chwili ruchu gra wie,
  gdzie stoi postać, w którą stronę patrzy i co robi (`idle`, `walk`, `attack`, `hit`, `death`).
- Zwykły ruch: postać obraca się i idzie (0,6 s). Skoczek skacze łukiem.
- Bicie (2 s): podejście, atak, ofiara pada i znika, zwycięzca wchodzi na pole.
  Ofiara odwraca się w stronę atakującego.
- Gdy model **nie ma** animacji: zastępczy „wypad” do przodu i przewracanie się.
- Gdy model **ma** animacje: gra sama je znajdzie po nazwach (np. „Idle”, „Walking”,
  „Attack”, „Hit_Reaction”, „Death”) i odtworzy (`src/components/models/GltfCharacter.tsx`).
  Wystarczy podmienić plik GLB na wersję z animacjami.
- Przycisk w prawym dolnym rogu: **Animacje: normalne / szybkie / wyłączone**.
- Podczas animacji nie da się wykonać kolejnego ruchu.

## Animacje krasnoluda-pionka (2026-12-15)

Plik z Meshy zawiera: `Idle_9` (2 s), `Walking` (1 s), `Running`, `Double_Combo_Attack` (2,8 s),
`Fall_Dead_from_Abdominal_Injury` (3,5 s). Brak animacji trafienia, więc śmierć zaczyna się od razu.

- Bicie trwa teraz **3 s** (przy „szybkich” ok. 1,4 s). Długie animacje są **przyspieszane**,
  żeby zmieścić się w swoim momencie (atak maks. 2,6×, śmierć maks. 2,2×).
- Atak i śmierć z Meshy **przesuwają** postać (krok do przodu, upadek metr dalej).
  Gra to **wyłącza** (biodra zostają w miejscu), bo to gra decyduje, gdzie stoi postać.
- Każdy pionek oddycha w innym rytmie (losowy start animacji spoczynku).
- Zaznaczona postać się **nie unosi** (tylko pole robi się zielone).

## Efekty i dźwięki (2026-12-15)

Wszystko zrobione w kodzie, **bez plików z internetu** (w 100% nasze):

| Moment bicia | Efekt | Dźwięk |
|---|---|---|
| początek ataku | | świst zamachu |
| trafienie (od 2026-12-25) | zależy od broni, patrz [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md) | inny dla każdego rodzaju ciosu |
| trafienie (od 2026-12-25) | krew: krople, ślady na ciele, kałuża | mokry plusk |
| ofiara upada | pył przy ziemi | głuche tąpnięcie |
| ofiara znika | obłok | „puf” |
| wejście na pole | | krok |

Skoczek po skoku: mały pył i mocniejszy krok. Zwykły ruch: krok.
Pliki: `src/game/effects.ts` (kiedy i gdzie), `src/components/Effects.tsx` (cząsteczki),
`src/game/sound.ts` (dźwięki). Przycisk w prawym dolnym rogu: **Dźwięk: wł./wył.**

**Zwolnione tempo do testów:** dopisz do adresu `?slow=10`, a wszystko dzieje się 10× wolniej
(działa tylko podczas pracy nad grą, nie w wydanej wersji).

## Większa plansza i naturalne tempo (2026-12-15)

- Pola są **1,3× większe** (`SQUARE` w `src/game/coords.ts`); postacie zostały tej samej wielkości.
- Postacie chodzą **stałym tempem** (`WALK_SPEED` = 1,15 jednostki/s w `src/game/choreography.ts`):
  ruch o 1 pole trwa ok. 1,1 s, dłuższe ruchy dłużej. Skoczek zawsze skacze 0,9 s.
- **Kroki zgrane z tempem**: szybkość animacji chodu liczona z prędkości i wzrostu postaci.
- Bicie: podejście (zależnie od odległości), atak 1,55 s, trafienie po 1,2 s ataku,
  ofiara znika 1,1 s po trafieniu, zwycięzca wchodzi na pole.

## Plan

1. ✅ Krasnolud z Meshy **bez animacji** w grze, wygląd zaakceptowany.
2. ✅ Szkielet i animacje dla krasnoluda (spoczynek, chód, atak, śmierć).
3. ✅ Test: **pionek-krasnolud bije pionka-krasnoluda**, z iskrami, pyłem i dźwiękiem.
4. Gdy test się spodoba, robimy tak samo z kolejnymi postaciami.

W kodzie: React Three Fiber + `useAnimations` z biblioteki Drei odtwarza animacje z plików GLB.

## Wejście armii przed meczem (2026-12-16)

Na arenach z mostami (`entrance: true` w `src/game/arenas.ts`, na razie kopalnia) każda nowa gra zaczyna się
od wejścia: armia stoi w kolumnie na swoim moście (białe z lewej, czarne z prawej), maszeruje (2,3 jednostki/s)
pasem między dwoma pierwszymi rzędami i każda figura skręca na swoje pole. Pierwsze idą figury z najdalszych pól,
żeby nikt nie przechodził przez już stojących. Ruch typu `enter` w `choreography.ts`.
