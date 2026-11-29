// GET bez danych, POST z obiektem JSON albo FormData.
async function api(endpoint, body){
    const options = {};
    if(body instanceof FormData){
        options.method = "POST";
        options.body = body;
    }
    else if(body !== undefined){
        options.method = "POST";
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
    }

    let response;
    try{
        response = await fetch("/api/" + endpoint, options);
        const data = await response.json();
        if(response.ok || (Array.isArray(data?.errors) && data.errors.length)){
            return { ok: response.ok, status: response.status, data };
        }
    }
    catch{
        // Brak połączenia albo odpowiedź, której nie da się odczytać.
    }

    const message = response
        ? "Nie udało się odczytać odpowiedzi serwera."
        : "Nie udało się połączyć z serwerem. Spróbuj ponownie.";
    return { ok: false, status: response?.status ?? 0, data: { errors: [message] } };
}
