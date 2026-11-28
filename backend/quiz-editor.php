<?php
//quiz do edycji - tylko dla autora, np. quiz-editor.php?id=1
require_once __DIR__ . '/init.php';

requireMethod('GET');

$userId = Session::requireLogin();
$quizId = (int) ($_GET['id'] ?? 0);

$quizzes = new Quiz($db);
$quiz = $quizzes->findById($quizId);

if ($quiz === null) {
    jsonError('Nie ma takiego quizu', 404);
}

if ($quiz['authorId'] !== $userId) {
    jsonError('Możesz edytować tylko swoje quizy', 403);
}

$quizOptions = new QuizOption($db);

jsonResponse([
    'id'          => $quiz['id'],
    'title'       => $quiz['title'],
    'description' => $quiz['description'],
    'category'    => $quiz['category'],
    'options'     => $quizOptions->findForEditor($quizId),
]);