<?php
    $title = 'Quizy „to czy to?”';
    $page = 'index.php';
    $script = 'home.js';
    include 'includes/header.php';
?>
        <!-- ---------- powitanie ---------- -->
        <section class="hero">
            <p class="eyebrow">QUIZY W FORMIE TURNIEJU</p>
            <h1>To czy to? Wybieraj, aż zostanie jeden.</h1>
            <p class="hero-lead">
                Dwie opcje na ekranie – Ty wybierasz lepszą. Zwycięzcy przechodzą dalej, aż do finału.
                Zagraj w quizy innych albo stwórz własny.
            </p>

            <!-- wyszukiwarka wysyła formularz na listę quizów: quizzes.php?search=... -->
            <form class="search-bar" action="/quizzes.php" method="get" role="search">
                <?php echo svgIcon('search', 'search-icon'); ?>
                <input type="search" name="search" placeholder="Szukaj quizu, np. pizza" aria-label="Szukaj quizu">
                <button class="button primary small" type="submit">Szukaj</button>
            </form>

            <div class="hero-buttons">
                <a href="/quizzes.php" class="button primary large">Przeglądaj quizy</a>
                <a href="/editor.php" class="button secondary large">Stwórz quiz</a>
                <button type="button" class="button ghost large" id="random-quiz"><?php echo svgIcon('shuffle', 'small'); ?> Losowy quiz</button>
            </div>
        </section>

        <!-- ---------- duże kafle z parami emoji (na telefonie przewijają się w bok) ---------- -->
        <section class="carousel" aria-label="Popularne kategorie">
            <a href="/quizzes.php?category=1" class="carousel-tile tile-blue">
                <span class="carousel-title">Jedzenie</span>
                <span class="carousel-pair" aria-hidden="true">
                    <img src="/img/emoji/1f355.svg" alt="">
                    <span class="versus">czy</span>
                    <img src="/img/emoji/1f363.svg" alt="">
                </span>
            </a>

            <a href="/quizzes.php?category=2" class="carousel-tile tile-green">
                <span class="carousel-title">Zwierzęta</span>
                <span class="carousel-pair" aria-hidden="true">
                    <img src="/img/emoji/1f415.svg" alt="">
                    <span class="versus">czy</span>
                    <img src="/img/emoji/1f408.svg" alt="">
                </span>
            </a>

            <a href="/quizzes.php?category=5" class="carousel-tile tile-teal">
                <span class="carousel-title">Podróże</span>
                <span class="carousel-pair" aria-hidden="true">
                    <img src="/img/emoji/1f3d6.svg" alt="">
                    <span class="versus">czy</span>
                    <img src="/img/emoji/1f3d4.svg" alt="">
                </span>
            </a>

            <a href="/quizzes.php?search=deser" class="carousel-tile tile-gray">
                <span class="carousel-title">Słodycze</span>
                <span class="carousel-pair" aria-hidden="true">
                    <img src="/img/emoji/1f369.svg" alt="">
                    <span class="versus">czy</span>
                    <img src="/img/emoji/1f366.svg" alt="">
                </span>
            </a>
        </section>

        <!-- tu js/home.js wstawia szkielety ładowania albo błąd z przyciskiem "Spróbuj ponownie" -->
        <div id="home-status"></div>

        <!-- ---------- popularne i nowe quizy (zaraz pod kaflami, żeby od razu można było grać) ---------- -->
        <div id="home-lists" hidden>
            <section class="section">
                <div class="section-top">
                    <h2>Popularne</h2>
                    <a href="/quizzes.php?sort=popular" class="see-all">Zobacz wszystkie</a>
                </div>
                <!-- karty quizów wstawia js/home.js -->
                <div id="popular"></div>
            </section>

            <section class="section">
                <div class="section-top">
                    <h2>Nowe</h2>
                    <a href="/quizzes.php?sort=new" class="see-all">Zobacz wszystkie</a>
                </div>
                <div id="newest"></div>
            </section>
        </div>

        <!-- ---------- kategorie (wstawia js/home.js, sekcja jest ukryta, dopóki ich nie wczyta) ---------- -->
        <section class="section" id="categories-section" hidden>
            <div class="section-top">
                <h2>Kategorie</h2>
            </div>
            <div class="category-chips" id="categories"></div>
        </section>

        <!-- ---------- trzy sekcje "jak to działa": tekst i makieta UI na przemian ---------- -->
        <section class="feature">
            <div class="feature-text">
                <p class="eyebrow">WYBIERZ QUIZ</p>
                <h2>Quizy o wszystkim</h2>
                <p>Jedzenie, zwierzęta, filmy, gry – albo coś zupełnie innego. Każdy quiz to turniej od 4 do 64 opcji.</p>
                <a href="/quizzes.php" class="button secondary">Zobacz wszystkie quizy</a>
            </div>
            <div class="feature-picture tile-blue" aria-hidden="true">
                <div class="mockup-stack">
                    <div class="mockup-card mockup-back-left">
                        <img src="/img/emoji/1f415.svg" alt="">
                        <span>Zwierzęta</span>
                    </div>
                    <div class="mockup-card mockup-front">
                        <div class="mockup-cover">
                            <img src="/img/emoji/1f355.svg" alt="">
                            <span class="versus small">czy</span>
                            <img src="/img/emoji/1f363.svg" alt="">
                        </div>
                        <span class="mockup-title">Jedzenie świata</span>
                        <span class="mockup-meta">16 opcji · ★ 4,8</span>
                    </div>
                    <div class="mockup-card mockup-back-right">
                        <img src="/img/emoji/1f3ac.svg" alt="">
                        <span>Filmy</span>
                    </div>
                </div>
            </div>
        </section>

        <section class="feature reverse">
            <div class="feature-text">
                <p class="eyebrow">KLIKAJ LEPSZĄ OPCJĘ</p>
                <h2>Dwie opcje, jeden wybór</h2>
                <p>Klikaj myszką albo używaj strzałek ← → na klawiaturze. Zwycięzcy przechodzą dalej, aż do finału.</p>
                <a href="/quizzes.php?sort=popular" class="button primary">Zagraj teraz</a>
            </div>
            <div class="feature-picture tile-green" aria-hidden="true">
                <div class="mockup-duel">
                    <div class="mockup-tile chosen">
                        <span class="mockup-check"><?php echo svgIcon('check', 'small'); ?></span>
                        <img src="/img/emoji/1f369.svg" alt="">
                        <span>Pączek</span>
                    </div>
                    <span class="versus">czy</span>
                    <div class="mockup-tile dimmed">
                        <img src="/img/emoji/1f366.svg" alt="">
                        <span>Lody</span>
                    </div>
                </div>
            </div>
        </section>

        <section class="feature">
            <div class="feature-text">
                <p class="eyebrow">POZNAJ ZWYCIĘZCĘ</p>
                <h2>Porównaj się z innymi</h2>
                <p>Zobacz, jak Twój wybór wypada w rankingu wszystkich graczy – albo stwórz własny quiz dla znajomych.</p>
                <a href="/editor.php" class="button secondary">Stwórz własny quiz</a>
            </div>
            <div class="feature-picture tile-teal" aria-hidden="true">
                <div class="mockup-ranking">
                    <div class="mockup-rank-row">
                        <span class="place gold">1</span>
                        <img src="/img/emoji/1f355.svg" alt="">
                        <div class="mockup-rank-bar"><span style="width: 88%"></span></div>
                        <b>88%</b>
                    </div>
                    <div class="mockup-rank-row">
                        <span class="place silver">2</span>
                        <img src="/img/emoji/1f363.svg" alt="">
                        <div class="mockup-rank-bar"><span style="width: 72%"></span></div>
                        <b>72%</b>
                    </div>
                    <div class="mockup-rank-row">
                        <span class="place bronze">3</span>
                        <img src="/img/emoji/1f354.svg" alt="">
                        <div class="mockup-rank-bar"><span style="width: 59%"></span></div>
                        <b>59%</b>
                    </div>
                </div>
            </div>
        </section>

        <!-- ---------- zachęta na dole ---------- -->
        <section class="cta">
            <div>
                <h2>Masz pomysł na własny quiz?</h2>
                <p>Dodaj od 4 do 64 opcji, wybierz emoji albo wgraj zdjęcia i zaproś znajomych do gry.</p>
            </div>
            <a href="/editor.php" class="button white large">Stwórz quiz</a>
        </section>
<?php include 'includes/footer.php'; ?>
