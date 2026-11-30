const requestedQuiz = new URLSearchParams(location.search).get("id") ?? "";
const ratingForm = document.getElementById("rating-form");
const ratingButtons = ratingForm.querySelectorAll("button");
let savingRating = false;

async function loadQuiz(){
    const result = await api("quiz.php?id=" + encodeURIComponent(requestedQuiz));
    if(!result.ok){
        if(result.status === 404){
            showPageError("404", "Nie ma takiego quizu.", "quizzes.php", "wróć do quizów");
        }
        else{
            document.getElementById("quiz-error").textContent = result.data.errors.join(" ");
        }
        return;
    }

    const { quiz, stats, sizes } = result.data;
    options = result.data.options;
    drawQuiz(quiz);
    drawStats(stats);
    drawSizes(sizes);
    drawRanking(false);
    document.getElementById("quiz-content").hidden = false;
    await loadRatings();
}

async function loadRatings(){
    const result = await api("ratings.php?quiz_id=" + quizId);
    const error = document.getElementById("ratings-error");
    if(!result.ok){
        error.textContent = result.data.errors.join(" ");
        return false;
    }

    error.textContent = "";
    const { ratings, state, myRating } = result.data;
    drawRatings(ratings);
    showRatingForm(state, myRating);
    return true;
}

async function updateRating(endpoint, fields){
    if(savingRating){
        return;
    }
    savingRating = true;
    ratingButtons.forEach(button => button.disabled = true);
    showErrors([]);
    const status = document.getElementById("rating-status");
    status.textContent = "";

    const result = await api(endpoint, { quiz_id: quizId, ...fields });
    let refreshed = false;
    if(result.ok){
        refreshed = await loadRatings();
        status.textContent = endpoint === "delete-rating.php"
            ? "Ocena została usunięta."
            : "Ocena została zapisana.";
    }
    else if(result.status === 401){
        showRatingForm("guest", null);
        document.querySelector("#rating-info a").focus();
    }
    else{
        showErrors(result.data.errors);
    }

    ratingButtons.forEach(button => button.disabled = false);
    savingRating = false;
    if(refreshed){
        document.getElementById("send-rating").focus();
    }
}

ratingForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(ratingForm));
    updateRating("rate-quiz.php", fields);
});

document.getElementById("delete-rating").addEventListener("click", () => {
    updateRating("delete-rating.php", {});
});

loadQuiz();
