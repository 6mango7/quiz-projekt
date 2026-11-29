const account = api("me.php");
const loginLink = document.getElementById("login-button");
const logoutButton = document.getElementById("logout-button");
const accountMessage = document.getElementById("account-message");

account.then(result => {
    if(!result.ok){
        accountMessage.textContent = "Nie udało się sprawdzić, czy jesteś zalogowany.";
        return;
    }
    if(result.data){
        loginLink.hidden = true;
        logoutButton.hidden = false;
    }
});

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    accountMessage.textContent = "";
    const result = await api("logout.php", {});
    if(result.ok){
        location.href = "index.php";
        return;
    }
    logoutButton.disabled = false;
    accountMessage.textContent = result.data.errors.join(" ");
});
