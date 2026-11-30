<?php
    $title = 'quiz';
    $page = 'quiz.php';
    include 'includes/header.php';
?>
        <p id="quiz-error" role="alert"></p>
        <div id="quiz-content" hidden>
        <section>
            <div id="quiz-columns">
                <div class="card" id="quiz-board">
                    <span class="sticker" id="quiz-category">quiz</span>
                    <h1 id="quiz-title">quiz</h1>
                    <p id="quiz-description"></p>
                    <p class="muted" id="quiz-author"></p>
                    <!-- wybór rozmiaru turnieju, pokazuje go JavaScript -->
                    <form id="play-panel" action="play.php" method="get">
                        <input type="hidden" name="id" id="quiz-id">
                        <span class="bold">ile opcji w turnieju?</span>
                        <!-- przyciski z liczbą opcji wstawia JavaScript -->
                        <div id="sizes"></div>
                        <button class="button yellow" type="submit">graj!</button>
                    </form>
                    <p class="empty" id="too-few">Ten quiz ma za mało opcji, żeby zagrać - potrzeba co najmniej 4.</p>
                </div>
                <aside class="card" id="quiz-stats">
                    <h2>w liczbach</h2>
                    <div id="stats">
                        <div class="stat">
                            <span class="stat-label">gier</span>
                            <span class="stat-value" id="play-count">-</span>
                        </div>
                        <div class="stat">
                            <span class="stat-label">opcji</span>
                            <span class="stat-value" id="option-count">-</span>
                        </div>
                        <div class="stat">
                            <span class="stat-label">ocena</span>
                            <span class="stat-value" id="average">-</span>
                        </div>
                    </div>
                    <p class="muted" id="quiz-champion"></p>
                </aside>
            </div>
        </section>
        <section class="card" id="ranking-card">
            <div class="section-top">
                <h2>ranking</h2>
                <span class="muted">kto najczęściej wygrywa cały turniej</span>
            </div>
            <table id="ranking" aria-label="ranking opcji">
                <thead>
                    <tr>
                        <th>#</th>
                        <th scope="col" aria-label="obrazek opcji"></th>
                        <th>opcja</th>
                        <th class="win-rate">wygrane pojedynki</th>
                        <th>turnieje</th>
                    </tr>
                </thead>
                <!-- wiersze rankingu wstawia JavaScript -->
                <tbody id="ranking-rows"></tbody>
            </table>
            <div id="full-ranking-box">
                <button class="button" type="button" id="full-ranking" onclick="drawRanking(true)">pokaż wszystkie</button>
            </div>
        </section>
        <section class="card" id="ratings">
            <h2>oceny i komentarze</h2>
            <p id="ratings-error" role="alert"></p>
            <div id="ratings-columns">
                <div>
                    <p id="average-box"><span id="big-average">-</span> / 5</p>
                    <p class="muted" id="rating-count"></p>
                    <!-- paski z liczbą ocen 5, 4, 3, 2, 1 wstawia JavaScript -->
                    <ul id="distribution"></ul>
                </div>
                <div>
                    <!-- napis dla autora quizu albo niezalogowanego, pokazuje go JavaScript -->
                    <p id="rating-info"></p>
                    <!-- formularz oceny, widoczny tylko dla zalogowanego, pokazuje go JavaScript -->
                    <form id="rating-form" method="post">
                        <span class="bold">twoja ocena</span>
                        <div id="stars">
                            <label><input type="radio" name="rating" value="1"> 1 ★</label>
                            <label><input type="radio" name="rating" value="2"> 2 ★</label>
                            <label><input type="radio" name="rating" value="3"> 3 ★</label>
                            <label><input type="radio" name="rating" value="4"> 4 ★</label>
                            <label><input type="radio" name="rating" value="5"> 5 ★</label>
                        </div>
                        <label>
                            komentarz (nieobowiązkowy)
                            <textarea class="field" id="rating-comment" name="comment" maxlength="1000" placeholder="napisz, co myślisz o tym quizie"></textarea>
                        </label>
                        <div id="rating-errors" role="alert"></div>
                        <div>
                            <button class="button yellow" type="submit" id="send-rating">dodaj ocenę</button>
                            <button class="button" type="button" id="delete-rating">usuń komentarz</button>
                        </div>
                    </form>
                    <p id="rating-status" role="status"></p>
                    <!-- komentarze wstawia JavaScript -->
                    <ul id="comments">
                    </ul>
                </div>
            </div>
        </section>
        </div>
<?php include 'includes/footer.php'; ?>
    <!-- najpierw wygląd, potem komunikacja z bazą -->
    <script src="js/common.js"></script>
    <script src="js/quiz.js"></script>
    <script src="js/quiz-api.js" defer></script>
</body>
</html>
