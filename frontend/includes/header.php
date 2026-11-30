<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!-- adresy plików liczone od głównego folderu (ważne dla strony 404) -->
    <base href="/">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;700;900">
    <!-- style podzielone na części, kolejność jest ważna: dark i responsive muszą być na końcu -->
    <link rel="stylesheet" href="css/base.css">
    <link rel="stylesheet" href="css/header.css">
    <link rel="stylesheet" href="css/home.css">
    <link rel="stylesheet" href="css/quiz-list.css">
    <link rel="stylesheet" href="css/editor.css">
    <link rel="stylesheet" href="css/pages.css">
    <link rel="stylesheet" href="css/quiz.css">
    <link rel="stylesheet" href="css/game.css">
    <link rel="stylesheet" href="css/colors.css">
    <link rel="stylesheet" href="css/dark.css">
    <link rel="stylesheet" href="css/responsive.css">
    <link rel="icon" href="img/icon.svg">
    <script src="js/theme.js"></script>
    <script src="js/api.js" defer></script>
    <script src="js/header-api.js" defer></script>
    <script src="js/mobile-menu.js" defer></script>
    <title><?php echo $title; ?> - quizownia</title>
</head>
<body>
    <header class="card">
        <button class="button" type="button" id="mobile-menu" aria-label="Menu główne" aria-controls="menu" aria-expanded="false" hidden>
            <span aria-hidden="true">☰</span>
        </button>
        <a id="logo" href="index.php" aria-label="quizownia"><img src="img/icon.svg" alt=""> <span>quizownia</span></a>
        <nav id="menu" aria-label="Menu główne">
            <!-- menu, link do otwartej strony jest podświetlony -->
            <?php
                $menu = [
                    'index.php' => 'start',
                    'quizzes.php' => 'quizy',
                    'editor.php' => '+ stwórz quiz',
                    'authors.php' => 'o autorach',
                    'contact.php' => 'kontakt'
                ];
                $text = "";
                foreach($menu as $file => $label){
                    if($file == $page){
                        $text .= "<a href='$file' class='active' aria-current='page'>$label</a>";
                    }
                    else{
                        $text .= "<a href='$file'>$label</a>";
                    }
                }
                echo $text;
            ?>
        </nav>
        <button class="button" type="button" id="theme-button" aria-label="motyw" onclick="toggleTheme()"><span class="header-label">motyw</span><span class="header-icon" aria-hidden="true">◐</span></button>
        <!-- konto: niezalogowany widzi "zaloguj się", zalogowany - menu z loginem (przełącza JavaScript) -->
        <div id="account">
            <a class="button yellow" id="login-button" href="login.php" aria-label="zaloguj się"><span class="header-label">zaloguj się</span><span class="header-icon" aria-hidden="true">↪</span></a>
            <!-- details i summary to rozwijane menu wbudowane w HTML, otwiera się po kliknięciu -->
            <details id="account-menu">
                <summary class="button" aria-labelledby="account-login">
                    <span id="account-avatar" aria-hidden="true">?</span>
                    <span id="account-login"></span>
                </summary>
                <div class="card" id="account-dropdown">
                    <a href="profile.php">mój profil</a>
                    <a href="editor.php">nowy quiz</a>
                    <a href="settings.php">ustawienia</a>
                    <button type="button" onclick="logOut()">wyloguj</button>
                </div>
            </details>
        </div>
        <!-- komunikat o błędzie konta (np. brak połączenia z serwerem), wpisuje go header-api.js -->
        <p id="account-message" role="status"></p>
    </header>
    <main>
