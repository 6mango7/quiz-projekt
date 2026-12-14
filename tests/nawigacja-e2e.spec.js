const { test, expect } = require('@playwright/test');

// Testy nawigacji strony (frontend, domyślnie http://localhost:8080).

// Kolory tła strony z frontend/css/base.css (zmienna --bg)
const jasneTlo = 'rgb(246, 247, 251)'; // #f6f7fb
const ciemneTlo = 'rgb(10, 9, 45)';    // #0a092d

// Sprawdza układ nagłówka na telefonie, obsługę menu klawiaturą i zwykłą nawigację od 901 px.
test('menu mobilne otwiera się z klawiatury do 900 px', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 844 });
    await page.goto('/index.php');
    const header = page.getByRole('banner');
    const button = header.getByRole('button', { name: 'Menu główne' });
    const nav = header.getByRole('navigation', { name: 'Menu główne' });

    await expect(button).toBeVisible();
    await expect(nav).toBeHidden();

    // przycisk menu, logo, motyw i logowanie stoją w jednym rzędzie, jeden za drugim
    const elementy = [
        button,
        header.getByRole('link', { name: 'Quizownia – strona główna' }),
        header.getByRole('button', { name: 'Włącz ciemny motyw' }),
        header.getByRole('link', { name: 'Zaloguj się' }),
    ];
    const ramki = [];
    for (const element of elementy) {
        ramki.push(await element.boundingBox());
    }
    const srodek = ramka => ramka.y + ramka.height / 2;
    for (let i = 1; i < ramki.length; i++) {
        expect(Math.abs(srodek(ramki[i]) - srodek(ramki[0]))).toBeLessThan(1);
        expect(ramki[i].x).toBeGreaterThanOrEqual(ramki[i - 1].x + ramki[i - 1].width);
    }

    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('link', { name: 'Start', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(button).toBeFocused();

    // kliknięcie obok (na dole ekranu, pod wysuniętym menu) też zamyka menu
    await button.click();
    await expect(nav).toBeVisible();
    await page.mouse.click(450, 800);
    await expect(nav).toBeHidden();

    await page.setViewportSize({ width: 901, height: 844 });
    await expect(button).toBeHidden();
    await expect(nav).toBeVisible();
});

// Sprawdza, czy jasny i ciemny motyw można zmienić klawiaturą i czy wybór zostaje po nawigacji i odświeżeniu.
test('motyw przełączony klawiaturą pozostaje aktywny po nawigacji i odświeżeniu', async ({ page }) => {
    await page.goto('/index.php');
    const tloStrony = page.locator('body');
    const naglowek = page.getByRole('banner');

    await expect(tloStrony).toHaveCSS('background-color', jasneTlo);
    await naglowek.getByRole('button', { name: 'Włącz ciemny motyw' }).press('Space');
    await expect(tloStrony).toHaveCSS('background-color', ciemneTlo);
    await expect(page.locator('html')).toHaveClass('dark');

    // link "Kontakt" jest w stopce strony
    await page.getByRole('contentinfo').getByRole('link', { name: 'Kontakt', exact: true }).press('Enter');
    await expect(page).toHaveURL(url => url.pathname === '/contact.php');
    await expect(page.getByRole('heading', { name: 'Napisz do nas' })).toBeVisible();
    await expect(tloStrony).toHaveCSS('background-color', ciemneTlo);
    await page.reload();
    await expect(tloStrony).toHaveCSS('background-color', ciemneTlo);

    await naglowek.getByRole('button', { name: 'Włącz jasny motyw' }).press('Space');
    await expect(tloStrony).toHaveCSS('background-color', jasneTlo);
    await page.reload();
    await expect(tloStrony).toHaveCSS('background-color', jasneTlo);
});

// Sprawdza kod 404 dla nieznanego adresu (wysyła go Apache) i powrót na stronę główną klawiszem Enter.
test('strona 404 pozwala wrócić na stronę główną klawiaturą', async ({ page }) => {
    const response = await page.goto('/nieistniejaca/sciezka');
    expect(response.status()).toBe(404);

    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: '404', exact: true })).toBeVisible();
    // style działają także pod "głębokim" złym adresem (ścieżki do CSS zaczynają się od /)
    await expect(page.locator('body')).toHaveCSS('background-color', jasneTlo);
    await main.getByRole('link', { name: 'Wróć na start' }).press('Enter');

    await expect(page).toHaveURL(url => url.pathname === '/index.php');
    await expect(main.getByRole('heading', { name: 'To czy to? Wybieraj, aż zostanie jeden.' })).toBeVisible();
});

// Sprawdza logowanie kontem testowym, menu konta w nagłówku i wylogowanie.
test('logowanie kontem demo, menu konta i wylogowanie', async ({ page }) => {
    await page.goto('/login.php');
    const logowanie = page.locator('#login-form');

    // złe hasło – komunikat z backendu
    await logowanie.getByLabel('Login albo e-mail').fill('demo');
    await logowanie.getByLabel('Hasło').fill('zle-haslo');
    await logowanie.getByRole('button', { name: 'Zaloguj' }).click();
    await expect(logowanie.getByRole('alert')).toHaveText('Zły login lub hasło');

    // dobre hasło (konto z danych testowych database/02-seed.sql)
    await logowanie.getByLabel('Hasło').fill('demo1234');
    await logowanie.getByRole('button', { name: 'Zaloguj' }).click();
    await expect(page).toHaveURL(url => url.pathname === '/index.php');

    const naglowek = page.getByRole('banner');
    const konto = naglowek.locator('#account-button');
    await expect(konto).toContainText('demo');
    await expect(naglowek.getByRole('link', { name: 'Zaloguj się' })).toBeHidden();

    await konto.click();
    await expect(naglowek.getByRole('link', { name: 'Mój profil' })).toBeVisible();
    await naglowek.getByRole('button', { name: 'Wyloguj' }).click();

    await expect(page).toHaveURL(url => url.pathname === '/index.php');
    await expect(naglowek.getByRole('link', { name: 'Zaloguj się' })).toBeVisible();
});

// Sprawdza, że gość w edytorze i ustawieniach widzi kartę "Zaloguj się" zamiast formularza.
test('strony tylko dla zalogowanych pokazują gościowi kartę logowania', async ({ page }) => {
    for (const adres of ['/editor.php', '/settings.php', '/profile.php']) {
        await page.goto(adres);
        const main = page.getByRole('main');
        await expect(main.getByRole('heading', { name: 'Zaloguj się' })).toBeVisible();
        await expect(main.getByRole('link', { name: 'Zaloguj się' })).toHaveAttribute('href', '/login.php');
    }
});
