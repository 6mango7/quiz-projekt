<?php
    // Strona "nie ma takiej strony". Apache pokazuje ją dla każdego złego adresu
    // (ErrorDocument 404 w docker/frontend-php/api.conf) i sam wysyła kod 404.
    $title = 'Nie ma takiej strony';
    $page = '404.php';
    include 'includes/header.php';
?>
        <section class="message-page">
            <div class="message-tiles" aria-hidden="true">
                <span>?</span>
                <span class="versus">czy</span>
                <span>?</span>
            </div>
            <h1 class="big-code">404</h1>
            <p>Tej strony nie ma. Może literówka w adresie?</p>
            <a href="/index.php" class="button primary">Wróć na start</a>
        </section>
<?php include 'includes/footer.php'; ?>
