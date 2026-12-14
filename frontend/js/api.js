// Zapytania do backendu. Adresy /api/... Apache przekazuje do backendu (docker/frontend/api.conf).

// Zwraca { ok, status, data }, przy błędzie data to { errors: [...] }.
// api('quizzes.php') – GET, api('login.php', { login, password }) – POST z JSON-em,
// api('save-quiz.php', formData) – POST z formularzem (np. ze zdjęciami).
async function api(endpoint, body) {
    const options = {};

    if (body instanceof FormData) {
        // formularz ze zdjęciami – przeglądarka sama ustawia nagłówki
        options.method = 'POST';
        options.body = body;
    } else if (body !== undefined) {
        // zwykłe dane – wysyłamy jako JSON
        options.method = 'POST';
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }

    let response = null;

    try {
        response = await fetch('/api/' + endpoint, options);
        const data = await response.json();

        // backend zawsze odpowiada JSON-em: danymi albo listą błędów
        if (response.ok || (data !== null && Array.isArray(data.errors))) {
            return { ok: response.ok, status: response.status, data: data };
        }
    } catch (error) {
        // brak połączenia z serwerem albo odpowiedź, która nie jest JSON-em
    }

    let message = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';
    let status = 0;
    if (response !== null) {
        message = 'Nie udało się odczytać odpowiedzi serwera.';
        status = response.status;
    }

    return { ok: false, status: status, data: { errors: [message] } };
}
