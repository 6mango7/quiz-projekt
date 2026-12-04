// Strona quizu (quiz.php?id=5): opis, statystyki, wybór rozmiaru turnieju, ranking, oceny.
// Dane: quiz.php i ratings.php, zapis oceny: rate-quiz.php, usunięcie: delete-rating.php.

const quizId = getParam('id');

let options = [];       // ranking opcji (od najlepszej) – z quiz.php
let selectedSize = 0;   // wybrany rozmiar turnieju
let showAllRanking = false;
let myRating = 0;       // gwiazdki wybrane w formularzu oceny (0 = nic)

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    loadQuiz();
}

// ============================================================
//  QUIZ
// ============================================================

// Wczytuje quiz. Dane z quiz.php?id=5 wyglądają np. tak:
// {
//   quiz:    { id: 5, title: "...", description: "..." albo null, category: { id: 1, name: "jedzenie" },
//              author: "demo", createdAt: "2026-11-03 12:00:00", mine: false },
//   stats:   { plays: 3240, average: 4.3 },
//   sizes:   [4, 8, 16],                  // możliwe rozmiary turnieju
//   options: [{ id, name, image, wins, duels, titles, winRate }, ...]   // ranking, od najlepszej
// }
async function loadQuiz() {
    const status = document.getElementById('quiz-status');
    status.innerHTML = '';
    status.appendChild(makePageSkeleton());

    const result = await api('quiz.php?id=' + encodeURIComponent(quizId));
    status.innerHTML = '';

    if (result.status === 404) {
        showPageMessage('404', 'Nie ma takiego quizu. Może został usunięty?', '/quizzes.php', 'Wróć do quizów');
        return;
    }

    if (!result.ok) {
        status.appendChild(makeRetry(result.data.errors.join(' '), loadQuiz));
        return;
    }

    options = result.data.options;
    drawQuiz(result.data.quiz);
    drawAverage(result.data.stats.average, null);
    document.getElementById('play-count').textContent = ' · ' + formatNumber(result.data.stats.plays) + ' '
        + plural(result.data.stats.plays, 'gra', 'gry', 'gier');
    drawPlayPanel(result.data.sizes);
    drawRanking();
    document.getElementById('quiz-content').hidden = false;

    loadRatings();
}

// Wpisuje kategorię, tytuł, opis i autora; autor quizu widzi też przycisk "Edytuj quiz".
function drawQuiz(quiz) {
    document.title = quiz.title + ' – Quizownia';

    const category = document.getElementById('quiz-category');
    category.textContent = quiz.category.name;
    category.href = '/quizzes.php?category=' + quiz.category.id;

    document.getElementById('quiz-title').textContent = quiz.title;

    if (quiz.description !== null) {
        const description = document.getElementById('quiz-description');
        description.textContent = quiz.description;
        description.hidden = false;
    }

    // autor: kółko z literą, login (link do profilu) i data dodania
    applyAvatar(document.getElementById('author-avatar'), quiz.author);
    const author = document.getElementById('author-link');
    author.textContent = quiz.author;
    author.href = '/profile.php?user=' + encodeURIComponent(quiz.author);
    document.getElementById('author-date').textContent = 'Autor · dodano ' + formatDate(quiz.createdAt);

    if (quiz.mine) {
        const edit = document.getElementById('edit-link');
        edit.href = '/editor.php?id=' + quiz.id;
        edit.hidden = false;
    }
}

// Średnia ocen pod tytułem, np. "4,3 (12 ocen)" – zmienia się też po dodaniu oceny.
// count – liczba ocen albo null, gdy oceny nie są jeszcze wczytane
function drawAverage(average, count) {
    document.getElementById('average').textContent = ' ' + formatDecimal(average);

    if (count !== null) {
        document.getElementById('rating-count').textContent = ' (' + count + ' ' + plural(count, 'ocena', 'oceny', 'ocen') + ')';
    }
}

// "Kopiuj link" – kopiuje adres strony do schowka
document.getElementById('copy-link').onclick = async function () {
    const button = document.getElementById('copy-link');
    try {
        await navigator.clipboard.writeText(location.href);
        button.innerHTML = '';
        button.appendChild(makeIcon('check'));
        button.classList.add('copied');
        button.setAttribute('aria-label', 'Skopiowano link');
        showToast('Skopiowano link do quizu!');
        setTimeout(function () {
            button.innerHTML = '';
            button.appendChild(makeIcon('link'));
            button.classList.remove('copied');
            button.setAttribute('aria-label', 'Kopiuj link');
        }, 2000);
    } catch (error) {
        // przeglądarka nie pozwoliła skopiować – nic nie robimy
    }
};

// ============================================================
//  ROZMIAR TURNIEJU, DUŻA KARTA I PRZYCISK "GRAJ"
// ============================================================

// Rysuje dużą kartę z dwiema pierwszymi opcjami, kafelki z rozmiarami turnieju
// i napis "Najczęściej wygrywa...". sizes to tablica od najmniejszego, np. [4, 8, 16, 32]
function drawPlayPanel(sizes) {
    const preview = document.getElementById('preview');
    preview.innerHTML = '';
    if (options.length > 1) {
        preview.appendChild(makePreviewOption(options[0]));
        preview.appendChild(makeVersus());
        preview.appendChild(makePreviewOption(options[1]));
    }

    // najczęściej wygrywająca opcja jest pierwsza w rankingu
    const champion = document.getElementById('quiz-champion');
    if (options.length > 0 && options[0].titles > 0) {
        champion.appendChild(document.createTextNode('Najczęściej wygrywa '));
        champion.appendChild(makeElement('b', '', options[0].name));
        champion.appendChild(document.createTextNode(' – ' + formatNumber(options[0].titles) + ' '
            + plural(options[0].titles, 'raz', 'razy', 'razy') + '.'));
    }

    if (sizes.length === 0) {
        champion.textContent = 'Ten quiz ma za mało opcji, żeby zagrać (potrzeba co najmniej 4).';
        document.getElementById('preview-footer').textContent = options.length + ' '
            + plural(options.length, 'opcja', 'opcje', 'opcji') + ' · za mało, żeby zagrać';
        return;
    }

    // domyślny rozmiar: największy, który nie przekracza 16
    selectedSize = sizes[0];
    for (let i = 0; i < sizes.length; i++) {
        if (sizes[i] <= 16) {
            selectedSize = sizes[i];
        }
    }

    // kafelki z rozmiarami – wypełniają całą szerokość
    const box = document.getElementById('sizes');
    for (let i = 0; i < sizes.length; i++) {
        const button = makeElement('button', 'size-button', sizes[i]);
        button.type = 'button';
        button.setAttribute('role', 'radio');
        button.dataset.size = sizes[i];
        button.onclick = function () {
            chooseSize(sizes[i]);
        };
        box.appendChild(button);
    }

    chooseSize(selectedSize);
    document.getElementById('play-panel').hidden = false;
    document.getElementById('play-button').hidden = false;
}

// Zaznacza wybrany rozmiar i wpisuje na pasek karty np. "16 opcji · 15 wyborów · 4 rundy"
function chooseSize(size) {
    selectedSize = size;

    const buttons = document.querySelectorAll('.size-button');
    for (let i = 0; i < buttons.length; i++) {
        if (Number(buttons[i].dataset.size) === size) {
            buttons[i].className = 'size-button selected';
            buttons[i].setAttribute('aria-checked', 'true');
        } else {
            buttons[i].className = 'size-button';
            buttons[i].setAttribute('aria-checked', 'false');
        }
    }

    const choices = size - 1;
    const rounds = Math.log2(size);
    document.getElementById('preview-footer').textContent = options.length + ' '
        + plural(options.length, 'opcja', 'opcje', 'opcji')
        + ' · ' + choices + ' ' + plural(choices, 'wybór', 'wybory', 'wyborów')
        + ' · ' + rounds + ' ' + plural(rounds, 'runda', 'rundy', 'rund');
}

// "Graj" – przejście do gry z wybranym rozmiarem
document.getElementById('play-button').onclick = function () {
    location.href = '/play.php?id=' + quizId + '&size=' + selectedSize;
};

// ============================================================
//  RANKING
// ============================================================

// Rysuje wiersze rankingu: 10 najlepszych albo wszystkie.
// Jedna opcja wygląda np. tak:
// { id: 5, name: "pizza", image: "img/emoji/1f355.svg", wins: 120, duels: 150, winRate: 80, titles: 812 }
// winRate – procent wygranych pojedynków albo null, gdy opcja jeszcze nie grała
function drawRanking() {
    const rows = document.getElementById('ranking-rows');
    rows.innerHTML = '';

    let count = options.length;
    if (!showAllRanking && count > 10) {
        count = 10;
    }

    for (let i = 0; i < count; i++) {
        rows.appendChild(makeRankingRow(options[i], i + 1));
    }

    // przycisk "pokaż wszystkie" – tylko gdy opcji jest więcej niż 10
    const more = document.getElementById('ranking-more');
    more.hidden = options.length <= 10;

    if (showAllRanking) {
        document.getElementById('ranking-button').textContent = 'Pokaż tylko 10 najlepszych';
    } else {
        document.getElementById('ranking-button').textContent = 'Pokaż wszystkie (' + options.length + ')';
    }
}

document.getElementById('ranking-button').onclick = function () {
    showAllRanking = !showAllRanking;
    drawRanking();
};

// Mini-karta jednej opcji w dużej karcie podglądu (obrazek + nazwa)
function makePreviewOption(option) {
    const box = makeElement('div', 'preview-option');
    box.appendChild(makeOptionImage(option, 'large'));
    box.appendChild(makeElement('span', 'preview-option-name', option.name));
    return box;
}

// Jeden wiersz rankingu: miejsce (podium 1–3), obrazek, nazwa, pasek win-rate i statystyki
function makeRankingRow(option, place) {
    const row = makeElement('li', 'ranking-row');

    // miejsca 1–3 mają kolory podium (złoto, srebro, brąz)
    let placeClass = 'place';
    if (place === 1) {
        placeClass = 'place gold';
    } else if (place === 2) {
        placeClass = 'place silver';
    } else if (place === 3) {
        placeClass = 'place bronze';
    }
    row.appendChild(makeElement('span', placeClass, place));
    row.appendChild(makeOptionImage(option, 'small'));

    const info = makeElement('div', 'ranking-info');
    info.appendChild(makeElement('span', 'ranking-name', option.name));
    const barWrap = makeElement('div', 'ranking-bar');
    barWrap.appendChild(makeBar(option.winRate !== null ? option.winRate : 0));
    info.appendChild(barWrap);
    row.appendChild(info);

    // gdy opcja jeszcze nie grała, zamiast procentu jest "–"
    let percent = '–';
    const stats = makeElement('span', 'ranking-stats');
    stats.title = 'opcja jeszcze nie grała';
    if (option.winRate !== null) {
        percent = option.winRate + '%';
        stats.title = 'wygrane pojedynki: ' + option.wins + ' z ' + option.duels;
    }
    stats.appendChild(makeElement('b', '', percent));
    stats.appendChild(makeElement('span', 'muted', ' · ' + formatNumber(option.titles) + '× mistrz'));
    row.appendChild(stats);

    return row;
}

// Pasek wypełniony w podanym procencie (0–100)
function makeBar(percent) {
    const bar = makeElement('span', 'bar');
    const fill = makeElement('span', 'bar-fill');
    fill.style.width = percent + '%';
    bar.appendChild(fill);
    return bar;
}

// ============================================================
//  OCENY I KOMENTARZE
// ============================================================

// Wczytuje oceny. Dane z ratings.php?quiz_id=5 wyglądają np. tak:
// {
//   ratings: { average: 4.3, count: 12, distribution: { 1: 0, 2: 1, 3: 2, 4: 4, 5: 5 },
//              list: [{ login: "ania", rating: 5, comment: "Super!", createdAt: "2026-11-20 14:03:00" }] },
//   state: "guest" (niezalogowany), "own" (autor quizu) albo "user" (może oceniać),
//   myRating: { rating: 4, comment: "Fajny!" } albo null
// }
async function loadRatings() {
    const result = await api('ratings.php?quiz_id=' + encodeURIComponent(quizId));
    const error = document.getElementById('ratings-error');

    if (!result.ok) {
        error.textContent = result.data.errors.join(' ');
        error.hidden = false;
        return false;
    }

    error.hidden = true;
    drawRatings(result.data.ratings);
    drawRatingForm(result.data.state, result.data.myRating);
    drawAverage(result.data.ratings.average, result.data.ratings.count);
    return true;
}

// Rysuje średnią, paski 5–1 gwiazdek i listę komentarzy
function drawRatings(ratings) {
    document.getElementById('big-average').textContent = formatDecimal(ratings.average);
    document.getElementById('average-stars').textContent = stars(Math.round(ratings.average || 0));
    document.getElementById('rating-total').textContent = ratings.count + ' ' + plural(ratings.count, 'ocena', 'oceny', 'ocen');

    // najdłuższy pasek ma ta liczba gwiazdek, którą wybrano najwięcej razy
    let most = 1;
    for (let i = 1; i <= 5; i++) {
        if (ratings.distribution[i] > most) {
            most = ratings.distribution[i];
        }
    }

    const distribution = document.getElementById('distribution');
    distribution.innerHTML = '';
    for (let i = 5; i >= 1; i--) {
        const row = document.createElement('li');
        row.appendChild(makeElement('span', '', i + ' ★'));
        row.appendChild(makeBar(Math.round(ratings.distribution[i] / most * 100)));
        row.appendChild(makeElement('span', 'muted', ratings.distribution[i]));
        distribution.appendChild(row);
    }

    const comments = document.getElementById('comments');
    comments.innerHTML = '';

    if (ratings.list.length === 0) {
        comments.appendChild(makeElement('li', 'empty', 'Nikt jeszcze nie ocenił tego quizu. Bądź pierwszy!'));
        return;
    }

    for (let i = 0; i < ratings.list.length; i++) {
        comments.appendChild(makeComment(ratings.list[i]));
    }
}

// Jeden komentarz: kółko z literą, login, gwiazdki, data i treść
function makeComment(rating) {
    const item = makeElement('li', 'comment');
    item.appendChild(makeAvatar(rating.login, 'small'));

    const content = document.createElement('div');
    const top = makeElement('div', 'comment-top');
    top.appendChild(makeLink('/profile.php?user=' + encodeURIComponent(rating.login), rating.login, 'bold'));
    const starsText = makeElement('span', 'stars-text', stars(rating.rating));
    starsText.setAttribute('aria-label', 'ocena ' + rating.rating + ' na 5');
    top.appendChild(starsText);
    top.appendChild(makeElement('span', 'muted', formatDate(rating.createdAt)));
    content.appendChild(top);

    if (rating.comment !== null && rating.comment !== '') {
        content.appendChild(makeElement('p', 'comment-text', rating.comment));
    }

    item.appendChild(content);
    return item;
}

// Pokazuje formularz oceny albo napis:
// 'own' – "To Twój quiz", 'guest' – link do logowania, 'user' – formularz
function drawRatingForm(state, mine) {
    const info = document.getElementById('rating-info');
    const form = document.getElementById('rating-form');
    info.innerHTML = '';

    if (state === 'own') {
        info.textContent = 'To Twój quiz – oceny zostawiają inni gracze.';
        info.hidden = false;
        form.hidden = true;
        return;
    }

    if (state === 'guest') {
        info.appendChild(makeLink('/login.php?next=' + encodeURIComponent('/quiz.php?id=' + quizId), 'Zaloguj się'));
        info.appendChild(document.createTextNode(', żeby ocenić ten quiz i dodać komentarz.'));
        info.hidden = false;
        form.hidden = true;
        return;
    }

    // state === 'user' – formularz; jeśli ta osoba już oceniała, wpisujemy jej ocenę
    info.hidden = true;
    form.hidden = false;

    if (mine !== null) {
        myRating = mine.rating;
        document.getElementById('rating-comment').value = mine.comment || '';
        document.getElementById('rating-heading').textContent = 'Twoja ocena';
        document.getElementById('send-rating').textContent = 'Zapisz zmiany';
        document.getElementById('delete-rating').hidden = false;
    } else {
        myRating = 0;
        document.getElementById('rating-comment').value = '';
        document.getElementById('rating-heading').textContent = 'Oceń ten quiz';
        document.getElementById('send-rating').textContent = 'Dodaj ocenę';
        document.getElementById('delete-rating').hidden = true;
    }

    drawStarPicker(myRating);
}

// Rysuje pięć gwiazdek do klikania; gwiazdki do wybranej oceny są żółte
function drawStarPicker(value) {
    const picker = document.getElementById('star-picker');
    picker.innerHTML = '';

    for (let i = 1; i <= 5; i++) {
        const star = makeElement('button', 'star', '★');
        if (i <= value) {
            star.className = 'star on'; // żółta gwiazdka
        }
        star.type = 'button';
        star.setAttribute('role', 'radio');
        star.setAttribute('aria-checked', String(value === i));
        star.setAttribute('aria-label', i + ' na 5');

        // kliknięcie wybiera ocenę
        star.onclick = function () {
            myRating = i;
            drawStarPicker(myRating);
        };
        // najechanie myszką podświetla gwiazdki do tej, nad którą jest myszka
        star.onmouseenter = function () {
            highlightStars(i);
        };

        picker.appendChild(star);
    }

    picker.onmouseleave = function () {
        highlightStars(myRating);
    };
}

// Podświetla pierwsze "count" gwiazdek (bez zmiany wybranej oceny)
function highlightStars(count) {
    const starButtons = document.querySelectorAll('#star-picker .star');
    for (let i = 0; i < starButtons.length; i++) {
        if (i < count) {
            starButtons[i].className = 'star on';
        } else {
            starButtons[i].className = 'star';
        }
    }
}

// Wysłanie oceny (dodanie albo zmiana)
document.getElementById('rating-form').onsubmit = function (event) {
    event.preventDefault(); // bez tego przeglądarka przeładowałaby stronę
    updateRating('rate-quiz.php', {
        quiz_id: Number(quizId),
        rating: myRating,
        comment: document.getElementById('rating-comment').value,
    }, 'Ocena została zapisana. Dzięki!');
};

// Usunięcie mojej oceny
document.getElementById('delete-rating').onclick = function () {
    updateRating('delete-rating.php', { quiz_id: Number(quizId) }, 'Ocena została usunięta.');
};

// Wysyła ocenę albo jej usunięcie, potem wczytuje oceny od nowa
async function updateRating(endpoint, data, successText) {
    const errors = document.getElementById('rating-errors');
    const message = document.getElementById('rating-message');
    const buttons = document.querySelectorAll('#rating-form button');

    for (let i = 0; i < buttons.length; i++) {
        buttons[i].disabled = true;
    }
    showErrors(errors, []);
    message.hidden = true;

    const result = await api(endpoint, data);

    if (result.ok) {
        await loadRatings();
        message.textContent = successText;
        message.hidden = false;
        showToast(successText);
    } else {
        showErrors(errors, result.data.errors);
    }

    for (let i = 0; i < buttons.length; i++) {
        buttons[i].disabled = false;
    }
}
