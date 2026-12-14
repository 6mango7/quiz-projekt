#!/usr/bin/env python3
"""
Audyt dostępności (WCAG / a11y) i podstaw SEO wszystkich podstron Quizowni.
Sprawdza na każdej z 10 podstron:
- <html lang="pl">, <title>, <meta name="description"> i <meta name="viewport">,
- obecność struktur semantycznych <header>, <main> (dokładnie jeden), <footer> oraz <h1>,
- atrybut alt na każdym obrazku <img>,
- etykiety (<label> albo aria-label) na wszystkich widocznych polach formularzy,
- dostępną nazwę (tekst lub aria-label) na przyciskach i linkach.

Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).
Działa na Windowsie, macOS i Linuxie.

Uruchomienie:
    python3 skrypt-sprawdzajacy/sprawdz_dostepnosc.py
    python skrypt-sprawdzajacy\\sprawdz_dostepnosc.py --url http://localhost:8080
"""

import argparse
import html.parser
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


PODSTRONY = [
    "/index.php",
    "/quizzes.php",
    "/quiz.php?id=1",
    "/play.php?id=1&size=4",
    "/login.php",
    "/editor.php",
    "/profile.php",
    "/settings.php",
    "/contact.php",
    "/authors.php",
]


class Kolory:
    def __init__(self, wlaczone: bool) -> None:
        self.zielony = "\033[92m" if wlaczone else ""
        self.czerwony = "\033[91m" if wlaczone else ""
        self.zolty = "\033[93m" if wlaczone else ""
        self.niebieski = "\033[94m" if wlaczone else ""
        self.szary = "\033[90m" if wlaczone else ""
        self.pogrubiony = "\033[1m" if wlaczone else ""
        self.reset = "\033[0m" if wlaczone else ""


class AnalizatorHTML(html.parser.HTMLParser):
    """Zbiera informacje o dostępności i SEO ze sparsowanego HTML."""

    def __init__(self) -> None:
        super().__init__()
        self.html_lang = ""
        self.title_text = ""
        self.w_title = False
        self.ma_description = False
        self.ma_viewport = False
        self.licznik_header = 0
        self.licznik_main = 0
        self.licznik_footer = 0
        self.licznik_h1 = 0

        self.obrazki_bez_alt = 0
        self.lacznie_obrazkow = 0

        self.glebokosc_label = 0
        self.stos_tagow = []  # lista (tag, czy_hidden) do dokładnego śledzenia ukrytych sekcji
        self.etykiety_for = set()
        self.pola_formularza = []  # lista (tag, id, aria_label, w_label)

        self.stos_interaktywnych = []  # aktualnie otwarte <button> i <a>
        self.puste_przyciski_linki = []

    def _czy_ukryty(self) -> bool:
        return any(ukryty for _, ukryty in self.stos_tagow)

    def handle_starttag(self, tag, attrs):
        atrybuty = dict(attrs)
        jest_hidden = "hidden" in atrybuty
        tagi_samozamykajace = {"meta", "link", "img", "input", "br", "hr"}
        if tag not in tagi_samozamykajace:
            self.stos_tagow.append((tag, jest_hidden))

        if tag == "html":
            self.html_lang = (atrybuty.get("lang") or "").strip()
        elif tag == "title":
            self.w_title = True
        elif tag == "meta":
            nazwa = (atrybuty.get("name") or "").lower()
            if nazwa == "description" and (atrybuty.get("content") or "").strip():
                self.ma_description = True
            elif nazwa == "viewport" and (atrybuty.get("content") or "").strip():
                self.ma_viewport = True
        elif tag == "header":
            self.licznik_header += 1
        elif tag == "main":
            self.licznik_main += 1
        elif tag == "footer":
            self.licznik_footer += 1
        elif tag == "h1":
            self.licznik_h1 += 1
        elif tag == "img":
            self.lacznie_obrazkow += 1
            if "alt" not in atrybuty:
                self.obrazki_bez_alt += 1
            elif atrybuty.get("alt") and self.stos_interaktywnych:
                self.stos_interaktywnych[-1]["tekst"] += " " + atrybuty["alt"]
        elif tag == "label":
            self.glebokosc_label += 1
            if atrybuty.get("for"):
                self.etykiety_for.add(atrybuty["for"])
        elif tag in ("input", "select", "textarea"):
            typ = (atrybuty.get("type") or "").lower()
            if typ != "hidden" and typ != "submit" and typ != "button":
                self.pola_formularza.append({
                    "tag": tag,
                    "id": atrybuty.get("id") or "",
                    "name": atrybuty.get("name") or "",
                    "aria": (atrybuty.get("aria-label") or "").strip(),
                    "w_label": self.glebokosc_label > 0,
                })
        elif tag in ("button", "a"):
            if tag == "a" and "href" not in atrybuty:
                return
            self.stos_interaktywnych.append({
                "tag": tag,
                "id": atrybuty.get("id") or "",
                "aria": (atrybuty.get("aria-label") or "").strip(),
                "tekst": "",
                "ukryty": self._czy_ukryty(),
            })

    def handle_endtag(self, tag):
        if tag == "title":
            self.w_title = False
        elif tag == "label" and self.glebokosc_label > 0:
            self.glebokosc_label -= 1
        elif tag in ("button", "a") and self.stos_interaktywnych and self.stos_interaktywnych[-1]["tag"] == tag:
            el = self.stos_interaktywnych.pop()
            # pomijamy ukryte szablony z id, które JS wypełnia dopiero po wczytaniu danych
            if el["ukryty"] and el["id"]:
                return
            if not el["aria"] and not el["tekst"].strip():
                self.puste_przyciski_linki.append(f"<{el['tag']} id='{el['id']}'>")

        # zdejmujemy pasujący tag ze stosu (dla dokładnego śledzenia hidden)
        for i in range(len(self.stos_tagow) - 1, -1, -1):
            if self.stos_tagow[i][0] == tag:
                self.stos_tagow.pop(i)
                break

    def handle_data(self, data):
        if self.w_title:
            self.title_text += data
        if self.stos_interaktywnych:
            self.stos_interaktywnych[-1]["tekst"] += data


def pobierz_html(url: str, timeout: float = 10.0):
    req = urllib.request.Request(url, headers={"Accept": "text/html"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, resp.read().decode("utf-8", errors="replace")


def sprawdz_strone(base_url: str, sciezka: str):
    status, html_kod = pobierz_html(base_url + sciezka)
    if status != 200:
        return [f"HTTP {status}"], ""

    parser = AnalizatorHTML()
    parser.feed(html_kod)

    problemy = []
    if parser.html_lang != "pl":
        problemy.append(f'brak lang="pl" (jest "{parser.html_lang}")')
    if not parser.title_text.strip():
        problemy.append("pusty <title>")
    if not parser.ma_description:
        problemy.append("brak <meta name='description'>")
    if not parser.ma_viewport:
        problemy.append("brak <meta name='viewport'>")
    if parser.licznik_header < 1 or parser.licznik_main != 1 or parser.licznik_footer < 1:
        problemy.append(
            f"niepoprawne landmarki (header={parser.licznik_header}, main={parser.licznik_main}, footer={parser.licznik_footer})"
        )
    if parser.licznik_h1 < 1:
        problemy.append("brak nagłówka <h1>")
    if parser.obrazki_bez_alt > 0:
        problemy.append(f"{parser.obrazki_bez_alt} obrazków <img> bez atrybutu alt")

    pola_bez_etykiety = []
    for pole in parser.pola_formularza:
        ma_for = bool(pole["id"]) and pole["id"] in parser.etykiety_for
        if not (pole["w_label"] or ma_for or pole["aria"]):
            opis = pole["id"] or pole["name"] or pole["tag"]
            pola_bez_etykiety.append(opis)
    if pola_bez_etykiety:
        problemy.append("pola bez etykiety: " + ", ".join(pola_bez_etykiety))

    if parser.puste_przyciski_linki:
        problemy.append("przyciski/linki bez nazwy: " + ", ".join(parser.puste_przyciski_linki[:4]))

    podsumowanie = (
        f"title OK, main=1, h1={parser.licznik_h1}, "
        f"img={parser.lacznie_obrazkow}, pola={len(parser.pola_formularza)}"
    )
    return problemy, podsumowanie


def uruchom_audyt(base_url: str, kolory: Kolory) -> int:
    base_url = base_url.rstrip("/")
    start = time.perf_counter()

    print(f"{kolory.pogrubiony}Quizownia – audyt dostępności (WCAG) i SEO{kolory.reset}")
    print(f"Adres: {base_url}\n")

    try:
        pobierz_html(base_url + "/index.php", timeout=5.0)
    except urllib.error.URLError as err:
        print(
            f"{kolory.czerwony}✗ Nie można połączyć z {base_url} ({err.reason}).{kolory.reset}\n"
            f"  Uruchom najpierw Dockera: docker compose up -d --build"
        )
        return 1

    zaliczone = 0
    bledy = []

    for sciezka in PODSTRONY:
        t0 = time.perf_counter()
        problemy, info = sprawdz_strone(base_url, sciezka)
        ms = (time.perf_counter() - t0) * 1000
        if not problemy:
            zaliczone += 1
            print(
                f"  {kolory.zielony}✓{kolory.reset} {sciezka:<24} ({info}) "
                f"{kolory.szary}[{ms:.0f} ms]{kolory.reset}"
            )
        else:
            bledy.append((sciezka, "; ".join(problemy)))
            print(f"  {kolory.czerwony}✗{kolory.reset} {sciezka:<24} {kolory.szary}[{ms:.0f} ms]{kolory.reset}")
            for p in problemy:
                print(f"    {kolory.czerwony}- {p}{kolory.reset}")

    czas = time.perf_counter() - start
    print("\n" + "=" * 58)
    if not bledy:
        print(
            f"{kolory.zielony}{kolory.pogrubiony}DOSTĘPNOŚĆ I SEO OK: "
            f"{zaliczone}/{len(PODSTRONY)} podstron bez zastrzeżeń{kolory.reset} "
            f"{kolory.szary}({czas:.2f} s){kolory.reset}"
        )
        return 0

    print(
        f"{kolory.czerwony}{kolory.pogrubiony}WYKRYTO PROBLEMY: "
        f"{zaliczone}/{len(PODSTRONY)} OK, {len(bledy)} z uwagami{kolory.reset} "
        f"{kolory.szary}({czas:.2f} s){kolory.reset}"
    )
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Audyt dostępności (WCAG) i SEO wszystkich podstron Quizowni."
    )
    parser.add_argument("--url", default="http://localhost:8080", help="Adres serwisu (domyślnie: http://localhost:8080)")
    parser.add_argument("--no-color", action="store_true", help="Wyłącza kolory w terminalu")
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    return uruchom_audyt(args.url, kolory)


if __name__ == "__main__":
    sys.exit(main())
