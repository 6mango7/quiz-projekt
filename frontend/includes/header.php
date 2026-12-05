<?php
    // Wspólna góra każdej strony: <head>, nagłówek z menu i początek <main>.
    // Każda strona przed dołączeniem tego pliku ustawia dwie zmienne:
    //   $title – tytuł w karcie przeglądarki, np. 'Quizy'
    //   $page  – nazwa pliku strony, np. 'quizzes.php' (do podświetlenia linku w menu)

    // Wersja plików CSS i JS – dopisujemy ją do adresów, np. /css/home.css?v=2.
    // Przeglądarka trzyma pobrane pliki w pamięci (cache) i bez tego mogłaby pokazać stary wygląd.
    // Po większej zmianie w CSS albo JS zwiększ tę liczbę – przeglądarka pobierze pliki od nowa.
    $version = 15;

    // Funkcja zwraca gotowy znacznik <svg> dla wybranej ikony,
    // dzięki czemu nie trzeba powtarzać długiego kodu SVG w każdym pliku HTML.
    function svgIcon($name, $class = '') {
        $paths = [
            'menu'         => '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
            'x'            => '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
            'search'       => '<circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>',
            'moon'         => '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
            'sun'          => '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.05" y2="7.05"/><line x1="16.95" y1="16.95" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.05" y2="16.95"/><line x1="16.95" y1="7.05" x2="19.07" y2="4.93"/>',
            'plus'         => '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
            'chevron-down' => '<polyline points="6 9 12 15 18 9"/>',
            'edit'         => '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
            'link'         => '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
            'check'        => '<polyline points="20 6 9 17 4 12"/>',
            'play'         => '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
            'refresh'      => '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
            'arrow-left'   => '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
            'arrow-right'  => '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
            'trophy'       => '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
            'shuffle'      => '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
            'undo'         => '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
            'share'        => '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
            'bracket'      => '<path d="M4 5h4v4H4"/><path d="M4 15h4v4H4"/><path d="M8 7h4v10H8"/><path d="M12 12h8"/>',
            'eye'          => '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
            'mail'         => '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>',
            'clock'        => '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
            'shield'       => '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
            'layers'       => '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
            'gamepad'      => '<rect x="2" y="6" width="20" height="12" rx="3"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="13" r="1"/><circle cx="18" cy="11" r="1"/>',
            'star'         => '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
            'message'      => '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
        ];
        $body = $paths[$name] ?? '';
        $cls = trim('icon ' . $class);
        return "<svg class=\"$cls\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">$body</svg>";
    }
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
