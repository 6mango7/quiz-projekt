<?php
    // Wspólny dół każdej strony: koniec <main>, stopka i skrypty.
    // Strona może przed dołączeniem tego pliku ustawić zmienną:
    //   $script – plik JS tylko dla tej strony, np. 'quiz.js' (z folderu js)
?>
    </main>

    <footer class="site-footer">
        <div class="footer-inner">
            <div class="footer-columns">
                <div class="footer-column">
                    <h2>Quizownia</h2>
                    <a href="/index.php">Start</a>
                    <a href="/quizzes.php">Quizy</a>
                    <a href="/editor.php">Stwórz quiz</a>
                </div>

                <div class="footer-column">
                    <h2>O nas</h2>
                    <a href="/authors.php">O autorach</a>
                    <a href="/contact.php">Kontakt</a>
                </div>

                <div class="footer-column">
                    <h2>Konto</h2>
                    <!-- zalogowany widzi "Mój profil" zamiast "Zaloguj się" (przełącza js/header.js) -->
                    <a href="/login.php" id="footer-login">Zaloguj się</a>
                    <a href="/profile.php" id="footer-profile" hidden>Mój profil</a>
                    <a href="/settings.php">Ustawienia</a>
                </div>
            </div>

            <p class="footer-bottom">© 2026 Quizownia</p>
        </div>
    </footer>

    <!-- skrypty wspólne dla wszystkich stron (kolejność ma znaczenie) -->
    <script src="/js/api.js?v=<?php echo $version; ?>"></script>
    <script src="/js/common.js?v=<?php echo $version; ?>"></script>
    <script src="/js/header.js?v=<?php echo $version; ?>"></script>
    <?php
        // skrypt tylko tej strony
        if (isset($script)) {
            echo "<script src='/js/$script?v=$version'></script>";
        }
    ?>
</body>
</html>
