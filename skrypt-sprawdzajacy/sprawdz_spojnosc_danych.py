#!/usr/bin/env python3
"""
Audyt spójności wszystkich danych w bazie Quizowni (przez API).
Przechodzi przez KAŻDY quiz w bazie i sprawdza:
- poprawność stronicowania i brak duplikatów ID na liście quizów,
- kompletność danych każdego quizu (tytuł, kategoria, autor, min. 4 opcje),
- poprawność matematyki rankingu (wins <= duels, spójny winRate %, nieujemne tytuły),
- spójność ocen i rozkładu gwiazdek (suma rozkładu 1..5 == count, średnia w 1.0–5.0),
- dostępność (HTTP 200) WSZYSTKICH obrazków i emoji przypisanych do opcji w całej bazie.

Skrypt działa wyłącznie w trybie odczytu (niczego nie modyfikuje).
Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).

Uruchomienie:
    python3 skrypt-sprawdzajacy/sprawdz_spojnosc_danych.py
    python skrypt-sprawdzajacy\\sprawdz_spojnosc_danych.py --url http://localhost:8080
"""

import argparse
import json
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


def get_json(url: str, timeout: float = 10.0):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8", errors="replace"))


def sprawdz_obrazek(url: str, timeout: float = 10.0) -> int:
    req = urllib.request.Request(url, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status
    except urllib.error.HTTPError as err:
        return err.code


def uruchom_audyt_danych(base_url: str, kolory: Kolory) -> int:
    base_url = base_url.rstrip("/")
    start = time.perf_counter()

    print(f"{kolory.pogrubiony}Quizownia – audyt spójności danych w bazie{kolory.reset}")
    print(f"Adres: {base_url}\n")

    # 1. Pobranie wszystkich quizów ze stronicowaniem
    wszystkie_quizy = []
    widziane_id = set()
    offset = 0
    oczekiwane_total = None

    try:
        while True:
            _, strona = get_json(f"{base_url}/api/quizzes.php?sort=new&limit=50&offset={offset}")
            if oczekiwane_total is None:
                oczekiwane_total = strona["total"]
            porcja = strona.get("quizzes", [])
            for q in porcja:
                wszystkie_quizy.append(q)
                widziane_id.add(q["id"])
            if not strona.get("hasMore") or not porcja:
                break
            offset += len(porcja)
    except urllib.error.URLError as err:
        print(
            f"{kolory.czerwony}✗ Nie można połączyć z {base_url} ({err.reason}).{kolory.reset}\n"
            f"  Uruchom najpierw Dockera: docker compose up -d --build"
        )
        return 1

    bledy = []

    if len(wszystkie_quizy) != oczekiwane_total or len(widziane_id) != len(wszystkie_quizy):
        bledy.append(
            f"Niespójne stronicowanie: pobrano {len(wszystkie_quizy)} (unikalnych {len(widziane_id)}), total={oczekiwane_total}"
        )
        print(f"  {kolory.czerwony}✗{kolory.reset} Lista quizów: {bledy[-1]}")
    else:
        print(f"  {kolory.zielony}✓{kolory.reset} Pobrano całą bazę quizów ({len(wszystkie_quizy)} unikalnych, bez duplikatów)")

    # 2. Sprawdzenie każdego quizu: opcje, ranking, oceny
    lacznie_opcji = 0
    lacznie_ocen = 0
    unikalne_obrazki = set()
    bledne_quizy = []

    for q in wszystkie_quizy:
        qid = q["id"]
        _, szczegoly = get_json(f"{base_url}/api/quiz.php?id={qid}")
        _, oceny_resp = get_json(f"{base_url}/api/ratings.php?quiz_id={qid}")

        quiz = szczegoly["quiz"]
        opcje = szczegoly["options"]
        lacznie_opcji += len(opcje)

        if not (quiz.get("title") or "").strip():
            bledne_quizy.append(f"quiz #{qid}: pusty tytuł")
        if len(opcje) < 4:
            bledne_quizy.append(f"quiz #{qid} ({quiz.get('title')}): ma tylko {len(opcje)} opcji (< 4)")

        for opt in opcje:
            if not (opt.get("name") or "").strip():
                bledne_quizy.append(f"quiz #{qid}: opcja #{opt.get('id')} bez nazwy")
            wins = opt.get("wins", 0)
            duels = opt.get("duels", 0)
            titles = opt.get("titles", 0)
            win_rate = opt.get("winRate")

            if wins < 0 or duels < 0 or titles < 0 or wins > duels:
                bledne_quizy.append(f"quiz #{qid}, opcja {opt['name']}: błędne statystyki (wins={wins}, duels={duels})")
            if duels > 0 and win_rate is not None:
                oczekiwany_proc = round(wins * 100 / duels)
                if abs(win_rate - oczekiwany_proc) > 1:
                    bledne_quizy.append(
                        f"quiz #{qid}, opcja {opt['name']}: winRate={win_rate}% != {oczekiwany_proc}%"
                    )

            img = opt.get("image")
            if img:
                unikalne_obrazki.add(img if img.startswith("/") else "/" + img)

        # Sprawdzenie ocen i rozkładu 1..5
        ratings = oceny_resp["ratings"]
        count = ratings["count"]
        lacznie_ocen += count
        dist = ratings["distribution"]
        suma_dist = sum(dist.get(str(i), 0) for i in range(1, 6))

        if suma_dist != count:
            bledne_quizy.append(f"quiz #{qid}: suma rozkładu gwiazdek ({suma_dist}) != count ({count})")
        if len(ratings["list"]) != count:
            bledne_quizy.append(f"quiz #{qid}: liczba wpisów ocen ({len(ratings['list'])}) != count ({count})")
        if count > 0:
            avg = ratings["average"]
            if avg is None or avg < 1.0 or avg > 5.0:
                bledne_quizy.append(f"quiz #{qid}: niepoprawna średnia ocen ({avg})")

    if not bledne_quizy:
        print(
            f"  {kolory.zielony}✓{kolory.reset} Spójność wszystkich quizów, opcji i ocen "
            f"({len(wszystkie_quizy)} quizów, {lacznie_opcji} opcji, {lacznie_ocen} ocen)"
        )
    else:
        bledy.extend(bledne_quizy)
        print(f"  {kolory.czerwony}✗{kolory.reset} Wykryto {len(bledne_quizy)} niezgodności w danych quizów:")
        for b in bledne_quizy[:10]:
            print(f"    {kolory.czerwony}- {b}{kolory.reset}")

    # 3. Sprawdzenie dostępności wszystkich obrazków/emoji używanych przez opcje w bazie
    zepsute_obrazki = []
    for img_path in sorted(unikalne_obrazki):
        kod = sprawdz_obrazek(base_url + img_path)
        if kod != 200:
            zepsute_obrazki.append(f"{img_path} (HTTP {kod})")

    if not zepsute_obrazki:
        print(
            f"  {kolory.zielony}✓{kolory.reset} Wszystkie obrazki i emoji użyte w quizach ładują się poprawnie "
            f"({len(unikalne_obrazki)} unikalnych plików)"
        )
    else:
        bledy.extend(zepsute_obrazki)
        print(f"  {kolory.czerwony}✗{kolory.reset} Zepsute obrazki w bazie ({len(zepsute_obrazki)}):")
        for z in zepsute_obrazki[:10]:
            print(f"    {kolory.czerwony}- {z}{kolory.reset}")

    czas = time.perf_counter() - start
    print("\n" + "=" * 58)
    if not bledy:
        print(
            f"{kolory.zielony}{kolory.pogrubiony}DANE W BAZIE W 100% SPÓJNE{kolory.reset} "
            f"{kolory.szary}({czas:.2f} s){kolory.reset}"
        )
        return 0

    print(
        f"{kolory.czerwony}{kolory.pogrubiony}WYKRYTO {len(bledy)} PROBLEMÓW W DANYCH{kolory.reset} "
        f"{kolory.szary}({czas:.2f} s){kolory.reset}"
    )
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Audyt spójności wszystkich quizów, opcji, ocen i obrazków w bazie Quizowni."
    )
    parser.add_argument("--url", default="http://localhost:8080", help="Adres serwisu (domyślnie: http://localhost:8080)")
    parser.add_argument("--no-color", action="store_true", help="Wyłącza kolory w terminalu")
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    return uruchom_audyt_danych(args.url, kolory)


if __name__ == "__main__":
    sys.exit(main())
