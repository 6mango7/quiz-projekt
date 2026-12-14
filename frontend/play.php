<?php
    $title = 'Gra';
    $page = 'play.php';
    $script = 'play.js';
    include 'includes/header.php';
?>
        <!-- "Losuję opcje..." albo błąd -->
        <div id="game-status"></div>

        <!-- plansza gry – pokazuje ją js/play.js po wczytaniu opcji -->
        <section class="game" id="game" hidden>
            <div class="game-top">
                <a href="/quizzes.php" class="game-title" id="game-title"></a>
                <div class="game-round">
                    <span class="chip" id="round-name"></span>
                    <span class="muted" id="duel-text"></span>
                </div>
            </div>

            <!-- cienki pasek postępu, szerokość ustawia js/play.js -->
            <div class="progress" aria-hidden="true">
                <div class="progress-fill" id="progress"></div>
            </div>

            <h1 class="game-question" id="game-question">Co wybierasz?</h1>
            <p class="round-banner" id="round-banner" aria-live="polite" hidden></p>

            <!-- dwa kafelki: obrazki i nazwy wpisuje js/play.js -->
            <div class="board">
                <button class="tile" type="button" id="tile-left">
                    <span id="left-image"></span>
                    <span class="tile-name" id="left-name"></span>
                    <span class="tile-key" aria-hidden="true">←</span>
                </button>
                <span class="board-versus">czy</span>
                <button class="tile" type="button" id="tile-right">
                    <span id="right-image"></span>
                    <span class="tile-name" id="right-name"></span>
                    <span class="tile-key" aria-hidden="true">→</span>
                </button>
            </div>

            <!-- licznik "1 / 15" z okrągłymi przyciskami ← → po bokach (działają jak strzałki na klawiaturze) -->
            <div class="game-controls">
                <button class="icon-button" type="button" id="arrow-left" aria-label="Wybierz lewą opcję"><?php echo svgIcon('arrow-left'); ?></button>
                <span class="game-counter" id="counter"></span>
                <button class="icon-button" type="button" id="arrow-right" aria-label="Wybierz prawą opcję"><?php echo svgIcon('arrow-right'); ?></button>
            </div>

            <div class="game-undo-wrap">
                <button class="button ghost small" type="button" id="undo-button" hidden><?php echo svgIcon('undo', 'small'); ?> Cofnij ostatni wybór</button>
            </div>

            <p class="muted center keyboard-hint">
                Kliknij kafelek albo użyj strzałek <kbd>←</kbd> <kbd>→</kbd> na klawiaturze (<kbd>Ctrl</kbd>+<kbd>Z</kbd> cofa).
            </p>
        </section>

        <!-- podsumowanie po finale – pokazuje je js/play.js -->
        <section class="summary" id="summary" hidden>
            <div class="summary-card">
                <span class="champion-badge" aria-hidden="true"><?php echo svgIcon('trophy'); ?></span>
                <p class="eyebrow">TWÓJ ZWYCIĘZCA</p>
                <div class="champion-showcase">
                    <span id="champion-image"></span>
                </div>
                <h1 id="champion-name"></h1>
                <p class="muted" id="summary-title"></p>

                <!-- wynik zapisany w bazie -->
                <p class="muted" id="saved-result">Zapisuję wynik...</p>

                <div class="stat-row">
                    <div class="stat">
                        <span class="stat-value" id="time">–</span>
                        <span class="stat-label">czas gry</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value" id="duel-count">–</span>
                        <span class="stat-label">wyborów</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value" id="per-choice">–</span>
                        <span class="stat-label">na wybór</span>
                    </div>
                </div>

                <div class="form-buttons center">
                    <a href="/quizzes.php" class="button primary large" id="play-again"><?php echo svgIcon('refresh', 'small'); ?> Zagraj jeszcze raz</a>
                    <a href="/quizzes.php" class="button secondary large" id="quiz-link">Ranking i oceny</a>
                    <button type="button" class="button ghost large" id="share-result"><?php echo svgIcon('share', 'small'); ?> Udostępnij wynik</button>
                </div>
            </div>

            <div class="card path-card">
                <div class="path-card-top">
                    <div>
                        <h2>Droga do zwycięstwa</h2>
                        <p class="muted">Opcje, które przegrały z Twoim zwycięzcą:</p>
                    </div>
                    <button type="button" class="button secondary small" id="bracket-button"><?php echo svgIcon('bracket', 'small'); ?> Drabinka</button>
                </div>
                <ol class="path" id="path"></ol>
            </div>
        </section>
<?php include 'includes/footer.php'; ?>
