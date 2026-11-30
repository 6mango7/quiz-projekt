<?php
    $title = 'kontakt';
    $page = 'contact.php';
    include 'includes/header.php';
?>
        <div id="contact-columns">
            <section class="card">
                <h1 class="card-header color-5">napisz do nas</h1>
                <form id="contact" method="post">
                    <p>Błąd na stronie, pomysł albo quiz, który nie powinien tu wisieć? Napisz - odpowiemy na podany e-mail.</p>
                    <label>
                        imię
                        <input class="field" type="text" id="name" name="name" required maxlength="50">
                    </label>
                    <label>
                        e-mail
                        <input class="field" type="email" id="email" name="email" required maxlength="100">
                    </label>
                    <label>
                        temat
                        <select class="field" id="topic" name="topic" required>
                            <option value="">- wybierz -</option>
                            <option>pytanie</option>
                            <option>błąd na stronie</option>
                            <option>zgłoszenie quizu</option>
                            <option>inne</option>
                        </select>
                    </label>
                    <label>
                        wiadomość
                        <textarea class="field" id="message" name="message" required maxlength="3000"></textarea>
                    </label>
                    <div id="errors" role="alert"></div>
                    <div>
                        <button class="button yellow" type="submit">wyślij</button>
                    </div>
                </form>
            </section>
            <aside class="card" id="contact-info">
                <h2>gdzie nas szukać</h2>
                <ul>
                    <li><span class="info-label">e-mail</span> kontakt@quizownia.pl</li>
                    <li><span class="info-label">odpowiadamy</span> zwykle w ciągu 2 dni</li>
                    <li><span class="info-label">zgłoszenia quizów</span> sprawdzamy w pierwszej kolejności</li>
                </ul>
                <p class="muted">Chcesz wiedzieć, kto zrobił tę stronę? Zajrzyj do zakładki <a href="authors.php">o autorach</a>.</p>
            </aside>
        </div>
<?php include 'includes/footer.php'; ?>
    <!-- najpierw wygląd, potem komunikacja z bazą -->
    <script src="js/contact.js"></script>
    <script src="js/contact-api.js" defer></script>
</body>
</html>
