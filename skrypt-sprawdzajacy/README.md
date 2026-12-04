# Skrypt sprawdzający cały serwis Quizownia

Skrypt w Pythonie (`sprawdz_serwis.py`), który w kilka sekund weryfikuje działanie całej aplikacji od A do Z:

* **Serwer i baza MySQL** (`/api/`, połączenie z bazą, liczba quizów).
* **Wszystkie 10 podstron PHP/HTML** (`index.php` ... `authors.php`), brak błędów/ostrzeżeń PHP w HTML, podpięte skrypty JS oraz obsługa `404`.
* **Wszystkie zasoby statyczne** (9 plików CSS, 12 plików JS, `logo.svg`, `lista.json` i pliki SVG emoji).
* **Bezpieczeństwo** — blokada `.htaccess` na `/api/config/` i `/api/classes/`, wymuszanie metod HTTP (`405`), ochrona prywatnych endpointów dla gościa (`401`) oraz blokada edycji/usuwania cudzego quizu (`403`).
* **Publiczne API** — kategorie, 3 tryby sortowania, filtrowanie, wyszukiwanie, stronicowanie (`offset`), szczegóły quizu, oceny, profil i losowanie gry.
* **Pełny cykl konta i sesji** — walidacja rejestracji, rejestracja, blokada duplikatu, logowanie e-mailem, test błędnego hasła, zapis opisu w ustawieniach i zmiana hasła.
* **Pełny CRUD quizu ze zdjęciem PNG** — odrzucenie fałszywego pliku PNG (`mime_content_type`), wgranie prawdziwego pliku PNG (`multipart/form-data`), sprawdzenie pobrania zdjęcia z `/api/uploads/`, edycja, pełna rozgrywka turniejowa z walidacją wyników, dodanie/edycja/usunięcie oceny, walidacja formularza kontaktowego oraz **automatyczne usunięcie quizu, pliku PNG i tymczasowego konta** na końcu (baza i dysk zostają czyste).

## Wymagania

* Uruchomiona Quizownia w Dockerze (`docker compose up -d --build`)
* Python 3 (nie wymaga instalowania żadnych paczek przez `pip`)

## Jak uruchomić

**macOS / Linux:**
```bash
python3 skrypt-sprawdzajacy/sprawdz_serwis.py
```

**Windows (PowerShell lub CMD):**
```powershell
python skrypt-sprawdzajacy\sprawdz_serwis.py
```
*(albo `py skrypt-sprawdzajacy\sprawdz_serwis.py`)*

Jeśli serwis działa pod innym adresem lub portem:
```bash
python3 skrypt-sprawdzajacy/sprawdz_serwis.py --url http://localhost:8080
```
