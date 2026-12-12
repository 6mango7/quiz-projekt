# Skrypty sprawdzające serwis Quizownia

Kompletny zestaw skryptów w Pythonie 3 — wszystkie działają na **macOS, Windowsie i Linuxie** na samej standardowej bibliotece Pythona (zero `pip install`):

| Skrypt | Co sprawdza | Wymaga Dockera? |
| --- | --- | --- |
| **`uruchom_wszystko.py`** | **Odpala wszystkie 6 skryptów po kolei** i generuje ładny raport `raport.html` do otwarcia w przeglądarce. | Tak (lub `--only-offline`) |
| `sprawdz_pliki.py` | Statyczny audyt repozytorium: konflikty gita, ślady debugowania, klamry CSS, tagi PHP, martwe linki `href`/`src`, ikony `svgIcon()`/`makeIcon()`, spójność `lista.json` z plikami SVG emoji, `.htaccess` oraz migracje w `database/migrations/` (nazwy `NNN-opis.sql`, numery po kolei bez dziur, brak pustych plików, brak zmian po dodaniu według historii gita – bez gita tylko ostrzeżenie). | **Nie** |
| `sprawdz_serwis.py` | Pełny test działania serwisu: baza MySQL, wszystkie 10 podstron PHP, wszystkie pliki CSS/JS/emoji, `.htaccess`, `401`/`403`/`405`, rejestracja, logowanie, zmiana hasła, CRUD quizu z wgraniem zdjęcia PNG, gra, oceny, miękkie usuwanie quizu (znika z wyszukiwania po tytule przy każdym sortowaniu, z liczników i endpointów, zdjęcie zostaje na dysku, ponowne usunięcie `404`, cudzy quiz `403`, dwa równoległe usunięcia dają `200` i `404`), usunięcie konta razem z quizami i zdjęciami oraz sprzątanie po sobie. | Tak (`localhost:8080`) |
| `sprawdz_bezpieczenstwo.py` | Audyt bezpieczeństwa (OWASP): SQL Injection, XSS, Path Traversal, blokada wrażliwych katalogów, flagi ciasteczek (`HttpOnly`, `SameSite`), Session Fixation, brak enumeracji kont i blokada uploadu `.php`. | Tak (`localhost:8080`) |
| `sprawdz_dostepnosc.py` | Audyt dostępności (WCAG) i SEO wszystkich 10 podstron: `lang="pl"`, `<title>`, meta tagi, `<header>/<main>/<footer>`, `<h1>`, atrybuty `alt` na `<img>` i etykiety formularzy. | Tak (`localhost:8080`) |
| `sprawdz_spojnosc_danych.py` | Przelatuje po **każdym** widocznym quizie (bez miękko usuniętych) i sprawdza opcje, matematykę rankingów (`wins <= duels`, `%`), rozkłady ocen i czy żaden obrazek w bazie nie zwraca `404`. | Tak (`localhost:8080`) |
| `test_wydajnosci.py` | Test obciążenia równoległymi użytkownikami (`ThreadPoolExecutor`): min / średni / **p95** / max czas odpowiedzi w ms i przepustowość (`req/s`). | Tak (`localhost:8080`) |

## Najszybsze uruchomienie (wszystko naraz + raport HTML)

**macOS / Linux:**
```bash
python3 skrypt-sprawdzajacy/uruchom_wszystko.py --open
```

**Windows (PowerShell lub CMD):**
```powershell
python skrypt-sprawdzajacy\uruchom_wszystko.py --open
```
*(albo z `py` zamiast `python`)*

Flaga `--open` automatycznie otworzy wygenerowany `skrypt-sprawdzajacy/raport.html` w przeglądarce.

## Uruchamianie pojedynczych skryptów

```bash
python3 skrypt-sprawdzajacy/sprawdz_pliki.py
python3 skrypt-sprawdzajacy/sprawdz_serwis.py
python3 skrypt-sprawdzajacy/sprawdz_bezpieczenstwo.py
python3 skrypt-sprawdzajacy/sprawdz_dostepnosc.py
python3 skrypt-sprawdzajacy/sprawdz_spojnosc_danych.py
python3 skrypt-sprawdzajacy/test_wydajnosci.py --users 15 --requests 50
```
