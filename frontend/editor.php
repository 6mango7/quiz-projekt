<?php
    $title = 'nowy quiz';
    $page = 'editor.php';
    include 'includes/header.php';
?>
        <section>
            <div id="errors" role="alert"></div>
            <form class="card" id="editor" inert>
                <h1 id="heading">nowy quiz</h1>
                <label>
                    tytuł
                    <input class="field" type="text" id="title" maxlength="100" placeholder="np. najlepsza pizza">
                </label>
                <label>
                    opis
                    <textarea class="field" id="description" maxlength="1000" placeholder="o co chodzi w tym quizie? (nieobowiązkowe)"></textarea>
                </label>
                <label>
                    kategoria
                    <select class="field" id="category">
                        <option value="0">- wybierz kategorię -</option>
                    </select>
                </label>
                <div id="options">
                    <h2>opcje <span class="badge" id="options-info" role="status"></span></h2>
                    <ol id="option-list"></ol>
                    <div id="add-option">
                        <label>
                            nazwa nowej opcji
                            <input class="field" type="text" id="new-option" maxlength="60" placeholder="np. margherita" onkeydown="newOptionKey(event)">
                        </label>
                        <button class="button" type="button" onclick="addOption()">+ dodaj</button>
                    </div>
                    <p class="muted">Co najmniej 4 opcje, najwyżej 64. Wpisz nazwę opcji i kliknij "+ dodaj" albo naciśnij Enter.</p>
                </div>
                <div id="editor-buttons">
                    <button class="button yellow" type="submit" id="save">opublikuj</button>
                    <a id="cancel" href="index.php">anuluj</a>
                </div>
                <!-- widoczne tylko przy edycji quizu -->
                <div id="delete-zone">
                    <p class="muted">Usunięcie quizu kasuje też jego ranking, oceny i komentarze. Tego nie da się cofnąć.</p>
                    <button class="button red" type="button" id="delete-quiz">usuń quiz</button>
                </div>
            </form>
        </section>
        <!-- okno z emoji, pokazuje je JavaScript -->
        <dialog class="card" id="emoji-window" aria-labelledby="emoji-title">
            <div id="emoji-top">
                <h2 id="emoji-title">wybierz emoji</h2>
                <button class="button" type="button" onclick="closeEmoji()">zamknij</button>
            </div>
            <div id="emoji-list">
            </div>
        </dialog>
        <dialog class="card confirm-dialog" id="delete-quiz-dialog" aria-labelledby="delete-quiz-title">
            <form method="dialog">
                <h2 id="delete-quiz-title">Usunąć quiz na zawsze?</h2>
                <button class="button" value="cancel" autofocus>anuluj</button>
                <button class="button red" value="delete">usuń quiz</button>
            </form>
        </dialog>
<?php include 'includes/footer.php'; ?>
    <!-- najpierw wygląd, potem komunikacja z bazą (ona uruchamia edytor) -->
    <script src="js/common.js"></script>
    <script src="js/editor.js"></script>
    <script src="js/editor-api.js" defer></script>
</body>
</html>
