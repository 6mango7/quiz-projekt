#!/usr/bin/env python3
"""
Statyczny audyt plików projektu Quizownia (działa BEZ uruchamiania Dockera).
Sprawdza:
- brak pozostałości konfliktów gita (<<<<<<< / >>>>>>>),
- istnienie wszystkich lokalnych ścieżek href/src w plikach PHP/HTML,
- spójność ikon svgIcon() w PHP oraz makeIcon() w JS,
- spójność img/emoji/lista.json z plikami .svg na dysku,
- zbalansowanie klamer {} w plikach CSS oraz tagów <?php ?> w PHP,
- brak zapomnianych wywołań debugujących (var_dump, print_r, console.log),
- obecność plików ochronnych .htaccess w backendzie,
- migracje w database/migrations: nazwy NNN-opis.sql, unikalne numery po kolei
  bez dziur, brak pustych plików i brak zmian po dodaniu (historia gita).

Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).
Działa na Windowsie, macOS i Linuxie.

Uruchomienie:
    python3 skrypt-sprawdzajacy/sprawdz_pliki.py
    python skrypt-sprawdzajacy\\sprawdz_pliki.py
"""

import argparse
import json
import os
import pathlib
import re
import subprocess
import sys
import time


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


class Audytor:
    def __init__(self, kolory: Kolory) -> None:
        self.k = kolory
        self.zaliczone = 0
        self.bledy = []
        self.ostrzezenia = []

    def sekcja(self, tytul: str) -> None:
        print(f"\n{self.k.niebieski}{self.k.pogrubiony}=== {tytul} ==={self.k.reset}")

    def ok(self, nazwa: str, opis: str = "") -> None:
        self.zaliczone += 1
        info = f" ({opis})" if opis else ""
        print(f"  {self.k.zielony}✓{self.k.reset} {nazwa}{info}")

    def blad(self, nazwa: str, powod: str) -> None:
        self.bledy.append((nazwa, powod))
        print(f"  {self.k.czerwony}✗{self.k.reset} {nazwa}")
        print(f"    {self.k.czerwony}Powód: {powod}{self.k.reset}")

    def uwaga(self, nazwa: str, opis: str) -> None:
        self.ostrzezenia.append((nazwa, opis))
        print(f"  {self.k.zolty}!{self.k.reset} {nazwa} ({opis})")


def znajdz_root_repo() -> pathlib.Path:
    """Znajduje główny katalog projektu względem położenia skryptu."""
    return pathlib.Path(__file__).resolve().parent.parent


def znajdz_folder_frontendu(root: pathlib.Path) -> pathlib.Path:
    for nazwa in ("frontend-php", "frontend"):
        kandydat = root / nazwa
        if kandydat.is_dir():
            return kandydat
    raise FileNotFoundError("Nie znaleziono folderu frontend/ ani frontend-php/")


def uruchom_audyt(root: pathlib.Path, kolory: Kolory) -> int:
    audyt = Audytor(kolory)
    start = time.perf_counter()

    try:
        front = znajdz_folder_frontendu(root)
    except FileNotFoundError as err:
        print(f"{kolory.czerwony}Błąd: {err}{kolory.reset}")
        return 1

    backend = root / "backend"

    print(f"{kolory.pogrubiony}Quizownia – statyczny audyt plików projektu{kolory.reset}")
    print(f"Repozytorium: {root} | Frontend: {front.name}/")

    # ------------------------------------------------------------------
    # 1. Konflikty gita i czystość kodu
    # ------------------------------------------------------------------
    audyt.sekcja("1. Konflikty gita i ślady debugowania")

    rozszerzenia = {".php", ".js", ".css", ".html", ".sql", ".json", ".yml", ".yaml", ".md"}
    pliki_zrodlowe = []
    for katalog in (front, backend, root / "database"):
        if not katalog.is_dir():
            continue
        for sciezka in sorted(katalog.rglob("*")):
            if sciezka.is_file() and sciezka.suffix.lower() in rozszerzenia:
                pliki_zrodlowe.append(sciezka)

    konflikty = []
    debug_znalezione = []
    wzorzec_konfliktu = re.compile(r"^(<{7}|>{7})", re.MULTILINE)
    wzorzec_debug = re.compile(r"\b(var_dump|print_r|console\.log)\s*\(")

    for plik in pliki_zrodlowe:
        tresc = plik.read_text(encoding="utf-8", errors="replace")
        rel = plik.relative_to(root)
        if wzorzec_konfliktu.search(tresc):
            konflikty.append(str(rel))
        if plik.suffix in (".php", ".js") and wzorzec_debug.search(tresc):
            debug_znalezione.append(str(rel))

    if not konflikty:
        audyt.ok("Brak nierozwiązanych konfliktów gita", f"sprawdzono {len(pliki_zrodlowe)} plików")
    else:
        audyt.blad("Znaleziono znaczniki konfliktu gita", ", ".join(konflikty))

    if not debug_znalezione:
        audyt.ok("Brak zapomnianych var_dump / print_r / console.log")
    else:
        audyt.uwaga("Znaleziono wywołania debugujące", ", ".join(debug_znalezione))

    # ------------------------------------------------------------------
    # 2. Składnia CSS i tagi PHP
    # ------------------------------------------------------------------
    audyt.sekcja("2. Składnia CSS i tagi PHP")

    pliki_css = sorted((front / "css").glob("*.css"))
    bledy_css = []
    for plik in pliki_css:
        tresc = plik.read_text(encoding="utf-8", errors="replace")
        bez_komentarzy = re.sub(r"/\*.*?\*/", "", tresc, flags=re.S)
        if bez_komentarzy.count("{") != bez_komentarzy.count("}"):
            bledy_css.append(plik.name)

    if not bledy_css:
        audyt.ok("Zbalansowane klamry {} w CSS", f"{len(pliki_css)} plików OK")
    else:
        audyt.blad("Niedomknięte klamry w CSS", ", ".join(bledy_css))

    pliki_php_front = sorted(front.rglob("*.php"))
    bledy_tagow = []
    for plik in pliki_php_front:
        tresc = plik.read_text(encoding="utf-8", errors="replace")
        if tresc.count("<?php") != tresc.count("?>"):
            bledy_tagow.append(str(plik.relative_to(front)))

    if not bledy_tagow:
        audyt.ok("Zbalansowane tagi <?php ... ?> na frontendzie", f"{len(pliki_php_front)} plików OK")
    else:
        audyt.blad("Niedomknięte tagi PHP", ", ".join(bledy_tagow))

    # ------------------------------------------------------------------
    # 3. Linki lokalne, zasoby i ikony SVG
    # ------------------------------------------------------------------
    audyt.sekcja("3. Lokalnie podpięte pliki, linki i ikony SVG")

    brakujace_sciezki = []
    wzorzec_linku = re.compile(r'(?:href|src)=["\'](/[^"\'<?]+)["\']')

    for plik in pliki_php_front:
        tresc = plik.read_text(encoding="utf-8", errors="replace")
        for dopasowanie in wzorzec_linku.finditer(tresc):
            cel = dopasowanie.group(1).split("?")[0].split("#")[0]
            if cel == "/" or cel.startswith("/api/"):
                continue
            sciezka_na_dysku = front / cel.lstrip("/")
            if not sciezka_na_dysku.exists():
                brakujace_sciezki.append(f"{plik.name} -> {cel}")

    if not brakujace_sciezki:
        audyt.ok("Wszystkie lokalne ścieżki href/src w PHP istnieją na dysku")
    else:
        audyt.blad("Brakujące pliki podpięte w HTML/PHP", "; ".join(brakujace_sciezki[:8]))

    # Sprawdzenie ikon svgIcon() w PHP
    header_php = (front / "includes" / "header.php").read_text(encoding="utf-8", errors="replace")
    definicje_php = set(re.findall(r"'([a-z0-9-]+)'\s*=>\s*'<", header_php))
    brakujace_ikony_php = []
    for plik in pliki_php_front:
        tresc = plik.read_text(encoding="utf-8", errors="replace")
        for m in re.finditer(r"svgIcon\('([a-z0-9-]+)'", tresc):
            if m.group(1) not in definicje_php:
                brakujace_ikony_php.append(f"{plik.name}: {m.group(1)}")

    if not brakujace_ikony_php:
        audyt.ok("Wszystkie ikony svgIcon() w PHP są zdefiniowane", f"{len(definicje_php)} ikon")
    else:
        audyt.blad("Brakujące ikony svgIcon()", ", ".join(brakujace_ikony_php))

    # Sprawdzenie ikon makeIcon() w JS
    common_js = (front / "js" / "common.js").read_text(encoding="utf-8", errors="replace")
    definicje_js = set(re.findall(r"'([a-z0-9-]+)':\s*'<", common_js))
    brakujace_ikony_js = []
    for plik in sorted((front / "js").glob("*.js")):
        tresc = plik.read_text(encoding="utf-8", errors="replace")
        for m in re.finditer(r"makeIcon\('([a-z0-9-]+)'", tresc):
            if m.group(1) not in definicje_js:
                brakujace_ikony_js.append(f"{plik.name}: {m.group(1)}")

    if not brakujace_ikony_js:
        audyt.ok("Wszystkie ikony makeIcon() w JS są zdefiniowane", f"{len(definicje_js)} ikon")
    else:
        audyt.blad("Brakujące ikony makeIcon()", ", ".join(brakujace_ikony_js))

    # ------------------------------------------------------------------
    # 4. Zestaw emoji i pliki ochronne .htaccess
    # ------------------------------------------------------------------
    audyt.sekcja("4. Zestaw emoji i pliki ochronne .htaccess")

    emoji_dir = front / "img" / "emoji"
    lista_json = emoji_dir / "lista.json"
    if lista_json.is_file():
        kody = json.loads(lista_json.read_text(encoding="utf-8"))
        brakujace_svg = [kod for kod in kody if not (emoji_dir / f"{kod}.svg").is_file()]
        if not brakujace_svg:
            audyt.ok("Każdy kod w lista.json ma swój plik .svg", f"{len(kody)} emoji")
        else:
            audyt.blad("Brakujące pliki SVG dla emoji", ", ".join(brakujace_svg[:10]))
    else:
        audyt.blad("Brak pliku img/emoji/lista.json", str(lista_json))

    wymagane_htaccess = [
        backend / "config" / ".htaccess",
        backend / "classes" / ".htaccess",
        backend / "uploads" / ".htaccess",
    ]
    brak_htaccess = [str(p.relative_to(root)) for p in wymagane_htaccess if not p.is_file()]
    if not brak_htaccess:
        audyt.ok("Pliki ochronne .htaccess w backendzie obecne", "config, classes, uploads")
    else:
        audyt.blad("Brak plików .htaccess w backendzie", ", ".join(brak_htaccess))

    # ------------------------------------------------------------------
    # 5. Migracje bazy (database/migrations)
    # ------------------------------------------------------------------
    audyt.sekcja("5. Migracje bazy (database/migrations)")

    folder_migracji = root / "database" / "migrations"
    # migrate.php wykonuje pliki *.sql posortowane po nazwie, więc numer musi mieć 3 cyfry
    wzorzec_migracji = re.compile(r"^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.sql$")

    if not folder_migracji.is_dir():
        audyt.blad("Brak folderu migracji", str(folder_migracji.relative_to(root)))
    else:
        # pliki ukryte (.gitkeep, .DS_Store) pomijamy
        pliki_migracji = sorted(
            p for p in folder_migracji.iterdir() if p.is_file() and not p.name.startswith(".")
        )
        zle_nazwy = [p.name for p in pliki_migracji if not wzorzec_migracji.match(p.name)]
        poprawne = [p for p in pliki_migracji if wzorzec_migracji.match(p.name)]

        if not pliki_migracji:
            audyt.blad("Brak plików migracji", f"pusty folder {folder_migracji.relative_to(root)}")
        elif not zle_nazwy:
            audyt.ok("Nazwy migracji w formacie NNN-opis.sql", f"{len(pliki_migracji)} plików")
        else:
            audyt.blad("Nazwy migracji niezgodne z formatem NNN-opis.sql", ", ".join(zle_nazwy))

        if poprawne:
            numery = [int(wzorzec_migracji.match(p.name).group(1)) for p in poprawne]
            powtorzone = sorted({n for n in numery if numery.count(n) > 1})
            brakujace = sorted(set(range(1, max(numery) + 1)) - set(numery))
            if not powtorzone and not brakujace:
                audyt.ok("Numery migracji unikalne i po kolei bez dziur", f"001–{max(numery):03d}")
            else:
                powody = []
                if powtorzone:
                    powody.append("powtórzone: " + ", ".join(f"{n:03d}" for n in powtorzone))
                if brakujace:
                    powody.append("brakujące: " + ", ".join(f"{n:03d}" for n in brakujace))
                audyt.blad("Błędna numeracja migracji", "; ".join(powody))

            puste = []
            for plik in poprawne:
                tresc = plik.read_text(encoding="utf-8", errors="replace")
                bez_komentarzy = re.sub(r"/\*.*?\*/", "", tresc, flags=re.S)
                bez_komentarzy = re.sub(r"(?m)^\s*(--|#).*$", "", bez_komentarzy)
                if not bez_komentarzy.strip():
                    puste.append(plik.name)
            if not puste:
                audyt.ok("Pliki migracji nie są puste", "każdy ma polecenia SQL poza komentarzami")
            else:
                audyt.blad("Puste pliki migracji (same komentarze lub nic)", ", ".join(puste))

            # wykonanej migracji się nie zmienia - każdy plik ma być tylko w jednym commicie
            zmienione = []
            powod_pominiecia = None
            try:
                # git pisze w UTF-8 - bez encoding Windows dekodowałby wyjście stroną kodową konsoli
                plytkie = subprocess.run(
                    ["git", "rev-parse", "--is-shallow-repository"],
                    cwd=root, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30,
                )
                if plytkie.returncode != 0:
                    # inny błąd niż brak repozytorium (np. safe.directory) pokazujemy tak, jak podał go git
                    blad_gita = plytkie.stderr.strip()
                    if not blad_gita or "not a git repository" in blad_gita:
                        powod_pominiecia = "to nie jest repozytorium gita"
                    else:
                        powod_pominiecia = "błąd gita: " + blad_gita.splitlines()[0]
                elif plytkie.stdout.strip() == "true":
                    powod_pominiecia = "płytka kopia repozytorium, historia jest niepełna"
                else:
                    for plik in poprawne:
                        wynik = subprocess.run(
                            ["git", "log", "--format=%H", "--", plik.relative_to(root).as_posix()],
                            cwd=root, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30,
                        )
                        if wynik.returncode != 0:
                            powod_pominiecia = wynik.stderr.strip() or "błąd git log"
                            break
                        commity = wynik.stdout.split()
                        if len(commity) > 1:
                            zmienione.append(f"{plik.name} (liczba commitów: {len(commity)})")
            except (OSError, subprocess.SubprocessError):
                powod_pominiecia = "git nie jest dostępny"

            if powod_pominiecia:
                audyt.uwaga("Nie sprawdzono historii migracji w gicie", powod_pominiecia)
            elif not zmienione:
                audyt.ok("Migracje nie były zmieniane po dodaniu", "każdy plik w jednym commicie")
            else:
                audyt.blad("Migracje zmienione po dodaniu (poprawka to nowy plik)", ", ".join(zmienione))

    # ------------------------------------------------------------------
    # Podsumowanie
    # ------------------------------------------------------------------
    czas = time.perf_counter() - start
    razem = audyt.zaliczone + len(audyt.bledy)

    print("\n" + "=" * 58)
    if len(audyt.bledy) == 0:
        uwagi = f", ostrzeżeń: {len(audyt.ostrzezenia)}" if audyt.ostrzezenia else ""
        print(
            f"{kolory.zielony}{kolory.pogrubiony}AUDYT ZALICZONY: "
            f"{audyt.zaliczone}/{razem} sprawdzeń OK{uwagi}{kolory.reset} "
            f"{kolory.szary}({czas:.2f} s){kolory.reset}"
        )
        return 0

    print(
        f"{kolory.czerwony}{kolory.pogrubiony}WYKRYTO BŁĘDY: "
        f"{audyt.zaliczone}/{razem} OK, {len(audyt.bledy)} błędów{kolory.reset} "
        f"{kolory.szary}({czas:.2f} s){kolory.reset}"
    )
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Statyczny audyt plików projektu Quizownia (bez Dockera)."
    )
    parser.add_argument("--no-color", action="store_true", help="Wyłącza kolory w terminalu")
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    return uruchom_audyt(znajdz_root_repo(), kolory)


if __name__ == "__main__":
    sys.exit(main())
