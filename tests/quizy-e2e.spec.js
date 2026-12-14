const { test, expect } = require('@playwright/test');

// Testy quizów i gry (frontend, domyślnie http://localhost:8080).

// Sprawdza przejście do katalogu na telefonie oraz zapis frazy i sortowania w adresie strony.
test('gracz na telefonie otwiera katalog quizów i wysyła formularz filtrów', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/index.php');
    await page.getByRole('main').getByRole('link', { name: 'Przeglądaj quizy', exact: true }).press('Enter');

    await expect(page).toHaveURL(url => url.pathname === '/quizzes.php');
    await expect(page.getByRole('heading', { name: 'Quizy', exact: true })).toBeVisible();

    const main = page.getByRole('main');
    const wyszukiwarka = main.getByRole('searchbox', { name: 'Szukaj quizu' });
    const fraza = 'Najlepsze jedzenie świata';

    // na telefonie pole wyszukiwania i przycisk mieszczą się na ekranie
    await expect(main.getByRole('button', { name: 'Szukaj', exact: true })).toBeInViewport();
    const pole = await wyszukiwarka.boundingBox();
    expect(pole.x + pole.width).toBeLessThanOrEqual(390);

    // zmiana sortowania od razu wysyła formularz (przeładowanie strony z nowym adresem)
    await main.getByLabel('Sortowanie').selectOption('new');
    await expect(page).toHaveURL(url => url.searchParams.get('sort') === 'new');

    await wyszukiwarka.fill(fraza);
    await wyszukiwarka.press('Enter');

    await expect(page).toHaveURL(url =>
        url.pathname === '/quizzes.php' &&
        url.searchParams.get('search') === fraza &&
        url.searchParams.get('sort') === 'new',
    );
    await expect(wyszukiwarka).toHaveValue(fraza);
    await expect(main.getByRole('link', { name: new RegExp(fraza) })).toBeVisible();
});

// Sprawdza "Pokaż więcej" z klawiatury: dochodzi kolejna porcja quizów, a fokus trafia na pierwszą nową kartę.
test('po "Pokaż więcej" fokus przechodzi na pierwszy nowy quiz', async ({ page }) => {
    await page.goto('/quizzes.php');
    const karty = page.locator('.quiz-card');
    await expect(karty).toHaveCount(12);

    await page.getByRole('button', { name: 'Pokaż więcej' }).press('Enter');

    await expect(karty.nth(12)).toBeVisible();
    expect(await karty.count()).toBeGreaterThan(12);
    await expect(karty.nth(12)).toBeFocused();
});

// Sprawdza całą grę klawiaturą: turniej na 4 opcje (3 wybory), podsumowanie i zapis wyniku w bazie.
test('gracz rozgrywa turniej strzałkami i widzi zwycięzcę', async ({ page }) => {
    await page.goto('/quiz.php?id=1');
    await page.getByRole('radio', { name: '4', exact: true }).click();
    await page.getByRole('button', { name: /Graj/ }).click();

    await expect(page).toHaveURL(url =>
        url.pathname === '/play.php' && url.searchParams.get('id') === '1' && url.searchParams.get('size') === '4',
    );
    const licznik = page.locator('.game-counter');
    const wybranyKafelek = page.locator('.tile.chosen');

    // każda strzałka to jeden wybór; po wyborze gra przez chwilę pokazuje animację
    // i nie przyjmuje kolejnych klawiszy, więc czekamy, aż wybrany kafelek zniknie
    await expect(licznik).toHaveText('1 / 3');
    await page.keyboard.press('ArrowLeft');
    await expect(licznik).toHaveText('2 / 3');
    await expect(wybranyKafelek).toHaveCount(0);
    await page.keyboard.press('ArrowRight');
    await expect(licznik).toHaveText('3 / 3');
    await expect(wybranyKafelek).toHaveCount(0);
    await page.keyboard.press('ArrowLeft');

    await expect(page.getByText('Twój zwycięzca')).toBeVisible();
    await expect(page.getByText(/miejsce w rankingu/)).toBeVisible();
    await expect(page.locator('.path li')).toHaveCount(2); // zwycięzca wygrał półfinał i finał
    await expect(page.getByRole('link', { name: /Zagraj jeszcze raz/ })).toHaveAttribute('href', '/play.php?id=1&size=4');
});

// Sprawdza stronę quizu, którego nie ma, i grę ze złym rozmiarem turnieju.
test('brak quizu i zły rozmiar turnieju pokazują komunikat z powrotem do quizów', async ({ page }) => {
    await page.goto('/quiz.php?id=999999');
    const main = page.getByRole('main');
    await expect(main.getByText('Nie ma takiego quizu. Może został usunięty?')).toBeVisible();
    await expect(main.getByRole('link', { name: 'Wróć do quizów' })).toHaveAttribute('href', '/quizzes.php');

    await page.goto('/play.php?id=1&size=5');
    await expect(main.getByText('Ten quiz nie ma turnieju na 5 opcji')).toBeVisible();
});
