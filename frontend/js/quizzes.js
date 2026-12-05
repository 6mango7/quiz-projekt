// Lista quizów (quizzes.php): kategorie, licznik, karty i przycisk "Pokaż więcej".
// Filtry są w adresie strony, np. quizzes.php?search=pizza&category=1&sort=new –
// formularz filtrów to zwykły formularz GET, więc jego wysłanie przeładowuje stronę z nowym adresem.
// Dane: categories.php i quizzes.php (po 12 quizów naraz).

// ile quizów pobieramy naraz
const PAGE_SIZE = 12;

// ile quizów jest już na liście – od tego miejsca "Pokaż więcej" pobiera następną porcję
let shownCount = 0;

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    loadCategories();
    loadQuizzes();

    // przycisk "Wyczyść filtry" widać tylko wtedy, gdy jakiś filtr jest ustawiony
    if (getParam('search') !== '' || (getParam('category') !== '' && getParam('category') !== '0')
        || (getParam('sort') !== '' && getParam('sort') !== 'popular')) {
        document.getElementById('clear-filters').hidden = false;
    }
}

// Zmiana sortowania od razu wysyła formularz filtrów
document.getElementById('sort').onchange = function () {
    document.getElementById('filters').submit();
};

// "Pokaż więcej" dopisuje następną porcję quizów
document.getElementById('load-more-button').onclick = function () {
    loadQuizzes();
};

// "Losowy quiz" losuje jeden z dostępnych quizów
const randomListButton = document.getElementById('random-quiz');
if (randomListButton) {
    randomListButton.onclick = function () {
        openRandomQuiz(randomListButton, []);
    };
}

// Adres zakładki kategorii – zostawia w adresie wyszukiwane słowo i sortowanie,
// np. tabLink(2) -> "/quizzes.php?search=pizza&sort=new&category=2", tabLink(0) -> wszystkie kategorie
function tabLink(categoryId) {
    let address = '/quizzes.php?search=' + encodeURIComponent(getParam('search'))
        + '&sort=' + encodeURIComponent(getParam('sort') || 'popular');

    if (categoryId !== 0) {
        address = address + '&category=' + categoryId;
    }

    return address;
}

// Wczytuje kategorie i dopisuje je jako zakładki (linki).
// categories z API to np. [{ id: 1, name: "jedzenie" }, { id: 2, name: "zwierzęta" }]
async function loadCategories() {
    const selected = Number(getParam('category')); // wybrana kategoria z adresu (0 = wszystkie)
    const tabs = document.getElementById('tabs');
    const allTab = document.getElementById('tab-all');
    allTab.href = tabLink(0);

    const result = await api('categories.php');
    let found = false; // czy kategoria z adresu jest na liście

    if (result.ok) {
        for (let i = 0; i < result.data.length; i++) {
            const tab = makeLink(tabLink(result.data[i].id), result.data[i].name, 'tab');

            // wybrana zakładka: ciemny tekst i niebieski pasek pod spodem
            if (result.data[i].id === selected) {
                tab.className = 'tab active';
                found = true;
            }

            tabs.appendChild(tab);
        }
    }

    // gdy nie wybrano kategorii (albo jej nie ma, np. ?category=999) – zaznaczona jest "Wszystkie"
    if (!found) {
        allTab.className = 'tab active';
    }
}

// Pobiera kolejną porcję quizów (od miejsca shownCount) i dopisuje karty na koniec listy.
// Dane z quizzes.php wyglądają tak: { quizzes: [...], total: 25, hasMore: true }
// (wygląd jednego quizu – patrz makeQuizCard w common.js)
async function loadQuizzes() {
    const status = document.getElementById('list-status');
    const loadMore = document.getElementById('load-more');

    loadMore.hidden = true;
    status.innerHTML = '';
    if (shownCount === 0) {
        status.appendChild(makeQuizSkeleton(6));
    } else {
        status.appendChild(makeLoading('Ładuję kolejne quizy...'));
    }

    const address = 'quizzes.php?search=' + encodeURIComponent(getParam('search'))
        + '&category=' + encodeURIComponent(getParam('category') || '0')
        + '&sort=' + encodeURIComponent(getParam('sort') || 'popular')
        + '&limit=' + PAGE_SIZE
        + '&offset=' + shownCount;

    const result = await api(address);
    status.innerHTML = '';

    if (!result.ok) {
        if (shownCount === 0) {
            status.appendChild(makeRetry('Nie udało się wczytać quizów. Sprawdź, czy backend działa.', loadQuizzes));
        } else {
            // błąd przy "Pokaż więcej" – sam przycisk pozwala spróbować jeszcze raz
            status.appendChild(makeElement('p', 'error-text center', 'Nie udało się wczytać kolejnych quizów.'));
            loadMore.hidden = false;
        }
        return;
    }

    const firstNew = shownCount; // numer pierwszej nowej karty
    addQuizCards(document.getElementById('quiz-list'), result.data.quizzes, false);
    shownCount = shownCount + result.data.quizzes.length;

    // licznik, np. "25 quizów", i napis "Nic nie znaleziono", gdy lista jest pusta
    const total = result.data.total;
    document.getElementById('counter').textContent = total + ' ' + plural(total, 'quiz', 'quizy', 'quizów');
    document.getElementById('empty').hidden = total !== 0;

    loadMore.hidden = !result.data.hasMore;

    // po "Pokaż więcej" fokus przechodzi na pierwszą nową kartę –
    // osoba używająca klawiatury czyta dalej od nowych quizów
    if (firstNew > 0) {
        const cards = document.querySelectorAll('.quiz-card');
        if (cards[firstNew] !== undefined) {
            cards[firstNew].focus();
        }
    }
}
