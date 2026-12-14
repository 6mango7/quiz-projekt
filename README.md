# quiz-projekt

Uruchomienie: `docker compose up -d --build`

| Co                        | Adres                                                        |
| ------------------------- | ------------------------------------------------------------ |
| Frontend (strona)         | http://localhost:8080                                        |
| Backend (PHP)             | http://localhost:8000 (albo przez http://localhost:8080/api/) |
| phpMyAdmin (podgląd bazy) | http://localhost:8081                                        |
| Baza MySQL                | tylko w Dockerze: host `db`, port `3306`                     |

## Zmiany w bazie (migracje)

- `database/01-schema.sql` i `02-seed.sql` wgrywają się tylko przy zakładaniu bazy od zera.
- Każda późniejsza zmiana to nowy plik w `database/migrations/`, z kolejnym numerem: `002-opis.sql`, `003-opis.sql`...
- Przy `docker compose up -d --build` backend sam wykonuje nowe migracje (każdą tylko raz – lista wykonanych jest w tabeli `migracje`).
- Wykonanej i wypchniętej migracji nie zmieniamy – poprawka to kolejny plik.

## Testy

- Jeden test integracyjny sprawdza, czy API zwraca odpowiedź JSON z informacją o połączeniu z bazą i liczbą quizów większą niż 1.
- Dziewięć testów E2E sprawdza przejście do katalogu i wysłanie filtrów, fokus po „Pokaż więcej”, rozegranie turnieju strzałkami, komunikat dla brakującego quizu i złego rozmiaru turnieju, obsługę menu mobilnego klawiaturą, zachowanie motywu po nawigacji i odświeżeniu, powrót ze strony 404, logowanie kontem demo z wylogowaniem oraz kartę logowania na stronach tylko dla zalogowanych.

GitHub Actions wybiera testy na podstawie plików zmienionych w pull requeście.

Do uruchomienia lokalnie potrzebujesz Node.js 20 lub nowszego i aplikacji uruchomionej przez Docker Compose. Zacznij w katalogu repozytorium.

```powershell
docker compose up -d --build --wait
Set-Location tests
npm ci
npx playwright install chromium
npm test
```

Domyślny adres to `http://localhost:8080`. Zmienna `PLAYWRIGHT_BASE_URL` pozwala wskazać inną instancję. Raport HTML jest w `tests/playwright-report/`.

W `skrypt-sprawdzajacy/` są też skrypty w Pythonie (sama biblioteka standardowa), które sprawdzają działający serwis i pliki repozytorium. Wszystkie naraz, z raportem HTML:

```bash
python3 skrypt-sprawdzajacy/uruchom_wszystko.py --open
```

Na Windowsie zamiast `python3` wpisz `python` (albo `py`). Opis skryptów jest w `skrypt-sprawdzajacy/README.md`.
