# Skrypty sprawdzające

Skrypty w Pythonie 3, bez dodatkowych bibliotek. Wszystkie oprócz `check_files.py` potrzebują
uruchomionego Dockera (`docker compose up -d`) i łączą się z http://localhost:8080 (inny adres: `--url`).

| Skrypt | Co sprawdza |
| --- | --- |
| run_all.py | uruchamia wszystkie skrypty po kolei i zapisuje wyniki w report.html |
| check_files.py | pliki bez Dockera: konflikty gita, klamry CSS, tagi PHP, ścieżki do plików, ikony, emoji, .htaccess, migracje |
| check_service.py | podstrony i API: konto, quiz ze zdjęciem, gra, oceny, usuwanie quizu i konta; konta testowe usuwa na końcu |
| check_security.py | SQL Injection, XSS w wyszukiwarce, dostęp do plików z kodem, ciasteczko sesji, wgranie pliku PHP jako zdjęcia |
| check_accessibility.py | HTML podstron: lang, title, meta, h1, alt w obrazkach, etykiety pól |
| check_data_consistency.py | wszystkie quizy przez API: opcje, statystyki, oceny i czy obrazki się ładują |
| check_performance.py | czasy odpowiedzi przy kilkunastu równoległych zapytaniach |

Wszystko naraz:

    python3 checks/run_all.py

Na Windowsie `python` zamiast `python3`. `--open` otwiera raport w przeglądarce,
`--only-offline` uruchamia tylko `check_files.py`.

Pojedynczy skrypt, np.:

    python3 checks/check_service.py
    python3 checks/check_performance.py --users 15 --requests 50

Każdy skrypt kończy się kodem 1, jeśli coś nie przeszło.
