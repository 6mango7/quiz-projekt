// Funkcje wspólne dla wielu stron: formatowanie tekstu, rysowanie kart quizów,
// komunikaty o błędach, okienko (modal) i strona "nie ma takiej strony".
// Plik jest dołączony na każdej stronie (includes/footer.php) przed skryptem strony.

// ============================================================
//  TEKSTY I LICZBY
// ============================================================

// Zwraca słowo w dobrej formie, np.
// plural(1, 'quiz', 'quizy', 'quizów') -> 'quiz'
// plural(3, ...) -> 'quizy', plural(5, ...) -> 'quizów', plural(22, ...) -> 'quizy'
function plural(number, one, few, many) {
    if (number === 1) {
        return one;
    }

    const lastDigit = number % 10;
    const lastTwoDigits = number % 100;

    if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
        return few;
    }

    return many;
}

// Zamienia liczbę na tekst z jednym miejscem po przecinku, np. 4.25 -> "4,3".
// Gdy liczby nie ma (null), zwraca "–".
function formatDecimal(number) {
    if (number === null || number === undefined) {
        return '–';
    }

    return number.toFixed(1).replace('.', ',');
}

// Zamienia datę z bazy na polski zapis, np. "2026-11-20 14:03:00" -> "20.11.2026".
function formatDate(text) {
    const day = text.substring(8, 10);
    const month = text.substring(5, 7);
    const year = text.substring(0, 4);

    return day + '.' + month + '.' + year;
}

// Duże liczby z odstępem co trzy cyfry, np. 12450 -> "12 450".
function formatNumber(number) {
    return number.toLocaleString('pl-PL');
}

// Zwraca ocenę jako gwiazdki, np. 4 -> "★★★★☆".
function stars(rating) {
    let text = '';

    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            text = text + '★';
        } else {
            text = text + '☆';
        }
    }

    return text;
}

// Nazwa rundy turnieju na podstawie liczby opcji w rundzie:
// 2 -> "finał", 4 -> "półfinał", 8 -> "ćwierćfinał", 16 -> "1/8 finału" itd.
function roundName(count) {
    if (count === 2) {
        return 'finał';
    }
    if (count === 4) {
        return 'półfinał';
    }
    if (count === 8) {
        return 'ćwierćfinał';
    }

    return '1/' + count / 2 + ' finału';
}

// Zamienia adres obrazka z bazy na adres, który działa na każdej stronie.
// W bazie adresy są zapisane bez ukośnika na początku, np. "img/emoji/1f355.svg"
// albo "api/uploads/abc.jpg", więc dopisujemy "/" z przodu.
// Podgląd zdjęcia z dysku w edytorze ma adres "blob:..." – ten zostawiamy bez zmian.
function imageUrl(path) {
    if (path.startsWith('blob:') || path.startsWith('/')) {
        return path;
    }

    return '/' + path;
}

// Czyta parametr z adresu strony, np. dla "quiz.php?id=5" getParam('id') zwraca "5".
// Gdy parametru nie ma, zwraca pusty napis.
function getParam(name) {
    const params = new URLSearchParams(location.search);
    const value = params.get(name);

    if (value === null) {
        return '';
    }

    return value;
}

// ============================================================
//  TWORZENIE ELEMENTÓW
// ============================================================

// Tworzy element HTML z klasą i tekstem, np. makeElement('span', 'chip', 'jedzenie')
// daje <span class="chip">jedzenie</span>. className i text są opcjonalne.
// Tekst wstawiamy przez textContent – dzięki temu tekst wpisany przez użytkownika
// nigdy nie zostanie potraktowany jak kod HTML.
function makeElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className !== undefined && className !== '') {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

// Tworzy link: makeLink('/quiz.php?id=1', 'Pizza', 'bold')
function makeLink(href, text, className) {
    const link = makeElement('a', className, text);
    link.href = href;
    return link;
}

// ============================================================
//  IKONY SVG I KOLORY AWATARÓW
// ============================================================

const SVG_ICONS = {
    'menu':       '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    'x':          '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'moon':       '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    'sun':        '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.05" y2="7.05"/><line x1="16.95" y1="16.95" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.05" y2="16.95"/><line x1="16.95" y1="7.05" x2="19.07" y2="4.93"/>',
    'edit':       '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
    'link':       '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    'check':      '<polyline points="20 6 9 17 4 12"/>',
    'lock':       '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'arrow-up':   '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    'arrow-down': '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
    'eye':        '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off':    '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>',
    'grip':       '<circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
    'info':       '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
};

// Tworzy ikonę SVG ze słownika SVG_ICONS
function makeIcon(name, extraClass) {
    let classes = 'icon';
    if (extraClass) {
        classes = 'icon ' + extraClass;
    }

    const box = document.createElement('span');
    box.innerHTML = '<svg class="' + classes + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + (SVG_ICONS[name] || '')
        + '</svg>';
    return box.firstElementChild;
}

// Stały kolor awatara wyliczony na podstawie loginu (sumujemy kody liter i bierzemy resztę z dzielenia przez 8)
function avatarColorClass(login) {
    let sum = 0;
    for (let i = 0; i < login.length; i++) {
        sum = sum + login.charCodeAt(i);
    }
    return 'avatar-c' + (sum % 8);
}

// Ustawia literę i stały kolor na istniejącym elemencie awatara
function applyAvatar(element, login) {
    element.textContent = login.substring(0, 1).toUpperCase();
    for (let i = 0; i < 8; i++) {
        element.classList.remove('avatar-c' + i);
    }
    element.classList.add(avatarColorClass(login));
}

// Kółko z pierwszą literą loginu, size: 'tiny', 'small' albo 'large'
function makeAvatar(login, size) {
    return makeElement('span', 'avatar ' + size + ' ' + avatarColorClass(login), login.substring(0, 1).toUpperCase());
}

// Obrazek opcji quizu: emoji albo zdjęcie, a gdy opcja nie ma obrazka –
// kwadrat z dwiema pierwszymi literami nazwy.
// option wygląda np. tak: { name: "pizza", image: "img/emoji/1f355.svg" } albo { name: "pierogi", image: null }
// size: 'small', 'card-thumb', 'medium', 'large' albo 'huge' (rozmiary w css/cards.css)
function makeOptionImage(option, size) {
    if (option.image !== null && option.image !== '') {
        const img = makeElement('img', 'option-image ' + size);
        img.src = imageUrl(option.image);
        img.alt = '';
        img.loading = 'lazy';
        return img;
    }

    const letters = makeElement('span', 'option-image ' + size + ' letters', option.name.substring(0, 2));
    letters.setAttribute('aria-hidden', 'true');
    return letters;
}

// Napis "czy" między dwoma opcjami
function makeVersus() {
    return makeElement('span', 'versus', 'czy');
}

// Napis "Ładuję..." z kręcącym się kółkiem
function makeLoading(text) {
    const loading = makeElement('p', 'loading');
    loading.setAttribute('role', 'status');
    loading.appendChild(makeElement('span', 'spinner'));
    loading.appendChild(document.createTextNode(text));
    return loading;
}

// Szkielet siatki kart quizów podczas wczytywania
function makeQuizSkeleton(count) {
    const wrapper = makeElement('div', 'skeleton-grid');
    wrapper.setAttribute('role', 'status');
    wrapper.setAttribute('aria-label', 'Ładuję quizy...');

    for (let i = 0; i < count; i++) {
        const card = makeElement('div', 'skeleton-card');
        card.appendChild(makeElement('div', 'skeleton skeleton-banner'));
        const body = makeElement('div', 'skeleton-card-body');
        body.appendChild(makeElement('div', 'skeleton skeleton-chip'));
        body.appendChild(makeElement('div', 'skeleton skeleton-title'));
        body.appendChild(makeElement('div', 'skeleton skeleton-meta'));
        card.appendChild(body);
        wrapper.appendChild(card);
    }

    return wrapper;
}

// Szkielet podstrony (quiz / profil) podczas wczytywania
function makePageSkeleton() {
    const wrapper = makeElement('div', 'skeleton-page');
    wrapper.setAttribute('role', 'status');
    wrapper.setAttribute('aria-label', 'Ładuję stronę...');
    wrapper.appendChild(makeElement('div', 'skeleton skeleton-chip'));
    wrapper.appendChild(makeElement('div', 'skeleton skeleton-heading'));
    wrapper.appendChild(makeElement('div', 'skeleton skeleton-hero-box'));
    wrapper.appendChild(makeElement('div', 'skeleton skeleton-row'));
    wrapper.appendChild(makeElement('div', 'skeleton skeleton-row'));
    return wrapper;
}

// ============================================================
//  KARTY QUIZÓW
// ============================================================

// Tworzy kartę jednego quizu. Cała karta jest linkiem do strony quizu. Układ:
// - okładka u góry: dwie większe miniatury opcji z pigułką "czy",
// - środek: kategoria, tytuł i statystyki (liczba opcji, średnia ocen, liczba gier),
// - dół: autor i przycisk "Podgląd".
function makeQuizCard(quiz) {
    const card = makeLink('/quiz.php?id=' + quiz.id, undefined, 'quiz-card');

    // --- górny pasek z okładką (dwie pierwsze opcje) ---
    if (quiz.cover.length > 1) {
        const banner = makeElement('div', 'quiz-card-banner');
        banner.setAttribute('aria-hidden', 'true');
        banner.appendChild(makeOptionImage(quiz.cover[0], 'card-thumb'));
        banner.appendChild(makeVersus());
        banner.appendChild(makeOptionImage(quiz.cover[1], 'card-thumb'));
        card.appendChild(banner);
    }

    // --- treść karty ---
    const body = makeElement('div', 'quiz-card-body');

    const info = makeElement('div', 'quiz-card-info');
    info.appendChild(makeElement('span', 'chip', quiz.category.name));
    info.appendChild(makeElement('h3', 'quiz-card-title', quiz.title));

    const statsLine = makeElement('div', 'quiz-card-stats');
    statsLine.appendChild(makeElement('span', 'chip', quiz.optionCount + ' ' + plural(quiz.optionCount, 'opcja', 'opcje', 'opcji')));
    const rating = makeElement('span', 'rating');
    rating.appendChild(makeElement('span', 'star-icon', '★'));
    rating.appendChild(document.createTextNode(' ' + formatDecimal(quiz.average)));
    statsLine.appendChild(rating);
    statsLine.appendChild(makeElement('span', '', formatNumber(quiz.plays) + ' ' + plural(quiz.plays, 'gra', 'gry', 'gier')));
    info.appendChild(statsLine);
    body.appendChild(info);

    // --- dół karty: autor i "Podgląd" ---
    const bottom = makeElement('div', 'quiz-card-bottom');
    const author = makeElement('span', 'quiz-card-author');
    author.appendChild(makeAvatar(quiz.author, 'tiny'));
    author.appendChild(makeElement('span', 'quiz-card-author-name', quiz.author));
    bottom.appendChild(author);
    // wygląda jak przycisk, ale to część linku (cała karta prowadzi do quizu)
    bottom.appendChild(makeElement('span', 'button gray', 'Podgląd'));

    body.appendChild(bottom);
    card.appendChild(body);
    return card;
}

// Górny wiersz oceny: link (do profilu autora oceny albo do quizu), gwiazdki i data.
// Używany w komentarzach na stronie quizu i w ostatnich ocenach na profilu.
function makeRatingTop(href, linkText, rating, createdAt) {
    const top = makeElement('div', 'comment-top');
    top.appendChild(makeLink(href, linkText, 'bold'));
    const starsText = makeElement('span', 'stars-text', stars(rating));
    starsText.setAttribute('aria-label', 'ocena ' + rating + ' na 5');
    top.appendChild(starsText);
    top.appendChild(makeElement('span', 'muted', formatDate(createdAt)));
    return top;
}

// Dopisuje karty quizów na koniec listy <ul class="quiz-grid">.
// editable – true na własnym profilu: pod każdą kartą jest przycisk "Edytuj quiz".
function addQuizCards(list, quizzes, editable) {
    for (let i = 0; i < quizzes.length; i++) {
        const item = makeElement('li', 'quiz-grid-item');
        item.appendChild(makeQuizCard(quizzes[i]));

        if (editable) {
            const edit = makeLink('/editor.php?id=' + quizzes[i].id, '', 'button ghost small');
            edit.appendChild(makeIcon('edit', 'small'));
            edit.appendChild(document.createTextNode('Edytuj quiz'));
            edit.setAttribute('aria-label', 'Edytuj quiz ' + quizzes[i].title);
            item.appendChild(edit);
        }

        list.appendChild(item);
    }
}

// Rysuje w kontenerze siatkę kart quizów albo napis, gdy lista jest pusta.
// emptyText – napis przy pustej liście; linkText i linkHref (opcjonalne) – link dopisany po napisie
function drawQuizGrid(container, quizzes, editable, emptyText, linkText, linkHref) {
    container.innerHTML = '';

    if (quizzes.length === 0) {
        const empty = makeElement('p', 'empty', emptyText);
        if (linkText !== undefined) {
            empty.appendChild(document.createTextNode(' '));
            empty.appendChild(makeLink(linkHref, linkText));
        }
        container.appendChild(empty);
        return;
    }

    const list = makeElement('ul', 'quiz-grid');
    addQuizCards(list, quizzes, editable);
    container.appendChild(list);
}

// ============================================================
//  BŁĘDY I KOMUNIKATY
// ============================================================

// Pokazuje listę błędów w czerwonym polu (box to element z klasą "error-box").
// errors to tablica napisów, np. ["Podaj tytuł", "Wybierz kategorię"].
// Pusta tablica chowa pole.
function showErrors(box, errors) {
    box.innerHTML = '';

    if (errors.length === 0) {
        box.hidden = true;
        return;
    }

    const list = document.createElement('ul');
    for (let i = 0; i < errors.length; i++) {
        list.appendChild(makeElement('li', '', errors[i]));
    }
    box.appendChild(list);
    box.hidden = false;
}

// Błąd wczytywania z przyciskiem "Spróbuj ponownie".
// onRetry – funkcja, którą wywołuje przycisk (np. loadQuizzes)
function makeRetry(text, onRetry) {
    const box = makeElement('div', 'retry');
    box.appendChild(makeElement('p', 'error-text', text));

    const button = makeElement('button', 'button secondary', 'Spróbuj ponownie');
    button.type = 'button';
    button.onclick = onRetry;
    box.appendChild(button);

    return box;
}

// Zamienia całą treść strony (<main>) na duży komunikat w stylu strony 404,
// np. gdy w adresie jest quiz albo użytkownik, którego nie ma w bazie.
// code – duży napis, np. "404"; text – wyjaśnienie; linkHref i linkText – przycisk powrotu
function showPageMessage(code, text, linkHref, linkText) {
    document.title = 'Nie ma takiej strony – Quizownia';

    const section = makeElement('section', 'message-page');

    const tiles = makeElement('div', 'message-tiles');
    tiles.setAttribute('aria-hidden', 'true');
    tiles.appendChild(makeElement('span', '', '?'));
    tiles.appendChild(makeVersus());
    tiles.appendChild(makeElement('span', '', '?'));
    section.appendChild(tiles);

    section.appendChild(makeElement('h1', 'big-code', code));
    section.appendChild(makeElement('p', '', text));
    section.appendChild(makeLink(linkHref, linkText, 'button primary'));

    replaceMain(section);
}

// Zamienia treść strony na kartę "Zaloguj się" (strony tylko dla zalogowanych).
function showLoginRequired(text) {
    const section = makeElement('section', 'message-page');

    const tiles = makeElement('div', 'message-tiles');
    tiles.setAttribute('aria-hidden', 'true');
    const lockTile = makeElement('span', '');
    lockTile.appendChild(makeIcon('lock', 'large'));
    tiles.appendChild(lockTile);
    section.appendChild(tiles);

    section.appendChild(makeElement('h1', '', 'Zaloguj się'));
    section.appendChild(makeElement('p', 'muted', text));

    const buttons = makeElement('div', 'form-buttons center');
    buttons.appendChild(makeLink('/login.php', 'Zaloguj się', 'button primary'));
    buttons.appendChild(makeLink('/index.php', 'Wróć na start', 'button ghost'));
    section.appendChild(buttons);

    replaceMain(section);
}

// Usuwa wszystko z <main> (oprócz komunikatu o błędzie konta) i wstawia podany element.
function replaceMain(element) {
    const main = document.getElementById('main');
    const accountError = document.getElementById('account-error');

    main.innerHTML = '';
    main.appendChild(accountError);
    main.appendChild(element);
}

// ============================================================
//  OKIENKO NA ŚRODKU EKRANU (MODAL)
// ============================================================

let openedModal = null; // otwarte okienko albo null

// Otwiera okienko z tytułem i zawartością (content to element HTML).
// Kliknięcie w ciemne tło, przycisk ✕ albo klawisz Escape zamyka okienko.
function openModal(title, content, extraClass) {
    closeModal();

    const background = makeElement('div', 'modal-background');
    const modal = makeElement('div', extraClass ? 'modal ' + extraClass : 'modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', title);

    const top = makeElement('div', 'modal-top');
    top.appendChild(makeElement('h2', '', title));
    const close = makeElement('button', 'icon-button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Zamknij');
    close.appendChild(makeIcon('x'));
    close.onclick = closeModal;
    top.appendChild(close);

    modal.appendChild(top);
    modal.appendChild(content);
    background.appendChild(modal);

    // kliknięcie w samo tło (a nie w okienko) zamyka okienko
    background.onclick = function (event) {
        if (event.target === background) {
            closeModal();
        }
    };

    document.body.appendChild(background);
    openedModal = background;
    close.focus();
}

// Zamyka otwarte okienko (jeśli jakieś jest)
function closeModal() {
    if (openedModal !== null) {
        openedModal.remove();
        openedModal = null;
    }
}

// Escape zamyka okienko
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        closeModal();
    }
});

// Okienko z pytaniem "na pewno?" i dwoma przyciskami.
// onConfirm – funkcja wywoływana po kliknięciu czerwonego przycisku
function confirmModal(title, text, confirmText, onConfirm) {
    const content = document.createElement('div');
    content.appendChild(makeElement('p', '', text));

    const buttons = makeElement('div', 'form-buttons');
    const yes = makeElement('button', 'button danger', confirmText);
    yes.type = 'button';
    yes.onclick = function () {
        closeModal();
        onConfirm();
    };
    const no = makeElement('button', 'button ghost', 'Anuluj');
    no.type = 'button';
    no.onclick = closeModal;

    buttons.appendChild(yes);
    buttons.appendChild(no);
    content.appendChild(buttons);

    openModal(title, content);
}

// ============================================================
//  POWIADOMIENIA TOAST, HASŁA I LOSOWY QUIZ
// ============================================================

// Pływający dymek powiadomienia w prawym dolnym rogu ('success', 'info' albo 'error')
function showToast(message, type) {
    let container = document.getElementById('toast-container');
    if (container === null) {
        container = makeElement('div', 'toast-container');
        container.id = 'toast-container';
        container.setAttribute('aria-live', 'polite');
        document.body.appendChild(container);
    }

    let kind = 'success';
    if (type) {
        kind = type;
    }

    let iconName = 'check';
    if (kind === 'error') {
        iconName = 'x';
    } else if (kind === 'info') {
        iconName = 'info';
    }

    const toast = makeElement('div', 'toast toast-' + kind);
    toast.appendChild(makeIcon(iconName, 'small'));
    toast.appendChild(makeElement('span', '', message));
    container.appendChild(toast);

    // po 3 sekundach dymek znika
    setTimeout(function () {
        toast.classList.add('toast-out');
        setTimeout(function () {
            toast.remove();
        }, 220);
    }, 3000);
}

// Obsługa przycisku oka (pokaż/ukryj hasło) dla wszystkich pól z data-password-target
function initPasswordToggles() {
    const toggles = document.querySelectorAll('[data-password-target]');
    for (let i = 0; i < toggles.length; i++) {
        const button = toggles[i];
        button.onclick = function () {
            const input = document.getElementById(button.dataset.passwordTarget);
            if (!input) {
                return;
            }

            if (input.type === 'password') {
                input.type = 'text';
                button.innerHTML = '';
                button.appendChild(makeIcon('eye-off', 'small'));
                button.setAttribute('aria-label', 'Ukryj znaki');
            } else {
                input.type = 'password';
                button.innerHTML = '';
                button.appendChild(makeIcon('eye', 'small'));
                button.setAttribute('aria-label', 'Pokaż znaki');
            }
        };
    }
}

// Wskaźnik siły hasła (4 paski + krótki opis)
function bindPasswordStrength(inputId, boxId) {
    const input = document.getElementById(inputId);
    const box = document.getElementById(boxId);
    if (!input || !box) {
        return;
    }

    const label = box.querySelector('.strength-label');

    input.addEventListener('input', function () {
        const text = input.value;
        if (text.length === 0) {
            box.hidden = true;
            return;
        }
        box.hidden = false;

        if (text.length < 8) {
            box.className = 'strength level-1';
            label.textContent = 'Za krótkie (minimum 8 znaków)';
            return;
        }

        // liczymy punkty od 1 do 4 za złożoność hasła
        let points = 1;
        const hasLowerAndUpper = /[a-z]/.test(text) && /[A-Z]/.test(text);
        const hasDigit = /[0-9]/.test(text);
        const hasSpecialOrLong = /[^a-zA-Z0-9]/.test(text) || text.length >= 12;

        if (hasLowerAndUpper) points = points + 1;
        if (hasDigit) points = points + 1;
        if (hasSpecialOrLong) points = points + 1;

        box.className = 'strength level-' + points;
        if (points === 1) label.textContent = 'Słabe hasło';
        if (points === 2) label.textContent = 'Średnie hasło';
        if (points === 3) label.textContent = 'Dobre hasło';
        if (points === 4) label.textContent = 'Mocne hasło';
    });
}

// Losuje quiz i przenosi na jego stronę (korzysta z wczytanej listy lub pobiera z API)
async function openRandomQuiz(button, cachedQuizzes) {
    if (button) {
        button.disabled = true;
    }

    let list = [];
    if (cachedQuizzes && cachedQuizzes.length > 0) {
        list = cachedQuizzes;
    } else {
        const result = await api('quizzes.php?sort=popular&limit=30');
        if (result.ok) {
            list = result.data.quizzes;
        }
    }

    if (list.length === 0) {
        showToast('Nie udało się wylosować quizu.', 'error');
        if (button) {
            button.disabled = false;
        }
        return;
    }

    const randomIndex = Math.floor(Math.random() * list.length);
    location.href = '/quiz.php?id=' + list[randomIndex].id;
}

initPasswordToggles();
