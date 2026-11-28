<?php
//zapis emaila i opisu zalogowanej osoby
require_once __DIR__ . '/init.php';

requireMethod('POST');

$userId = Session::requireLogin();

$data = getRequestData();
$email = trim($data['email'] ?? '');
$description = trim($data['description'] ?? '');

$users = new User($db);
$errors = [];

if ($email === '') {
    $errors[] = 'Podaj e-mail';
} elseif (!isValidEmail($email)) {
    $errors[] = 'Podaj poprawny adres e-mail';
} elseif ($users->emailExists($email, $userId)) {
    $errors[] = 'Konto z tym e-mailem już istnieje';
}

if (mb_strlen($description) > 200) {
    $errors[] = 'Opis może mieć najwyżej 200 znaków';
}

if (count($errors) > 0) {
    jsonErrors($errors);
}

//pusty opis zapisujemy jako brak opisu
if ($description === '') {
    $description = null;
}

$users->updateSettings($userId, $email, $description);

jsonResponse(['email' => $email, 'description' => $description]);