#!/usr/bin/env python3
"""
Kompleksowy skrypt sprawdzający cały serwis Quizownia:
- połączenie z backendem i bazą MySQL,
- wszystkie 10 podstron PHP/HTML + stronę 404 + wykrywanie błędów PHP,
- wszystkie pliki CSS, JS, logo SVG i emoji,
- bezpieczeństwo (.htaccess, metody HTTP 405, autoryzacja 401/403),
- publiczne API (kategorie, sortowania, filtry, stronicowanie, quiz, oceny, profil, gra),
- pełny cykl konta (rejestracja, duplikaty, logowanie, ustawienia, zmiana hasła),
- pełny CRUD quizu wraz z wgraniem prawdziwego pliku PNG (multipart/form-data),
  weryfikacją mime_content_type, rozgrywką turniejową, ocenami i walidacją kontaktu,
- miękkie usuwanie quizu (znika z list, liczników i endpointów, zdjęcie zostaje na dysku,
  ponowne usunięcie 404, cudzy quiz 403, dwa równoległe usunięcia: 200 i 404),
- usunięcie konta razem z quizami i zdjęciami z dysku oraz automatyczne
  posprzątanie po sobie (konta testowe usuwane także po błędzie).

Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).
Działa na Windowsie, macOS i Linuxie.

Uruchomienie:
    python3 skrypt-sprawdzajacy/sprawdz_serwis.py
    python skrypt-sprawdzajacy\\sprawdz_serwis.py --url http://localhost:8080
"""

import argparse
import base64
import concurrent.futures
import http.cookiejar
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid


# Ustawienie UTF-8 i kolorów ANSI również w terminalu Windowsa
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if os.name == "nt":
    os.system("")


# Poprawny, minimalny plik PNG 1x1 piksela do testu wgrywania zdjęć
MINIMAL_PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
)

PHP_BLEDY = re.compile(
    r"(Fatal error:|Parse error:|Uncaught Error|Uncaught Exception|Warning:.*in /|Notice:.*in /)",
    re.IGNORECASE,
)


class Kolory:
    def __init__(self, wlaczone: bool) -> None:
        self.zielony = "\033[92m" if wlaczone else ""
        self.czerwony = "\033[91m" if wlaczone else ""
        self.zolty = "\033[93m" if wlaczone else ""
        self.niebieski = "\033[94m" if wlaczone else ""
        self.szary = "\033[90m" if wlaczone else ""
        self.pogrubiony = "\033[1m" if wlaczone else ""
        self.reset = "\033[0m" if wlaczone else ""


class KlientHTTP:
    """Klient HTTP z obsługą ciasteczek sesji, JSON oraz multipart/form-data."""

    def __init__(self, base_url: str, timeout: float = 10.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookies)
        )

    def zapytanie(self, sciezka: str, metoda: str = "GET", body=None, content_type=None):
        url = self.base_url + sciezka
        naglowki = {"Accept": "application/json, text/html;q=0.9, */*;q=0.8"}
        if content_type:
            naglowki["Content-Type"] = content_type

        req = urllib.request.Request(url, data=body, headers=naglowki, method=metoda)
        start = time.perf_counter()

        try:
            with self.opener.open(req, timeout=self.timeout) as resp:
                raw = resp.read()
                czas_ms = (time.perf_counter() - start) * 1000
                return resp.status, {k.lower(): v for k, v in resp.headers.items()}, raw, czas_ms
        except urllib.error.HTTPError as err:
            raw = err.read()
            czas_ms = (time.perf_counter() - start) * 1000
            return err.code, {k.lower(): v for k, v in err.headers.items()}, raw, czas_ms

    def get_tekst(self, sciezka: str):
        status, naglowki, raw, czas_ms = self.zapytanie(sciezka, "GET")
        return status, naglowki, raw.decode("utf-8", errors="replace"), czas_ms

    def api(self, endpoint: str, dane_json=None):
        metoda = "POST" if dane_json is not None else "GET"
        body = json.dumps(dane_json).encode("utf-8") if dane_json is not None else None
        ctype = "application/json; charset=utf-8" if dane_json is not None else None
        status, _, raw, czas_ms = self.zapytanie("/api/" + endpoint.lstrip("/"), metoda, body, ctype)
        return status, self._parsuj_json(raw), czas_ms

    def api_multipart(self, endpoint: str, pola: dict, pliki: dict):
        """Wysyła żądanie multipart/form-data (tak jak FormData ze zdjęciem)."""
        boundary = "----QuizowniaBoundary" + uuid.uuid4().hex
        czesci = []

        for nazwa, wartosc in pola.items():
            czesci.append(f"--{boundary}\r\n".encode("utf-8"))
            czesci.append(
                f'Content-Disposition: form-data; name="{nazwa}"\r\n\r\n'.encode("utf-8")
            )
            czesci.append(str(wartosc).encode("utf-8"))
            czesci.append(b"\r\n")

        for pole, (nazwa_pliku, mime, bajty) in pliki.items():
            czesci.append(f"--{boundary}\r\n".encode("utf-8"))
            czesci.append(
                f'Content-Disposition: form-data; name="{pole}"; filename="{nazwa_pliku}"\r\n'.encode("utf-8")
            )
            czesci.append(f"Content-Type: {mime}\r\n\r\n".encode("utf-8"))
            czesci.append(bajty)
            czesci.append(b"\r\n")

        czesci.append(f"--{boundary}--\r\n".encode("utf-8"))
        body = b"".join(czesci)
        ctype = f"multipart/form-data; boundary={boundary}"

        status, _, raw, czas_ms = self.zapytanie("/api/" + endpoint.lstrip("/"), "POST", body, ctype)
        return status, self._parsuj_json(raw), czas_ms

    @staticmethod
    def _parsuj_json(raw: bytes):
        tekst = raw.decode("utf-8", errors="replace")
        try:
            return json.loads(tekst) if tekst.strip() else None
        except json.JSONDecodeError:
            return {"_surowa_odpowiedz": tekst[:300]}


class Tester:
    def __init__(self, kolory: Kolory) -> None:
        self.k = kolory
        self.zaliczone = 0
        self.bledy = []

    def sekcja(self, tytul: str) -> None:
        print(f"\n{self.k.niebieski}{self.k.pogrubiony}=== {tytul} ==={self.k.reset}")

    def sprawdz(self, nazwa: str, funkcja):
        start = time.perf_counter()
        try:
            szczegoly = funkcja()
            czas_ms = (time.perf_counter() - start) * 1000
            self.zaliczone += 1
            info = f" ({szczegoly})" if szczegoly else ""
            print(
                f"  {self.k.zielony}✓{self.k.reset} {nazwa}{info} "
                f"{self.k.szary}[{czas_ms:.0f} ms]{self.k.reset}"
            )
            return True
        except Exception as err:
            czas_ms = (time.perf_counter() - start) * 1000
            self.bledy.append((nazwa, str(err)))
            print(
                f"  {self.k.czerwony}✗{self.k.reset} {nazwa} "
                f"{self.k.szary}[{czas_ms:.0f} ms]{self.k.reset}"
            )
            print(f"    {self.k.czerwony}Powód: {err}{self.k.reset}")
            return False


def assert_true(warunek: bool, komunikat: str) -> None:
    if not warunek:
        raise AssertionError(komunikat)


def uruchom_sprawdzenie(base_url: str, kolory: Kolory) -> int:
    klient = KlientHTTP(base_url)
    tester = Tester(kolory)
    start_calosci = time.perf_counter()

    print(f"{kolory.pogrubiony}Quizownia – pełne sprawdzenie całego serwisu{kolory.reset}")
    print(f"Adres: {base_url}")

    # ------------------------------------------------------------------
    # 1. Serwer, backend i baza danych
    # ------------------------------------------------------------------
    tester.sekcja("1. Serwer, backend i baza danych")

    def test_polaczenia():
        try:
            status, dane, _ = klient.api("")
        except urllib.error.URLError as err:
            raise AssertionError(
                f"Nie można połączyć z {base_url} ({err.reason}). "
                f"Upewnij się, że działa Docker: docker compose up -d --build"
            )
        assert_true(status == 200, f"Oczekiwano HTTP 200, otrzymano {status}")
        assert_true(
            isinstance(dane, dict) and dane.get("database") == "connected",
            f"Brak połączenia z bazą: {dane}",
        )
        assert_true(
            isinstance(dane.get("quizzes"), int) and dane["quizzes"] > 0,
            f"Baza nie ma quizów startowych: {dane}",
        )
        return f"PHP {dane.get('php')}, baza OK, quizów w bazie: {dane['quizzes']}"

    if not tester.sprawdz("Połączenie /api/ i bazy MySQL", test_polaczenia):
        print(
            f"\n{kolory.czerwony}Przerwano: serwer pod adresem {base_url} nie odpowiada.{kolory.reset}"
        )
        return 1

    # ------------------------------------------------------------------
    # 2. Wszystkie podstrony frontendu (HTML + brak błędów PHP + 404)
    # ------------------------------------------------------------------
    tester.sekcja("2. Podstrony frontendu (PHP / HTML)")

    podstrony = [
        ("/index.php", "home.js"),
        ("/quizzes.php", "quizzes.js"),
        ("/quiz.php?id=1", "quiz.js"),
        ("/play.php?id=1&size=4", "play.js"),
        ("/login.php", "login.js"),
        ("/editor.php", "editor.js"),
        ("/profile.php", "profile.js"),
        ("/settings.php", "settings.js"),
        ("/contact.php", "contact.js"),
        ("/authors.php", None),
    ]

    for strona, skrypt in podstrony:
        def _sprawdz_strone(sciezka=strona, plik_js=skrypt):
            status, _, html, _ = klient.get_tekst(sciezka)
            assert_true(status == 200, f"HTTP {status} dla {sciezka}")
            assert_true("Quizownia" in html and 'charset="UTF-8"' in html, f"Niekompletny HTML na {sciezka}")
            if plik_js:
                assert_true(plik_js in html, f"Brak podpiętego skryptu {plik_js} na {sciezka}")
            blad_php = PHP_BLEDY.search(html)
            assert_true(
                blad_php is None,
                f"Wykryto błąd PHP w HTML: {blad_php.group(0) if blad_php else ''}",
            )
            return f"HTTP 200, {len(html)} B"

        tester.sprawdz(f"Strona {strona}", _sprawdz_strone)

    def test_404():
        status, _, html, _ = klient.get_tekst("/nieistniejaca/sciezka/testowa")
        assert_true(status == 404, f"Oczekiwano HTTP 404, otrzymano {status}")
        assert_true("404" in html and "/css/base.css" in html, "Niepoprawna strona 404")
        return "HTTP 404 + style OK"

    tester.sprawdz("Obsługa nieistniejącego adresu (404)", test_404)

    # ------------------------------------------------------------------
    # 3. Wszystkie zasoby statyczne (9 CSS, 12 JS, logo, emoji)
    # ------------------------------------------------------------------
    tester.sekcja("3. Zasoby statyczne (wszystkie CSS, JS, logo, emoji)")

    pliki_css = [
        "base.css", "header.css", "cards.css", "forms.css",
        "home.css", "quiz.css", "game.css", "editor.css", "pages.css",
    ]
    pliki_js = [
        "api.js", "common.js", "header.js", "home.js", "quizzes.js", "quiz.js",
        "play.js", "editor.js", "login.js", "profile.js", "settings.js", "contact.js",
    ]

    def test_wszystkie_css():
        suma_bajtow = 0
        for plik in pliki_css:
            status, _, tresc, _ = klient.get_tekst(f"/css/{plik}")
            assert_true(status == 200 and len(tresc.strip()) > 50, f"Błąd pliku /css/{plik} (HTTP {status})")
            suma_bajtow += len(tresc)
        return f"{len(pliki_css)}/{len(pliki_css)} plików OK ({suma_bajtow // 1024} KB)"

    tester.sprawdz("Wszystkie arkusze stylów (/css/*.css)", test_wszystkie_css)

    def test_wszystkie_js():
        suma_bajtow = 0
        for plik in pliki_js:
            status, _, tresc, _ = klient.get_tekst(f"/js/{plik}")
            assert_true(status == 200 and len(tresc.strip()) > 50, f"Błąd pliku /js/{plik} (HTTP {status})")
            suma_bajtow += len(tresc)
        return f"{len(pliki_js)}/{len(pliki_js)} plików OK ({suma_bajtow // 1024} KB)"

    tester.sprawdz("Wszystkie skrypty frontendu (/js/*.js)", test_wszystkie_js)

    def test_logo_i_emoji():
        s_logo, _, logo, _ = klient.get_tekst("/img/logo.svg")
        assert_true(s_logo == 200 and "<svg" in logo, f"Brak poprawnego /img/logo.svg (HTTP {s_logo})")

        s_json, _, tresc, _ = klient.get_tekst("/img/emoji/lista.json")
        assert_true(s_json == 200, f"Brak lista.json (HTTP {s_json})")
        lista = json.loads(tresc)
        assert_true(isinstance(lista, list) and len(lista) > 50, "Za mało emoji w lista.json")

        # sprawdzamy pierwsze, środkowe i ostatnie emoji z listy
        probka = [lista[0], lista[len(lista) // 2], lista[-1]]
        for kod in probka:
            s_svg, _, svg, _ = klient.get_tekst(f"/img/emoji/{kod}.svg")
            assert_true(s_svg == 200 and "<svg" in svg, f"Brak SVG dla emoji {kod}")
        return f"logo.svg + {len(lista)} emoji OK"

    tester.sprawdz("Logo i zestaw emoji (/img/logo.svg, /img/emoji/)", test_logo_i_emoji)

    # ------------------------------------------------------------------
    # 4. Bezpieczeństwo, .htaccess, metody HTTP i ochrona gościa
    # ------------------------------------------------------------------
    tester.sekcja("4. Bezpieczeństwo i ochrona backendu")

    def test_htaccess():
        for sciezka in ["/api/config/config.php", "/api/classes/Database.php"]:
            status, _, _, _ = klient.get_tekst(sciezka)
            assert_true(
                status in (403, 404),
                f"Wrażliwy plik {sciezka} jest dostępny publicznie (HTTP {status})!",
            )
        return "config/ i classes/ zablokowane (403/404)"

    tester.sprawdz("Blokada dostępu do /api/config/ i /api/classes/ (.htaccess)", test_htaccess)

    def test_zle_metody_http():
        for ep in ["login.php", "register.php", "save-quiz.php", "delete-quiz.php", "contact.php"]:
            status, _, _ = klient.api(ep)  # wysyła GET zamiast POST
            assert_true(status == 405, f"GET /api/{ep} zwrócił HTTP {status} zamiast 405")
        return "GET na endpointach POST -> 405 Method Not Allowed"

    tester.sprawdz("Wymuszanie metod HTTP (405 na GET zamiast POST)", test_zle_metody_http)

    def test_ochrona_goscia():
        s_me, d_me, _ = klient.api("me.php")
        assert_true(s_me == 200 and d_me is None, f"me.php dla gościa zwróciło {d_me}")

        for ep, payload in [
            ("settings.php", None),
            ("profile.php", None),
            ("quiz-editor.php?id=1", None),
            ("save-quiz.php", {"id": 0}),
            ("rate-quiz.php", {"quiz_id": 1, "rating": 5}),
            ("delete-quiz.php", {"id": 1}),
            ("delete-account.php", {"password": "test"}),
        ]:
            status, _, _ = klient.api(ep, payload)
            assert_true(status == 401, f"/api/{ep} bez logowania zwróciło {status} zamiast 401")
        return "7 prywatnych endpointów zablokowanych (HTTP 401)"

    tester.sprawdz("Ochrona prywatnych endpointów dla gościa (401)", test_ochrona_goscia)

    # ------------------------------------------------------------------
    # 5. Publiczne API (katalog, filtry, stronicowanie, quiz, oceny, profil, gra)
    # ------------------------------------------------------------------
    tester.sekcja("5. Publiczne API (katalog, quiz, oceny, profil, gra)")

    pierwsza_kategoria_id = 1
    publiczny_quiz_id = 1

    def test_kategorie():
        nonlocal pierwsza_kategoria_id
        status, dane, _ = klient.api("categories.php")
        assert_true(status == 200 and isinstance(dane, list) and len(dane) > 0, f"Błąd: {dane}")
        pierwsza_kategoria_id = dane[0]["id"]
        return f"{len(dane)} kategorii"

    tester.sprawdz("GET /api/categories.php", test_kategorie)

    def test_katalog_filtry_stronicowanie():
        nonlocal publiczny_quiz_id
        for sortowanie in ("popular", "new", "best"):
            s, d, _ = klient.api(f"quizzes.php?sort={sortowanie}&limit=6")
            assert_true(s == 200 and "quizzes" in d and len(d["quizzes"]) > 0, f"Błąd sort={sortowanie}: {d}")
            if sortowanie == "popular":
                publiczny_quiz_id = d["quizzes"][0]["id"]

        s_cat, d_cat, _ = klient.api(f"quizzes.php?category={pierwsza_kategoria_id}&limit=6")
        assert_true(s_cat == 200 and "quizzes" in d_cat, f"Błąd filtrowania kategorii: {d_cat}")

        s_search, d_search, _ = klient.api("quizzes.php?search=a&limit=6")
        assert_true(s_search == 200 and "quizzes" in d_search, f"Błąd wyszukiwania: {d_search}")

        s_p1, d_p1, _ = klient.api("quizzes.php?limit=5&offset=0")
        s_p2, d_p2, _ = klient.api("quizzes.php?limit=5&offset=5")
        assert_true(s_p1 == 200 and s_p2 == 200, "Błąd stronicowania")
        if d_p1["quizzes"] and d_p2["quizzes"]:
            assert_true(
                d_p1["quizzes"][0]["id"] != d_p2["quizzes"][0]["id"],
                "Offset nie zwraca kolejnej strony wyników",
            )
        return f"3 sortowania + kategoria + szukanie + offset (razem {d_p1.get('total')} quizów)"

    tester.sprawdz("GET /api/quizzes.php (sortowanie, kategoria, szukanie, offset)", test_katalog_filtry_stronicowanie)

    def test_szczegoly_quizu():
        status, dane, _ = klient.api(f"quiz.php?id={publiczny_quiz_id}")
        assert_true(status == 200 and "quiz" in dane and "options" in dane and "sizes" in dane, f"Błąd: {dane}")
        s404, _, _ = klient.api("quiz.php?id=999999")
        assert_true(s404 == 404, f"Nieistniejący quiz zwrócił HTTP {s404} zamiast 404")
        return f"„{dane['quiz']['title']}” ({len(dane['options'])} opcji)"

    tester.sprawdz("GET /api/quiz.php (istniejący + 404 dla błędnego ID)", test_szczegoly_quizu)

    def test_oceny_publiczne():
        status, dane, _ = klient.api(f"ratings.php?quiz_id={publiczny_quiz_id}")
        assert_true(status == 200 and "ratings" in dane, f"Błąd: {dane}")
        assert_true(dane.get("state") == "guest", f"Dla gościa oczekiwano state=guest, jest {dane.get('state')}")
        return f"ocen: {dane['ratings']['count']}"

    tester.sprawdz("GET /api/ratings.php (widok gościa)", test_oceny_publiczne)

    def test_profil_publiczny():
        status, dane, _ = klient.api("profile.php?user=demo")
        assert_true(status == 200 and dane.get("user", {}).get("login") == "demo", f"Błąd: {dane}")
        assert_true(dane.get("own") is False, "Dla gościa own powinno być False")
        s404, _, _ = klient.api("profile.php?user=nieistniejacy_uzytkownik_99999")
        assert_true(s404 == 404, f"Nieistniejący użytkownik zwrócił HTTP {s404} zamiast 404")
        return f"demo OK (quizów: {dane['stats']['quizzes']}), brak usera -> 404"

    tester.sprawdz("GET /api/profile.php (demo + 404 dla nieistniejącego)", test_profil_publiczny)

    def test_gra_walidacja():
        status, dane, _ = klient.api(f"game.php?id={publiczny_quiz_id}&size=4")
        assert_true(status == 200 and len(dane.get("options", [])) == 4, f"Błąd: {dane}")
        s_zly, _, _ = klient.api(f"game.php?id={publiczny_quiz_id}&size=5")
        assert_true(s_zly == 422, f"Zły rozmiar turnieju zwrócił HTTP {s_zly} zamiast 422")
        return "4 opcje OK, zły rozmiar -> 422"

    tester.sprawdz("GET /api/game.php (poprawny i niepoprawny rozmiar)", test_gra_walidacja)

    # ------------------------------------------------------------------
    # 6. Pełny cykl konta, sesji i ustawień
    # ------------------------------------------------------------------
    tester.sekcja("6. Rejestracja, logowanie, sesja i ustawienia")

    znacznik = str(int(time.time()))[-6:]
    test_login = f"autotest_{znacznik}"
    test_email = f"{test_login}@example.com"
    haslo_1 = "TestHaslo123!"
    haslo_2 = "NoweHaslo456!"
    aktywne_haslo = haslo_1
    konto_utworzone = False
    utworzony_quiz_id = None
    wgrane_zdjecie_url = None

    # drugie konto testowe: ocenia quiz i próbuje usunąć cudzy quiz
    klient_oceniajacy = KlientHTTP(base_url)
    drugi_login = f"autotest_{znacznik}_b"
    drugie_konto_utworzone = False

    # quiz po miękkim usunięciu i dane do porównania przed/po
    usuniety_quiz = {}

    # osobny quiz bez zdjęcia do dwóch równoległych usunięć
    rownolegly_quiz_id = None

    # drugi quiz ze zdjęciem, który ma zniknąć razem z kontem
    quiz_konta_id = None
    zdjecie_konta_url = None
    stan_przed_usunieciem_konta = {}

    def utworz_quiz_ze_zdjeciem(tytul: str):
        """Tworzy quiz z jednym wgranym PNG, zwraca (id quizu, adres zdjęcia)."""
        opcje = [
            {"id": 0, "name": "Pizza ze zdjęciem", "image": "file"},
            {"id": 0, "name": "Sushi testowe", "image": "emoji:1f363"},
            {"id": 0, "name": "Burger testowy", "image": "emoji:1f354"},
            {"id": 0, "name": "Taco bez obrazka", "image": "none"},
        ]
        status, dane, _ = klient.api_multipart(
            "save-quiz.php",
            {
                "id": "0",
                "title": tytul,
                "description": "Automatyczny test z wgraniem zdjęcia PNG",
                "category": str(pierwsza_kategoria_id),
                "options": json.dumps(opcje),
            },
            {"photo0": ("test.png", "image/png", MINIMAL_PNG)},
        )
        assert_true(status == 201 and isinstance(dane.get("id"), int), f"Błąd zapisu: {status} {dane}")
        quiz_id = dane["id"]

        # pobieramy quiz i sprawdzamy, czy wgrany plik PNG jest dostępny przez Apache
        s_q, d_q, _ = klient.api(f"quiz.php?id={quiz_id}")
        assert_true(s_q == 200, f"Błąd pobrania nowego quizu: {s_q}")
        zdjecia = [o["image"] for o in d_q["options"] if o["image"] and o["image"].startswith("api/uploads/")]
        assert_true(len(zdjecia) == 1, f"Nie znaleziono zapisanego zdjęcia w opcjach: {d_q['options']}")
        zdjecie_url = "/" + zdjecia[0]

        s_img, nagl, raw_img, _ = klient.zapytanie(zdjecie_url, "GET")
        assert_true(s_img == 200 and "image/png" in nagl.get("content-type", ""), f"Błąd pobrania zdjęcia: {s_img}")
        assert_true(raw_img == MINIMAL_PNG, "Pobrany plik PNG różni się od wgranego")
        return quiz_id, zdjecie_url

    # backend obcina limit do 48, więc o tym, czy quiz jest na liście, decyduje wyszukiwanie po tytule
    def id_quizow_z_wyszukiwania(tytul: str, sortowanie: str = "new"):
        status, dane, _ = klient.api(
            f"quizzes.php?search={urllib.parse.quote(tytul)}&sort={sortowanie}&limit=48"
        )
        assert_true(
            status == 200 and "quizzes" in dane,
            f"Błąd wyszukiwania „{tytul}” (sort={sortowanie}): {status} {dane}",
        )
        return [q["id"] for q in dane["quizzes"]]

    try:
        def test_rejestracja_walidacja():
            status, dane, _ = klient.api(
                "register.php",
                {"login": "a", "email": "zly-email", "password": "123", "repeat_password": "456"},
            )
            assert_true(status == 422 and "errors" in dane, f"Oczekiwano 422, jest {status}: {dane}")
            return f"odrzucenie błędnych danych ({len(dane['errors'])} błędów)"

        tester.sprawdz("POST /api/register.php (walidacja błędnych danych)", test_rejestracja_walidacja)

        def test_rejestracja():
            nonlocal konto_utworzone
            status, dane, _ = klient.api(
                "register.php",
                {
                    "login": test_login,
                    "email": test_email,
                    "password": haslo_1,
                    "repeat_password": haslo_1,
                },
            )
            assert_true(status == 201 and dane.get("login") == test_login, f"Błąd: {status} {dane}")
            konto_utworzone = True
            return f"utworzono konto {test_login}"

        tester.sprawdz("POST /api/register.php (nowe konto testowe)", test_rejestracja)

        if konto_utworzone:
            def test_duplikat_rejestracji():
                klient_drugi = KlientHTTP(base_url)
                status, dane, _ = klient_drugi.api(
                    "register.php",
                    {
                        "login": test_login,
                        "email": test_email,
                        "password": haslo_1,
                        "repeat_password": haslo_1,
                    },
                )
                assert_true(status == 422 and len(dane.get("errors", [])) >= 2, f"Duplikat nie został odrzucony: {status} {dane}")
                return "zajęty login i e-mail odrzucone (422)"

            tester.sprawdz("Blokada duplikatu loginu i e-maila (POST /api/register.php)", test_duplikat_rejestracji)

            def test_sesja_i_wlasny_profil():
                s_me, d_me, _ = klient.api("me.php")
                assert_true(s_me == 200 and d_me and d_me.get("login") == test_login, f"Błąd me.php: {d_me}")
                s_pr, d_pr, _ = klient.api("profile.php")
                assert_true(s_pr == 200 and d_pr.get("own") is True, f"Błąd własnego profilu: {d_pr}")
                return f"me.php + własny profil own=true ({test_login})"

            tester.sprawdz("Aktywna sesja i własny profil (/api/me.php, /api/profile.php)", test_sesja_i_wlasny_profil)

            def test_wylogowanie_i_logowanie():
                s_out, _, _ = klient.api("logout.php", {})
                assert_true(s_out == 200, f"Błąd logout: {s_out}")

                s_me, d_me, _ = klient.api("me.php")
                assert_true(s_me == 200 and d_me is None, f"Po wylogowaniu sesja nadal aktywna: {d_me}")

                s_zle, _, _ = klient.api("login.php", {"login": test_login, "password": "zle_haslo_999"})
                assert_true(s_zle == 401, f"Złe hasło zwróciło {s_zle} zamiast 401")

                # logowanie również przez adres e-mail
                s_ok, d_ok, _ = klient.api("login.php", {"login": test_email, "password": haslo_1})
                assert_true(s_ok == 200 and d_ok.get("login") == test_login, f"Błąd logowania e-mailem: {s_ok} {d_ok}")
                return "logout -> złe hasło 401 -> logowanie e-mailem 200"

            tester.sprawdz("Wylogowanie i ponowne logowanie (/api/logout.php, /api/login.php)", test_wylogowanie_i_logowanie)

            def test_ustawienia():
                s_get, d_get, _ = klient.api("settings.php")
                assert_true(s_get == 200 and d_get.get("email") == test_email, f"Błąd odczytu: {d_get}")

                nowy_opis = "Opis dodany przez automatyczny skrypt sprawdzający."
                s_save, d_save, _ = klient.api(
                    "save-settings.php",
                    {"email": test_email, "description": nowy_opis},
                )
                assert_true(s_save == 200 and d_save.get("description") == nowy_opis, f"Błąd zapisu: {d_save}")

                # sprawdzenie, czy opis pojawił się na profilu
                _, d_pr, _ = klient.api("profile.php")
                assert_true(d_pr["user"]["description"] == nowy_opis, "Nowy opis nie zapisał się w profilu")
                return "zapis opisu + widoczność w profilu OK"

            tester.sprawdz("Ustawienia konta (/api/settings.php, /api/save-settings.php)", test_ustawienia)

            def test_zmiana_hasla():
                nonlocal aktywne_haslo
                # najpierw błędne obecne hasło -> 422
                s_err, _, _ = klient.api(
                    "change-password.php",
                    {"current_password": "zle", "new_password": haslo_2, "repeat_password": haslo_2},
                )
                assert_true(s_err == 422, f"Błędne obecne hasło zwróciło {s_err} zamiast 422")

                s_ch, d_ch, _ = klient.api(
                    "change-password.php",
                    {"current_password": haslo_1, "new_password": haslo_2, "repeat_password": haslo_2},
                )
                assert_true(s_ch == 200, f"Błąd zmiany hasła: {s_ch} {d_ch}")
                aktywne_haslo = haslo_2

                klient.api("logout.php", {})
                s_log, d_log, _ = klient.api("login.php", {"login": test_login, "password": haslo_2})
                assert_true(s_log == 200 and d_log.get("login") == test_login, f"Nowe hasło nie działa: {s_log}")
                return "błędne hasło 422 -> zmiana hasła i logowanie OK"

            tester.sprawdz("Zmiana hasła (/api/change-password.php)", test_zmiana_hasla)

            # ------------------------------------------------------------------
            # 7. Quizy, wgrywanie PNG, gra, oceny, uprawnienia i kontakt
            # ------------------------------------------------------------------
            tester.sekcja("7. Quizy, upload zdjęcia PNG, gra, oceny i uprawnienia")

            def test_walidacja_edytora_i_falszywe_zdjecie():
                # za mało opcji (2) i duplikaty
                s_malo, _, _ = klient.api(
                    "save-quiz.php",
                    {
                        "id": 0,
                        "title": "Za mało",
                        "description": "",
                        "category": pierwsza_kategoria_id,
                        "options": json.dumps([
                            {"id": 0, "name": "A", "image": "none"},
                            {"id": 0, "name": "A", "image": "none"},
                        ]),
                    },
                )
                assert_true(s_malo == 422, f"Za mało opcji zwróciło {s_malo} zamiast 422")

                # próba wgrania pliku tekstowego udającego PNG -> musi być 422 (mime_content_type)
                opcje = [
                    {"id": 0, "name": "Opcja 1", "image": "file"},
                    {"id": 0, "name": "Opcja 2", "image": "none"},
                    {"id": 0, "name": "Opcja 3", "image": "none"},
                    {"id": 0, "name": "Opcja 4", "image": "none"},
                ]
                s_fake, _, _ = klient.api_multipart(
                    "save-quiz.php",
                    {
                        "id": "0",
                        "title": "Fałszywe zdjęcie",
                        "description": "",
                        "category": str(pierwsza_kategoria_id),
                        "options": json.dumps(opcje),
                    },
                    {"photo0": ("fake.png", "image/png", b"to nie jest prawdziwy plik PNG")},
                )
                assert_true(s_fake == 422, f"Fałszywy plik PNG zwrócił {s_fake} zamiast 422")
                return "mało opcji -> 422, fałszywy plik PNG -> 422"

            tester.sprawdz("Walidacja edytora i fałszywego zdjęcia (POST /api/save-quiz.php)", test_walidacja_edytora_i_falszywe_zdjecie)

            def test_utworzenie_quizu_ze_zdjeciem():
                nonlocal utworzony_quiz_id, wgrane_zdjecie_url
                utworzony_quiz_id, wgrane_zdjecie_url = utworz_quiz_ze_zdjeciem(f"Quiz testowy {znacznik}")
                return f"id={utworzony_quiz_id}, PNG dostępny pod {wgrane_zdjecie_url}"

            tester.sprawdz("Utworzenie quizu + upload i pobranie zdjęcia PNG", test_utworzenie_quizu_ze_zdjeciem)

            if utworzony_quiz_id is not None:
                def test_edycja_quizu_i_uprawnienia():
                    # blokada edycji/usunięcia cudzego quizu
                    s_403_ed, _, _ = klient.api(f"quiz-editor.php?id={publiczny_quiz_id}")
                    s_403_del, _, _ = klient.api("delete-quiz.php", {"id": publiczny_quiz_id})
                    assert_true(s_403_ed == 403 and s_403_del == 403, f"Cudzy quiz nie zwrócił 403 ({s_403_ed}, {s_403_del})")

                    # odczyt i edycja własnego quizu z zachowaniem zdjęcia (image: keep)
                    s_ed, d_ed, _ = klient.api(f"quiz-editor.php?id={utworzony_quiz_id}")
                    assert_true(s_ed == 200 and len(d_ed.get("options", [])) == 4, f"Błąd odczytu: {s_ed} {d_ed}")

                    opcje_keep = [
                        {"id": opt["id"], "name": opt["name"], "image": "keep" if opt["image"] else "none"}
                        for opt in d_ed["options"]
                    ]
                    s_upd, d_upd, _ = klient.api(
                        "save-quiz.php",
                        {
                            "id": utworzony_quiz_id,
                            "title": f"Quiz testowy po edycji {znacznik}",
                            "description": "Zaktualizowany opis",
                            "category": pierwsza_kategoria_id,
                            "options": json.dumps(opcje_keep),
                        },
                    )
                    assert_true(s_upd == 200 and d_upd.get("id") == utworzony_quiz_id, f"Błąd edycji: {s_upd} {d_upd}")
                    return "cudzy quiz -> 403, edycja własnego + keep PNG -> 200"

                tester.sprawdz("Edycja własnego quizu i blokada cudzego (403)", test_edycja_quizu_i_uprawnienia)

                def test_gra_i_antycheat():
                    s_g, d_g, _ = klient.api(f"game.php?id={utworzony_quiz_id}&size=4")
                    assert_true(s_g == 200 and len(d_g.get("options", [])) == 4, f"Błąd startu gry: {s_g}")
                    opts = d_g["options"]

                    # manipulacja wynikiem (ta sama opcja przeciwko sobie) -> musi być 422
                    s_bad, _, _ = klient.api(
                        "finish-quiz.php",
                        {
                            "quiz_id": utworzony_quiz_id,
                            "duels": [
                                {"winner": opts[0]["id"], "loser": opts[0]["id"]},
                                {"winner": opts[2]["id"], "loser": opts[3]["id"]},
                                {"winner": opts[0]["id"], "loser": opts[2]["id"]},
                            ],
                        },
                    )
                    assert_true(s_bad == 422, f"Zmanipulowany turniej zwrócił {s_bad} zamiast 422")

                    # poprawny turniej (2 półfinały + finał)
                    pojedynki = [
                        {"winner": opts[0]["id"], "loser": opts[1]["id"]},
                        {"winner": opts[2]["id"], "loser": opts[3]["id"]},
                        {"winner": opts[0]["id"], "loser": opts[2]["id"]},
                    ]
                    s_fin, d_fin, _ = klient.api(
                        "finish-quiz.php",
                        {"quiz_id": utworzony_quiz_id, "duels": pojedynki},
                    )
                    assert_true(s_fin == 200 and d_fin.get("place") == 1, f"Błąd zapisu wyniku: {s_fin} {d_fin}")
                    return f"zły turniej -> 422, poprawny zapisany (miejsce {d_fin['place']}., 100%)"

                tester.sprawdz("Rozgrywka, zapis wyniku i walidacja turnieju (/api/finish-quiz.php)", test_gra_i_antycheat)

                def test_blokada_oceny_wlasnego():
                    status, _, _ = klient.api(
                        "rate-quiz.php",
                        {"quiz_id": utworzony_quiz_id, "rating": 5, "comment": "Własny quiz"},
                    )
                    assert_true(status == 403, f"Oczekiwano HTTP 403, otrzymano {status}")
                    return "własny quiz -> 403"

                tester.sprawdz("Blokada oceniania własnego quizu (403)", test_blokada_oceny_wlasnego)

            def test_oceny_pelny_cykl():
                # zła ocena (0 gwiazdek) -> 422
                s_bad, _, _ = klient.api("rate-quiz.php", {"quiz_id": publiczny_quiz_id, "rating": 0})
                assert_true(s_bad == 422, f"Ocena 0 zwróciła {s_bad} zamiast 422")

                # dodanie 4★
                s_add, d_add, _ = klient.api(
                    "rate-quiz.php",
                    {"quiz_id": publiczny_quiz_id, "rating": 4, "comment": "Pierwszy komentarz"},
                )
                assert_true(s_add == 200 and d_add.get("rating") == 4, f"Błąd dodania oceny: {s_add} {d_add}")

                # zmiana na 5★ i sprawdzenie w ratings.php
                s_upd, d_upd, _ = klient.api(
                    "rate-quiz.php",
                    {"quiz_id": publiczny_quiz_id, "rating": 5, "comment": "Poprawiony komentarz"},
                )
                assert_true(s_upd == 200 and d_upd.get("rating") == 5, f"Błąd zmiany oceny: {s_upd} {d_upd}")

                s_list, d_list, _ = klient.api(f"ratings.php?quiz_id={publiczny_quiz_id}")
                assert_true(
                    s_list == 200 and d_list.get("state") == "user" and d_list.get("myRating", {}).get("rating") == 5,
                    f"Brak zapisanej oceny w ratings.php: {d_list}",
                )

                # usunięcie oceny + drugie usunięcie -> 404
                s_del, _, _ = klient.api("delete-rating.php", {"quiz_id": publiczny_quiz_id})
                s_del2, _, _ = klient.api("delete-rating.php", {"quiz_id": publiczny_quiz_id})
                assert_true(s_del == 200 and s_del2 == 404, f"Błąd usuwania oceny: {s_del}, {s_del2}")
                return "0★ -> 422, dodanie 4★ -> edycja 5★ -> usunięcie -> ponowne 404"

            tester.sprawdz("Pełny cykl ocen (walidacja, dodanie, edycja, usunięcie)", test_oceny_pelny_cykl)

            def test_kontakt_walidacja():
                status, dane, _ = klient.api(
                    "contact.php",
                    {"name": "", "email": "bledny", "topic": "nieistniejacy", "message": ""},
                )
                assert_true(status == 422 and len(dane.get("errors", [])) >= 3, f"Oczekiwano 422, jest {status}: {dane}")
                return f"walidacja OK ({len(dane['errors'])} błędów)"

            tester.sprawdz("Walidacja formularza kontaktowego (POST /api/contact.php)", test_kontakt_walidacja)

            # ------------------------------------------------------------------
            # 8. Miękkie usuwanie quizu (data_usuniecia, zdjęcia zostają na dysku)
            # ------------------------------------------------------------------
            if utworzony_quiz_id is not None:
                tester.sekcja("8. Miękkie usuwanie quizu")

                def test_cudzy_quiz_403():
                    nonlocal drugie_konto_utworzone
                    status, dane, _ = klient_oceniajacy.api(
                        "register.php",
                        {
                            "login": drugi_login,
                            "email": f"{drugi_login}@example.com",
                            "password": haslo_1,
                            "repeat_password": haslo_1,
                        },
                    )
                    assert_true(status == 201, f"Błąd rejestracji drugiego konta: {status} {dane}")
                    drugie_konto_utworzone = True

                    # ocena z drugiego konta - potem sprawdzimy, że znika razem z quizem
                    s_ocena, d_ocena, _ = klient_oceniajacy.api(
                        "rate-quiz.php",
                        {"quiz_id": utworzony_quiz_id, "rating": 4, "comment": "Ocena z drugiego konta"},
                    )
                    assert_true(s_ocena == 200, f"Błąd oceny z drugiego konta: {s_ocena} {d_ocena}")
                    _, d_pr, _ = klient_oceniajacy.api("profile.php")
                    assert_true(
                        d_pr["stats"]["ratingsGiven"] == 1
                        and utworzony_quiz_id in [o["quiz"]["id"] for o in d_pr["ratings"]],
                        f"Ocena nie pojawiła się w profilu oceniającego: {d_pr['stats']}",
                    )

                    s_del, _, _ = klient_oceniajacy.api("delete-quiz.php", {"id": utworzony_quiz_id})
                    assert_true(s_del == 403, f"Usunięcie cudzego quizu zwróciło {s_del} zamiast 403")
                    s_q, _, _ = klient.api(f"quiz.php?id={utworzony_quiz_id}")
                    assert_true(s_q == 200, f"Quiz zniknął po odrzuconej próbie usunięcia (HTTP {s_q})")
                    return f"konto {drugi_login}: usunięcie cudzego quizu -> 403, quiz nadal dostępny"

                tester.sprawdz("Blokada usunięcia cudzego quizu (403, quiz zostaje)", test_cudzy_quiz_403)

                def test_miekkie_usuniecie_quizu():
                    nonlocal utworzony_quiz_id
                    qid = utworzony_quiz_id

                    # stan przed usunięciem: tytuł, opcje, liczniki i wynik wyszukiwania
                    s_q, d_q, _ = klient.api(f"quiz.php?id={qid}")
                    assert_true(s_q == 200, f"Błąd pobrania quizu przed usunięciem: {s_q}")
                    tytul = d_q["quiz"]["title"]
                    for sortowanie in ("new", "popular", "best"):
                        assert_true(
                            qid in id_quizow_z_wyszukiwania(tytul, sortowanie),
                            f"Wyszukiwanie „{tytul}” (sort={sortowanie}) nie znajduje quizu przed usunięciem",
                        )
                    _, d_api, _ = klient.api("")
                    _, d_profil, _ = klient.api("profile.php")

                    status, _, _ = klient.api("delete-quiz.php", {"id": qid})
                    assert_true(status == 200, f"Błąd usunięcia quizu: {status}")
                    utworzony_quiz_id = None
                    usuniety_quiz.update({
                        "id": qid,
                        "tytul": tytul,
                        "opcje": [o["id"] for o in d_q["options"]],
                        "licznik_api": d_api["quizzes"],
                        "licznik_profilu": d_profil["stats"]["quizzes"],
                    })

                    s404, _, _ = klient.api(f"quiz.php?id={qid}")
                    assert_true(s404 == 404, f"Usunięty quiz nadal istnieje (HTTP {s404})")

                    # zdjęcia celowo zostają na dysku, żeby quiz dało się przywrócić
                    if wgrane_zdjecie_url:
                        s_img, _, raw_img, _ = klient.zapytanie(wgrane_zdjecie_url, "GET")
                        assert_true(
                            s_img == 200 and raw_img == MINIMAL_PNG,
                            f"Zdjęcie usuniętego quizu zniknęło z dysku (HTTP {s_img})",
                        )
                    return f"quiz id={qid} ukryty (404), plik PNG zostaje na dysku, wcześniej znajdowany przy 3 sortowaniach"

                tester.sprawdz("Miękkie usunięcie quizu, zdjęcie zostaje na dysku (/api/delete-quiz.php)", test_miekkie_usuniecie_quizu)

            if usuniety_quiz:
                qid_usuniety = usuniety_quiz["id"]

                def test_usuniety_quiz_poza_listami():
                    # przed usunięciem quiz był znajdowany przy każdym sortowaniu (test wyżej)
                    for sortowanie in ("new", "popular", "best"):
                        assert_true(
                            qid_usuniety not in id_quizow_z_wyszukiwania(usuniety_quiz["tytul"], sortowanie),
                            f"Usunięty quiz nadal wyszukuje się po tytule „{usuniety_quiz['tytul']}” (sort={sortowanie})",
                        )

                    _, d_pr, _ = klient.api("profile.php")
                    assert_true(
                        qid_usuniety not in [q["id"] for q in d_pr["quizzes"]],
                        "Usunięty quiz nadal jest na liście quizów w profilu autora",
                    )
                    return "brak w wyszukiwaniu po tytule (new, popular, best) i w profilu autora"

                tester.sprawdz("Usunięty quiz znika z /api/quizzes.php i profilu", test_usuniety_quiz_poza_listami)

                def test_liczniki_po_usunieciu():
                    _, d_api, _ = klient.api("")
                    _, d_pr, _ = klient.api("profile.php")
                    przed_api = usuniety_quiz["licznik_api"]
                    przed_profil = usuniety_quiz["licznik_profilu"]
                    assert_true(
                        d_api["quizzes"] == przed_api - 1,
                        f"Licznik w /api/ zmienił się z {przed_api} na {d_api['quizzes']} zamiast o -1",
                    )
                    assert_true(
                        d_pr["stats"]["quizzes"] == przed_profil - 1,
                        f"Licznik w profilu zmienił się z {przed_profil} na {d_pr['stats']['quizzes']} zamiast o -1",
                    )
                    return f"/api/: {przed_api} -> {d_api['quizzes']}, profil: {przed_profil} -> {d_pr['stats']['quizzes']}"

                tester.sprawdz("Liczniki quizów po usunięciu (/api/ i profil autora)", test_liczniki_po_usunieciu)

                def test_usuniety_quiz_jak_nieistniejacy():
                    brak_id = 999999
                    o = usuniety_quiz["opcje"]
                    pojedynki = [
                        {"winner": o[0], "loser": o[1]},
                        {"winner": o[2], "loser": o[3]},
                        {"winner": o[0], "loser": o[2]},
                    ]
                    opcje_edycji = json.dumps([
                        {"id": 0, "name": f"Opcja {i}", "image": "none"} for i in range(1, 5)
                    ])

                    def statusy(qid):
                        wyniki = {
                            "quiz.php": klient.api(f"quiz.php?id={qid}")[0],
                            "game.php": klient.api(f"game.php?id={qid}&size=4")[0],
                            "ratings.php": klient.api(f"ratings.php?quiz_id={qid}")[0],
                            "finish-quiz.php": klient.api("finish-quiz.php", {"quiz_id": qid, "duels": pojedynki})[0],
                            "quiz-editor.php": klient.api(f"quiz-editor.php?id={qid}")[0],
                            "save-quiz.php": klient.api(
                                "save-quiz.php",
                                {
                                    "id": qid,
                                    "title": "Edycja usuniętego quizu",
                                    "description": "",
                                    "category": pierwsza_kategoria_id,
                                    "options": opcje_edycji,
                                },
                            )[0],
                        }
                        if drugie_konto_utworzone:
                            wyniki["rate-quiz.php"] = klient_oceniajacy.api(
                                "rate-quiz.php", {"quiz_id": qid, "rating": 5}
                            )[0]
                            wyniki["delete-rating.php"] = klient_oceniajacy.api(
                                "delete-rating.php", {"quiz_id": qid}
                            )[0]
                        return wyniki

                    usuniety = statusy(qid_usuniety)
                    nieistniejacy = statusy(brak_id)
                    rozne = [
                        f"{ep}: {usuniety[ep]} (brak quizu: {nieistniejacy[ep]})"
                        for ep in usuniety
                        if usuniety[ep] != 404 or nieistniejacy[ep] != 404
                    ]
                    assert_true(not rozne, "Usunięty quiz nie zwraca 404 jak nieistniejący: " + ", ".join(rozne))
                    return f"{len(usuniety)} endpointów -> 404, tak samo jak dla id={brak_id}"

                tester.sprawdz("Usunięty quiz zachowuje się jak nieistniejący (404)", test_usuniety_quiz_jak_nieistniejacy)

                if drugie_konto_utworzone:
                    def test_ocena_usunietego_quizu_ukryta():
                        _, d_pr, _ = klient_oceniajacy.api("profile.php")
                        assert_true(
                            qid_usuniety not in [o["quiz"]["id"] for o in d_pr["ratings"]],
                            "Ocena usuniętego quizu nadal widoczna w profilu oceniającego",
                        )
                        assert_true(
                            d_pr["stats"]["ratingsGiven"] == 0,
                            f"Licznik wystawionych ocen nadal liczy usunięty quiz ({d_pr['stats']['ratingsGiven']})",
                        )
                        return "ocena znika z listy i licznika w profilu oceniającego"

                    tester.sprawdz("Ocena usuniętego quizu ukryta w profilu oceniającego", test_ocena_usunietego_quizu_ukryta)

                def test_ponowne_usuniecie():
                    s_drugie, _, _ = klient.api("delete-quiz.php", {"id": qid_usuniety})
                    assert_true(s_drugie == 404, f"Drugie usunięcie zwróciło {s_drugie} zamiast 404")
                    s_brak, _, _ = klient.api("delete-quiz.php", {"id": 999999})
                    assert_true(s_brak == 404, f"Usunięcie nieistniejącego quizu zwróciło {s_brak} zamiast 404")
                    return "drugie usunięcie -> 404, nieistniejące id -> 404"

                tester.sprawdz("Ponowne usunięcie tego samego quizu (404)", test_ponowne_usuniecie)

            def test_rownolegle_usuniecie():
                nonlocal rownolegly_quiz_id
                status, dane, _ = klient.api(
                    "save-quiz.php",
                    {
                        "id": 0,
                        "title": f"Quiz do równoległego usunięcia {znacznik}",
                        "description": "",
                        "category": pierwsza_kategoria_id,
                        "options": json.dumps([
                            {"id": 0, "name": f"Opcja {i}", "image": "none"} for i in range(1, 5)
                        ]),
                    },
                )
                assert_true(status == 201 and isinstance(dane.get("id"), int), f"Błąd zapisu quizu: {status} {dane}")
                rownolegly_quiz_id = dane["id"]
                qid = rownolegly_quiz_id

                # każdy wątek ma osobną sesję tego samego konta - PHP blokuje plik sesji
                # na czas żądania, więc przy wspólnej sesji żądania szłyby po kolei
                klienci = []
                for _ in range(2):
                    klient_watku = KlientHTTP(base_url)
                    s_log, d_log, _ = klient_watku.api("login.php", {"login": test_login, "password": aktywne_haslo})
                    assert_true(s_log == 200, f"Błąd logowania dodatkowego klienta: {s_log} {d_log}")
                    klienci.append(klient_watku)

                # oba wątki startują w tej samej chwili
                start_razem = threading.Barrier(2)

                def usun(klient_watku):
                    start_razem.wait(timeout=10)
                    return klient_watku.api("delete-quiz.php", {"id": qid})[0]

                with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pula:
                    statusy = sorted(pula.map(usun, klienci))
                assert_true(statusy == [200, 404], f"Dwa równoległe usunięcia zwróciły {statusy} zamiast [200, 404]")

                s_q, _, _ = klient.api(f"quiz.php?id={qid}")
                assert_true(s_q == 404, f"Quiz po równoległym usunięciu nadal dostępny (HTTP {s_q})")
                rownolegly_quiz_id = None
                return f"quiz id={qid}, dwie osobne sesje: jedno żądanie 200, drugie 404, quiz -> 404"

            tester.sprawdz("Dwa równoległe usunięcia tego samego quizu (200 + 404)", test_rownolegle_usuniecie)

            if drugie_konto_utworzone:
                def test_usuniecie_drugiego_konta():
                    nonlocal drugie_konto_utworzone
                    status, dane, _ = klient_oceniajacy.api("delete-account.php", {"password": haslo_1})
                    assert_true(status == 200, f"Błąd usunięcia drugiego konta: {status} {dane}")
                    drugie_konto_utworzone = False
                    return f"konto {drugi_login} usunięte"

                tester.sprawdz("Usunięcie drugiego konta testowego", test_usuniecie_drugiego_konta)

            # ------------------------------------------------------------------
            # 9. Usunięcie konta razem z quizami i zdjęciami
            # ------------------------------------------------------------------
            tester.sekcja("9. Usunięcie konta razem z quizami i zdjęciami")

            def test_quiz_przed_usunieciem_konta():
                nonlocal quiz_konta_id, zdjecie_konta_url
                quiz_konta_id, zdjecie_konta_url = utworz_quiz_ze_zdjeciem(f"Quiz konta do usunięcia {znacznik}")
                return f"id={quiz_konta_id}, PNG dostępny pod {zdjecie_konta_url}"

            tester.sprawdz("Quiz ze zdjęciem na koncie przed jego usunięciem", test_quiz_przed_usunieciem_konta)

            def test_usuniecie_konta():
                nonlocal konto_utworzone
                # błędne hasło nie może usunąć konta
                s_bad, _, _ = klient.api("delete-account.php", {"password": "zle_haslo_123"})
                assert_true(s_bad == 422, f"Złe hasło przy usuwaniu zwróciło {s_bad} zamiast 422")

                # ile aktywnych quizów ma konto i ile jest w całym serwisie
                _, d_api, _ = klient.api("")
                _, d_pr, _ = klient.api("profile.php")
                stan_przed_usunieciem_konta.update({
                    "licznik_api": d_api["quizzes"],
                    "quizy_konta": d_pr["stats"]["quizzes"],
                })

                status, dane, _ = klient.api("delete-account.php", {"password": aktywne_haslo})
                assert_true(status == 200, f"Błąd usunięcia konta: {status} {dane}")
                konto_utworzone = False

                s_me, d_me, _ = klient.api("me.php")
                assert_true(s_me == 200 and d_me is None, f"Po usunięciu konta sesja nadal aktywna: {d_me}")
                return f"złe hasło -> 422, konto {test_login} usunięte, sesja zakończona"

            tester.sprawdz("Usunięcie testowego konta (POST /api/delete-account.php)", test_usuniecie_konta)

            if quiz_konta_id is not None and not konto_utworzone:
                def test_quizy_i_zdjecia_usunietego_konta():
                    s_q, _, _ = klient.api(f"quiz.php?id={quiz_konta_id}")
                    assert_true(s_q == 404, f"Quiz usuniętego konta nadal dostępny (HTTP {s_q})")
                    s_g, _, _ = klient.api(f"game.php?id={quiz_konta_id}&size=4")
                    assert_true(s_g == 404, f"Gra w quiz usuniętego konta zwróciła HTTP {s_g} zamiast 404")
                    assert_true(
                        quiz_konta_id not in id_quizow_z_wyszukiwania(f"Quiz konta do usunięcia {znacznik}"),
                        "Quiz usuniętego konta nadal jest w wyszukiwaniu",
                    )
                    s_pr, _, _ = klient.api(f"profile.php?user={test_login}")
                    assert_true(s_pr == 404, f"Profil usuniętego konta zwrócił HTTP {s_pr} zamiast 404")

                    _, d_api, _ = klient.api("")
                    oczekiwany = stan_przed_usunieciem_konta["licznik_api"] - stan_przed_usunieciem_konta["quizy_konta"]
                    assert_true(
                        d_api["quizzes"] == oczekiwany,
                        f"Licznik w /api/ wynosi {d_api['quizzes']}, oczekiwano {oczekiwany}",
                    )

                    # delete-account.php usuwa z dysku zdjęcia wszystkich quizów konta,
                    # także tych usuniętych wcześniej miękko
                    zdjecia = [zdjecie_konta_url] + ([wgrane_zdjecie_url] if wgrane_zdjecie_url else [])
                    for url in zdjecia:
                        s_img, _, _, _ = klient.zapytanie(url, "GET")
                        assert_true(s_img == 404, f"Zdjęcie {url} zostało na dysku po usunięciu konta (HTTP {s_img})")
                    return f"quiz -> 404, profil -> 404, licznik -{stan_przed_usunieciem_konta['quizy_konta']}, {len(zdjecia)} PNG usunięte z dysku"

                tester.sprawdz("Quizy i zdjęcia znikają razem z kontem", test_quizy_i_zdjecia_usunietego_konta)

    finally:
        # Sprzątanie awaryjne, jeśli któryś test przerwał wcześniej
        if drugie_konto_utworzone:
            try:
                klient_oceniajacy.api("delete-account.php", {"password": haslo_1})
            except Exception:
                pass
        if utworzony_quiz_id is not None:
            try:
                klient.api("delete-quiz.php", {"id": utworzony_quiz_id})
            except Exception:
                pass
        if rownolegly_quiz_id is not None:
            try:
                klient.api("delete-quiz.php", {"id": rownolegly_quiz_id})
            except Exception:
                pass
        if konto_utworzone:
            # usunięcie konta usuwa też jego quizy (także miękko usunięte) i ich zdjęcia;
            # logujemy się od nowa, bo test mógł przerwać po wylogowaniu albo w trakcie zmiany hasła
            for haslo in dict.fromkeys((aktywne_haslo, haslo_1, haslo_2)):
                try:
                    klient_sprzatajacy = KlientHTTP(base_url)
                    s_log, _, _ = klient_sprzatajacy.api("login.php", {"login": test_login, "password": haslo})
                    if s_log == 200:
                        klient_sprzatajacy.api("delete-account.php", {"password": haslo})
                        break
                except Exception:
                    pass

    # ------------------------------------------------------------------
    # Podsumowanie
    # ------------------------------------------------------------------
    razem = tester.zaliczone + len(tester.bledy)
    czas_calosci = time.perf_counter() - start_calosci

    print("\n" + "=" * 58)
    if len(tester.bledy) == 0:
        print(
            f"{kolory.zielony}{kolory.pogrubiony}WSZYSTKO DZIAŁA: "
            f"{tester.zaliczone}/{razem} testów OK{kolory.reset} "
            f"{kolory.szary}({czas_calosci:.2f} s){kolory.reset}"
        )
        return 0

    print(
        f"{kolory.czerwony}{kolory.pogrubiony}WYKRYTO BŁĘDY: "
        f"{tester.zaliczone}/{razem} OK, {len(tester.bledy)} niezaliczonych{kolory.reset} "
        f"{kolory.szary}({czas_calosci:.2f} s){kolory.reset}"
    )
    for nazwa, powod in tester.bledy:
        print(f"  - {nazwa}: {powod}")
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Kompleksowe sprawdzenie działania całego serwisu Quizownia."
    )
    parser.add_argument(
        "--url",
        default="http://localhost:8080",
        help="Adres uruchomionego serwisu (domyślnie: http://localhost:8080)",
    )
    parser.add_argument(
        "--no-color",
        action="store_true",
        help="Wyłącza kolory w terminalu",
    )
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    return uruchom_sprawdzenie(args.url, kolory)


if __name__ == "__main__":
    sys.exit(main())
