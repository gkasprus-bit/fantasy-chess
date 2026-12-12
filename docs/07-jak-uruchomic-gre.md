# Jak uruchomić grę

## Najprościej: poproś Claude

Napisz: *„uruchom grę”*. Claude włączy serwer deweloperski i poda adres do otwarcia.

## Samodzielnie, krok po kroku

1. W VS Code otwórz **terminal**: menu **Terminal → New Terminal**
   (na dole ekranu pojawi się okienko z tekstem).
2. Wpisz poniższą komendę i naciśnij Enter:
   ```
   npm run dev
   ```
3. Pojawi się mniej więcej taki tekst:
   ```
   ➜  Local:   http://localhost:5173/
   ➜  Network: http://192.168.x.x:5173/
   ```
4. Otwórz w przeglądarce adres z linijki **Local**: `http://localhost:5173`.
5. Żeby wyłączyć grę: kliknij w terminal i naciśnij **Ctrl + C**.

Gdy serwer działa, każda zmiana w kodzie **od razu** pojawia się w przeglądarce.

## Na telefonie

1. Telefon i komputer muszą być w **tej samej sieci Wi-Fi**.
2. Na telefonie otwórz w przeglądarce adres z linijki **Network**
   (np. `http://192.168.1.15:5173`).
3. Jeśli się nie otwiera, Mac może pytać o pozwolenie na połączenia
   przychodzące, więc trzeba je zaakceptować.

## Pierwsze uruchomienie na nowym komputerze

Jeśli folder `node_modules` nie istnieje (np. nowy komputer), najpierw wpisz:
```
npm install
```
To pobiera wszystkie biblioteki z listy w pliku `package.json`.

## Sterowanie w grze

- **Kliknij/dotknij figurę**, a podświetlą się pola, na które może się ruszyć (zielone kropki).
- **Kliknij pole**, a figura tam przejdzie.
- **Przeciągnij myszką/palcem**, żeby obrócić kamerę wokół planszy.
- **Kółko myszy / dwa palce**: przybliżanie i oddalanie.
