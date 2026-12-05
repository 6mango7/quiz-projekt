// Strona główna (index.php): kategorie, popularne i nowe quizy.
// Dane: categories.php i quizzes.php (dwa razy – sort=popular i sort=new).

let loadedHomeQuizzes = [];

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    loadCategories();
    loadHome();
}

const randomHomeButton = document.getElementById('random-quiz');
if (randomHomeButton) {
    randomHomeButton.onclick = function () {
        openRandomQuiz(randomHomeButton, loadedHomeQuizzes);
    };
}

// Wczytuje kategorie i wstawia je jako niebieskie przyciski z linkami do listy quizów.
// categories z API to np. [{ id: 1, name: "jedzenie" }, { id: 2, name: "zwierzęta" }]
async function loadCategories() {
    const result = await api('categories.php');
    if (!result.ok) {
        return; // bez kategorii strona też działa
    }

    const box = document.getElementById('categories');
    box.innerHTML = '';

    for (let i = 0; i < result.data.length; i++) {
        const category = result.data[i];
        box.appendChild(makeLink('/quizzes.php?category=' + category.id, category.name, 'button secondary small'));
    }

    document.getElementById('categories-section').hidden = false;
}

// Wczytuje popularne (6) i nowe (3) quizy i rysuje ich karty.
async function loadHome() {
    const status = document.getElementById('home-status');
    status.innerHTML = '';
    const skeletonWrap = makeElement('section', 'section');
    skeletonWrap.appendChild(makeQuizSkeleton(6));
    status.appendChild(skeletonWrap);

    const popularResult = await api('quizzes.php?sort=popular&limit=6');
    const newResult = await api('quizzes.php?sort=new&limit=3');

    status.innerHTML = '';

    if (!popularResult.ok || !newResult.ok) {
        status.appendChild(makeRetry('Nie udało się wczytać quizów. Sprawdź, czy backend działa.', loadHome));
        return;
    }

    loadedHomeQuizzes = popularResult.data.quizzes.concat(newResult.data.quizzes);

    drawQuizGrid(document.getElementById('popular'), popularResult.data.quizzes, false,
        'Nie ma jeszcze żadnych quizów.', 'Stwórz pierwszy!', '/editor.php');
    drawQuizGrid(document.getElementById('newest'), newResult.data.quizzes, false,
        'Nie ma jeszcze żadnych quizów.', 'Stwórz pierwszy!', '/editor.php');

    document.getElementById('home-lists').hidden = false;
}
