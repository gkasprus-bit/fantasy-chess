# Podstawowe komendy Claude Code

Komendy wpisujesz w okienku rozmowy z Claude, zaczynając od ukośnika `/`.

| Komenda | Co robi (jednym zdaniem) |
|---|---|
| `/compact` | Streszcza dotychczasową rozmowę, żeby zwolnić miejsce w „pamięci” Claude, ale nie gubić tego, o czym rozmawialiśmy. |
| `/context` | Pokazuje, ile miejsca w „pamięci” bieżącej rozmowy jest już zajęte. |
| `/usage` | Pokazuje, ile z limitu użycia Twojego planu już wykorzystałeś i kiedy limit się odnowi. |
| `/clear` | Czyści całą rozmowę i zaczyna nową od zera (pliki i folder `docs` zostają nietknięte). |
| `/autocompact 1M` | Ustawia, że rozmowa jest automatycznie streszczana dopiero przy ok. 1 mln tokenów, a nie przy ok. 400 tys. (domyślnie). Samo `/autocompact` pokazuje obecne ustawienie, a `/autocompact auto` przywraca domyślne. |

## Kiedy czego używać

- Rozmowa robi się bardzo długa → `/compact`
- Chcesz sprawdzić, czy rozmowa nie jest już za długa → `/context`
- Chcesz wiedzieć, ile jeszcze możesz dziś pracować → `/usage`
- Kończysz jeden temat i zaczynasz nowy → `/clear`, a potem napisz
  *„Przeczytaj docs i kontynuujmy grę”*
