const gameParams = new URLSearchParams(location.search);
let resultSubmitted = false;

async function startGame(){
    const params = new URLSearchParams({
        id: gameParams.get("id") ?? "",
        size: gameParams.get("size") ?? "16"
    });
    const result = await api("game.php?" + params);
    if(!result.ok){
        if(result.status === 404 || result.status === 422){
            showPageError(String(result.status), result.data.errors.join(" "), "quizzes.php", "wróć do quizów");
        }
        else{
            document.getElementById("game-error").textContent = result.data.errors.join(" ");
        }
        return;
    }

    const { quiz, size, options } = result.data;
    round = options;
    totalDuels = round.length - 1;
    startTime = Date.now();
    showGame(quiz, size);
    showPair();
    document.getElementById("game").hidden = false;
}

async function saveResult(){
    if(resultSubmitted){
        return;
    }
    resultSubmitted = true;

    const result = await api("finish-quiz.php", {
        quiz_id: Number(gameParams.get("id")),
        duels: duels.map(({ winner, loser }) => ({ winner: winner.id, loser: loser.id }))
    });
    showResult(result.data);
}

startGame();
