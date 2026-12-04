<?php
    $title = 'Profil';
    $page = 'profile.php';
    $script = 'profile.js';
    include 'includes/header.php';
?>
        <!-- "Ładuję..." albo błąd -->
        <div id="profile-status"></div>

        <!-- treść profilu – pokazuje ją js/profile.js po wczytaniu danych -->
        <div id="profile-content" hidden>
            <section class="profile-head-card card">
                <div class="profile-banner" id="profile-banner" aria-hidden="true"></div>
                <div class="profile-head">
                    <span class="avatar large" id="avatar">?</span>
                    <div class="profile-text">
                        <h1 id="profile-login"></h1>
                        <p class="muted" id="member-since"></p>
                        <p id="profile-description" hidden></p>
                    </div>
                    <!-- widoczne tylko na własnym profilu -->
                    <div class="form-buttons" id="own-buttons" hidden>
                        <a href="/editor.php" class="button primary"><?php echo svgIcon('plus', 'small'); ?> Nowy quiz</a>
                        <a href="/settings.php" class="button ghost">Ustawienia</a>
                    </div>
                </div>
            </section>

            <div class="stat-cards">
                <div class="stat card">
                    <span class="stat-icon" aria-hidden="true"><?php echo svgIcon('layers', 'small'); ?></span>
                    <span class="stat-value" id="quiz-count">–</span>
                    <span class="stat-label">quizy</span>
                </div>
                <div class="stat card">
                    <span class="stat-icon" aria-hidden="true"><?php echo svgIcon('gamepad', 'small'); ?></span>
                    <span class="stat-value" id="play-count">–</span>
                    <span class="stat-label">gier w te quizy</span>
                </div>
                <div class="stat card">
                    <span class="stat-icon" aria-hidden="true"><?php echo svgIcon('star', 'small'); ?></span>
                    <span class="stat-value" id="average">–</span>
                    <span class="stat-label">średnia ocen</span>
                </div>
                <div class="stat card">
                    <span class="stat-icon" aria-hidden="true"><?php echo svgIcon('message', 'small'); ?></span>
                    <span class="stat-value" id="ratings-given">–</span>
                    <span class="stat-label">wystawione oceny</span>
                </div>
            </div>

            <section class="section">
                <div class="section-top">
                    <h2>Quizy</h2>
                </div>
                <!-- karty quizów wstawia js/profile.js -->
                <div id="profile-quizzes"></div>
            </section>

            <section class="section">
                <div class="section-top">
                    <h2>Ostatnie oceny</h2>
                </div>
                <!-- oceny wstawia js/profile.js -->
                <ul class="profile-ratings" id="last-ratings"></ul>
            </section>
        </div>
<?php include 'includes/footer.php'; ?>
