const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
let submittingAccount = false;

async function checkAccount(){
    const result = await account;
    if(result.ok && result.data){
        showLoggedIn(result.data.login);
    }
}

async function submitAccount(event, action){
    event.preventDefault();
    if(submittingAccount){
        return;
    }
    submittingAccount = true;

    const data = Object.fromEntries(new FormData(event.currentTarget));
    const buttons = document.querySelectorAll("#forms button[type=submit]");
    buttons.forEach(button => { button.disabled = true; });
    showErrors(action + "-errors", []);

    await account;
    const result = await api(action + ".php", data);
    if(result.ok){
        const next = new URLSearchParams(location.search).get("next");
        location.href = /^quiz\.php\?id=[1-9][0-9]*$/.test(next) ? next : "index.php";
        return;
    }
    submittingAccount = false;
    buttons.forEach(button => { button.disabled = false; });
    showErrors(action + "-errors", result.data.errors);
    document.getElementById(action + "-errors").focus();
}

loginForm.addEventListener("submit", event => submitAccount(event, "login"));
registerForm.addEventListener("submit", event => submitAccount(event, "register"));
checkAccount();
