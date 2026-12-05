// Logowanie i rejestracja (login.php).
// Dane: login.php i register.php w backendzie. Po udanym logowaniu przechodzimy
// na stronę główną albo z powrotem na quiz (adres login.php?next=/quiz.php?id=5).

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    // ktoś już jest zalogowany – zamiast formularzy krótka informacja
    if (user !== null) {
        document.getElementById('forms').hidden = true;
        document.getElementById('my-login').textContent = user.login;
        document.getElementById('logged-in').hidden = false;
    }
}

// Dokąd przejść po zalogowaniu: tylko adres quizu z ?next=, inaczej strona główna
function nextAddress() {
    const next = getParam('next');

    if (/^\/quiz\.php\?id=[0-9]+$/.test(next)) {
        return next;
    }

    return '/index.php';
}

// Wysyła formularz (logowania albo rejestracji) do backendu.
// endpoint – 'login.php' albo 'register.php', errorsId – id pola na błędy
async function sendAccountForm(form, endpoint, errorsId) {
    const button = form.querySelector('button[type=submit]');
    const errors = document.getElementById(errorsId);
    button.disabled = true;
    showErrors(errors, []);

    // FormData zbiera wszystkie pola formularza (po atrybucie name),
    // a Object.fromEntries zamienia je na zwykły obiekt, np. { login: "demo", password: "..." }
    const data = Object.fromEntries(new FormData(form));
    const result = await api(endpoint, data);

    if (result.ok) {
        location.href = nextAddress();
        return;
    }

    showErrors(errors, result.data.errors);
    button.disabled = false;
}

document.getElementById('login-form').onsubmit = function (event) {
    event.preventDefault(); // bez tego przeglądarka przeładowałaby stronę
    sendAccountForm(event.target, 'login.php', 'login-errors');
};

document.getElementById('register-form').onsubmit = function (event) {
    event.preventDefault();
    sendAccountForm(event.target, 'register.php', 'register-errors');
};

bindPasswordStrength('register-password', 'register-strength');

// Jedno kliknięcie wypełnia konto testowe demo / demo1234
const fillDemoButton = document.getElementById('fill-demo');
if (fillDemoButton) {
    fillDemoButton.onclick = function () {
        document.getElementById('login-user').value = 'demo';
        document.getElementById('login-password').value = 'demo1234';
        showToast('Wypełniono dane konta testowego demo.', 'info');
        document.querySelector('#login-form button[type=submit]').focus();
    };
}
