const moreQuizzes = document.querySelector("#load-more button");
const catalogList = document.getElementById("quiz-list");
const catalogError = document.getElementById("quiz-list-error");

function startQuizzes(){
    fillFilters();
    loadCategories();
    loadQuizzes();
}

async function loadCategories(){
    const result = await api("categories.php");
    if(result.ok){
        drawCategories(result.data);
        return;
    }
    document.getElementById("categories-error").textContent =
        "Nie udało się wczytać kategorii. Spróbuj odświeżyć stronę.";
}

async function loadQuizzes(){
    if(moreQuizzes.getAttribute("aria-disabled") === "true"){
        return;
    }
    moreQuizzes.setAttribute("aria-disabled", "true");
    catalogError.textContent = "";

    const offset = catalogList.querySelectorAll(".quiz-card").length;
    const params = new URLSearchParams({
        category: paramOrDefault("category", "0"),
        search: paramOrDefault("search", ""),
        sort: paramOrDefault("sort", "popular"),
        limit: 12,
        offset
    });
    const result = await api("quizzes.php?" + params);
    moreQuizzes.removeAttribute("aria-disabled");

    if(!result.ok){
        removeLoading(catalogList);
        catalogError.textContent = "Nie udało się wczytać quizów.";
        moreQuizzes.textContent = "spróbuj ponownie";
        showLoadMore(true);
        return;
    }
    drawQuizzes(result.data.quizzes);
    drawCounter(result.data.total);
    if(document.activeElement === moreQuizzes){
        (catalogList.querySelectorAll(".quiz-card")[offset] ?? document.getElementById("counter")).focus();
    }
    moreQuizzes.textContent = "pokaż więcej";
    showLoadMore(result.data.hasMore);
}

moreQuizzes.addEventListener("click", loadQuizzes);
startQuizzes();
