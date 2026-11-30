<?php
    $title = 'ustawienia';
    $page = 'settings.php';
    include 'includes/header.php';
?>
        <div id="settings">
            <h1>ustawienia konta</h1>
            <p id="settings-status" role="status"></p>
            <section class="card">
                <h2 class="card-header color-1">motyw</h2>
                <div class="account-form">
                    <p class="muted">Kolory całej strony. Wybór zapamiętuje ta przeglądarka.</p>
                    <div id="theme-choice">
                        <button class="button" type="button" onclick="setTheme('light')">☀ jasny</button>
                        <button class="button" type="button" onclick="setTheme('dark')">☾ ciemny</button>
                    </div>
                </div>
            </section>
            <section class="card">
                <h2 class="card-header color-2">profil</h2>
                <form class="account-form" id="profile-form" inert>
                    <p class="muted">E-mail widzisz tylko Ty. Opis pokazuje się na Twoim profilu.</p>
                    <label>
                        e-mail
                        <input class="field" type="email" id="settings-email" autocomplete="email" required maxlength="100">
                    </label>
                    <label>
                        kilka słów o sobie
                        <textarea class="field" id="settings-description" maxlength="200"></textarea>
                    </label>
                    <div id="profile-errors" role="alert"></div>
                    <div>
                        <button class="button yellow" type="submit">zapisz</button>
                    </div>
                    <!-- zielony napis po udanym zapisie, pokazuje go JavaScript -->
                    <p id="profile-saved" role="status"></p>
                </form>
            </section>
            <section class="card">
                <h2 class="card-header color-4">hasło</h2>
                <form class="account-form" id="password-form" inert>
                    <p class="muted">Nowe hasło musi mieć co najmniej 8 znaków.</p>
                    <label>
                        obecne hasło
                        <input class="field" type="password" id="current-password" autocomplete="current-password" required>
                    </label>
                    <label>
                        nowe hasło
                        <input class="field" type="password" id="new-password" autocomplete="new-password" required>
                    </label>
                    <label>
                        powtórz nowe hasło
                        <input class="field" type="password" id="repeat-password" autocomplete="new-password" required>
                    </label>
                    <div id="password-errors" role="alert"></div>
                    <div>
                        <button class="button yellow" type="submit">zmień hasło</button>
                    </div>
                    <!-- zielony napis po udanej zmianie hasła, pokazuje go JavaScript -->
                    <p id="password-saved" role="status"></p>
                </form>
            </section>
            <section class="card">
                <h2 class="card-header color-3">usuń konto</h2>
                <form class="account-form" id="delete-form" inert>
                    <p class="muted">Razem z kontem znikną wszystkie Twoje quizy, ich rankingi i Twoje oceny. Tego nie da się cofnąć.</p>
                    <label>
                        hasło, żeby potwierdzić
                        <input class="field" type="password" id="delete-password" autocomplete="current-password" required>
                    </label>
                    <div id="delete-errors" role="alert"></div>
                    <div>
                        <button class="button red" type="submit">usuń konto na zawsze</button>
                    </div>
                </form>
            </section>
        </div>
        <dialog class="card confirm-dialog" id="delete-account-dialog" aria-labelledby="delete-account-title">
            <form method="dialog">
                <h2 id="delete-account-title">Usunąć konto na zawsze?</h2>
                <button class="button" value="cancel" autofocus>anuluj</button>
                <button class="button red" value="delete">usuń konto</button>
            </form>
        </dialog>
<?php include 'includes/footer.php'; ?>
    <!-- najpierw wygląd, potem komunikacja z bazą -->
    <script src="js/settings.js"></script>
    <script src="js/settings-api.js" defer></script>
</body>
</html>
