<?php
    $title = 'O autorach';
    $page = 'authors.php';
    include 'includes/header.php';
?>
        <section class="about card">
            <p class="eyebrow">O PROJEKCIE</p>
            <h1>Kto stoi za Quizownią?</h1>
            <p>
                Quizownia to projekt zespołowy: strona z quizami w formie turnieju „to czy to?”.
                Każdy może zagrać, założyć konto, stworzyć własny quiz i ocenić quizy innych.
            </p>
        </section>

        <section class="section">
            <div class="section-top">
                <h2>Autorzy</h2>
            </div>
            <ul class="authors">
                <li class="card author">
                    <span class="avatar large avatar-c0">S</span>
                    <h3>Szymon Maniak</h3>
                    <span class="chip">frontend</span>
                    <p class="muted">Wygląd i działanie strony: wszystkie podstrony w PHP, HTML, CSS i JavaScript, plansza gry, edytor quizów, menu konta, motyw jasny i ciemny.</p>
                </li>

                <li class="card author">
                    <span class="avatar large avatar-c4">A</span>
                    <h3>Adam Strużyk</h3>
                    <span class="chip">backend</span>
                    <p class="muted">API w PHP: logowanie, quizy, edytor, gra, oceny, profil i ustawienia konta.</p>
                </li>

                <li class="card author">
                    <span class="avatar large avatar-c2">I</span>
                    <h3>Ivan Prokopenko</h3>
                    <span class="chip">baza danych</span>
                    <p class="muted">Baza danych MySQL: wszystkie tabele i relacje oraz testy automatyczne w Playwright i GitHub Actions.</p>
                </li>
            </ul>
        </section>

        <section class="section">
            <div class="section-top">
                <h2>Z czego zbudowana</h2>
            </div>
            <ul class="category-chips">
                <li class="category-chip">HTML</li>
                <li class="category-chip">CSS</li>
                <li class="category-chip">JavaScript</li>
                <li class="category-chip">PHP</li>
                <li class="category-chip">MySQL</li>
                <li class="category-chip">Docker</li>
            </ul>
        </section>
<?php include 'includes/footer.php'; ?>
