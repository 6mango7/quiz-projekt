// Profil: profile.php?user=kasia_q (czyjś) albo profile.php (mój).
// Backend zwraca { user, stats, quizzes, ratings, own } – own = true na własnym profilu.

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    loadProfile();
}

async function loadProfile() {
    const status = document.getElementById('profile-status');
    status.innerHTML = '';
    status.appendChild(makePageSkeleton());

    // bez ?user= w adresie backend zwraca profil zalogowanej osoby
    const login = getParam('user');
    let address = 'profile.php';
    if (login !== '') {
        address = 'profile.php?user=' + encodeURIComponent(login);
    }

    const result = await api(address);
    status.innerHTML = '';

    if (result.status === 401) {
        showLoginRequired('Zaloguj się, żeby zobaczyć swój profil.');
        return;
    }

    if (result.status === 404) {
        showPageMessage('404', 'Nie ma takiego użytkownika.', '/quizzes.php', 'Wróć do quizów');
        return;
    }

    if (!result.ok) {
        status.appendChild(makeRetry(result.data.errors.join(' '), loadProfile));
        return;
    }

    drawProfile(result.data);
    document.getElementById('profile-content').hidden = false;
}

// Wpisuje wszystkie dane profilu na stronę
function drawProfile(data) {
    const user = data.user;
    const stats = data.stats;

    document.title = user.login + ' – profil – Quizownia';
    applyAvatar(document.getElementById('avatar'), user.login);
    const banner = document.getElementById('profile-banner');
    banner.className = 'profile-banner ' + avatarColorClass(user.login).replace('avatar-', 'banner-');
    document.getElementById('profile-login').textContent = user.login;
    document.getElementById('member-since').textContent = 'Na Quizowni od ' + formatDate(user.registeredAt);

    if (user.description !== null) {
        const description = document.getElementById('profile-description');
        description.textContent = user.description;
        description.hidden = false;
    }

    document.getElementById('own-buttons').hidden = !data.own;

    document.getElementById('quiz-count').textContent = stats.quizzes;
    document.getElementById('play-count').textContent = formatNumber(stats.plays);
    document.getElementById('ratings-given').textContent = stats.ratingsGiven;
    if (stats.averageReceived !== null) {
        document.getElementById('average').textContent = '★ ' + stats.averageReceived.toFixed(2).replace('.', ',');
    }

    // quizy – na własnym profilu z przyciskami "Edytuj quiz"
    let emptyText = 'Ta osoba nie ma jeszcze quizów.';
    if (data.own) {
        emptyText = 'Nie masz jeszcze żadnych quizów. Stwórz pierwszy!';
    }
    drawQuizGrid(document.getElementById('profile-quizzes'), data.quizzes, data.own, emptyText);

    // ostatnie oceny
    const list = document.getElementById('last-ratings');
    list.innerHTML = '';

    if (data.ratings.length === 0) {
        list.appendChild(makeElement('li', 'empty', 'Brak ocen.'));
        return;
    }

    for (let i = 0; i < data.ratings.length; i++) {
        list.appendChild(makeRatingItem(data.ratings[i]));
    }
}

// Jedna ocena na liście: link do quizu, gwiazdki, data i komentarz
function makeRatingItem(rating) {
    const item = makeElement('li', 'card');
    item.appendChild(makeRatingTop('/quiz.php?id=' + rating.quiz.id, rating.quiz.title, rating.rating, rating.createdAt));

    if (rating.comment !== null) {
        item.appendChild(makeElement('p', 'comment-text', rating.comment));
    }

    return item;
}
