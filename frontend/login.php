<?php
    $title = 'konto';
    $page = 'login.php';
    include 'includes/header.php';
?>
        <!-- widoczne tylko dla zalogowanego, pokazuje je JavaScript -->
        <section class="card" id="logged-in">
            <h1 class="sticker color-4" id="logged-in-title">już grasz</h1>
            <p>Zalogowano jako <span id="my-login"></span>.</p>
            <div>
                <a class="button yellow" href="profile.php">mój profil</a>
                <a class="button" href="quizzes.php">quizy</a>
            </div>
        </section>
        <div id="forms">
            <section class="card">
                <h1 class="card-header color-1">zaloguj się</h1>
                <form class="account-form" id="login-form" method="post">
                    <label>
                        login albo e-mail
                        <input class="field" type="text" id="login" name="login" maxlength="100" autocomplete="username">
                    </label>
                    <label>
                        hasło
                        <input class="field" type="password" id="password" name="password" autocomplete="current-password">
                    </label>
                    <div id="login-errors" tabindex="-1"></div>
                    <div>
                        <button class="button yellow" type="submit">zaloguj</button>
                    </div>
                    <p class="muted">Konto testowe: <span class="bold">demo</span> / <span class="bold">demo1234</span></p>
                </form>
            </section>
            <section class="card">
                <h2 class="card-header color-2">nowe konto</h2>
                <form class="account-form" id="register-form" method="post">
                    <label>
                        login
                        <input class="field" type="text" id="new-login" name="login" maxlength="30" autocomplete="username">
                    </label>
                    <label>
                        e-mail
                        <input class="field" type="email" id="new-email" name="email" maxlength="100" autocomplete="email">
                    </label>
                    <label>
                        hasło (co najmniej 8 znaków)
                        <input class="field" type="password" id="new-password" name="password" autocomplete="new-password">
                    </label>
                    <label>
                        powtórz hasło
                        <input class="field" type="password" id="repeat-password" name="repeat_password" autocomplete="new-password">
                    </label>
                    <div id="register-errors" tabindex="-1"></div>
                    <div>
                        <button class="button blue" type="submit">załóż konto</button>
                    </div>
                </form>
            </section>
        </div>
<?php include 'includes/footer.php'; ?>
    <!-- najpierw wygląd, potem komunikacja z bazą -->
    <script src="js/login.js"></script>
    <script src="js/login-api.js" defer></script>
</body>
</html>
