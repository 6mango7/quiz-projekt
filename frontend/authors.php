<?php
    $title = 'o autorach';
    $page = 'authors.php';
    include 'includes/header.php';
?>
        <section class="card" id="about">
            <span class="sticker color-7">o nas</span>
            <h1>Kto stoi za quizownią?</h1>
            <p>
                Quizownia to projekt zespołowy: strona z quizami w formie turnieju „to czy to?”.
                Każdy może zagrać, założyć konto, stworzyć własny quiz i ocenić quizy innych.
            </p>
        </section>
        <section>
            <h2>autorzy</h2>
            <ul id="authors">
                <li class="card author">
                    <span class="avatar color-1">S</span>
                    <h3>Szymon Maniak</h3>
                    <span class="sticker color-1">frontend</span>
                    <p>Wygląd strony: HTML, CSS i JavaScript wszystkich podstron, plansza gry, edytor quizów, menu konta, motyw jasny i ciemny. Do tego Docker i przykładowe quizy na start.</p>
                </li>
                <li class="card author">
                    <span class="avatar color-2">A</span>
                    <h3>Adam Strużyk</h3>
                    <span class="sticker color-2">backend</span>
                    <p>API w PHP: logowanie, quizy, edytor, gra, oceny, profil i ustawienia konta.</p>
                </li>
                <li class="card author">
                    <span class="avatar color-4">I</span>
                    <h3>Ivan Prokopenko</h3>
                    <span class="sticker color-4">baza danych</span>
                    <p>Baza danych MySQL: wszystkie tabele i relacje. Do tego testy automatyczne w Playwright i GitHub Actions oraz podłączenie strony do API: logowanie, strona główna i lista quizów.</p>
                </li>
            </ul>
        </section>
        <section>
            <h2>z czego zbudowana</h2>
            <ul id="chips">
                <li>HTML</li>
                <li>CSS</li>
                <li>JavaScript</li>
                <li>PHP</li>
                <li>MySQL</li>
                <li>Docker</li>
            </ul>
        </section>
<?php include 'includes/footer.php'; ?>
</body>
</html>
