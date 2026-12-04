// Formularz kontaktowy (contact.php). Wiadomość zapisuje się w bazie (contact.php w backendzie).

// licznik znaków wiadomości, np. "120/3000"
document.getElementById('message').oninput = function () {
    document.getElementById('message-length').textContent = document.getElementById('message').value.length;
};

// wysłanie wiadomości
document.getElementById('contact-form').onsubmit = async function (event) {
    event.preventDefault(); // bez tego przeglądarka przeładowałaby stronę

    const form = event.target;
    const button = form.querySelector('button[type=submit]');
    const errors = document.getElementById('errors');
    button.disabled = true;
    showErrors(errors, []);

    // pola formularza (po atrybucie name) jako obiekt: { name, email, topic, message }
    const result = await api('contact.php', Object.fromEntries(new FormData(form)));

    if (result.ok) {
        // zamiast formularza – podziękowanie z adresem, na który odpiszemy
        form.hidden = true;
        document.getElementById('sent-email').textContent = result.data.email;
        document.getElementById('sent').hidden = false;
        return;
    }

    showErrors(errors, result.data.errors);
    button.disabled = false;
};
