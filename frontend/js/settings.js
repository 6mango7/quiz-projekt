// Ustawienia konta (settings.php): motyw, e-mail i opis, zmiana hasła, usunięcie konta.
// Tylko dla zalogowanych.
// Dane: settings.php (e-mail i opis), zapis: save-settings.php, change-password.php, delete-account.php.

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    if (user === null) {
        showLoginRequired('Zaloguj się, żeby zmienić ustawienia konta.');
        return;
    }

    drawThemeChoice();
    loadSettings();
}

// Wczytuje e-mail i opis, np. { email: "demo@quizownia.pl", description: "..." albo null }
async function loadSettings() {
    const status = document.getElementById('settings-status');
    status.appendChild(makeLoading('Ładuję ustawienia...'));

    const result = await api('settings.php');
    status.innerHTML = '';

    if (!result.ok) {
        status.appendChild(makeRetry(result.data.errors.join(' '), loadSettings));
        return;
    }

    document.getElementById('email').value = result.data.email;
    document.getElementById('description').value = result.data.description || '';
    countDescription();
    document.getElementById('settings').hidden = false;
}

// ============================================================
//  MOTYW
// ============================================================

// Zaznacza przycisk obecnego motywu (setTheme i getTheme są w header.js)
function drawThemeChoice() {
    const light = document.getElementById('theme-light');
    const dark = document.getElementById('theme-dark');

    // niezalogowany widzi kartę logowania zamiast ustawień – nie ma czego zaznaczać
    if (light === null) {
        return;
    }

    if (getTheme() === 'dark') {
        light.className = 'theme-option';
        dark.className = 'theme-option selected';
    } else {
        light.className = 'theme-option selected';
        dark.className = 'theme-option';
    }

    light.setAttribute('aria-pressed', String(getTheme() === 'light'));
    dark.setAttribute('aria-pressed', String(getTheme() === 'dark'));
}

document.getElementById('theme-light').onclick = function () {
    setTheme('light');
    drawThemeChoice();
};

document.getElementById('theme-dark').onclick = function () {
    setTheme('dark');
    drawThemeChoice();
};

// przycisk motywu w nagłówku też zmienia motyw, więc zaznaczenie musi pójść za nim
document.getElementById('theme-button').addEventListener('click', drawThemeChoice);

// ============================================================
//  PROFIL (e-mail i opis)
// ============================================================

// licznik znaków opisu, np. "65/200"
function countDescription() {
    document.getElementById('description-length').textContent = document.getElementById('description').value.length;
}

document.getElementById('description').oninput = countDescription;

document.getElementById('profile-form').onsubmit = function (event) {
    event.preventDefault();
    sendSettings(event.target, 'save-settings.php', {
        email: document.getElementById('email').value,
        description: document.getElementById('description').value,
    }, 'profile-errors', 'profile-message');
};

// ============================================================
//  HASŁO
// ============================================================

document.getElementById('password-form').onsubmit = async function (event) {
    event.preventDefault();
    const form = event.target;

    // pola mają atrybuty name: current_password, new_password, repeat_password
    const saved = await sendSettings(form, 'change-password.php', Object.fromEntries(new FormData(form)),
        'password-errors', 'password-message');

    // po udanej zmianie czyścimy pola z hasłami
    if (saved) {
        form.reset();
        const strength = document.getElementById('settings-strength');
        if (strength) {
            strength.hidden = true;
        }
    }
};

bindPasswordStrength('new-password', 'settings-strength');

// Wysyła formularz ustawień i pokazuje zielony napis albo błędy.
// Zwraca true, gdy zapis się udał.
async function sendSettings(form, endpoint, data, errorsId, messageId) {
    const button = form.querySelector('button[type=submit]');
    const errors = document.getElementById(errorsId);
    const message = document.getElementById(messageId);

    button.disabled = true;
    showErrors(errors, []);
    message.hidden = true;

    const result = await api(endpoint, data);
    button.disabled = false;

    if (result.ok) {
        message.hidden = false;
        showToast(message.textContent || 'Zapisano zmiany.');
        return true;
    }

    showErrors(errors, result.data.errors);
    return false;
}

// ============================================================
//  USUNIĘCIE KONTA
// ============================================================

// formularz usuwania – najpierw pytamy "na pewno?" w okienku
document.getElementById('delete-form').onsubmit = function (event) {
    event.preventDefault();
    const errors = document.getElementById('delete-errors');

    if (document.getElementById('delete-password').value === '') {
        showErrors(errors, ['Podaj hasło, żeby potwierdzić.']);
        return;
    }

    showErrors(errors, []);
    confirmModal(
        'Usunąć konto na zawsze?',
        'Wszystkie Twoje quizy i oceny zostaną usunięte. Tego nie da się cofnąć.',
        'Usuń konto',
        deleteAccount
    );
};

async function deleteAccount() {
    const result = await api('delete-account.php', { password: document.getElementById('delete-password').value });

    if (result.ok) {
        location.href = '/index.php';
        return;
    }

    showErrors(document.getElementById('delete-errors'), result.data.errors);
}
