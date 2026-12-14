-- Migracja 002: nowy quiz "Wymarzone miejsce na wakacje"
-- Dodaje quiz w kategorii podróże i 16 opcji ze zdjęciami z folderu frontend/img/quizzes/vacation.
-- Autorem jest konto kasia_q z danych testowych (gdyby go nie było – użytkownik o najmniejszym id).

-- Autor quizu: szukamy po loginie, a gdy go brak, bierzemy pierwszego użytkownika
SET @autor_id = IFNULL(
    (SELECT id FROM uzytkownicy WHERE login = 'kasia_q'),
    (SELECT MIN(id) FROM uzytkownicy)
);

-- Kategoria: szukamy po nazwie, a nie po id
SET @kategoria_id = (SELECT id FROM kategorie WHERE nazwa = 'podróże' LIMIT 1);

-- Sam quiz (nikt go jeszcze nie rozegrał)
INSERT INTO quizy (autor_id, kategoria_id, tytul, opis, rozegrania) VALUES
  (@autor_id, @kategoria_id, 'Wymarzone miejsce na wakacje', 'Plaża, góry czy wielkie miasto? Wybierz swoje wymarzone miejsce na urlop.', 0);

-- Id dodanego quizu zapamiętujemy, bo potrzebujemy go dla każdej opcji
SET @quiz_id = LAST_INSERT_ID();

-- Opcje quizu ze zdjęciami (statystyki od zera)
INSERT INTO opcje (quiz_id, nazwa, obrazek, pojedynki, wygrane, mistrzostwa) VALUES
  (@quiz_id, 'Tropikalna plaża', 'img/quizzes/vacation/tropical-beach.webp', 0, 0, 0),
  (@quiz_id, 'Górska chatka', 'img/quizzes/vacation/mountain-cabin.webp', 0, 0, 0),
  (@quiz_id, 'Kemping w lesie', 'img/quizzes/vacation/forest-camping.webp', 0, 0, 0),
  (@quiz_id, 'Stare miasto', 'img/quizzes/vacation/old-town.webp', 0, 0, 0),
  (@quiz_id, 'Wielkie miasto', 'img/quizzes/vacation/big-city.webp', 0, 0, 0),
  (@quiz_id, 'Domek nad jeziorem', 'img/quizzes/vacation/lake-cottage.webp', 0, 0, 0),
  (@quiz_id, 'Rejs statkiem', 'img/quizzes/vacation/cruise.webp', 0, 0, 0),
  (@quiz_id, 'Safari', 'img/quizzes/vacation/safari.webp', 0, 0, 0),
  (@quiz_id, 'Ośrodek narciarski', 'img/quizzes/vacation/ski-resort.webp', 0, 0, 0),
  (@quiz_id, 'Oaza na pustyni', 'img/quizzes/vacation/desert-oasis.webp', 0, 0, 0),
  (@quiz_id, 'Winnica', 'img/quizzes/vacation/vineyard.webp', 0, 0, 0),
  (@quiz_id, 'Domek na drzewie', 'img/quizzes/vacation/treehouse.webp', 0, 0, 0),
  (@quiz_id, 'Bungalow na wodzie', 'img/quizzes/vacation/overwater-bungalow.webp', 0, 0, 0),
  (@quiz_id, 'Igloo pod zorzą', 'img/quizzes/vacation/glass-igloo.webp', 0, 0, 0),
  (@quiz_id, 'Dżungla', 'img/quizzes/vacation/jungle.webp', 0, 0, 0),
  (@quiz_id, 'Park rozrywki', 'img/quizzes/vacation/amusement-park.webp', 0, 0, 0);
