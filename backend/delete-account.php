<?php
//usuniecie konta zalogowanej osoby - razem z jej quizami i ocenami
require_once __DIR__ . '/init.php';

requireMethod('POST');

$userId = Session::requireLogin();

$data = getRequestData();
$password = $data['password'] ?? '';

$users = new User($db);

if (!$users->checkPassword($userId, $password)) {
    jsonError('Nieprawidłowe hasło', 422);
}

//zdjecia z quizow tej osoby zapamietujemy przed usunieciem
$quizOptions = new QuizOption($db);
$images = $quizOptions->findImagesByAuthor($userId);

$users->delete($userId);
Session::logout();

//zdjecia z dysku usuwamy dopiero po usunieciu konta z bazy
foreach ($images as $url) {
    ImageUpload::delete($url);
}

jsonResponse(null);