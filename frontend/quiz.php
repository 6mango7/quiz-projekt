<?php
    $title = 'Quiz';
    $page = 'quiz.php';
    $script = 'quiz.js';
    include 'includes/header.php';
?>
        <!-- "Ładuję..." albo błąd -->
        <div id="quiz-status"></div>

        <!-- cała treść jest ukryta, dopóki js/quiz.js nie wczyta quizu (jedna kolumna, jak strona zestawu fiszek) -->
        <article class="quiz-page" id="quiz-content" hidden>
            <a href="/quizzes.php" class="chip" id="quiz-category"></a>

            <!-- tytuł, ocena i okrągłe przyciski po prawej -->
            <div class="quiz-heading">
                <div>
                    <h1 id="quiz-title"></h1>
                    <p class="quiz-rating">
                        <span class="star-icon">★</span>
                        <span id="average">–</span><span id="rating-count"></span>
                        <span class="muted" id="play-count"></span>
                    </p>
                </div>

                <div class="quiz-heading-actions">
                    <a href="/editor.php" class="icon-button" id="edit-link" aria-label="Edytuj quiz" title="Edytuj quiz" hidden><?php echo svgIcon('edit'); ?></a>
                    <button class="icon-button" type="button" id="copy-link" aria-label="Kopiuj link" title="Kopiuj link"><?php echo svgIcon('link'); ?></button>
                </div>
            </div>

            <p class="quiz-description" id="quiz-description" hidden></p>

            <!-- wybór rozmiaru turnieju – kafelki (4, 8, 16...) wstawia js/quiz.js -->
            <div id="play-panel" hidden>
                <p class="size-label">Ile opcji w turnieju?</p>
                <div class="size-choice" id="sizes" role="radiogroup" aria-label="Rozmiar turnieju"></div>
            </div>

            <!-- duża karta z dwiema pierwszymi opcjami i granatowym paskiem na dole -->
            <div class="preview-card">
                <div class="preview-card-body" id="preview"></div>
                <p class="preview-card-footer" id="preview-footer"></p>
            </div>

            <div class="play-row">
                <p class="muted" id="quiz-champion"></p>
                <button class="button primary large" type="button" id="play-button" hidden><?php echo svgIcon('play', 'small'); ?> Graj</button>
            </div>

            <!-- autor quizu -->
            <section class="quiz-author-box">
                <span class="avatar" id="author-avatar">?</span>
                <div>
                    <a href="/profile.php" class="quiz-author-name" id="author-link"></a>
                    <p class="muted small-text" id="author-date"></p>
                </div>
            </section>

            <!-- ranking: białe wiersze wstawia js/quiz.js -->
            <section class="section">
                <div class="section-top">
                    <h2>Ranking</h2>
                    <span class="muted small-text">kolejność według wygranych turniejów</span>
                </div>
                <ol class="ranking-list" id="ranking-rows"></ol>
                <div class="center" id="ranking-more" hidden>
                    <button class="button ghost" type="button" id="ranking-button"></button>
                </div>
            </section>

            <!-- oceny i komentarze -->
            <section class="section ratings">
                <div class="section-top">
                    <h2>Oceny i komentarze</h2>
                </div>
                <p class="error-text" id="ratings-error" hidden></p>

                <div class="ratings-columns">
                    <div class="panel ratings-summary">
                        <div class="big-average" id="big-average">–</div>
                        <div class="stars-text" id="average-stars" aria-hidden="true"></div>
                        <p class="muted" id="rating-total"></p>
                        <!-- paski 5–1 gwiazdek wstawia js/quiz.js -->
                        <ul class="distribution" id="distribution"></ul>
                    </div>

                    <div class="panel ratings-form-column">
                        <!-- napis dla autora quizu albo niezalogowanego -->
                        <p class="info-box" id="rating-info" hidden></p>

                        <!-- formularz oceny – widzi go tylko zalogowany, który nie jest autorem -->
                        <form class="rating-form" id="rating-form" hidden>
                            <p class="field-label" id="rating-heading">Oceń ten quiz</p>

                            <!-- pięć gwiazdek do klikania wstawia js/quiz.js -->
                            <div class="star-picker" id="star-picker" role="radiogroup" aria-label="Ocena w gwiazdkach"></div>

                            <label class="field-label">
                                Komentarz (opcjonalnie)
                                <textarea class="field" id="rating-comment" maxlength="1000" rows="3" placeholder="Co myślisz o tym quizie?"></textarea>
                            </label>

                            <div class="error-box" id="rating-errors" role="alert" hidden></div>
                            <p class="success-text" id="rating-message" role="status" hidden></p>

                            <div class="form-buttons">
                                <button class="button primary" type="submit" id="send-rating">Dodaj ocenę</button>
                                <button class="button danger-ghost" type="button" id="delete-rating" hidden>Usuń ocenę</button>
                            </div>
                        </form>
                    </div>
                </div>

                <!-- komentarze wstawia js/quiz.js -->
                <ul class="comments" id="comments"></ul>
            </section>
        </article>
<?php include 'includes/footer.php'; ?>
