<?php
//profil uzytkownika - profile.php?user=login, bez parametru: profil zalogowanej osoby
require_once __DIR__ . '/init.php';

requireMethod('GET');

$users = new User($db);
$login = trim($_GET['user'] ?? '');

//bez loginu w adresie - profil zalogowanej osoby
if ($login === '') {
    $me = $users->findById(Session::requireLogin());

    if ($me === null) {
        jsonError('Musisz się zalogować', 401);
    }

    $login = $me['login'];
}

$user = $users->findByLogin($login);

if ($user === null) {
    jsonError('Nie ma takiego użytkownika', 404);
}

$quizzes = new Quiz($db);
$ratings = new Rating($db);

jsonResponse([
    'user'    => [
        'login'        => $user['login'],
        'registeredAt' => $user['registeredAt'],
        'description'  => $user['description'],
    ],
    'stats'   => $users->findStats($user['id']),
    'quizzes' => $quizzes->findAll(0, '', 'new', 48, 0, $user['id']),
    'ratings' => $ratings->findByUser($user['id'], 10),
    'own'     => $user['id'] === Session::userId(),
]);