<?php
    // editor.php – nowy quiz, editor.php?id=5 – edycja quizu
    if (isset($_GET['id'])) {
        $title = 'Edycja quizu';
    } else {
        $title = 'Nowy quiz';
    }
    $page = 'editor.php';
    $script = 'editor.js';
    include 'includes/header.php';
?>
        <!-- "Ładuję..." -->
        <div id="editor-status"></div>

        <!-- edytor – pokazuje go js/editor.js, gdy wiadomo, że ktoś jest zalogowany -->
        <section class="editor" id="editor" hidden>
            <div class="page-heading">
                <h1 id="editor-heading">Nowy quiz</h1>
            </div>

            <form id="editor-form">
                <div class="error-box" id="errors" role="alert" hidden></div>

                <div class="card editor-card">
                    <h2>Informacje</h2>

                    <label class="field-label">
                        Tytuł
                        <input class="field" type="text" id="title" maxlength="100" placeholder="np. Najlepsze jedzenie świata">
                    </label>

                    <label class="field-label">
                        Opis (opcjonalnie)
                        <textarea class="field" id="description" maxlength="1000" rows="3" placeholder="O co chodzi w tym quizie?"></textarea>
                    </label>

                    <label class="field-label">
                        Kategoria
                        <!-- kategorie z bazy dopisuje js/editor.js -->
                        <select class="field" id="category">
                            <option value="">– wybierz –</option>
                        </select>
                    </label>
                </div>

                <div class="card editor-card">
                    <div class="section-top">
                        <h2>Opcje</h2>
                        <span class="chip" id="options-info"></span>
                    </div>
                    <p class="muted">Od 4 do 64 opcji. Każda może mieć emoji albo zdjęcie (możesz też przeciągnąć plik na wiersz opcji lub zmieniać kolejność chwytając za uchwyt).</p>

                    <div class="milestones" id="milestones" aria-label="Odblokowane rozmiary turnieju">
                        <span class="milestones-label">Rozmiary turnieju:</span>
                        <span class="milestone" data-threshold="4">4</span>
                        <span class="milestone" data-threshold="8">8</span>
                        <span class="milestone" data-threshold="16">16</span>
                        <span class="milestone" data-threshold="32">32</span>
                        <span class="milestone" data-threshold="64">64</span>
                    </div>

                    <div class="add-option">
                        <input class="field" type="text" id="new-option" placeholder="Nazwa nowej opcji (kilka naraz – oddziel przecinkami)" aria-label="Nazwa nowej opcji">
                        <button class="button primary" type="button" id="add-option"><?php echo svgIcon('plus', 'small'); ?> Dodaj</button>
                    </div>

                    <!-- lista opcji – rysuje ją js/editor.js -->
                    <ol class="option-list" id="option-list"></ol>
                    <p class="empty" id="no-options">Nie ma jeszcze żadnych opcji. Dodaj pierwszą powyżej.</p>
                </div>

                <div class="editor-bottom">
                    <div class="form-buttons">
                        <button class="button primary large" type="submit" id="save">Utwórz quiz</button>
                        <a href="/profile.php" class="button ghost large" id="cancel">Anuluj</a>
                    </div>
                    <button class="button danger-ghost" type="button" id="delete-quiz" hidden>Usuń quiz</button>
                </div>
            </form>
        </section>
<?php include 'includes/footer.php'; ?>
