async function loadProfile(){
    const login = new URLSearchParams(location.search).get("user")?.trim();
    const endpoint = login ? "profile.php?user=" + encodeURIComponent(login) : "profile.php";
    const status = document.getElementById("profile-status");
    status.textContent = "";
    const result = await api(endpoint);

    if(result.status === 401 && !login){
        location.replace("login.php");
        return;
    }
    if(result.status === 404){
        showPageError("404", "Nie ma takiego użytkownika.", "index.php", "strona główna");
        document.getElementById("big-number").setAttribute("tabindex", "-1");
        document.getElementById("big-number").focus();
        return;
    }
    if(!result.ok){
        status.textContent = result.data.errors.join(" ");
        const retry = document.createElement("button");
        retry.className = "button";
        retry.type = "button";
        retry.textContent = "spróbuj ponownie";
        retry.addEventListener("click", () => {
            retry.remove();
            loadProfile();
        });
        status.after(retry);
        return;
    }

    const { user, stats, quizzes, ratings, own } = result.data;
    drawProfile(user);
    drawStats(stats);
    drawQuizzes(quizzes, own);
    drawRatings(ratings);
    if(own){
        showOwnerButtons();
    }
    document.getElementById("profile-content").hidden = false;
    status.textContent = "";
}

loadProfile();
