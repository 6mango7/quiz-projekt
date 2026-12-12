<?php
//usuniecie quizu przez autora - miekkie: quiz dostaje date usuniecia i znika ze strony
require_once __DIR__ . '/init.php';

requireMethod('POST');

$userId = Session::requireLogin();

$data = getRequestData();
$quizId = (int) ($data['id'] ?? 0);

$quizzes = new Quiz($db);
$quiz = $quizzes->findById($quizId);

if ($quiz === null) {
    jsonError('Nie ma takiego quizu', 404);
}

if ($quiz['authorId'] !== $userId) {
    jsonError('Możesz usuwać tylko swoje quizy', 403);
}

//zdjec nie usuwamy - quiz da sie przywrocic
$quizzes->delete($quizId);

jsonResponse(null);