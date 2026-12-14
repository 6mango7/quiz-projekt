<?php
    // Wspólna góra każdej strony: <head>, nagłówek z menu i początek <main>.
    // Każda strona przed dołączeniem tego pliku ustawia dwie zmienne:
    //   $title – tytuł w karcie przeglądarki, np. 'Quizy'
    //   $page  – nazwa pliku strony, np. 'quizzes.php' (do podświetlenia linku w menu)

    // Wersja plików CSS, JS i ikon (img/icons.svg) – dopisujemy ją do adresów, np. /css/home.css?v=2.
    // Przeglądarka trzyma pobrane pliki w pamięci (cache) i bez tego mogłaby pokazać stary wygląd.
    // Po większej zmianie w CSS, JS albo ikonach zwiększ tę liczbę – przeglądarka pobierze pliki od nowa.
    $version = 18;

    // funkcja svgIcon() do wstawiania ikon
    require __DIR__ . '/icons.php';
?>
<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Quizownia – quizy w formie turnieju „to czy to?”. Wybieraj lepszą opcję, aż zostanie jedna.">
    <title><?php echo $title; ?> – Quizownia</title>
    <link rel="icon" href="/img/logo.svg">
    <!-- czcionka Figtree z Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap">
    <!-- style podzielone na części, base.css musi być pierwszy -->
    <link rel="stylesheet" href="/css/base.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/header.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/cards.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/forms.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/home.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/quiz.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/game.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/editor.css?v=<?php echo $version; ?>">
    <link rel="stylesheet" href="/css/pages.css?v=<?php echo $version; ?>">
    <!-- motyw ustawiamy od razu, zanim strona się narysuje, żeby nie mignęła na biało -->
    <script>
        if (localStorage.getItem('theme') === 'dark') {
            document.documentElement.className = 'dark';
        }
    </script>
</head>
<body>
    <header class="site-header">
        <div class="header-inner">
            <!-- przycisk menu widać tylko na telefonie, obsługuje go js/header.js -->
            <button class="icon-button menu-toggle" type="button" id="menu-button" aria-label="Menu główne" aria-expanded="false"><?php echo svgIcon('menu'); ?></button>

            <a href="/index.php" class="logo" aria-label="Quizownia – strona główna">
                <img src="/img/logo.svg" alt="" class="logo-mark" width="28" height="28">
                <span>Quizownia</span>
            </a>

            <nav class="main-nav" id="main-nav" aria-label="Menu główne">
                <a href="/index.php" class="<?php if ($page == 'index.php') echo 'active'; ?>">Start</a>
                <a href="/quizzes.php" class="<?php if ($page == 'quizzes.php') echo 'active'; ?>">Quizy</a>
                <a href="/editor.php" class="nav-create <?php if ($page == 'editor.php') echo 'active'; ?>">Stwórz quiz</a>
            </nav>

            <!-- wyszukiwarka: zwykły formularz GET – Enter przenosi na quizzes.php?search=... -->
            <form class="header-search <?php if ($page == 'index.php') echo 'header-search-home'; ?>" id="header-search" action="/quizzes.php" method="get" role="search">
                <?php echo svgIcon('search', 'search-icon'); ?>
                <input type="search" name="search" placeholder="Szukaj quizu" aria-label="Szukaj quizu">
            </form>

            <div class="header-actions">
                <!-- napis i ikonę przycisku motywu ustawia js/header.js -->
                <button class="icon-button" type="button" id="theme-button" aria-label="Włącz ciemny motyw" title="Włącz ciemny motyw"><?php echo svgIcon('moon'); ?></button>

                <a href="/editor.php" class="create-link"><?php echo svgIcon('plus', 'small'); ?> Stwórz quiz</a>

                <!-- niezalogowany widzi "Zaloguj się", zalogowany – menu konta (przełącza js/header.js) -->
                <a href="/login.php" class="button primary small" id="login-button">Zaloguj się</a>

                <div class="account-menu" id="account-menu" hidden>
                    <button class="account-button" type="button" id="account-button" aria-expanded="false" aria-haspopup="true">
                        <span class="avatar small" id="account-avatar">?</span>
                        <span class="account-login" id="account-login"></span>
                        <?php echo svgIcon('chevron-down', 'small'); ?>
                    </button>
                    <div class="dropdown" id="account-dropdown" hidden>
                        <p class="dropdown-title">Zalogowano jako <b id="dropdown-login"></b></p>
                        <a href="/profile.php">Mój profil</a>
                        <a href="/editor.php">Nowy quiz</a>
                        <a href="/settings.php">Ustawienia</a>
                        <button type="button" id="logout-button">Wyloguj</button>
                    </div>
                </div>
            </div>
        </div>
    </header>

    <main class="page" id="main">
        <!-- komunikat, gdy nie da się sprawdzić logowania (pokazuje go js/header.js) -->
        <p class="error-box top-error" id="account-error" role="alert" hidden>
            Nie udało się sprawdzić, czy jesteś zalogowany. Sprawdź, czy backend działa, i odśwież stronę.
        </p>
