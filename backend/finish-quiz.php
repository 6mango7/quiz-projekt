<?php
//koniec gry - sprawdzenie i zapis wyniku turnieju
require_once __DIR__ . '/init.php';

requireMethod('POST');

$data = getRequestData();
$quizId = (int) ($data['quiz_id'] ?? 0);
$duels = $data['duels'] ?? [];

$quizzes = new Quiz($db);
$quiz = $quizzes->findById($quizId);

if ($quiz === null) {
    jsonError('Nie ma takiego quizu', 404);
}

$quizOptions = new QuizOption($db);
$optionIds = $quizOptions->findIds($quizId);

//pojedynkow jest o jeden mniej niz opcji, a liczba opcji musi byc dozwolonym rozmiarem
if (!is_array($duels) || !in_array(count($duels) + 1, QuizOption::tournamentSizes(count($optionIds)), true)) {
    jsonError('Nieprawidłowa liczba pojedynków', 422);
}

//kazdy pojedynek: dwie rozne opcje z tego quizu
//przy okazji liczymy pojedynki i wygrane kazdej opcji
$stats = [];
$losers = [];

foreach ($duels as $duel) {
    if (!is_array($duel)) {
        jsonError('Nieprawidłowy pojedynek', 422);
    }

    $winner = (int) ($duel['winner'] ?? 0);
    $loser = (int) ($duel['loser'] ?? 0);

    if ($winner === $loser || !in_array($winner, $optionIds, true) || !in_array($loser, $optionIds, true)) {
        jsonError('Nieprawidłowy pojedynek', 422);
    }

    foreach ([$winner, $loser] as $optionId) {
        if (!isset($stats[$optionId])) {
            $stats[$optionId] = ['duels' => 0, 'wins' => 0];
        }
        $stats[$optionId]['duels']++;
    }
    $stats[$winner]['wins']++;

    $losers[] = $loser;
}

//mistrz to zwyciezca ostatniego pojedynku (finalu)
$finalDuel = $duels[array_key_last($duels)];
$championId = (int) $finalDuel['winner'];

//kazda opcja odpada najwyzej raz, mistrz nigdy nie przegral, a grac musialo tyle opcji ile wynika z rozmiaru
if (count(array_unique($losers)) !== count($losers)
    || in_array($championId, $losers, true)
    || count($stats) !== count($duels) + 1) {
    jsonError('Nieprawidłowy przebieg turnieju', 422);
}

//zapis wszystkiego naraz - albo calosc, albo nic
$db->beginTransaction();

try {
    foreach ($stats as $optionId => $optionStats) {
        $quizOptions->addDuels($optionId, $optionStats['duels'], $optionStats['wins']);
    }
    $quizOptions->addTitle($championId);
    $quizzes->addPlay($quizId);

    $db->commit();
} catch (Throwable $e) {
    $db->rollback();
    throw $e;
}

//wynik mistrza po zapisie: wygrane turnieje, procent wszystkich gier i miejsce w rankingu
$ranking = $quizOptions->findRanking($quizId);
$place = array_search($championId, array_column($ranking, 'id'), true) + 1;
$titles = $ranking[$place - 1]['titles'];
$plays = $quiz['plays'] + 1; //quiz pobralismy przed zapisem, wiec doliczamy te gre

jsonResponse([
    'titles'  => $titles,
    'percent' => (int) round($titles * 100 / $plays),
    'place'   => $place,
]);