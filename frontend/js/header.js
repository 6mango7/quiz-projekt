// Nagłówek (na każdej stronie): motyw jasny/ciemny, menu na telefonie, menu konta.
// Sprawdza też w backendzie (me.php), kto jest zalogowany, i potem wywołuje
// funkcję startPage(user) ze skryptu otwartej strony – tak każda strona wie,
// czy ktoś jest zalogowany, zanim zacznie wczytywać swoje dane.

// zalogowana osoba, np. { id: 1, login: "demo" }, albo null
let currentUser = null;

// ============================================================
//  MOTYW
// ============================================================

// Ustawia motyw 'light' albo 'dark' i zapamiętuje go w przeglądarce.
// Ciemny motyw włącza klasa "dark" na <html> (kolory w css/base.css).
// Wywołuje ją przycisk w nagłówku i przyciski w ustawieniach.
function setTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.className = 'dark';
    } else {
        document.documentElement.className = '';
    }

    localStorage.setItem('theme', theme);
    drawThemeButton();
}

// Zwraca obecny motyw: 'light' albo 'dark'
function getTheme() {
    if (document.documentElement.className === 'dark') {
        return 'dark';
    }
    return 'light';
}

// Ustawia ikonę i opis przycisku motywu w nagłówku
function drawThemeButton() {
    const button = document.getElementById('theme-button');
    let label = 'Włącz ciemny motyw';
    let iconName = 'moon';

    if (getTheme() === 'dark') {
        label = 'Włącz jasny motyw';
        iconName = 'sun';
    }

    button.innerHTML = '';
    button.appendChild(makeIcon(iconName));
    button.setAttribute('aria-label', label);
    button.title = label;
}

document.getElementById('theme-button').onclick = function () {
    if (getTheme() === 'dark') {
        setTheme('light');
    } else {
        setTheme('dark');
    }
};

drawThemeButton();

// ============================================================
//  MENU NA TELEFONIE (przycisk ☰)
// ============================================================

const menuButton = document.getElementById('menu-button');
const mainNav = document.getElementById('main-nav');

// otwiera menu i przenosi fokus na pierwszy link (dla osób używających klawiatury)
function openMenu() {
    mainNav.classList.add('open');
    menuButton.setAttribute('aria-expanded', 'true');
    menuButton.innerHTML = '';
    menuButton.appendChild(makeIcon('x'));
    mainNav.querySelector('a').focus();
}

// zamyka menu
function closeMenu() {
    mainNav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.innerHTML = '';
    menuButton.appendChild(makeIcon('menu'));
}

menuButton.onclick = function (event) {
    // zatrzymujemy bąbelkowanie kliknięcia, żeby listener na document od razu nie zamknął menu
    event.stopPropagation();
    if (mainNav.classList.contains('open')) {
        closeMenu();
    } else {
        openMenu();
    }
};

// ============================================================
//  MENU KONTA (dla zalogowanych)
// ============================================================

const accountButton = document.getElementById('account-button');
const accountDropdown = document.getElementById('account-dropdown');

accountButton.onclick = function () {
    accountDropdown.hidden = !accountDropdown.hidden;
    accountButton.setAttribute('aria-expanded', String(!accountDropdown.hidden));
};

function closeAccountMenu() {
    accountDropdown.hidden = true;
    accountButton.setAttribute('aria-expanded', 'false');
}

// wylogowanie: backend czyści sesję, a my wracamy na stronę główną
document.getElementById('logout-button').onclick = async function () {
    await api('logout.php', {});
    location.href = '/index.php';
};

// ============================================================
//  ZAMYKANIE MENU: kliknięcie obok i klawisz Escape
// ============================================================

document.addEventListener('click', function (event) {
    // kliknięcie poza menu na telefonie i poza przyciskiem ☰
    if (!mainNav.contains(event.target) && !menuButton.contains(event.target)) {
        closeMenu();
    }

    // kliknięcie poza menu konta
    if (!document.getElementById('account-menu').contains(event.target)) {
        closeAccountMenu();
    }
});

document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') {
        return;
    }

    if (mainNav.classList.contains('open')) {
        closeMenu();
        menuButton.focus();
    }

    closeAccountMenu();
});

// ============================================================
//  KTO JEST ZALOGOWANY
// ============================================================

// Pokazuje w nagłówku menu konta zamiast przycisku "Zaloguj się".
// user wygląda np. tak: { id: 1, login: "demo" }
function showAccount(user) {
    document.getElementById('login-button').hidden = true;
    applyAvatar(document.getElementById('account-avatar'), user.login);
    document.getElementById('account-login').textContent = user.login;
    document.getElementById('dropdown-login').textContent = user.login;
    document.getElementById('account-menu').hidden = false;

    // w stopce: "Mój profil" zamiast "Zaloguj się"
    document.getElementById('footer-login').hidden = true;
    document.getElementById('footer-profile').hidden = false;
}

// Pyta backend, kto jest zalogowany, a potem uruchamia stronę (startPage).
async function loadUser() {
    const result = await api('me.php');

    if (result.ok) {
        currentUser = result.data; // dane osoby albo null
        if (currentUser !== null) {
            showAccount(currentUser);
        }
    } else {
        document.getElementById('account-error').hidden = false;
    }

    // każda strona ze skryptem ma funkcję startPage – wywołujemy ją, gdy już wiemy, kto jest zalogowany
    if (typeof startPage === 'function') {
        startPage(currentUser);
    }
}

// Na stronie głównej pokazujemy wyszukiwarkę w nagłówku dopiero po przewinięciu poniżej dużej wyszukiwarki
const headerSearch = document.getElementById('header-search');
const heroSearch = document.querySelector('.hero .search-bar');
if (headerSearch && heroSearch) {
    window.addEventListener('scroll', function () {
        const belowHero = heroSearch.getBoundingClientRect().bottom < 64;
        headerSearch.classList.toggle('visible', belowHero);
    });
}

loadUser();
