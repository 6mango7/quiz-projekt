<?php
    $title = 'Ustawienia';
    $page = 'settings.php';
    $script = 'settings.js';
    include 'includes/header.php';
?>
        <div id="settings-status"></div>

        <!-- ustawienia – pokazuje je js/settings.js, gdy ktoś jest zalogowany -->
        <section class="settings" id="settings" hidden>
            <div class="page-heading">
                <h1>Ustawienia konta</h1>
            </div>

            <div class="card settings-card">
                <h2>Motyw</h2>
                <p class="muted">Kolory całej strony. Wybór zapamiętuje ta przeglądarka.</p>
                <div class="theme-choice">
                    <button type="button" class="theme-option" id="theme-light" aria-pressed="false">
                        <span class="theme-preview light" aria-hidden="true"></span>
                        <span class="theme-option-label"><?php echo svgIcon('sun', 'small'); ?> Jasny</span>
                    </button>
                    <button type="button" class="theme-option" id="theme-dark" aria-pressed="false">
                        <span class="theme-preview dark" aria-hidden="true"></span>
                        <span class="theme-option-label"><?php echo svgIcon('moon', 'small'); ?> Ciemny</span>
                    </button>
                </div>
            </div>

            <div class="card settings-card">
                <h2>Profil</h2>
                <p class="muted">E-mail widzisz tylko Ty. Opis pokazuje się na Twoim profilu.</p>
                <form class="form" id="profile-form">
                    <label class="field-label">
                        E-mail
                        <input class="field" type="email" id="email" maxlength="100" autocomplete="email">
                    </label>
                    <label class="field-label">
                        <span>Kilka słów o sobie (<span id="description-length">0</span>/200)</span>
                        <textarea class="field" id="description" maxlength="200" rows="3"></textarea>
                    </label>
                    <div class="error-box" id="profile-errors" role="alert" hidden></div>
                    <p class="success-text" id="profile-message" role="status" hidden>Zapisano zmiany.</p>
                    <div>
                        <button class="button primary" type="submit">Zapisz</button>
                    </div>
                </form>
            </div>

            <div class="card settings-card">
                <h2>Hasło</h2>
                <p class="muted">Nowe hasło musi mieć co najmniej 8 znaków.</p>
                <form class="form" id="password-form">
                    <div class="field-group">
                        <label class="field-label" for="current-password">Obecne hasło</label>
                        <div class="password-wrap">
                            <input class="field" type="password" name="current_password" id="current-password" autocomplete="current-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="current-password"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                    </div>
                    <div class="field-group">
                        <label class="field-label" for="new-password">Nowe hasło</label>
                        <div class="password-wrap">
                            <input class="field" type="password" name="new_password" id="new-password" autocomplete="new-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="new-password"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                        <div class="strength" id="settings-strength" hidden>
                            <div class="strength-bars" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
                            <span class="strength-label"></span>
                        </div>
                    </div>
                    <div class="field-group">
                        <label class="field-label" for="repeat-password">Powtórz nowe hasło</label>
                        <div class="password-wrap">
                            <input class="field" type="password" name="repeat_password" id="repeat-password" autocomplete="new-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="repeat-password"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                    </div>
                    <div class="error-box" id="password-errors" role="alert" hidden></div>
                    <p class="success-text" id="password-message" role="status" hidden>Hasło zostało zmienione.</p>
                    <div>
                        <button class="button primary" type="submit">Zmień hasło</button>
                    </div>
                </form>
            </div>

            <div class="card settings-card danger-zone">
                <h2>Usuń konto</h2>
                <p class="muted">Razem z kontem znikną wszystkie Twoje quizy, ich rankingi i Twoje oceny. Tego nie da się cofnąć.</p>
                <form class="form" id="delete-form">
                    <div class="field-group">
                        <label class="field-label" for="delete-password">Hasło, żeby potwierdzić</label>
                        <div class="password-wrap">
                            <input class="field" type="password" id="delete-password" autocomplete="current-password">
                            <button class="password-toggle" type="button" aria-label="Pokaż znaki" data-password-target="delete-password"><?php echo svgIcon('eye', 'small'); ?></button>
                        </div>
                    </div>
                    <div class="error-box" id="delete-errors" role="alert" hidden></div>
                    <div>
                        <button class="button danger" type="submit">Usuń konto na zawsze</button>
                    </div>
                </form>
            </div>
        </section>
<?php include 'includes/footer.php'; ?>
