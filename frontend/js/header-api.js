// Konto w nagłówku - KOMUNIKACJA Z BAZĄ (sprawdzenie, kto jest zalogowany, i wylogowanie).
// Wygląd menu konta jest w pliku account.js (showAccount).
const account = api("me.php");
const accountMessage = document.getElementById("account-message");

account.then(result => {
    if(!result.ok){
        accountMessage.textContent = "Nie udało się sprawdzić, czy jesteś zalogowany.";
        return;
    }
    if(result.data){
        showAccount(result.data);
    }
});

// wywołuje ją przycisk "wyloguj" w menu konta
async function logOut(){
    accountMessage.textContent = "";
    const result = await api("logout.php", {});
    if(result.ok){
        location.href = "index.php";
        return;
    }
    accountMessage.textContent = result.data.errors.join(" ");
}
