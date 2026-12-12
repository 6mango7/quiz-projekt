-- Migracja 001: miękkie usuwanie quizów
-- Kolumna data_usuniecia w tabeli quizy: NULL = quiz aktywny, data = kiedy autor go usunął.
-- Dodajemy ją tylko wtedy, gdy jeszcze jej nie ma (ktoś mógł ją już dodać ręcznie).

SET @kolumna_istnieje = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'quizy' AND COLUMN_NAME = 'data_usuniecia'
);

SET @polecenie = IF(
    @kolumna_istnieje = 0,
    'ALTER TABLE quizy ADD COLUMN data_usuniecia DATETIME NULL DEFAULT NULL AFTER data_dodania',
    'SELECT 1'
);

PREPARE krok FROM @polecenie;
EXECUTE krok;
DEALLOCATE PREPARE krok;
