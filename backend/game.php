<?php
//start gry - losowe opcje do turnieju, np. game.php?id=1&size=16
require_once __DIR__ . '/init.php';

requireMethod('GET');

$quizId = (int) ($_GET['id'] ?? 0);
$size = (int) ($_GET['size'] ?? 16);

$quizzes = new Quiz($db);
$quiz = $quizzes->findById($quizId);

if ($quiz === null) {
    jsonError('Nie ma takiego quizu', 404);
}

//rozmiar musi byc jednym z dozwolonych dla tego quizu
$quizOptions = new QuizOption($db);
$sizes = QuizOption::tournamentSizes($quizOptions->countForQuiz($quizId));

if (!in_array($size, $sizes, true)) {
    jsonError('Ten quiz nie ma turnieju na ' . $size . ' opcji', 422);
}

jsonResponse([
    'quiz'    => ['id' => $quiz['id'], 'title' => $quiz['title']],
    'size'    => $size,
    'options' => $quizOptions->findRandom($quizId, $size),
]);