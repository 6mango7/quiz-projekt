const contactForm = document.getElementById("contact");
const sendButton = contactForm.querySelector("button[type=submit]");

contactForm.addEventListener("submit", async event => {
    event.preventDefault();
    if(sendButton.disabled){
        return;
    }
    sendButton.disabled = true;
    showErrors([]);

    const result = await api("contact.php", Object.fromEntries(new FormData(contactForm)));
    if(result.ok){
        showSent(result.data.email);
        contactForm.querySelector("a").focus();
        return;
    }
    showErrors(result.data.errors);
    sendButton.disabled = false;
    sendButton.focus();
});
