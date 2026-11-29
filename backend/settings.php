<?php
//ustawienia konta - email i opis zalogowanej osoby
require_once __DIR__ . '/init.php';

requireMethod('GET');

$userId = Session::requireLogin();

$users = new User($db);
$settings = $users->findSettings($userId);

if ($settings === null) {
    jsonError('Musisz się zalogować', 401);
}

jsonResponse($settings);