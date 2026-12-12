-- Migracja 003: nowy quiz "Najlepsza zupa"
-- Dodaje quiz w kategorii jedzenie i 16 opcji ze zdjęciami z folderu frontend/img/quizzes/soup.
-- Autorem jest konto kasia_q z danych testowych (gdyby go nie było – użytkownik o najmniejszym id).

-- Autor quizu: szukamy po loginie, a gdy go brak, bierzemy pierwszego użytkownika
SET @autor_id = IFNULL(
    (SELECT id FROM uzytkownicy WHERE login = 'kasia_q'),
    (SELECT MIN(id) FROM uzytkownicy)
);

-- Kategoria: szukamy po nazwie, a nie po id
SET @kategoria_id = (SELECT id FROM kategorie WHERE nazwa = 'jedzenie' LIMIT 1);

-- Sam quiz (nikt go jeszcze nie rozegrał)
INSERT INTO quizy (autor_id, kategoria_id, tytul, opis, rozegrania) VALUES
  (@autor_id, @kategoria_id, 'Najlepsza zupa', 'Żurek czy ramen? Rosół czy pho? Wybierz zupę, która smakuje Ci najbardziej.', 0);

-- Id dodanego quizu zapamiętujemy, bo potrzebujemy go dla każdej opcji
SET @quiz_id = LAST_INSERT_ID();

-- Opcje quizu ze zdjęciami (statystyki od zera)
INSERT INTO opcje (quiz_id, nazwa, obrazek, pojedynki, wygrane, mistrzostwa) VALUES
  (@quiz_id, 'Żurek', 'img/quizzes/soup/sour-rye-soup.webp', 0, 0, 0),
  (@quiz_id, 'Rosół', 'img/quizzes/soup/chicken-broth.webp', 0, 0, 0),
  (@quiz_id, 'Pomidorowa', 'img/quizzes/soup/tomato-soup.webp', 0, 0, 0),
  (@quiz_id, 'Barszcz z uszkami', 'img/quizzes/soup/red-borscht.webp', 0, 0, 0),
  (@quiz_id, 'Ogórkowa', 'img/quizzes/soup/pickle-soup.webp', 0, 0, 0),
  (@quiz_id, 'Grochówka', 'img/quizzes/soup/pea-soup.webp', 0, 0, 0),
  (@quiz_id, 'Kapuśniak', 'img/quizzes/soup/cabbage-soup.webp', 0, 0, 0),
  (@quiz_id, 'Grzybowa', 'img/quizzes/soup/mushroom-soup.webp', 0, 0, 0),
  (@quiz_id, 'Ramen', 'img/quizzes/soup/ramen.webp', 0, 0, 0),
  (@quiz_id, 'Pho', 'img/quizzes/soup/pho.webp', 0, 0, 0),
  (@quiz_id, 'Gazpacho', 'img/quizzes/soup/gazpacho.webp', 0, 0, 0),
  (@quiz_id, 'Minestrone', 'img/quizzes/soup/minestrone.webp', 0, 0, 0),
  (@quiz_id, 'Tom yum', 'img/quizzes/soup/tom-yum.webp', 0, 0, 0),
  (@quiz_id, 'Zupa cebulowa', 'img/quizzes/soup/onion-soup.webp', 0, 0, 0),
  (@quiz_id, 'Krem z dyni', 'img/quizzes/soup/pumpkin-soup.webp', 0, 0, 0),
  (@quiz_id, 'Zupa gulaszowa', 'img/quizzes/soup/goulash-soup.webp', 0, 0, 0);
