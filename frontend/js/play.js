// Gra – turniej "to czy to?" (play.php?id=5&size=16).
//
// Jak działa turniej (np. 8 opcji):
// ćwierćfinał: opcje grają parami 0-1, 2-3, 4-5, 6-7 -> 4 zwycięzców,
// półfinał: zwycięzcy grają parami -> 2 zwycięzców, finał -> 1 mistrz.
// Pojedynków jest zawsze o jeden mniej niż opcji (8 opcji -> 7 pojedynków).
//
// Dane: game.php?id=5&size=16 zwraca losowe opcje, np.
// { quiz: { id: 5, title: "..." }, size: 16, options: [{ id: 3, name: "pizza", image: "img/emoji/1f355.svg" }, ...] }
// Po finale wysyłamy wszystkie pojedynki do finish-quiz.php, a backend odsyła wynik mistrza:
// { titles: 813, percent: 25, place: 1 }

const quizId = getParam('id');
const size = getParam('size') || '16';

// stan gry
let quiz = null;       // { id, title }
let round = [];        // opcje w obecnej rundzie, grają parami: 0 z 1, 2 z 3...
let winners = [];      // zwycięzcy obecnej rundy – przejdą do następnej
let pair = 0;          // numer pierwszej opcji z pary, która jest na ekranie
let duels = [];        // rozegrane pojedynki: { winner, loser, round }
let totalDuels = 0;    // ile pojedynków będzie w całym turnieju
let startTime = 0;     // kiedy zaczęła się gra (do liczenia czasu)
let waiting = false;   // true przez chwilę po wyborze (animacja) – wtedy kolejne kliknięcia nic nie robią
let gameOver = false;  // true po finale
let historyStack = []; // historia stanów do cofnięcia ostatniego wyboru (Undo)
let lastRoundSize = 0; // poprzedni rozmiar rundy – do pokazania banera nowej rundy
let championOption = null; // zwycięzca turnieju (do udostępnienia wyniku i drabinki)
let bannerTimer = null;

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    startGame();
}

// Pobiera losowe opcje z backendu i pokazuje pierwszą parę
async function startGame() {
    const status = document.getElementById('game-status');
    status.appendChild(makeLoading('Losuję opcje...'));

    const result = await api('game.php?id=' + encodeURIComponent(quizId) + '&size=' + encodeURIComponent(size));
    status.innerHTML = '';

    // nie ma quizu albo nie ma takiego rozmiaru turnieju
    if (result.status === 404 || result.status === 422) {
        showPageMessage('Ups', result.data.errors.join(' '), '/quizzes.php', 'Wróć do quizów');
        return;
    }

    if (!result.ok) {
        status.appendChild(makeRetry(result.data.errors.join(' '), function () {
            status.innerHTML = '';
            startGame();
        }));
        return;
    }

    quiz = result.data.quiz;
    round = result.data.options;
    totalDuels = round.length - 1;
    startTime = Date.now();

    document.title = quiz.title + ' – gra – Quizownia';
    const title = document.getElementById('game-title');
    title.textContent = '← ' + quiz.title;
    title.href = '/quiz.php?id=' + quiz.id;

    showPair();
    document.getElementById('game').hidden = false;
}

// Pokazuje obecną parę: nazwę rundy, numer pojedynku, licznik, pasek postępu i dwa kafelki
function showPair() {
    const roundBadge = document.getElementById('round-name');
    const question = document.getElementById('game-question');
    const name = roundName(round.length);
    roundBadge.textContent = name;

    if (round.length === 2) {
        roundBadge.className = 'chip final';
        question.textContent = 'Wielki finał! Co wygrywa?';
        document.getElementById('duel-text').textContent = 'ostatni wybór!';
    } else if (round.length === 4) {
        roundBadge.className = 'chip semi';
        question.textContent = 'Półfinał – co przechodzi do finału?';
        document.getElementById('duel-text').textContent = 'pojedynek ' + (pair / 2 + 1) + ' z ' + round.length / 2;
    } else {
        roundBadge.className = 'chip';
        question.textContent = 'Co wybierasz?';
        document.getElementById('duel-text').textContent = 'pojedynek ' + (pair / 2 + 1) + ' z ' + round.length / 2;
    }

    // krótki baner przy przejściu do nowej rundy (np. ćwierćfinał -> półfinał -> finał)
    if (lastRoundSize !== 0 && lastRoundSize !== round.length && pair === 0) {
        showRoundBanner(round.length === 2 ? 'Wielki finał!' : 'Nowa runda: ' + name);
    }
    lastRoundSize = round.length;

    document.getElementById('counter').textContent = (duels.length + 1) + ' / ' + totalDuels;
    document.getElementById('progress').style.width = (duels.length / totalDuels * 100) + '%';
    document.getElementById('undo-button').hidden = historyStack.length === 0;

    drawTile('left', round[pair]);
    drawTile('right', round[pair + 1]);
}

function showRoundBanner(text) {
    const banner = document.getElementById('round-banner');
    if (!banner) {
        return;
    }
    banner.textContent = text;
    banner.hidden = false;
    banner.classList.remove('show');
    // w następnej klatce dodajemy klasę animacji, żeby uruchomiła się od nowa
    requestAnimationFrame(function () {
        banner.classList.add('show');
    });

    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
        banner.hidden = true;
    }, 1800);
}

// Wpisuje obrazek i nazwę opcji do lewego albo prawego kafelka ('left' / 'right')
function drawTile(side, option) {
    const tile = document.getElementById('tile-' + side);
    tile.className = 'tile';
    requestAnimationFrame(function () {
        tile.classList.add('tile-enter');
    });

    const image = document.getElementById(side + '-image');
    image.innerHTML = '';
    image.appendChild(makeOptionImage(option, 'huge'));

    document.getElementById(side + '-name').textContent = option.name;
}

// Gracz wybrał lepszą opcję ('left' albo 'right'):
// zapisujemy pojedynek, wybrany kafelek robi się zielony, drugi blednie,
// a po chwili pokazuje się następna para
function choose(side) {
    if (waiting || gameOver || round.length === 0) {
        return;
    }

    let winner = round[pair];
    let loser = round[pair + 1];
    let otherSide = 'right';
    if (side === 'right') {
        winner = round[pair + 1];
        loser = round[pair];
        otherSide = 'left';
    }

    // zapisujemy stan przed ruchem, żeby gracz mógł cofnąć ostatni wybór
    historyStack.push({
        round: round.slice(),
        winners: winners.slice(),
        pair: pair,
        duelsLength: duels.length,
    });

    duels.push({ winner: winner, loser: loser, round: round.length });
    winners.push(winner);
    pair = pair + 2;

    waiting = true;
    document.getElementById('tile-' + side).className = 'tile chosen';
    document.getElementById('tile-' + otherSide).className = 'tile rejected';

    // po 0,35 sekundy następna para
    setTimeout(nextPair, 350);
}

// Cofnięcie ostatniego wyboru
function undoChoice() {
    if (waiting || gameOver || historyStack.length === 0) {
        return;
    }

    const prev = historyStack.pop();
    round = prev.round;
    winners = prev.winners;
    pair = prev.pair;
    duels.length = prev.duelsLength;
    lastRoundSize = round.length;
    showPair();
    showToast('Cofnięto ostatni wybór.', 'info');
}

// Następna para; po ostatniej parze rundy – następna runda; gdy został jeden zwycięzca – koniec
function nextPair() {
    waiting = false;

    if (pair >= round.length) {
        if (winners.length === 1) {
            finish(winners[0]);
            return;
        }

        // zwycięzcy grają w następnej rundzie
        round = winners;
        winners = [];
        pair = 0;
    }

    showPair();
}

// kliknięcia w kafelki i w okrągłe przyciski ← → pod nimi
document.getElementById('tile-left').onclick = function () {
    choose('left');
};
document.getElementById('tile-right').onclick = function () {
    choose('right');
};
document.getElementById('arrow-left').onclick = function () {
    choose('left');
};
document.getElementById('arrow-right').onclick = function () {
    choose('right');
};
document.getElementById('undo-button').onclick = function () {
    undoChoice();
};

// strzałki na klawiaturze: ← wybiera lewą opcję, → prawą, Ctrl+Z cofa wybór
document.addEventListener('keydown', function (event) {
    if (event.repeat) {
        return; // przytrzymany klawisz nie wybiera kilka razy
    }
    if (event.target.tagName === 'INPUT') {
        return; // w wyszukiwarce w nagłówku strzałki i Ctrl+Z działają normalnie, nie sterują grą
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        undoChoice();
        return;
    }
    if (event.key === 'ArrowLeft') {
        choose('left');
    }
    if (event.key === 'ArrowRight') {
        choose('right');
    }
});

// ============================================================
//  PODSUMOWANIE
// ============================================================

// Koniec turnieju: chowa planszę, pokazuje podsumowanie i zapisuje wynik w bazie
async function finish(champion) {
    gameOver = true;
    championOption = champion;
    document.getElementById('game').hidden = true;
    document.getElementById('summary').hidden = false;
    launchConfetti();

    document.getElementById('champion-image').appendChild(makeOptionImage(champion, 'huge'));
    document.getElementById('champion-name').textContent = champion.name;
    document.getElementById('summary-title').textContent = quiz.title;
    document.getElementById('play-again').href = '/play.php?id=' + quiz.id + '&size=' + size;
    document.getElementById('quiz-link').href = '/quiz.php?id=' + quiz.id;

    // czas gry jako minuty:sekundy, np. 1:05
    const seconds = Math.round((Date.now() - startTime) / 1000);
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    let time = minutes + ':' + rest;
    if (rest < 10) {
        time = minutes + ':0' + rest;
    }

    document.getElementById('time').textContent = time;
    document.getElementById('duel-count').textContent = duels.length;
    document.getElementById('per-choice').textContent = formatDecimal(seconds / duels.length) + ' s';

    // droga do zwycięstwa: opcje, które przegrały z mistrzem
    const path = document.getElementById('path');
    for (let i = 0; i < duels.length; i++) {
        if (duels[i].winner.id === champion.id) {
            const item = document.createElement('li');
            item.appendChild(makeOptionImage(duels[i].loser, 'small'));
            item.appendChild(makeElement('span', 'path-name', duels[i].loser.name));
            item.appendChild(makeElement('span', 'chip', roundName(duels[i].round)));
            path.appendChild(item);
        }
    }

    // backend potrzebuje tylko id zwycięzcy i przegranego z każdego pojedynku
    const duelIds = [];
    for (let i = 0; i < duels.length; i++) {
        duelIds.push({ winner: duels[i].winner.id, loser: duels[i].loser.id });
    }

    const result = await api('finish-quiz.php', { quiz_id: Number(quizId), duels: duelIds });
    showSavedResult(result);
}

// Zdanie z wynikiem zapisanym w bazie, np.
// "Wygrane turnieje: 813 (25% wszystkich gier) · 1. miejsce w rankingu"
function showSavedResult(result) {
    const box = document.getElementById('saved-result');
    box.innerHTML = '';

    if (!result.ok) {
        box.className = 'error-text';
        box.textContent = 'Nie udało się zapisać wyniku: ' + result.data.errors[0];
        return;
    }

    box.className = 'saved-result';
    box.appendChild(document.createTextNode('Wygrane turnieje: '));
    box.appendChild(makeElement('b', '', formatNumber(result.data.titles)));
    box.appendChild(document.createTextNode(' (' + result.data.percent + '% wszystkich gier) · '));
    box.appendChild(makeElement('b', '', result.data.place + '.'));
    box.appendChild(document.createTextNode(' miejsce w rankingu'));
}

// Udostępnienie wyniku – kopiuje gotowy opis z linkiem do quizu
document.getElementById('share-result').onclick = async function () {
    if (!quiz || !championOption) {
        return;
    }
    const quizUrl = location.origin + '/quiz.php?id=' + quiz.id;
    const text = '🏆 Mój zwycięzca w quizie „' + quiz.title + '”: ' + championOption.name + '! Zagraj też: ' + quizUrl;
    try {
        await navigator.clipboard.writeText(text);
        showToast('Skopiowano wynik do schowka!');
    } catch (error) {
        showToast('Nie udało się skopiować wyniku.', 'error');
    }
};

// Drabinka turniejowa w szerokim oknie (modal) – pokazuje wszystkie rundy i mecze
document.getElementById('bracket-button').onclick = function () {
    openBracketModal();
};

function openBracketModal() {
    if (duels.length === 0 || !championOption) {
        return;
    }

    // grupujemy pojedynki po rozmiarze rundy (od największej do finału)
    const roundsMap = {};
    const roundSizes = [];
    for (let i = 0; i < duels.length; i++) {
        const r = duels[i].round;
        if (!roundsMap[r]) {
            roundsMap[r] = [];
            roundSizes.push(r);
        }
        roundsMap[r].push(duels[i]);
    }
    roundSizes.sort(function (a, b) {
        return b - a;
    });

    const board = makeElement('div', 'bracket');
    for (let i = 0; i < roundSizes.length; i++) {
        const rSize = roundSizes[i];
        const col = makeElement('div', 'bracket-round');
        col.appendChild(makeElement('div', 'bracket-round-title', roundName(rSize)));

        const matches = makeElement('div', 'bracket-matches');
        const list = roundsMap[rSize];
        for (let j = 0; j < list.length; j++) {
            const d = list[j];
            const match = makeElement('div', 'bracket-match');

            const winRow = makeElement('div', 'bracket-entry winner');
            winRow.appendChild(makeOptionImage(d.winner, 'small'));
            winRow.appendChild(makeElement('span', 'bracket-name', d.winner.name));

            const loseRow = makeElement('div', 'bracket-entry loser');
            loseRow.appendChild(makeOptionImage(d.loser, 'small'));
            loseRow.appendChild(makeElement('span', 'bracket-name', d.loser.name));

            match.appendChild(winRow);
            match.appendChild(loseRow);
            matches.appendChild(match);
        }
        col.appendChild(matches);
        board.appendChild(col);
    }

    // ostatnia kolumna: Mistrz turnieju
    const champCol = makeElement('div', 'bracket-round bracket-champion-col');
    champCol.appendChild(makeElement('div', 'bracket-round-title', 'Mistrz'));
    const champWrap = makeElement('div', 'bracket-matches');
    const champCard = makeElement('div', 'bracket-champion');
    champCard.appendChild(makeOptionImage(championOption, 'medium'));
    champCard.appendChild(makeElement('span', 'bracket-champion-name', championOption.name));
    champWrap.appendChild(champCard);
    champCol.appendChild(champWrap);
    board.appendChild(champCol);

    openModal('Drabinka turniejowa', board, 'modal-wide');
}

// Prosty efekt konfetti w CSS po wyborze zwycięzcy (pomijany przy wyłączonych animacjach)
function launchConfetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    const box = makeElement('div', 'confetti-box');
    const colors = ['#4255ff', '#ffcd1f', '#12c1cb', '#16865a', '#ff6b6b', '#a855f7'];

    for (let i = 0; i < 36; i++) {
        const piece = makeElement('span', 'confetti-piece');
        piece.style.left = (Math.random() * 100) + '%';
        piece.style.background = colors[i % colors.length];
        piece.style.animationDelay = (Math.random() * 0.6) + 's';
        piece.style.animationDuration = (1.6 + Math.random() * 1.1) + 's';
        box.appendChild(piece);
    }

    document.body.appendChild(box);
    setTimeout(function () {
        box.remove();
    }, 3000);
}
