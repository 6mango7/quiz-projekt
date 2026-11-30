const { test, expect } = require('@playwright/test');

// Sprawdza układ nagłówka, obsługę menu klawiaturą i przejście na zwykłą nawigację przy 768 px.
test('menu mobilne otwiera się z klawiatury poniżej 768 px', async ({ page }) => {
    await page.setViewportSize({ width: 767, height: 844 });
    await page.goto('/');
    const header = page.getByRole('banner');
    const button = header.getByRole('button', { name: 'Menu główne' });
    const nav = header.locator('#menu');

    await expect(button).toBeVisible();
    await expect(nav).toBeHidden();

    const controls = await header.locator('#mobile-menu, #logo, #theme-button, #login-button').evaluateAll(elements =>
        elements.map(element => {
            const { left, right, top, height } = element.getBoundingClientRect();
            return { left, right, center: top + height / 2 };
        })
    );
    expect(controls.every(({ center }) => Math.abs(center - controls[0].center) < 1)).toBe(true);
    expect(controls.slice(1).every(({ left }, index) => left >= controls[index].right)).toBe(true);

    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('link', { name: 'start' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(button).toBeFocused();

    await page.setViewportSize({ width: 768, height: 844 });
    await expect(button).toBeHidden();
    await expect(nav).toBeVisible();
});

// Sprawdza, czy jasny i ciemny motyw można zmienić klawiaturą i czy wybór zostaje po odświeżeniu strony.
test('motyw przełączony klawiaturą pozostaje aktywny po nawigacji i odświeżeniu', async ({ page }) => {
    await page.goto('/');
    const tloStrony = page.locator('body');
    const naglowek = page.getByRole('banner');
    const przelacznik = naglowek.getByRole('button', { name: 'motyw', exact: true });
    const jasneTlo = 'rgb(251, 242, 226)';
    const ciemneTlo = 'rgb(20, 20, 20)';

    await expect(tloStrony).toHaveCSS('background-color', jasneTlo);
    await przelacznik.press('Space');
    await expect(tloStrony).toHaveCSS('background-color', ciemneTlo);

    await naglowek.getByRole('link', { name: 'kontakt', exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: 'napisz do nas' })).toBeVisible();
    await expect(tloStrony).toHaveCSS('background-color', ciemneTlo);
    await page.reload();
    await expect(tloStrony).toHaveCSS('background-color', ciemneTlo);

    await przelacznik.press('Space');
    await expect(tloStrony).toHaveCSS('background-color', jasneTlo);
    await page.reload();
    await expect(tloStrony).toHaveCSS('background-color', jasneTlo);
});

// Sprawdza kod 404 dla nieznanego adresu i powrót na stronę główną klawiszem Enter.
test('strona 404 pozwala wrócić na stronę główną klawiaturą', async ({ page }) => {
    const response = await page.goto('/nieistniejaca/sciezka');
    expect(response?.status()).toBe(404);

    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: '404', exact: true })).toBeVisible();
    await main.getByRole('link', { name: 'wróć na start' }).press('Enter');

    await expect(page).toHaveURL(/\/index\.php$/);
    await expect(main.getByRole('heading', { name: 'Wybieraj, aż zostanie jeden.' })).toBeVisible();
});
