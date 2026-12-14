#!/usr/bin/env python3
"""
Test wydajności i obciążenia serwisu Quizownia.
Symuluje równoległych użytkowników (ThreadPoolExecutor) i mierzy czasy odpowiedzi
(min, średnia, p95, max), liczbę błędów oraz przepustowość (zapytania/s).

Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).
Działa na Windowsie, macOS i Linuxie.

Uruchomienie:
    python3 skrypt-sprawdzajacy/test_wydajnosci.py
    python skrypt-sprawdzajacy\\test_wydajnosci.py --users 15 --requests 60
"""

import argparse
import concurrent.futures
import os
import sys
import time
import urllib.error
import urllib.request


# Ustawienie UTF-8 i kolorów ANSI również na Windowsie
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if os.name == "nt":
    os.system("")


class Kolory:
    def __init__(self, wlaczone: bool) -> None:
        self.zielony = "\033[92m" if wlaczone else ""
        self.czerwony = "\033[91m" if wlaczone else ""
        self.zolty = "\033[93m" if wlaczone else ""
        self.niebieski = "\033[94m" if wlaczone else ""
        self.szary = "\033[90m" if wlaczone else ""
        self.pogrubiony = "\033[1m" if wlaczone else ""
        self.reset = "\033[0m" if wlaczone else ""


SCIEZKI = [
    "/index.php",
    "/quizzes.php",
    "/api/categories.php",
    "/api/quizzes.php?sort=popular&limit=6",
    "/api/quiz.php?id=1",
    "/api/ratings.php?quiz_id=1",
]


def pojedyncze_zapytanie(url: str, timeout: float):
    """Wysyła jedno zapytanie GET i zwraca (czy_ok, kod_lub_blad, czas_ms)."""
    start = time.perf_counter()
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            resp.read()
            czas_ms = (time.perf_counter() - start) * 1000
            return (resp.status == 200), str(resp.status), czas_ms
    except urllib.error.HTTPError as err:
        err.read()
        czas_ms = (time.perf_counter() - start) * 1000
        return False, f"HTTP {err.code}", czas_ms
    except Exception as err:
        czas_ms = (time.perf_counter() - start) * 1000
        return False, str(err), czas_ms


def percentyl(posortowane: list, p: float) -> float:
    if not posortowane:
        return 0.0
    indeks = int(round((p / 100.0) * (len(posortowane) - 1)))
    indeks = max(0, min(len(posortowane) - 1, indeks))
    return posortowane[indeks]


def uruchom_test(base_url: str, uzytkownicy: int, zapytan_na_sciezke: int, limit_p95: float, kolory: Kolory) -> int:
    base_url = base_url.rstrip("/")

    print(f"{kolory.pogrubiony}Quizownia – test wydajności i obciążenia{kolory.reset}")
    print(f"Adres: {base_url} | Równoległych wątków: {uzytkownicy} | Zapytań na adres: {zapytan_na_sciezke}")

    # Szybki test połączenia przed startem obciążenia
    ok_start, info_start, _ = pojedyncze_zapytanie(base_url + "/api/", timeout=5.0)
    if not ok_start:
        print(
            f"\n{kolory.czerwony}✗ Serwer pod adresem {base_url} nie odpowiada ({info_start}).{kolory.reset}\n"
            f"  Uruchom najpierw Dockera: docker compose up -d --build"
        )
        return 1

    print(
        f"\n{kolory.niebieski}{kolory.pogrubiony}"
        f"{'Endpoint':<40} {'OK':>6} {'Bł.':>4} {'Min':>7} {'Śred.':>7} {'p95':>7} {'Max':>7}"
        f"{kolory.reset}"
    )
    print("-" * 84)

    lacznie_zapytan = 0
    lacznie_bledow = 0
    wszystkie_czasy = []
    start_calosci = time.perf_counter()

    for sciezka in SCIEZKI:
        url = base_url + sciezka
        czasy = []
        bledy = 0

        with concurrent.futures.ThreadPoolExecutor(max_workers=uzytkownicy) as pula:
            zadania = [pula.submit(pojedyncze_zapytanie, url, 10.0) for _ in range(zapytan_na_sciezke)]
            for wynik in concurrent.futures.as_completed(zadania):
                ok, _, czas_ms = wynik.result()
                czasy.append(czas_ms)
                if not ok:
                    bledy += 1

        czasy.sort()
        ok_count = zapytan_na_sciezke - bledy
        lacznie_zapytan += zapytan_na_sciezke
        lacznie_bledow += bledy
        wszystkie_czasy.extend(czasy)

        t_min = czasy[0]
        t_avg = sum(czasy) / len(czasy)
        t_p95 = percentyl(czasy, 95)
        t_max = czasy[-1]

        kolor_bledu = kolory.czerwony if bledy > 0 else kolory.zielony
        kolor_p95 = kolory.zolty if t_p95 > limit_p95 else ""

        print(
            f"{sciezka:<40} "
            f"{kolory.zielony}{ok_count:>6}{kolory.reset} "
            f"{kolor_bledu}{bledy:>4}{kolory.reset} "
            f"{t_min:>6.0f}ms {t_avg:>6.0f}ms "
            f"{kolor_p95}{t_p95:>6.0f}ms{kolory.reset} "
            f"{t_max:>6.0f}ms"
        )

    czas_calosci = time.perf_counter() - start_calosci
    wszystkie_czasy.sort()
    global_avg = sum(wszystkie_czasy) / len(wszystkie_czasy)
    global_p95 = percentyl(wszystkie_czasy, 95)
    req_na_sek = lacznie_zapytan / czas_calosci if czas_calosci > 0 else 0.0

    print("-" * 84)
    print(
        f"Łącznie: {lacznie_zapytan} zapytań w {czas_calosci:.2f} s "
        f"| Przepustowość: {kolory.pogrubiony}{req_na_sek:.1f} req/s{kolory.reset} "
        f"| Średnia: {global_avg:.0f} ms | p95: {global_p95:.0f} ms"
    )

    if lacznie_bledow == 0 and global_p95 <= limit_p95:
        print(f"\n{kolory.zielony}{kolory.pogrubiony}✓ WYDAJNOŚĆ OK (0 błędów, p95 <= {limit_p95:.0f} ms){kolory.reset}")
        return 0

    powody = []
    if lacznie_bledow > 0:
        powody.append(f"{lacznie_bledow} nieudanych zapytań")
    if global_p95 > limit_p95:
        powody.append(f"p95 = {global_p95:.0f} ms przekracza limit {limit_p95:.0f} ms")
    print(f"\n{kolory.czerwony}{kolory.pogrubiony}✗ WYKRYTO PROBLEMY: {', '.join(powody)}{kolory.reset}")
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Test wydajności i równoległego obciążenia serwisu Quizownia."
    )
    parser.add_argument("--url", default="http://localhost:8080", help="Adres serwisu (domyślnie: http://localhost:8080)")
    parser.add_argument("--users", type=int, default=10, help="Liczba równoległych wątków (domyślnie: 10)")
    parser.add_argument("--requests", type=int, default=40, help="Liczba zapytań na każdy endpoint (domyślnie: 40)")
    parser.add_argument("--max-p95", type=float, default=1000.0, help="Dopuszczalny czas p95 w ms (domyślnie: 1000)")
    parser.add_argument("--no-color", action="store_true", help="Wyłącza kolory w terminalu")
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    return uruchom_test(args.url, max(1, args.users), max(1, args.requests), args.max_p95, kolory)


if __name__ == "__main__":
    sys.exit(main())
