#!/usr/bin/env python3
"""
Zbiorczy skrypt uruchamiający wszystkie testy Quizowni po kolei i generujący
czytelny raport HTML (skrypt-sprawdzajacy/raport.html) gotowy do pokazania
w przeglądarce.

Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).
Działa na Windowsie, macOS i Linuxie.

Uruchomienie:
    python3 skrypt-sprawdzajacy/uruchom_wszystko.py
    python3 skrypt-sprawdzajacy/uruchom_wszystko.py --open
    python skrypt-sprawdzajacy\\uruchom_wszystko.py --url http://localhost:8080
"""

import argparse
import datetime
import html
import os
import pathlib
import subprocess
import sys
import time
import webbrowser


# Ustawienie UTF-8 i kolorów ANSI również na Windowsie
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if os.name == "nt":
    os.system("")


class Kolory:
    def __init__(self, wlaczone: bool) -> None:
        self.zielony = "\033[92m" if wlaczone else ""
        self.czerwony = "\033[91m" if wlaczone else ""
        self.niebieski = "\033[94m" if wlaczone else ""
        self.szary = "\033[90m" if wlaczone else ""
        self.pogrubiony = "\033[1m" if wlaczone else ""
        self.reset = "\033[0m" if wlaczone else ""


ZESTAWY = [
    ("sprawdz_pliki.py", "Audyt statyczny plików", "Konflikty gita, CSS, PHP, linki, ikony SVG, emoji, .htaccess i numeracja migracji", False),
    ("sprawdz_serwis.py", "Funkcjonalność i API", "Wszystkie podstrony, zasoby, sesje, CRUD quizu, upload PNG, gra, oceny, miękkie usuwanie quizu i usuwanie konta", True),
    ("sprawdz_bezpieczenstwo.py", "Bezpieczeństwo (OWASP)", "SQL Injection, XSS, Path Traversal, ciasteczka sesji i MIME spoofing", True),
    ("sprawdz_dostepnosc.py", "Dostępność (WCAG) i SEO", "Semantyka HTML, nagłówki, atrybuty alt i etykiety formularzy", True),
    ("sprawdz_spojnosc_danych.py", "Spójność danych w bazie", "Wszystkie widoczne quizy, opcje, matematyka rankingów, ocen i obrazki", True),
    ("test_wydajnosci.py", "Wydajność i obciążenie", "Równolegli użytkownicy, czasy odpowiedzi p95 i przepustowość req/s", True),
]


def wygeneruj_raport_html(sciezka_raportu: pathlib.Path, wyniki: list, base_url: str, czas_calosci: float) -> None:
    zaliczone = sum(1 for w in wyniki if w["ok"])
    razem = len(wyniki)
    wszystkie_ok = zaliczone == razem
    teraz = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    karty_html = []
    for w in wyniki:
        status_klasa = "ok" if w["ok"] else "fail"
        status_napis = "ZALICZONY" if w["ok"] else "BŁĄD"
        log_bezpieczny = html.escape(w["log"].strip() or "(brak wyjścia)")
        otwarty = "" if w["ok"] else " open"
        karty_html.append(
            f"""
            <article class="card {status_klasa}">
                <div class="card-head">
                    <div>
                        <h2>{html.escape(w['tytul'])}</h2>
                        <p class="desc">{html.escape(w['opis'])}</p>
                    </div>
                    <div class="meta">
                        <span class="badge {status_klasa}">{status_napis}</span>
                        <span class="time">{w['czas']:.2f} s</span>
                    </div>
                </div>
                <details{otwarty}>
                    <summary>Pokaż szczegóły ({html.escape(w['plik'])})</summary>
                    <pre>{log_bezpieczny}</pre>
                </details>
            </article>
            """
        )

    baner_klasa = "ok" if wszystkie_ok else "fail"
    baner_tytul = "Wszystkie testy zakończone sukcesem!" if wszystkie_ok else "Wykryto błędy w części testów"

    dokument = f"""<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Raport testów – Quizownia</title>
    <style>
        * {{ box-sizing: border-box; }}
        body {{
            margin: 0;
            padding: 32px 20px 64px;
            background: #f6f7fb;
            color: #282e3e;
            font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
            line-height: 1.5;
        }}
        .wrap {{ max-width: 960px; margin: 0 auto; }}
        .hero {{
            padding: 28px 32px;
            border-radius: 16px;
            color: #ffffff;
            background: linear-gradient(135deg, #4255ff 0%, #2f3bd4 100%);
            box-shadow: 0 12px 32px rgba(66, 85, 255, 0.22);
        }}
        .hero.fail {{
            background: linear-gradient(135deg, #cf3c3c 0%, #9f2626 100%);
            box-shadow: 0 12px 32px rgba(207, 60, 60, 0.22);
        }}
        .hero h1 {{ margin: 0 0 6px; font-size: 28px; }}
        .hero p {{ margin: 0; opacity: 0.92; font-size: 15px; }}
        .stats {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
            gap: 12px;
            margin: 20px 0 28px;
        }}
        .stat {{
            padding: 16px 20px;
            border: 2px solid #edeff4;
            border-radius: 12px;
            background: #ffffff;
        }}
        .stat b {{ display: block; font-size: 24px; }}
        .stat span {{ color: #586380; font-size: 13px; font-weight: 600; }}
        .list {{ display: flex; flex-direction: column; gap: 14px; }}
        .card {{
            padding: 20px 24px;
            border: 2px solid #edeff4;
            border-left-width: 5px;
            border-radius: 12px;
            background: #ffffff;
        }}
        .card.ok {{ border-left-color: #16865a; }}
        .card.fail {{ border-left-color: #cf3c3c; }}
        .card-head {{
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 16px;
            flex-wrap: wrap;
        }}
        .card h2 {{ margin: 0 0 4px; font-size: 18px; }}
        .desc {{ margin: 0; color: #586380; font-size: 14px; }}
        .meta {{ display: flex; align-items: center; gap: 10px; }}
        .badge {{
            padding: 4px 12px;
            border-radius: 200px;
            font-size: 12px;
            font-weight: 700;
        }}
        .badge.ok {{ background: #e3f6ee; color: #16865a; }}
        .badge.fail {{ background: #fdeaea; color: #cf3c3c; }}
        .time {{ color: #586380; font-size: 13px; font-weight: 600; }}
        details {{ margin-top: 14px; }}
        summary {{ cursor: pointer; color: #4255ff; font-size: 14px; font-weight: 600; }}
        pre {{
            margin: 10px 0 0;
            padding: 14px;
            border-radius: 8px;
            background: #0f172a;
            color: #e2e8f0;
            font-size: 13px;
            overflow-x: auto;
            white-space: pre-wrap;
        }}
    </style>
</head>
<body>
    <div class="wrap">
        <header class="hero {baner_klasa}">
            <h1>Quizownia – {baner_tytul}</h1>
            <p>Wygenerowano: {teraz} · Testowany adres: {html.escape(base_url)}</p>
        </header>

        <section class="stats">
            <div class="stat"><b>{zaliczone} / {razem}</b><span>zaliczonych zestawów</span></div>
            <div class="stat"><b>{razem - zaliczone}</b><span>niezaliczonych</span></div>
            <div class="stat"><b>{czas_calosci:.2f} s</b><span>łączny czas</span></div>
        </section>

        <section class="list">
            {''.join(karty_html)}
        </section>
    </div>
</body>
</html>
"""
    sciezka_raportu.write_text(dokument, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Uruchamia wszystkie skrypty sprawdzające Quizowni i generuje raport HTML."
    )
    parser.add_argument("--url", default="http://localhost:8080", help="Adres serwisu (domyślnie: http://localhost:8080)")
    parser.add_argument("--output", default="", help="Ścieżka do pliku raportu HTML (domyślnie: skrypt-sprawdzajacy/raport.html)")
    parser.add_argument("--open", action="store_true", help="Otwiera raport HTML w domyślnej przeglądarce")
    parser.add_argument("--only-offline", action="store_true", help="Uruchamia tylko testy niewymagające Dockera")
    parser.add_argument("--no-color", action="store_true", help="Wyłącza kolory w terminalu")
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    folder = pathlib.Path(__file__).resolve().parent
    sciezka_raportu = pathlib.Path(args.output) if args.output else (folder / "raport.html")

    print(f"{kolory.pogrubiony}Quizownia – zbiorcze uruchomienie wszystkich testów{kolory.reset}")
    print(f"Adres: {args.url}\n")

    wyniki = []
    start_calosci = time.perf_counter()

    for plik, tytul, opis, wymaga_url in ZESTAWY:
        if args.only_offline and wymaga_url:
            continue

        sciezka_skryptu = folder / plik
        cmd = [sys.executable, str(sciezka_skryptu), "--no-color"]
        if wymaga_url:
            cmd.extend(["--url", args.url])

        t0 = time.perf_counter()
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        czas = time.perf_counter() - t0
        ok = proc.returncode == 0
        log = (proc.stdout or "") + ("\n" + proc.stderr if proc.stderr else "")

        wyniki.append({
            "plik": plik,
            "tytul": tytul,
            "opis": opis,
            "ok": ok,
            "czas": czas,
            "log": log,
        })

        ikona = f"{kolory.zielony}✓{kolory.reset}" if ok else f"{kolory.czerwony}✗{kolory.reset}"
        print(f"  {ikona} {tytul:<28} ({plik}) {kolory.szary}[{czas:.2f} s]{kolory.reset}")

    czas_calosci = time.perf_counter() - start_calosci
    wygeneruj_raport_html(sciezka_raportu, wyniki, args.url, czas_calosci)

    zaliczone = sum(1 for w in wyniki if w["ok"])
    razem = len(wyniki)
    print("\n" + "=" * 58)
    if zaliczone == razem:
        print(
            f"{kolory.zielony}{kolory.pogrubiony}WSZYSTKIE ZESTAWY OK: "
            f"{zaliczone}/{razem}{kolory.reset} {kolory.szary}({czas_calosci:.2f} s){kolory.reset}"
        )
    else:
        print(
            f"{kolory.czerwony}{kolory.pogrubiony}ZALICZONE ZESTAWY: "
            f"{zaliczone}/{razem}{kolory.reset} {kolory.szary}({czas_calosci:.2f} s){kolory.reset}"
        )

    print(f"Raport HTML zapisany w: {sciezka_raportu}")
    if args.open:
        webbrowser.open(sciezka_raportu.as_uri())

    return 0 if zaliczone == razem else 1


if __name__ == "__main__":
    sys.exit(main())
