-- Migracja 004: nowy quiz "Wymarzone auto"
-- Dodaje quiz w kategorii inne i 16 opcji ze zdjęciami z folderu frontend/img/quizzes/cars.
-- Autorem jest konto tomek99 z danych testowych (gdyby go nie było – użytkownik o najmniejszym id).

-- Autor quizu: szukamy po loginie, a gdy go brak, bierzemy pierwszego użytkownika
SET @autor_id = IFNULL(
    (SELECT id FROM uzytkownicy WHERE login = 'tomek99'),
    (SELECT MIN(id) FROM uzytkownicy)
);

-- Kategoria: szukamy po nazwie, a nie po id
SET @kategoria_id = (SELECT id FROM kategorie WHERE nazwa = 'inne' LIMIT 1);

-- Sam quiz (nikt go jeszcze nie rozegrał)
INSERT INTO quizy (autor_id, kategoria_id, tytul, opis, rozegrania) VALUES
  (@autor_id, @kategoria_id, 'Wymarzone auto', 'Kabriolet czy kamper? Terenówka czy klasyk? Wybierz auto swoich marzeń.', 0);

-- Id dodanego quizu zapamiętujemy, bo potrzebujemy go dla każdej opcji
SET @quiz_id = LAST_INSERT_ID();

-- Opcje quizu ze zdjęciami (statystyki od zera)
INSERT INTO opcje (quiz_id, nazwa, obrazek, pojedynki, wygrane, mistrzostwa) VALUES
  (@quiz_id, 'Kabriolet', 'img/quizzes/cars/convertible.webp', 0, 0, 0),
  (@quiz_id, 'Pickup', 'img/quizzes/cars/pickup-truck.webp', 0, 0, 0),
  (@quiz_id, 'Kamper', 'img/quizzes/cars/camper-van.webp', 0, 0, 0),
  (@quiz_id, 'Klasyk z lat 60.', 'img/quizzes/cars/classic-car.webp', 0, 0, 0),
  (@quiz_id, 'Auto terenowe', 'img/quizzes/cars/off-road.webp', 0, 0, 0),
  (@quiz_id, 'Auto sportowe', 'img/quizzes/cars/sports-car.webp', 0, 0, 0),
  (@quiz_id, 'Auto elektryczne', 'img/quizzes/cars/electric-car.webp', 0, 0, 0),
  (@quiz_id, 'Limuzyna', 'img/quizzes/cars/limousine.webp', 0, 0, 0),
  (@quiz_id, 'Kombi', 'img/quizzes/cars/station-wagon.webp', 0, 0, 0),
  (@quiz_id, 'Małe auto miejskie', 'img/quizzes/cars/city-car.webp', 0, 0, 0),
  (@quiz_id, 'Auto rajdowe', 'img/quizzes/cars/rally-car.webp', 0, 0, 0),
  (@quiz_id, 'Van rodzinny', 'img/quizzes/cars/minivan.webp', 0, 0, 0),
  (@quiz_id, 'SUV', 'img/quizzes/cars/suv.webp', 0, 0, 0),
  (@quiz_id, 'Monster truck', 'img/quizzes/cars/monster-truck.webp', 0, 0, 0),
  (@quiz_id, 'Hot rod', 'img/quizzes/cars/hot-rod.webp', 0, 0, 0),
  (@quiz_id, 'Buggy', 'img/quizzes/cars/dune-buggy.webp', 0, 0, 0);
