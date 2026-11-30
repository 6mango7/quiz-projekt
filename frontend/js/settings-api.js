const settingsForms = document.querySelectorAll("#settings form");
const deleteAccountDialog = document.getElementById("delete-account-dialog");

async function loadSettings(){
    const result = await api("settings.php");
    if(result.status === 401){
        location.replace("login.php");
        return;
    }
    if(!result.ok){
        document.getElementById("settings-status").textContent = result.data.errors.join(" ");
        return;
    }

    fillSettings(result.data.email, result.data.description);
    settingsForms.forEach(form => form.inert = false);
    document.getElementById("settings-status").textContent = "";
}

async function submitSettings(form, endpoint, fields, errorId, onSaved){
    if(form.dataset.saving){
        return;
    }
    form.dataset.saving = "true";
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    showErrors(errorId, []);

    const result = await api(endpoint, fields);
    if(result.status === 401){
        location.replace("login.php");
        return;
    }
    if(result.ok){
        onSaved();
    }
    else{
        showErrors(errorId, result.data.errors);
    }
    button.disabled = false;
    delete form.dataset.saving;
}

document.getElementById("profile-form").addEventListener("submit", event => {
    event.preventDefault();
    submitSettings(event.currentTarget, "save-settings.php", {
        email: document.getElementById("settings-email").value,
        description: document.getElementById("settings-description").value
    }, "profile-errors", () => showSaved("profile-saved", "Zapisano."));
});

document.getElementById("password-form").addEventListener("submit", event => {
    event.preventDefault();
    submitSettings(event.currentTarget, "change-password.php", {
        current_password: document.getElementById("current-password").value,
        new_password: document.getElementById("new-password").value,
        repeat_password: document.getElementById("repeat-password").value
    }, "password-errors", () => {
        clearPasswordForm();
        showSaved("password-saved", "Hasło zostało zmienione.");
    });
});

const deleteAccountForm = document.getElementById("delete-form");
deleteAccountForm.addEventListener("submit", event => {
    event.preventDefault();
    deleteAccountDialog.returnValue = "";
    deleteAccountDialog.showModal();
});

deleteAccountDialog.addEventListener("close", () => {
    if(deleteAccountDialog.returnValue === "delete"){
        submitSettings(deleteAccountForm, "delete-account.php", {
            password: document.getElementById("delete-password").value
        }, "delete-errors", () => location.replace("index.php"));
    }
});

loadSettings();
