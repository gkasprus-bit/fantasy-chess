# Siła poziomów komputera (ocena z 2026-12-19)

## Jak sprawdzaliśmy
1. **Partie między poziomami** (program grał sam ze sobą, kolory na zmianę):
   | Mecz | Wynik | Jak |
   |---|---|---|
   | Łatwy – komputer grający losowo | 20 : 0 | wszystkie wygrane matem |
   | Średni – Łatwy | 20 : 0 | mat zwykle w 15–30 ruchach |
   | Trudny – Łatwy | 7 : 0 | mat w ok. 16 ruchach |
   | Trudny – Średni | 3 : 0 | mat w 25–40 ruchach (dalsze partie przerwane, wynik był jasny) |
2. **Zadania taktyczne** (rozwiązania sprawdzone programem, który przeszukuje wszystkie ruchy):
   | Zadanie | Łatwy | Średni | Trudny |
   |---|---|---|---|
   | mat w 1 (2 zadania) | zawsze | zawsze | zawsze |
   | branie wiszącej figury (2 zadania) | zawsze | zawsze | zawsze |
   | mat w 2 dwiema wieżami | przypadkiem 2/3 | 0/3 | zawsze |
   | mat w 3 dwiema wieżami | 0/3 | 2/3 | zawsze |

## Wnioski
- Każdy poziom **wyraźnie** wygrywa z niższym (100% partii), więc różnice między poziomami są duże.
- **Łatwy**: bierze to, co wisi, i daje mata w 1, ale nie widzi odpowiedzi przeciwnika, więc często
  oddaje figury. Dla kogoś, kto dopiero uczy się zasad.
- **Średni**: widzi jeden pełny ruch do przodu i liczy wymiany do końca. Nie oddaje figur za darmo,
  ale nie widzi matów w 2 i dłuższych planów. Dla gracza, który zna zasady i trochę grał.
- **Trudny**: myśli ok. 2 s, 4–5 półruchów w głąb; rozwiązuje maty w 2–3 i kombinacje. Dla gracza
  klubowego to nadal do pokonania, dla początkującego bardzo trudny.
- Przybliżona siła (szacunek z porównania z podobnymi programami, **nie zmierzona**): Łatwy ok. 400–600,
  Średni ok. 1000–1200, Trudny ok. 1500–1700 punktów rankingu Elo.
- Dokładny pomiar wymagałby rozegrania partii ze Stockfishem ustawionym na znany ranking (tylko do testów,
  nie w grze). Uruchomienie pobranego Stockfisha było zablokowane przez zabezpieczenia; można wrócić, jeśli autor zechce.

## Możliwe poprawki (decyzja autora)
- Skok między Łatwym a Średnim jest największy: można dodać poziom pośredni (np. „Normalny”).
- Autor powinien sam zagrać na każdym poziomie i powiedzieć, czy nazwy pasują do odczuć.

## Poziom Ekstremalny (od 2026-12-19)
- To **Stockfish** (najsilniejszy darmowy program szachowy) na naszym serwerze Supabase, ustawiony na siłę
  **ok. 2850 Elo** (poziom najlepszych graczy świata) i ok. 1 s myślenia na ruch. Wybór: autor („ogra go
  tylko kilka osób na świecie”); siłę zmienia stała `ELO` w `supabase/functions/engine/index.ts`
  (1320–3190; pełna siła ≈ nikt nie wygra).
- Potrzebny internet. Odpowiedź: ok. 2,5 s po dłuższej przerwie (serwer się „budzi”), potem ok. 1,5 s.
  Bez połączenia gra sama gra na poziomie Trudny i pokazuje komunikat.
- Darmowy plan Supabase: przy kilku zapytaniach naraz jedno potrafi dostać „za mało mocy” → gra ponawia
  i w razie czego przechodzi na Trudny. Przy wielu graczach naraz może być potrzebny płatny plan albo własny serwer.
- Sprawdzone: na serwerze (ruchy, mat w 3, zła pozycja odrzucona) i w przeglądarce (komputer jako białe:
  e4, potem Nc3; bez internetu: komunikat i ruchy z naszego silnika).
- Licencja: Stockfish jest na GPL, ale działa tylko na serwerze; gra go nie zawiera (szczegóły: `12-licencje-i-zrodla.md`).

## Punkty przy poziomach (od 2026-12-19)
Przycisk poziomu pokazuje przybliżoną siłę, np. „Łatwy · ok. 500 Elo” (też w napisie pod planszą):
Łatwy ok. 500, Średni ok. 1100, Trudny ok. 1600 (szacunki z testów powyżej), Ekstremalny ok. 2850 (ustawienie Stockfisha).
Liczby są w `LEVELS` (`elo`) w `src/game/ai/engine.ts`.
