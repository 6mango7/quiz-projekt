<?php
//zapis quizu z edytora - nowy quiz (id = 0) albo edycja istniejacego
require_once __DIR__ . '/init.php';

requireMethod('POST');

$userId = Session::requireLogin();

$data = getRequestData();
$quizId = (int) ($data['id'] ?? 0);
$isNew = $quizId === 0;
$title = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$categoryId = (int) ($data['category'] ?? 0);

//opcje przychodza jako tekst JSON w polu formularza (obok zdjec)
$options = json_decode($data['options'] ?? '', true);

if (!is_array($options) || !array_is_list($options)) {
    $options = [];
}

$quizzes = new Quiz($db);
$quizOptions = new QuizOption($db);

//edycja: quiz musi istniec i nalezec do zalogowanej osoby
//$currentImages to opcje z bazy: [id opcji => adres obrazka albo null]
$currentImages = [];

if (!$isNew) {
    $quiz = $quizzes->findById($quizId);

    if ($quiz === null) {
        jsonError('Nie ma takiego quizu', 404);
    }

    if ($quiz['authorId'] !== $userId) {
        jsonError('Możesz edytować tylko swoje quizy', 403);
    }

    foreach ($quizOptions->findForEditor($quizId) as $existing) {
        $currentImages[$existing['id']] = $existing['image'];
    }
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

//kazda opcja: id, nazwa i obrazek, przy okazji budujemy uporzadkowana liste do zapisu
$cleanOptions = [];
$names = [];   //nazwy malymi literami - do sprawdzania powtorzen
$usedIds = []; //edycja: id istniejacych opcji, ktore przyszly z edytora

foreach ($options as $index => $option) {
    $number = $index + 1; //numer opcji dla uzytkownika, liczony od 1

    if (!is_array($option)) {
        $errors[] = "Opcja $number: nieprawidłowe dane";
        continue;
    }

    //edycja: id 0 = nowa opcja, liczba = opcja tego quizu, ktora juz jest w bazie
    $optionId = (int) ($option['id'] ?? 0);

    if ($optionId > 0) {
        if (!array_key_exists($optionId, $currentImages) || in_array($optionId, $usedIds, true)) {
            $errors[] = "Opcja $number: nieprawidłowa opcja";
            continue;
        }

        $usedIds[] = $optionId;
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

    //obrazek: none, keep, emoji:kod albo file
    $imageMode = $option['image'] ?? 'none';
    $image = null;

    if ($imageMode === 'none') {
        $image = null;
    } elseif ($imageMode === 'keep') {
        //edycja: zostaw obrazek z bazy - tylko dla opcji, ktora juz istnieje
        if ($optionId === 0) {
            $errors[] = "Opcja $number: nieprawidłowy obrazek";
        } else {
            $image = $currentImages[$optionId];
        }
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

    $cleanOptions[] = ['id' => $optionId, 'name' => $name, 'image' => $image, 'index' => $index];
}

if (count($errors) > 0) {
    jsonErrors($errors);
}

//pusty opis zapisujemy jako brak opisu
if ($description === '') {
    $description = null;
}

//zapis w transakcji
//$storedImages - nowe zdjecia, usuwamy je gdyby zapis sie nie udal
//$oldImages - edycja: stare zdjecia, ktore przestaly byc potrzebne, usuwamy je po udanym zapisie
$storedImages = [];
$oldImages = [];

$db->beginTransaction();

try {
    if ($isNew) {
        $quizId = $quizzes->create($userId, $categoryId, $title, $description);
    } else {
        $quizzes->update($quizId, $categoryId, $title, $description);
    }

    foreach ($cleanOptions as $option) {
        $image = $option['image'];

        if ($image === 'file') {
            $image = ImageUpload::store($_FILES['photo' . $option['index']]);
            $storedImages[] = $image;
        }

        if ($option['id'] === 0) {
            $quizOptions->create($quizId, $option['name'], $image);
        } else {
            $quizOptions->update($option['id'], $option['name'], $image);

            //edycja: obrazek sie zmienil, wiec stary moze byc juz niepotrzebny
            if ($currentImages[$option['id']] !== $image) {
                $oldImages[] = $currentImages[$option['id']];
            }
        }
    }

    //edycja: opcje, ktorych nie ma juz w edytorze, usuwamy razem z ich zdjeciami
    foreach ($currentImages as $optionId => $oldImage) {
        if (!in_array($optionId, $usedIds, true)) {
            $quizOptions->delete($optionId);
            $oldImages[] = $oldImage;
        }
    }

    $db->commit();
} catch (Throwable $e) {
    $db->rollback();

    foreach ($storedImages as $url) {
        ImageUpload::delete($url);
    }

    throw $e;
}

//stare zdjecia usuwamy dopiero po udanym zapisie
foreach ($oldImages as $url) {
    ImageUpload::delete($url);
}

jsonResponse(['id' => $quizId], $isNew ? 201 : 200);