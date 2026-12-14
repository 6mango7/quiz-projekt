<?php
    $title = 'Quizy';
    $page = 'quizzes.php';
    $script = 'quizzes.js';
    include 'includes/header.php';

    // filtry z adresu, np. quizzes.php?search=pizza&category=1&sort=new
    // htmlspecialchars – tekst wpisany przez użytkownika nie może zamienić się w kod HTML
    $search = htmlspecialchars($_GET['search'] ?? '');
    $category = (int) ($_GET['category'] ?? 0);
    $sort = $_GET['sort'] ?? 'popular';
?>
        <section>
            <div class="page-heading">
                <h1>Quizy</h1>
                <!-- liczbę quizów wpisuje js/quizzes.js -->
                <span class="muted" id="counter" role="status"></span>
            </div>

            <?php
                // napis "Wyniki dla „pizza”", gdy ktoś czegoś szuka
                if ($search != '') {
                    echo "<p class='results-for'>Wyniki dla „{$search}”</p>";
                }
            ?>

            <!-- formularz filtrów: wysłanie przeładowuje stronę z filtrami w adresie,
                 a zmiana sortowania od razu wysyła formularz (js/quizzes.js) -->
            <form id="filters" action="/quizzes.php" method="get">
                <!-- wybrana kategoria (zakładka) – ukryte pole, żeby wyszukiwanie jej nie gubiło -->
                <input type="hidden" name="category" value="<?php echo $category; ?>">

                <div class="search-bar list-search" role="search">
                    <?php echo svgIcon('search', 'search-icon'); ?>
                    <input type="search" name="search" placeholder="Szukaj quizu, np. pizza" aria-label="Szukaj quizu" value="<?php echo $search; ?>">
                    <button class="button primary small" type="submit">Szukaj</button>
                </div>

                <!-- kategorie jako zakładki (zwykłe linki) – kolejne zakładki dopisuje js/quizzes.js -->
                <nav class="tabs" id="tabs" aria-label="Kategorie">
                    <a href="/quizzes.php" class="tab" id="tab-all">Wszystkie</a>
                </nav>

                <div class="list-toolbar">
                    <label class="field-label inline">
                        Sortowanie
                        <select class="field" name="sort" id="sort">
                            <option value="popular" <?php if ($sort == 'popular') echo 'selected'; ?>>Najpopularniejsze</option>
                            <option value="new" <?php if ($sort == 'new') echo 'selected'; ?>>Najnowsze</option>
                            <option value="best" <?php if ($sort == 'best') echo 'selected'; ?>>Najlepiej oceniane</option>
                        </select>
                    </label>

                    <div class="toolbar-actions">
                        <a href="/quizzes.php" class="button ghost small" id="clear-filters" hidden>Wyczyść filtry</a>
                        <button type="button" class="button secondary small" id="random-quiz"><?php echo svgIcon('shuffle', 'small'); ?> Losowy quiz</button>
                    </div>
                </div>
            </form>

            <!-- karty quizów wstawia js/quizzes.js -->
            <ul class="quiz-grid" id="quiz-list"></ul>

            <div class="empty-state" id="empty" hidden>
                <p>Nic nie znaleziono. Spróbuj innego słowa albo <a href="/editor.php">stwórz własny quiz</a>.</p>
            </div>

            <!-- "Ładuję..." albo błąd -->
            <div id="list-status"></div>

            <div class="center" id="load-more" hidden>
                <button class="button secondary" type="button" id="load-more-button">Pokaż więcej</button>
            </div>
        </section>
<?php include 'includes/footer.php'; ?>
