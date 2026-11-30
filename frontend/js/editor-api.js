const editorForm = document.getElementById("editor");
const deleteQuizDialog = document.getElementById("delete-quiz-dialog");
const quizId = new URLSearchParams(location.search).get("id");
let savingQuiz = false;

async function startEditor(){
    const session = await account;
    if(session.ok && !session.data){
        location.replace("login.php");
        return;
    }
    if(!session.ok){
        showErrors(session.data.errors);
        return;
    }

    const categories = await api("categories.php");
    if(!categories.ok){
        showErrors(categories.data.errors);
        return;
    }
    drawCategories(categories.data);

    if(quizId !== null){
        const result = await api("quiz-editor.php?id=" + encodeURIComponent(quizId));
        if(result.status === 401){
            location.replace("login.php");
            return;
        }
        if(result.status === 403 || result.status === 404){
            showPageError(String(result.status), result.data.errors.join(" "), "profile.php", "mój profil");
            return;
        }
        if(!result.ok){
            showErrors(result.data.errors);
            return;
        }
        fillEditor(result.data);
    }
    else{
        drawOptions();
    }
    editorForm.inert = false;
}

async function sendEditorRequest(endpoint, data, destination){
    if(savingQuiz){
        return;
    }
    savingQuiz = true;
    showErrors([]);
    editorForm.inert = true;

    const result = await api(endpoint, data);
    if(result.status === 401){
        location.replace("login.php");
        return;
    }
    if(result.ok){
        location.href = destination(result.data);
        return;
    }

    showErrors(result.data.errors);
    editorForm.inert = false;
    savingQuiz = false;
}

editorForm.addEventListener("submit", event => {
    event.preventDefault();
    if(editorForm.inert){
        return;
    }
    const data = new FormData();
    data.set("id", quizId ?? "0");
    data.set("title", document.getElementById("title").value);
    data.set("description", document.getElementById("description").value);
    data.set("category", document.getElementById("category").value);
    data.set("options", JSON.stringify(options.map(({ id, name, image, file }, index) => {
        if(image === "file"){
            data.set("photo" + index, file);
        }
        return { id, name, image };
    })));
    sendEditorRequest("save-quiz.php", data, quiz => "quiz.php?id=" + quiz.id);
});

document.getElementById("delete-quiz").addEventListener("click", () => {
    deleteQuizDialog.returnValue = "";
    deleteQuizDialog.showModal();
});

deleteQuizDialog.addEventListener("close", () => {
    if(deleteQuizDialog.returnValue === "delete"){
        sendEditorRequest("delete-quiz.php", { id: quizId }, () => "profile.php");
    }
});

startEditor();
