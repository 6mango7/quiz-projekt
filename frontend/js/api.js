// Komunikacja z backendem PHP.
// Wszystkie zapytania idą pod adres /api/... (np. /api/quizzes.php),
// a Apache przekazuje je do backendu (patrz docker/frontend-php/api.conf).

// Wysyła zapytanie do backendu i zwraca obiekt:
// { ok: true/false, status: 200, data: ... }
// - ok     – czy wszystko się udało
// - status – kod HTTP, np. 200, 401 (niezalogowany), 404 (nie ma), 422 (błędy formularza)
// - data   – dane z backendu albo { errors: ["...", "..."] } gdy coś poszło nie tak
//
// Jak używać (zawsze z await, bo odpowiedź przychodzi po chwili):
//   await api('quizzes.php?sort=new')            -> GET (pobieranie danych)
//   await api('login.php', { login, password })  -> POST z danymi jako JSON
//   await api('save-quiz.php', formData)         -> POST z formularzem (np. ze zdjęciami)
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
