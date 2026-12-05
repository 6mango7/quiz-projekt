<?php
    $title = 'Kontakt';
    $page = 'contact.php';
    $script = 'contact.js';
    include 'includes/header.php';
?>
        <section class="contact">
            <div class="card contact-card">
                <h1>Napisz do nas</h1>
                <p class="muted">Błąd na stronie, pomysł albo quiz, który nie powinien tu wisieć? Napisz – odpowiemy na podany e-mail.</p>

                <!-- po wysłaniu js/contact.js chowa formularz i pokazuje to pole -->
                <div class="success-box" id="sent" role="status" hidden>
                    <b>Dzięki za wiadomość!</b> Odpiszemy na adres <span id="sent-email"></span>.
                    <a href="/contact.php" class="button ghost small">Napisz kolejną</a>
                </div>

                <form class="form" id="contact-form">
                    <div class="form-row">
                        <label class="field-label">
                            Imię
                            <input class="field" type="text" name="name" maxlength="50">
                        </label>
                        <label class="field-label">
                            E-mail
                            <input class="field" type="email" name="email" maxlength="100">
                        </label>
                    </div>

                    <label class="field-label">
                        Temat
                        <select class="field" name="topic">
                            <option value="">– wybierz –</option>
                            <option value="pytanie">pytanie</option>
                            <option value="błąd na stronie">błąd na stronie</option>
                            <option value="zgłoszenie quizu">zgłoszenie quizu</option>
                            <option value="inne">inne</option>
                        </select>
                    </label>

                    <label class="field-label">
                        <span>Wiadomość (<span id="message-length">0</span>/3000)</span>
                        <textarea class="field" name="message" id="message" maxlength="3000" rows="6"></textarea>
                    </label>

                    <div class="error-box" id="errors" role="alert" hidden></div>

                    <div>
                        <button class="button primary large" type="submit">Wyślij</button>
                    </div>
                </form>
            </div>

            <aside class="card contact-info">
                <h2>Gdzie nas szukać</h2>
                <ul>
                    <li>
                        <span class="contact-icon" aria-hidden="true"><?php echo svgIcon('mail', 'small'); ?></span>
                        <div><span class="muted">E-mail</span><span>kontakt@quizownia.pl</span></div>
                    </li>
                    <li>
                        <span class="contact-icon" aria-hidden="true"><?php echo svgIcon('clock', 'small'); ?></span>
                        <div><span class="muted">Odpowiadamy</span><span>zwykle w ciągu 2 dni</span></div>
                    </li>
                    <li>
                        <span class="contact-icon" aria-hidden="true"><?php echo svgIcon('shield', 'small'); ?></span>
                        <div><span class="muted">Zgłoszenia quizów</span><span>sprawdzamy w pierwszej kolejności</span></div>
                    </li>
                </ul>
                <p class="muted">
                    Chcesz wiedzieć, kto zrobił tę stronę? Zajrzyj do zakładki <a href="/authors.php">O autorach</a>.
                </p>
            </aside>
        </section>
<?php include 'includes/footer.php'; ?>
