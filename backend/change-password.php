<?php
//zmiana hasla zalogowanej osoby
require_once __DIR__ . '/init.php';

requireMethod('POST');

$userId = Session::requireLogin();

$data = getRequestData();
$currentPassword = $data['current_password'] ?? '';
$newPassword = $data['new_password'] ?? '';
$repeatPassword = $data['repeat_password'] ?? '';

$users = new User($db);
$errors = [];

if (!$users->checkPassword($userId, $currentPassword)) {
    $errors[] = 'Obecne hasło jest nieprawidłowe';
}

if (mb_strlen($newPassword) < 8) {
    $errors[] = 'Nowe hasło musi mieć co najmniej 8 znaków';
} elseif ($newPassword !== $repeatPassword) {
    $errors[] = 'Nowe hasła nie są takie same';
}

if (count($errors) > 0) {
    jsonErrors($errors);
}

$users->changePassword($userId, $newPassword);

jsonResponse(null);