<?php
    $title = 'quizy';
    $page = 'quizzes.php';
    include 'includes/header.php';
?>
        <section>
            <div class="section-top">
                <h1>wszystkie quizy</h1>
                <span class="badge" id="counter" tabindex="-1" role="status"></span>
            </div>
            <form id="filters" method="get" action="quizzes.php">
                <label id="search-box">
                    szukaj quizu
                    <input class="field" type="text" name="search" id="search" placeholder="np. pizza">
                </label>
                <label>
                    kategoria
                    <select class="field" name="category" id="category">
                        <option value="0">wszystkie kategorie</option>
                    </select>
                </label>
                <label>
                    sortowanie
                    <select class="field" name="sort" id="sort">
                        <option value="popular">najpopularniejsze</option>
                        <option value="new">najnowsze</option>
                        <option value="best">najlepiej oceniane</option>
                    </select>
                </label>
                <button class="button yellow" type="submit">szukaj</button>
            </form>
            <p id="categories-error" role="status"></p>
            <!-- karty quizów wstawia JavaScript -->
            <ul class="quiz-list" id="quiz-list">
                <li class="loading">ładuję quizy...</li>
            </ul>
            <p class="empty" id="empty">
                Nic nie znaleziono. Spróbuj innego słowa albo <a href="editor.php">stwórz własny quiz</a>.
            </p>
            <p id="quiz-list-error" role="status"></p>
            <div id="load-more">
                <button class="button" type="button">pokaż więcej</button>
            </div>
        </section>
<?php include 'includes/footer.php'; ?>
    <!-- najpierw wygląd, potem komunikacja z bazą -->
    <script src="js/common.js"></script>
    <script src="js/quizzes.js"></script>
    <script src="js/quizzes-api.js" defer></script>
</body>
</html>
