# Dokumentacja projektu „Fantasy Chess” (dawniej „Szachy Fantasy”)

Ten folder to **pamięć projektu**. Zapisujemy tu wszystko, co ustaliliśmy,
żeby w każdej kolejnej rozmowie z Claude można było kontynuować pracę
bez tłumaczenia wszystkiego od nowa.

## Spis plików

| Plik | O czym jest |
|---|---|
| [01-wizja-gry.md](01-wizja-gry.md) | Jaka ma być gra: styl, frakcje, postacie |
| [02-plan-krok-po-kroku.md](02-plan-krok-po-kroku.md) | Etapy pracy, od pierwszego kroku do sklepu z aplikacjami |
| [03-technologia.md](03-technologia.md) | Z czego budujemy grę i dlaczego (prostym językiem) |
| [04-grafika.md](04-grafika.md) | Skąd wziąć rysunki postaci i na co uważać |
| [05-slowniczek.md](05-slowniczek.md) | Trudne słowa wytłumaczone po ludzku |
| [06-komendy-claude.md](06-komendy-claude.md) | Podstawowe komendy Claude Code (/compact, /context, /usage, /clear) |
| [07-jak-uruchomic-gre.md](07-jak-uruchomic-gre.md) | Jak włączyć grę na komputerze i telefonie |
| [08-meshy-instrukcja.md](08-meshy-instrukcja.md) | Krok po kroku: jak zrobić model krasnoluda w Meshy |
| [09-animacje.md](09-animacje.md) | Animacje postaci: chód, atak, śmierć, scenariusz bicia |
| [10-postacie-krasnoludy.md](10-postacie-krasnoludy.md) | Opisy do Meshy: wieża, skoczek, goniec, hetman, król |
| [11-arena-kopalnia.md](11-arena-kopalnia.md) | Arena krasnoludów (kopalnia): co jest i co dorobić |
| [13-postacie-nieumarli.md](13-postacie-nieumarli.md) | Opisy do Meshy dla nieumarłych: wszystkie figury i broń |
| [14-postacie-mroczne-elfy.md](14-postacie-mroczne-elfy.md) | Opisy do Meshy dla mrocznych elfów: wszystkie figury i broń |
| [15-meshy-api.md](15-meshy-api.md) | Meshy przez API: jak Claude sam robi modele, koszty, numery animacji |
| [16-postacie-orkowie.md](16-postacie-orkowie.md) | Orkowie: projekty postaci, plan ataków, **zasady stylu dla wszystkich ras** |
- [17-konta-profile-ranking.md](17-konta-profile-ranking.md): konta, profile, ranking (serwer Supabase) i jak go podłączyć
- [18-gra-online.md](18-gra-online.md): gra online (szybka gra, kod dla znajomego, sędzia na serwerze)
- [19-poziomy-komputera.md](19-poziomy-komputera.md): jak silny jest komputer na każdym poziomie (testy i wnioski)
- [20-areny-orkow-i-elfow.md](20-areny-orkow-i-elfow.md): obóz wojenny orków i zamek mrocznych elfów (+ opisy tła dla ChatGPT)
- [21-muzyka-ai.md](21-muzyka-ai.md): opisy muzyki do generatora AI (osobny utwór na menu i każdą arenę)
| [22-bron-obrazenia-styl.md](22-bron-obrazenia-styl.md) | Broń wszystkich 24 postaci, rodzaje obrażeń, wspólny styl |
| [12-licencje-i-zrodla.md](12-licencje-i-zrodla.md) | Skąd są tekstury, modele i dźwięki, jakie licencje |
| [dziennik.md](dziennik.md) | Co zrobiliśmy i kiedy, krótki zapis każdej sesji |

## Narzędzia w projekcie

- `narzedzia/meshy.mjs`: Meshy przez API (patrz 15-meshy-api.md).
- `narzedzia/zmniejsz-modele.py`: zmniejsza tekstury modeli do 1024.
- `narzedzia/zrzuty/`: skrypty Claude'a do zrzutów ekranu i pomiarów (README w środku).
- `narzedzia/styl/`: obrazki krasnoludów jako wzór stylu dla nowych postaci.

## O autorze projektu

- Autor **nie jest programistą** i nie ma doświadczenia w programowaniu.
- Wszystko trzeba tłumaczyć **krok po kroku, prostym językiem, po polsku**.
- Claude pisze kod, a autor testuje, ocenia wygląd i podejmuje decyzje.

## Jak zacząć nową sesję

Napisz do Claude na przykład: *„Przeczytaj folder docs i kontynuujmy grę”*.
Claude sprawdzi plik [dziennik.md](dziennik.md) i plan, a potem zaproponuje
kolejny krok.
