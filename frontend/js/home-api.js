async function loadHomeList(sort, listId, draw){
    const result = await api("quizzes.php?sort=" + sort + "&limit=8");
    if(result.ok){
        draw(result.data.quizzes);
    }
    else{
        showHomeError(listId);
    }
}

function loadHome(){
    loadHomeList("popular", "popular-list", drawPopular);
    loadHomeList("new", "new-list", drawNew);
}

loadHome();
