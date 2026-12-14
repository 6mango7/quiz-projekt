# Skrypty sprawdzające

Skrypty w Pythonie 3, bez dodatkowych bibliotek. Wszystkie oprócz `sprawdz_pliki.py` potrzebują
uruchomionego Dockera (`docker compose up -d`) i łączą się z http://localhost:8080 (inny adres: `--url`).

| Skrypt | Co sprawdza |
| --- | --- |
| uruchom_wszystko.py | uruchamia wszystkie skrypty po kolei i zapisuje wyniki w raport.html |
| sprawdz_pliki.py | pliki bez Dockera: konflikty gita, klamry CSS, tagi PHP, ścieżki do plików, ikony, emoji, .htaccess, migracje |
| sprawdz_serwis.py | podstrony i API: konto, quiz ze zdjęciem, gra, oceny, usuwanie quizu i konta; konta testowe usuwa na końcu |
| sprawdz_bezpieczenstwo.py | SQL Injection, XSS w wyszukiwarce, dostęp do plików z kodem, ciasteczko sesji, wgranie pliku PHP jako zdjęcia |
| sprawdz_dostepnosc.py | HTML podstron: lang, title, meta, h1, alt w obrazkach, etykiety pól |
| sprawdz_spojnosc_danych.py | wszystkie quizy przez API: opcje, statystyki, oceny i czy obrazki się ładują |
| test_wydajnosci.py | czasy odpowiedzi przy kilkunastu równoległych zapytaniach |

Wszystko naraz:

    python3 skrypt-sprawdzajacy/uruchom_wszystko.py

Na Windowsie `python` zamiast `python3`. `--open` otwiera raport w przeglądarce,
`--only-offline` uruchamia tylko `sprawdz_pliki.py`.

Pojedynczy skrypt, np.:

    python3 skrypt-sprawdzajacy/sprawdz_serwis.py
    python3 skrypt-sprawdzajacy/test_wydajnosci.py --users 15 --requests 50

Każdy skrypt kończy się kodem 1, jeśli coś nie przeszło.
