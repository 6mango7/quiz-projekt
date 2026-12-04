<?php
    $title = 'Logowanie';
    $page = 'login.php';
    $script = 'login.js';
    include 'includes/header.php';
?>
        <!-- widoczne tylko dla zalogowanego (pokazuje je js/login.js) -->
        <section class="message-page" id="logged-in" hidden>
            <h1>Jesteś już zalogowany</h1>
            <p>Grasz jako <b id="my-login"></b>.</p>
            <div class="form-buttons center">
                <a href="/profile.php" class="button primary">Mój profil</a>
                <a href="/quizzes.php" class="button secondary">Quizy</a>
            </div>
        </section>

        <section class="auth" id="forms">
            <div class="card auth-card">
                <h1>Zaloguj się</h1>
                <p class="muted">Witaj z powrotem! Zaloguj się, żeby tworzyć quizy i je oceniać.</p>

                <form class="form" id="login-form">
                    <label class="field-label">
                        Login albo e-mail
                        <input class="field" type="text" name="login" id="login-user" maxlength="100" autocomplete="username">
                    </label>

                    <div class="field-group">
                        <label class="field-label" for="login-password">Hasło</label>
                        <div class="password-wrap">
                            <input class="field" type="password" name="password" id="login-password" autocomplete="current-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="login-password"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                    </div>

                    <div class="error-box" id="login-errors" role="alert" hidden></div>

                    <button class="button primary large full" type="submit">Zaloguj</button>
                    <div class="demo-box">
                        <span class="muted small-text">Konto testowe: <b>demo</b> / <b>demo1234</b></span>
                        <button class="button ghost small" type="button" id="fill-demo">Wypełnij demo</button>
                    </div>
                </form>
            </div>

            <div class="card auth-card">
                <h2>Nowe konto</h2>
                <p class="muted">Nie masz konta? Załóż je w kilka sekund.</p>

                <form class="form" id="register-form">
                    <label class="field-label">
                        Login
                        <input class="field" type="text" name="login" maxlength="30" autocomplete="username">
                    </label>

                    <label class="field-label">
                        E-mail
                        <input class="field" type="email" name="email" maxlength="100" autocomplete="email">
                    </label>

                    <div class="field-group">
                        <label class="field-label" for="register-password">Hasło (co najmniej 8 znaków)</label>
                        <div class="password-wrap">
                            <input class="field" type="password" name="password" id="register-password" autocomplete="new-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="register-password"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                        <div class="strength" id="register-strength" hidden>
                            <div class="strength-bars" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
                            <span class="strength-label"></span>
                        </div>
                    </div>

                    <div class="field-group">
                        <label class="field-label" for="register-repeat">Powtórz hasło</label>
                        <div class="password-wrap">
                            <input class="field" type="password" name="repeat_password" id="register-repeat" autocomplete="new-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="register-repeat"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                    </div>

                    <div class="error-box" id="register-errors" role="alert" hidden></div>

                    <button class="button secondary large full" type="submit">Załóż konto</button>
                </form>
            </div>
        </section>
<?php include 'includes/footer.php'; ?>
