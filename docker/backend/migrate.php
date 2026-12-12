<?php
//migracje bazy - uruchamiane przy kazdym starcie kontenera backendu, zanim wystartuje apache
//wykonuje po kolei pliki .sql z database/migrations (w kontenerze: /migrations), kazdy tylko raz
//nazwy wykonanych migracji zapisujemy w tabeli migracje

require '/var/www/html/config/config.php';

//kazdy blad bazy rzuca wyjatek - wtedy kontener sie zatrzyma i blad bedzie w logach
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

$db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
$db->set_charset('utf8mb4');

$db->query(
    'CREATE TABLE IF NOT EXISTS migracje (
        nazwa          VARCHAR(255) NOT NULL,
        data_wykonania DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (nazwa)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_polish_ci'
);

//migracje, ktore juz kiedys wykonalismy
$done = array_column($db->query('SELECT nazwa FROM migracje')->fetch_all(MYSQLI_ASSOC), 'nazwa');

//pliki po kolei wedlug nazwy: 001-..., 002-...
$files = glob('/migrations/*.sql') ?: [];
sort($files);

foreach ($files as $file) {
    $name = basename($file);

    if (in_array($name, $done, true)) {
        continue;
    }

    echo "Migracja: $name\n";

    //plik moze miec kilka polecen - multi_query wykonuje je wszystkie,
    //a petla przechodzi przez wyniki kolejnych polecen (blad w ktoryms rzuci wyjatek)
    $db->multi_query(file_get_contents($file));
    do {
        $result = $db->store_result();
        if ($result instanceof mysqli_result) {
            $result->free();
        }
    } while ($db->more_results() && $db->next_result());

    $db->execute_query('INSERT INTO migracje (nazwa) VALUES (?)', [$name]);
}

echo "Migracje: gotowe\n";
