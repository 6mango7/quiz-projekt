<?php
//usuniecie quizu - tylko przez autora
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

//adresy obrazkow zapamietujemy przed usunieciem, bo potem opcji juz nie bedzie
$quizOptions = new QuizOption($db);
$images = array_column($quizOptions->findForEditor($quizId), 'image');

$quizzes->delete($quizId);

//zdjecia z dysku usuwamy dopiero po usunieciu quizu z bazy
foreach ($images as $url) {
    ImageUpload::delete($url);
}

jsonResponse(null);