<?php
//zapis quizu z edytora - na razie tylko nowy quiz, edycje dodamy w nastepnym kroku
require_once __DIR__ . '/init.php';

requireMethod('POST');

$userId = Session::requireLogin();

$data = getRequestData();
$title = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$categoryId = (int) ($data['category'] ?? 0);

//opcje przychodza jako tekst JSON w polu formularza (obok zdjec)
$options = json_decode($data['options'] ?? '', true);

if (!is_array($options) || !array_is_list($options)) {
    $options = [];
}

$errors = [];

//tytul, opis, kategoria
if ($title === '') {
    $errors[] = 'Podaj tytuł';
} elseif (mb_strlen($title) > 100) {
    $errors[] = 'Tytuł może mieć najwyżej 100 znaków';
}

if (mb_strlen($description) > 1000) {
    $errors[] = 'Opis może mieć najwyżej 1000 znaków';
}

$categories = new Category($db);

if (!$categories->exists($categoryId)) {
    $errors[] = 'Wybierz kategorię';
}

//opcje: od 4 do 64
if (count($options) < 4 || count($options) > 64) {
    $errors[] = 'Quiz musi mieć od 4 do 64 opcji';
}

//kazda opcja: nazwa i obrazek, przy okazji budujemy uporzadkowana liste do zapisu
$cleanOptions = [];
$names = []; //nazwy malymi literami - do sprawdzania powtorzen

foreach ($options as $index => $option) {
    $number = $index + 1; //numer opcji dla uzytkownika, liczony od 1

    if (!is_array($option)) {
        $errors[] = "Opcja $number: nieprawidłowe dane";
        continue;
    }

    //nazwa
    $name = trim($option['name'] ?? '');

    if ($name === '') {
        $errors[] = "Opcja $number: podaj nazwę";
    } elseif (mb_strlen($name) > 60) {
        $errors[] = "Opcja $number: nazwa może mieć najwyżej 60 znaków";
    } elseif (in_array(mb_strtolower($name), $names, true)) {
        $errors[] = "Opcja $number: taka nazwa już jest w tym quizie";
    }

    $names[] = mb_strtolower($name);

    //obrazek: none, emoji:kod albo file
    $imageMode = $option['image'] ?? 'none';
    $image = null;

    if ($imageMode === 'none') {
        $image = null;
    } elseif (is_string($imageMode) && str_starts_with($imageMode, 'emoji:')) {
        //kod emoji to cyfry szesnastkowe, czasem kilka polaczonych myslnikiem, np. 1f355
        $code = substr($imageMode, 6);

        if (strlen($code) > 40 || !ctype_xdigit(str_replace('-', '', $code))) {
            $errors[] = "Opcja $number: nieprawidłowe emoji";
        }

        $image = 'img/emoji/' . $code . '.svg';
    } elseif ($imageMode === 'file') {
        $file = $_FILES['photo' . $index] ?? null;

        if ($file === null) {
            $errors[] = "Opcja $number: brak zdjęcia";
        } else {
            $fileError = ImageUpload::validate($file);

            if ($fileError !== null) {
                $errors[] = "Opcja $number: $fileError";
            }
        }

        $image = 'file'; //zdjecie zapiszemy dopiero, gdy wszystko bedzie poprawne
    } else {
        $errors[] = "Opcja $number: nieprawidłowy obrazek";
    }

    $cleanOptions[] = ['name' => $name, 'image' => $image, 'index' => $index];
}

if (count($errors) > 0) {
    jsonErrors($errors);
}

//pusty opis zapisujemy jako brak opisu
if ($description === '') {
    $description = null;
}

//zapis w transakcji - zdjecia wgrane po drodze usuwamy, gdyby cos sie nie udalo
$quizzes = new Quiz($db);
$quizOptions = new QuizOption($db);
$storedImages = [];

$db->beginTransaction();

try {
    $quizId = $quizzes->create($userId, $categoryId, $title, $description);

    foreach ($cleanOptions as $option) {
        $image = $option['image'];

        if ($image === 'file') {
            $image = ImageUpload::store($_FILES['photo' . $option['index']]);
            $storedImages[] = $image;
        }

        $quizOptions->create($quizId, $option['name'], $image);
    }

    $db->commit();
} catch (Throwable $e) {
    $db->rollback();

    foreach ($storedImages as $url) {
        ImageUpload::delete($url);
    }

    throw $e;
}

jsonResponse(['id' => $quizId], 201);