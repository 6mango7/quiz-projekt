#!/usr/bin/env python3
"""
Test bezpieczeństwa serwisu Quizownia (podstawowe scenariusze OWASP):
- odporność na SQL Injection (logowanie, wyszukiwanie, sortowanie, ID, profil),
- odporność na XSS (escapowanie parametrów w HTML),
- ochrona przed Path Traversal i blokada wrażliwych plików (config, classes, includes),
- bezpieczeństwo sesji i ciasteczek (HttpOnly, SameSite, ochrona przed Session Fixation,
  brak enumeracji kont przy błędnym logowaniu),
- blokada wgrywania złośliwego pliku PHP jako zdjęcia (MIME spoofing).

Skrypt nie modyfikuje danych w bazie.
Wymaga wyłącznie standardowej biblioteki Pythona 3 (zero `pip install`).
Działa na Windowsie, macOS i Linuxie.

Uruchomienie:
    python3 skrypt-sprawdzajacy/sprawdz_bezpieczenstwo.py
    python skrypt-sprawdzajacy\\sprawdz_bezpieczenstwo.py --url http://localhost:8080
"""

import argparse
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid


# Ustawienie UTF-8 i kolorów ANSI również na Windowsie
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if os.name == "nt":
    os.system("")


SQL_WYCIEK = re.compile(
    r"(SQLSTATE|PDOException|You have an error in your SQL syntax|mysql_|Fatal error:|Stack trace:)",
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
        try:
            with self.opener.open(req, timeout=self.timeout) as resp:
                raw = resp.read()
                set_cookies = resp.headers.get_all("Set-Cookie") or []
                return resp.status, set_cookies, raw.decode("utf-8", errors="replace")
        except urllib.error.HTTPError as err:
            raw = err.read()
            set_cookies = err.headers.get_all("Set-Cookie") or []
            return err.code, set_cookies, raw.decode("utf-8", errors="replace")

    def api(self, endpoint: str, dane_json=None):
        metoda = "POST" if dane_json is not None else "GET"
        body = json.dumps(dane_json).encode("utf-8") if dane_json is not None else None
        ctype = "application/json; charset=utf-8" if dane_json is not None else None
        status, set_cookies, tekst = self.zapytanie("/api/" + endpoint.lstrip("/"), metoda, body, ctype)
        try:
            dane = json.loads(tekst) if tekst.strip() else None
        except json.JSONDecodeError:
            dane = None
        return status, set_cookies, dane, tekst

    def api_multipart(self, endpoint: str, pola: dict, pliki: dict):
        boundary = "----QuizowniaSec" + uuid.uuid4().hex
        czesci = []
        for nazwa, wartosc in pola.items():
            czesci.append(f"--{boundary}\r\n".encode("utf-8"))
            czesci.append(f'Content-Disposition: form-data; name="{nazwa}"\r\n\r\n'.encode("utf-8"))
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
        status, set_cookies, tekst = self.zapytanie(
            "/api/" + endpoint.lstrip("/"),
            "POST",
            b"".join(czesci),
            f"multipart/form-data; boundary={boundary}",
        )
        try:
            dane = json.loads(tekst) if tekst.strip() else None
        except json.JSONDecodeError:
            dane = None
        return status, set_cookies, dane, tekst

    def pobierz_ciasteczko(self, nazwa: str):
        for c in self.cookies:
            if c.name == nazwa:
                return c.value
        return None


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


def uruchom_testy_bezpieczenstwa(base_url: str, kolory: Kolory) -> int:
    klient = KlientHTTP(base_url)
    tester = Tester(kolory)
    start_calosci = time.perf_counter()

    print(f"{kolory.pogrubiony}Quizownia – audyt bezpieczeństwa (OWASP){kolory.reset}")
    print(f"Adres: {base_url}")

    # Szybkie sprawdzenie dostępności serwera
    try:
        s0, _, _, _ = klient.api("")
        if s0 != 200:
            print(f"\n{kolory.czerwony}✗ Serwer zwrócił HTTP {s0} dla /api/.{kolory.reset}")
            return 1
    except urllib.error.URLError as err:
        print(
            f"\n{kolory.czerwony}✗ Nie można połączyć z {base_url} ({err.reason}).{kolory.reset}\n"
            f"  Uruchom najpierw Dockera: docker compose up -d --build"
        )
        return 1

    # ------------------------------------------------------------------
    # 1. SQL Injection (SQLi)
    # ------------------------------------------------------------------
    tester.sekcja("1. Odporność na SQL Injection (SQLi)")

    def test_sqli_logowanie():
        payloady = [
            ("' OR '1'='1", "' OR '1'='1"),
            ("demo' -- ", "cokolwiek"),
            ("demo' OR 1=1#", "x"),
            ("' UNION SELECT 1,'demo','x'-- ", "x"),
        ]
        for login, haslo in payloady:
            status, _, _, tekst = klient.api("login.php", {"login": login, "password": haslo})
            assert_true(status == 401, f"SQLi w logowaniu ({login}) zwróciło HTTP {status} zamiast 401!")
            assert_true(SQL_WYCIEK.search(tekst) is None, f"Wyciek błędu SQL w odpowiedzi: {tekst[:150]}")
        return f"{len(payloady)} payloadów odrzuconych (401), brak wycieku SQL"

    tester.sprawdz("SQLi w formularzu logowania (/api/login.php)", test_sqli_logowanie)

    def test_sqli_wyszukiwarka_i_parametry():
        zapytania = [
            "quizzes.php?search=" + urllib.parse.quote("' OR 1=1 --"),
            "quizzes.php?search=" + urllib.parse.quote("%' UNION SELECT 1,2,3 -- "),
            "quizzes.php?sort=" + urllib.parse.quote("popular; DROP TABLE quizy; --"),
            "quiz.php?id=" + urllib.parse.quote("1 OR 1=1"),
            "profile.php?user=" + urllib.parse.quote("' OR '1'='1"),
        ]
        for ep in zapytania:
            status, _, _, tekst = klient.api(ep)
            assert_true(status in (200, 404, 422), f"Nieoczekiwany status {status} dla {ep}")
            assert_true(SQL_WYCIEK.search(tekst) is None, f"Wyciek błędu SQL dla {ep}: {tekst[:150]}")

        # profil z payloadem SQLi nie może zwrócić żadnego konta
        s_prof, _, _, _ = klient.api("profile.php?user=" + urllib.parse.quote("' OR '1'='1"))
        assert_true(s_prof == 404, f"SQLi w profile.php zwróciło {s_prof} zamiast 404")
        return f"{len(zapytania)} zapytań bezpiecznych, brak błędów SQL"

    tester.sprawdz("SQLi w wyszukiwarce, sortowaniu, ID i profilu", test_sqli_wyszukiwarka_i_parametry)

    # ------------------------------------------------------------------
    # 2. Cross-Site Scripting (XSS)
    # ------------------------------------------------------------------
    tester.sekcja("2. Odporność na Cross-Site Scripting (XSS)")

    def test_xss_wyszukiwarka():
        payload_1 = "<script>alert('xss')</script>"
        s1, _, html1 = klient.zapytanie("/quizzes.php?search=" + urllib.parse.quote(payload_1))
        assert_true(s1 == 200, f"Oczekiwano HTTP 200, jest {s1}")
        assert_true(payload_1 not in html1, "SUROWY tag <script> pojawił się w HTML (podatność XSS)!")
        assert_true("&lt;script&gt;" in html1, "Payload nie został poprawnie escapowany przez htmlspecialchars")

        payload_2 = '"><img src=x onerror=alert(1)>'
        s2, _, html2 = klient.zapytanie("/quizzes.php?search=" + urllib.parse.quote(payload_2))
        assert_true(s2 == 200, f"Oczekiwano HTTP 200, jest {s2}")
        assert_true("<img src=x onerror=" not in html2, "Wstrzyknięto atrybut onerror do HTML (podatność XSS)!")
        return "oba payloady poprawnie escapowane (&lt;script&gt;)"

    tester.sprawdz("Odbity XSS w wyszukiwarce (/quizzes.php?search=...)", test_xss_wyszukiwarka)

    # ------------------------------------------------------------------
    # 3. Path Traversal i ochrona wrażliwych katalogów
    # ------------------------------------------------------------------
    tester.sekcja("3. Path Traversal i ochrona wrażliwych plików")

    def test_wrazliwe_sciezki():
        sciezki = [
            "/includes/header.php",
            "/includes/footer.php",
            "/api/config/config.php",
            "/api/classes/Database.php",
            "/api/classes/Session.php",
            "/api/uploads/.htaccess",
            "/.git/HEAD",
        ]
        for s in sciezki:
            status, _, tresc = klient.zapytanie(s)
            assert_true(
                status in (403, 404),
                f"Wrażliwa ścieżka {s} zwróciła HTTP {status} zamiast 403/404!",
            )
            assert_true("<?php" not in tresc and "MYSQL" not in tresc, f"Wyciek kodu źródłowego na {s}!")
        return f"{len(sciezki)} wrażliwych ścieżek zablokowanych (403/404)"

    tester.sprawdz("Blokada dostępu do includes/, config/, classes/ i .git/", test_wrazliwe_sciezki)

    def test_path_traversal():
        proby = [
            "/api/uploads/../../config/config.php",
            "/api/uploads/%2e%2e/%2e%2e/config/config.php",
            "/img/emoji/../../includes/header.php",
            "/css/../includes/header.php",
        ]
        for s in proby:
            status, _, tresc = klient.zapytanie(s)
            assert_true(status in (400, 403, 404), f"Path traversal {s} zwrócił HTTP {status}!")
            assert_true("<?php" not in tresc, f"Wyciek PHP przy path traversal {s}!")
        return f"{len(proby)} prób wyjścia poza katalog zablokowanych"

    tester.sprawdz("Ochrona przed Path Traversal (../)", test_path_traversal)

    # ------------------------------------------------------------------
    # 4. Bezpieczeństwo sesji, ciasteczek i brak enumeracji kont
    # ------------------------------------------------------------------
    tester.sekcja("4. Sesja, ciasteczka i ochrona przed enumeracją kont")

    def test_brak_enumeracji_kont():
        s1, _, d1, _ = klient.api("login.php", {"login": "demo", "password": "zle_haslo_123"})
        s2, _, d2, _ = klient.api("login.php", {"login": "nieistniejacy_user_xyz_999", "password": "zle_haslo_123"})
        assert_true(s1 == 401 and s2 == 401, f"Oczekiwano 401, otrzymano {s1} i {s2}")
        assert_true(d1 == d2, f"Różne komunikaty ujawniają istnienie konta: {d1} vs {d2}")
        return "identyczny komunikat błędu dla istniejącego i nieistniejącego loginu"

    tester.sprawdz("Brak enumeracji użytkowników przy logowaniu", test_brak_enumeracji_kont)

    def test_ciasteczka_i_session_fixation():
        klient_sesji = KlientHTTP(base_url)

        # 1. Start sesji jako gość – pobieramy ciasteczko przed logowaniem
        _, set_cookies_przed, _, _ = klient_sesji.api("me.php")
        stare_id = klient_sesji.pobierz_ciasteczko("quizownia")
        assert_true(stare_id is not None, "Brak ciasteczka sesji 'quizownia'")

        naglowek_cookie = " ".join(set_cookies_przed).lower()
        assert_true("httponly" in naglowek_cookie, f"Brak flagi HttpOnly w Set-Cookie: {set_cookies_przed}")
        assert_true("samesite=lax" in naglowek_cookie or "samesite=strict" in naglowek_cookie,
                    f"Brak flagi SameSite w Set-Cookie: {set_cookies_przed}")

        # 2. Logowanie kontem demo -> ID sesji MUSI się zmienić (session_regenerate_id)
        s_log, _, _, _ = klient_sesji.api("login.php", {"login": "demo", "password": "demo1234"})
        assert_true(s_log == 200, f"Nie udało się zalogować kontem demo (HTTP {s_log})")
        nowe_id = klient_sesji.pobierz_ciasteczko("quizownia")
        assert_true(nowe_id is not None and nowe_id != stare_id, "ID sesji NIE zmieniło się po zalogowaniu (Session Fixation)!")

        # 3. Wylogowanie na czysto
        klient_sesji.api("logout.php", {})
        return "HttpOnly + SameSite=Lax + regeneracja ID po logowaniu OK"

    tester.sprawdz("Flagi ciasteczka (HttpOnly, SameSite) i Session Fixation", test_ciasteczka_i_session_fixation)

    # ------------------------------------------------------------------
    # 5. Bezpieczeństwo wgrywania plików (blokada PHP / MIME spoofing)
    # ------------------------------------------------------------------
    tester.sekcja("5. Ochrona uploadu przed plikami wykonywalnymi (PHP)")

    def test_upload_php_zablokowany():
        klient_up = KlientHTTP(base_url)
        s_log, _, _, _ = klient_up.api("login.php", {"login": "demo", "password": "demo1234"})
        assert_true(s_log == 200, f"Logowanie demo nie powiodło się (HTTP {s_log})")

        try:
            opcje = [
                {"id": 0, "name": "Shell", "image": "file"},
                {"id": 0, "name": "B", "image": "none"},
                {"id": 0, "name": "C", "image": "none"},
                {"id": 0, "name": "D", "image": "none"},
            ]
            # plik PHP udający image/jpeg
            status, _, dane, _ = klient_up.api_multipart(
                "save-quiz.php",
                {
                    "id": "0",
                    "title": "Test bezpieczeństwa uploadu",
                    "description": "",
                    "category": "1",
                    "options": json.dumps(opcje),
                },
                {"photo0": ("shell.php", "image/jpeg", b"<?php echo 'hacked'; ?>")},
            )
            assert_true(status == 422, f"Upload pliku PHP zwrócił HTTP {status} zamiast 422! ({dane})")
            return "plik shell.php udający JPEG odrzucony (HTTP 422)"
        finally:
            klient_up.api("logout.php", {})

    tester.sprawdz("Blokada wgrania pliku PHP udającego obrazek (MIME spoofing)", test_upload_php_zablokowany)

    # ------------------------------------------------------------------
    # Podsumowanie
    # ------------------------------------------------------------------
    razem = tester.zaliczone + len(tester.bledy)
    czas = time.perf_counter() - start_calosci

    print("\n" + "=" * 58)
    if len(tester.bledy) == 0:
        print(
            f"{kolory.zielony}{kolory.pogrubiony}BEZPIECZEŃSTWO OK: "
            f"{tester.zaliczone}/{razem} testów zaliczonych{kolory.reset} "
            f"{kolory.szary}({czas:.2f} s){kolory.reset}"
        )
        return 0

    print(
        f"{kolory.czerwony}{kolory.pogrubiony}WYKRYTO PODATNOŚCI / BŁĘDY: "
        f"{tester.zaliczone}/{razem} OK, {len(tester.bledy)} niezaliczonych{kolory.reset} "
        f"{kolory.szary}({czas:.2f} s){kolory.reset}"
    )
    for nazwa, powod in tester.bledy:
        print(f"  - {nazwa}: {powod}")
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Audyt bezpieczeństwa (OWASP) serwisu Quizownia."
    )
    parser.add_argument("--url", default="http://localhost:8080", help="Adres serwisu (domyślnie: http://localhost:8080)")
    parser.add_argument("--no-color", action="store_true", help="Wyłącza kolory w terminalu")
    args = parser.parse_args()

    kolory = Kolory(wlaczone=(not args.no_color and sys.stdout.isatty()))
    return uruchom_testy_bezpieczenstwa(args.url, kolory)


if __name__ == "__main__":
    sys.exit(main())
