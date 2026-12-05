// Edytor quizu: nowy quiz (editor.php) albo edycja istniejącego (editor.php?id=5).
// Tylko dla zalogowanych.
// Dane: categories.php, quiz-editor.php?id=5 (edycja), zapis: save-quiz.php, usunięcie: delete-quiz.php.
//
// Lista opcji w edytorze – jedna opcja wygląda tak:
// {
//   id: 0,            // 0 – nowa opcja, liczba – opcja zapisana już w bazie
//   name: "pizza",
//   image: "none",    // "none" – bez obrazka, "keep" – zostaw obrazek z bazy,
//                     // "emoji:1f355" – wybrane emoji, "file" – nowe zdjęcie z dysku
//   file: null,       // wybrany plik ze zdjęciem (tylko gdy image === "file")
//   preview: null     // adres obrazka do podglądu albo null
// }
let options = [];

const quizId = getParam('id'); // pusty napis = nowy quiz
const MIN_OPTIONS = 4;
const MAX_OPTIONS = 64;

let emojiCodes = null; // lista kodów emoji – wczytujemy ją przy pierwszym otwarciu okienka
let dragIndex = null;  // numer przeciąganej opcji przy drag & drop
let isDirty = false;   // czy użytkownik wprowadził niezapisane zmiany

function markDirty() {
    isDirty = true;
}

window.addEventListener('beforeunload', function (event) {
    if (isDirty) {
        event.preventDefault();
        event.returnValue = '';
    }
});

document.getElementById('title').oninput = markDirty;
document.getElementById('description').oninput = markDirty;
document.getElementById('category').onchange = markDirty;

// startPage wywołuje header.js, gdy już wie, kto jest zalogowany
function startPage(user) {
    if (user === null) {
        showLoginRequired('Zaloguj się, żeby tworzyć i edytować quizy.');
        return;
    }

    loadEditor();
}

// Wczytuje kategorie, a przy edycji także quiz
async function loadEditor() {
    const status = document.getElementById('editor-status');
    status.appendChild(makeLoading('Ładuję edytor...'));

    const categories = await api('categories.php');
    if (categories.ok) {
        const select = document.getElementById('category');
        for (let i = 0; i < categories.data.length; i++) {
            const option = makeElement('option', '', categories.data[i].name);
            option.value = categories.data[i].id;
            select.appendChild(option);
        }
    }

    if (quizId !== '') {
        const result = await api('quiz-editor.php?id=' + encodeURIComponent(quizId));

        if (result.status === 401) {
            showLoginRequired('Zaloguj się, żeby tworzyć i edytować quizy.');
            return;
        }

        if (!result.ok) {
            // 403 – nie Twój quiz, 404 – nie ma takiego quizu
            showPageMessage('Ups', result.data.errors.join(' '), '/profile.php', 'Mój profil');
            return;
        }

        fillEditor(result.data);
    }

    status.innerHTML = '';
    drawOptions();
    document.getElementById('editor').hidden = false;
}

// Wpisuje dane quizu do formularza (tryb edycji).
// quiz wygląda np. tak: { id: 1, title: "...", description: "..." albo null, category: { id: 1, name: "jedzenie" },
//                         options: [{ id: 5, name: "pizza", image: "img/emoji/1f355.svg" }, ...] }
function fillEditor(quiz) {
    document.title = 'Edycja: ' + quiz.title + ' – Quizownia';
    document.getElementById('editor-heading').textContent = 'Edycja quizu';
    document.getElementById('save').textContent = 'Zapisz zmiany';
    document.getElementById('cancel').href = '/quiz.php?id=' + quiz.id;
    document.getElementById('delete-quiz').hidden = false;

    document.getElementById('title').value = quiz.title;
    document.getElementById('description').value = quiz.description || '';
    document.getElementById('category').value = quiz.category.id;

    options = [];
    for (let i = 0; i < quiz.options.length; i++) {
        const option = quiz.options[i];

        if (option.image !== null) {
            options.push({ id: option.id, name: option.name, image: 'keep', file: null, preview: option.image });
        } else {
            options.push({ id: option.id, name: option.name, image: 'none', file: null, preview: null });
        }
    }
}

// ============================================================
//  LISTA OPCJI
// ============================================================

// Rysuje całą listę opcji od nowa na podstawie tablicy options
function drawOptions() {
    const list = document.getElementById('option-list');
    list.innerHTML = '';

    for (let i = 0; i < options.length; i++) {
        list.appendChild(makeOptionRow(i));
    }

    document.getElementById('no-options').hidden = options.length > 0;

    // plakietka obok napisu "Opcje", np. "3 opcje – dodaj jeszcze 1"
    let info = options.length + ' ' + plural(options.length, 'opcja', 'opcje', 'opcji');
    const chip = document.getElementById('options-info');
    if (options.length < MIN_OPTIONS) {
        info = info + ' – dodaj jeszcze ' + (MIN_OPTIONS - options.length);
        chip.className = 'chip warning';
    } else {
        chip.className = 'chip';
    }
    chip.textContent = info;

    // podświetlamy odblokowane rozmiary turnieju (4, 8, 16, 32, 64)
    const milestones = document.querySelectorAll('#milestones .milestone');
    for (let i = 0; i < milestones.length; i++) {
        const threshold = Number(milestones[i].dataset.threshold);
        milestones[i].classList.toggle('unlocked', options.length >= threshold);
    }
}

// Jeden wiersz listy: uchwyt drag&drop, numer, obrazek, nazwa, przyciski
function makeOptionRow(index) {
    const option = options[index];
    const row = makeElement('li', 'option-row');
    row.draggable = true;

    row.ondragstart = function (event) {
        dragIndex = index;
        row.classList.add('dragging');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
    };

    row.ondragend = function () {
        dragIndex = null;
        row.classList.remove('dragging');
    };

    row.ondragover = function (event) {
        event.preventDefault();
        row.classList.add('drag-over');
    };

    row.ondragleave = function () {
        row.classList.remove('drag-over');
    };

    row.ondrop = function (event) {
        event.preventDefault();
        row.classList.remove('drag-over');

        // upuszczenie pliku ze zdjęciem bezpośrednio na wiersz opcji
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
            const file = event.dataTransfer.files[0];
            if (file.type && file.type.startsWith('image/')) {
                choosePhoto(index, file);
                showToast('Dodano zdjęcie do opcji „' + option.name + '”.');
            }
            return;
        }

        // przeciągnięcie innej opcji – zmiana kolejności
        if (dragIndex !== null && dragIndex !== index) {
            const moved = options.splice(dragIndex, 1)[0];
            options.splice(index, 0, moved);
            dragIndex = null;
            markDirty();
            drawOptions();
        }
    };

    const grip = makeElement('span', 'option-grip');
    grip.setAttribute('aria-hidden', 'true');
    grip.title = 'Przeciągnij, żeby zmienić kolejność';
    grip.appendChild(makeIcon('grip', 'small'));
    row.appendChild(grip);

    row.appendChild(makeElement('span', 'option-number', index + 1));

    // obrazek (kliknięcie otwiera wybór emoji) albo pusty kwadrat z plusem
    const preview = makeElement('button', 'option-preview');
    preview.type = 'button';
    preview.setAttribute('aria-label', 'Wybierz emoji dla opcji ' + (index + 1));
    preview.onclick = function () {
        openEmojiPicker(index);
    };
    if (option.preview !== null) {
        preview.appendChild(makeOptionImage({ name: option.name, image: option.preview }, 'medium'));
    } else {
        preview.appendChild(makeElement('span', 'option-image medium empty-image', '+'));
    }
    row.appendChild(preview);

    // nazwa opcji – można ją poprawić
    const name = makeElement('input', 'field option-name');
    name.type = 'text';
    name.maxLength = 60;
    name.value = option.name;
    name.setAttribute('aria-label', 'Nazwa opcji ' + (index + 1));
    name.oninput = function () {
        options[index].name = name.value;
        markDirty();
    };
    row.appendChild(name);

    // przyciski
    const buttons = makeElement('div', 'option-buttons');

    buttons.appendChild(makeSmallButton('button ghost small', 'Emoji', '', function () {
        openEmojiPicker(index);
    }));

    // "Zdjęcie" to etykieta z ukrytym polem wyboru pliku w środku
    const photo = makeElement('label', 'button ghost small file-button', 'Zdjęcie');
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/jpeg,image/png,image/gif,image/webp';
    fileInput.onchange = function () {
        choosePhoto(index, fileInput.files[0]);
    };
    photo.appendChild(fileInput);
    buttons.appendChild(photo);

    if (option.preview !== null) {
        buttons.appendChild(makeSmallButton('button ghost small', 'Bez obrazka', '', function () {
            options[index].image = 'none';
            options[index].file = null;
            options[index].preview = null;
            markDirty();
            drawOptions();
        }));
    }

    buttons.appendChild(makeIconButton('icon-button small', 'arrow-up', 'Przesuń w górę', function () {
        moveOption(index, -1);
    }));
    buttons.appendChild(makeIconButton('icon-button small', 'arrow-down', 'Przesuń w dół', function () {
        moveOption(index, 1);
    }));
    buttons.appendChild(makeIconButton('icon-button small danger', 'x', 'Usuń opcję ' + (index + 1), function () {
        options.splice(index, 1); // usuwa 1 element z miejsca index
        markDirty();
        drawOptions();
    }));

    row.appendChild(buttons);
    return row;
}

// Przycisk z tekstem, opisem dla czytników ekranu (label) i funkcją po kliknięciu
function makeSmallButton(className, text, label, onClick) {
    const button = makeElement('button', className, text);
    button.type = 'button';
    if (label !== '') {
        button.setAttribute('aria-label', label);
    }
    button.onclick = onClick;
    return button;
}

// Okrągły przycisk z ikoną SVG
function makeIconButton(className, iconName, label, onClick) {
    const button = makeElement('button', className);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.appendChild(makeIcon(iconName, 'small'));
    button.onclick = onClick;
    return button;
}

// Dodaje nowe opcje z pola "nazwa nowej opcji".
// Można wpisać kilka naraz, oddzielając je przecinkami, np. "pizza, sushi, kebab".
function addOptions() {
    const field = document.getElementById('new-option');
    const names = field.value.split(',');
    let tooMany = false;

    for (let i = 0; i < names.length; i++) {
        const name = names[i].trim();

        if (name === '') {
            continue; // pusty kawałek, np. po dwóch przecinkach – pomijamy
        }

        if (options.length >= MAX_OPTIONS) {
            tooMany = true;
        } else {
            options.push({ id: 0, name: name, image: 'none', file: null, preview: null });
        }
    }

    if (tooMany) {
        showErrors(document.getElementById('errors'), ['Quiz może mieć najwyżej ' + MAX_OPTIONS + ' opcje.']);
    }

    field.value = '';
    field.focus();
    markDirty();
    drawOptions();
}

document.getElementById('add-option').onclick = addOptions;

// Enter w polu nowej opcji dodaje opcję (zamiast wysyłać cały formularz)
document.getElementById('new-option').onkeydown = function (event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        addOptions();
    }
};

// Przesuwa opcję o jedno miejsce w górę (-1) albo w dół (+1)
function moveOption(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= options.length) {
        return;
    }

    const temp = options[index];
    options[index] = options[target];
    options[target] = temp;
    markDirty();
    drawOptions();
}

// Zdjęcie wybrane z dysku – zapamiętujemy plik i robimy podgląd
function choosePhoto(index, file) {
    if (file === undefined) {
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showErrors(document.getElementById('errors'), ['Zdjęcie jest za duże – najwyżej 5 MB.']);
        return;
    }

    options[index].image = 'file';
    options[index].file = file;
    // URL.createObjectURL robi tymczasowy adres "blob:..." do podglądu pliku z dysku
    options[index].preview = URL.createObjectURL(file);
    markDirty();
    drawOptions();
}

// ============================================================
//  WYBÓR EMOJI
// ============================================================

// Przypisuje kod emoji (z Unicode) do prostej kategorii w oknie wyboru
function emojiCategory(code) {
    const num = parseInt(code, 16);

    // Jedzenie i napoje
    if ((num >= 0x1f32d && num <= 0x1f37f) || (num >= 0x1f950 && num <= 0x1f9c7) || code === '1fad0' || code === '2615') {
        return 'food';
    }
    // Zwierzęta
    if ((num >= 0x1f405 && num <= 0x1f43e) || (num >= 0x1f981 && num <= 0x1f9a6)) {
        return 'animals';
    }
    // Sport, gry i muzyka
    if ((num >= 0x1f3a4 && num <= 0x1f3d2) || code === '1f0cf' || code === '1f93e' || code === '1f941' || code === '1f94a' || code === '1f94c' || code === '26bd' || code === '26be' || code === '265f' || code === '26f7' || code === '26f8') {
        return 'fun';
    }
    // Podróże, przyroda i pojazdy
    if ((num >= 0x1f3d4 && num <= 0x1f3f0) || (num >= 0x1f300 && num <= 0x1f30d) || (num >= 0x1f5fa && num <= 0x1f5fd) || (num >= 0x1f680 && num <= 0x1f6f7) || code === '2708' || code === '2600' || code === '2744') {
        return 'travel';
    }
    // Twarze, gesty i emocje
    if ((num >= 0x1f602 && num <= 0x1f64f) || (num >= 0x1f914 && num <= 0x1f92f) || code === '1f973' || (num >= 0x1f440 && num <= 0x1f4af) || code === '2764' || code === '1f525' || code === '2728' || code === '2b50') {
        return 'faces';
    }

    return 'other';
}

// Otwiera okienko z emoji dla opcji o podanym numerze.
// Lista kodów jest w pliku img/emoji/lista.json, np. ["1f355", "1f363", ...]
async function openEmojiPicker(index) {
    const container = makeElement('div', 'emoji-picker');
    const filters = makeElement('div', 'emoji-filters');
    const grid = makeElement('div', 'emoji-grid');
    container.appendChild(filters);
    container.appendChild(grid);
    openModal('Wybierz emoji', container);

    // listę wczytujemy tylko za pierwszym razem
    if (emojiCodes === null) {
        grid.appendChild(makeLoading('Ładuję...'));
        try {
            const response = await fetch('/img/emoji/lista.json');
            emojiCodes = await response.json();
        } catch (error) {
            grid.innerHTML = '';
            grid.appendChild(makeElement('p', 'error-text', 'Nie udało się wczytać emoji. Zamknij okno i spróbuj jeszcze raz.'));
            return;
        }
        grid.innerHTML = '';
    }

    const categories = [
        { id: 'all',     label: 'Wszystkie' },
        { id: 'food',    label: 'Jedzenie' },
        { id: 'animals', label: 'Zwierzęta' },
        { id: 'fun',     label: 'Sport i gry' },
        { id: 'travel',  label: 'Podróże' },
        { id: 'faces',   label: 'Emocje' },
        { id: 'other',   label: 'Inne' },
    ];
    let activeCategory = 'all';

    function renderGrid() {
        grid.innerHTML = '';
        for (let i = 0; i < emojiCodes.length; i++) {
            const code = emojiCodes[i];
            if (activeCategory !== 'all' && emojiCategory(code) !== activeCategory) {
                continue;
            }

            const button = makeElement('button', 'emoji-button');
            button.type = 'button';

            const img = document.createElement('img');
            img.src = '/img/emoji/' + code + '.svg';
            img.alt = 'emoji ' + code;
            img.loading = 'lazy';
            button.appendChild(img);

            button.onclick = function () {
                options[index].image = 'emoji:' + code;
                options[index].file = null;
                options[index].preview = 'img/emoji/' + code + '.svg';
                markDirty();
                closeModal();
                drawOptions();
            };

            grid.appendChild(button);
        }
    }

    for (let i = 0; i < categories.length; i++) {
        const cat = categories[i];
        const btn = makeElement('button', cat.id === 'all' ? 'emoji-filter active' : 'emoji-filter', cat.label);
        btn.type = 'button';
        btn.onclick = function () {
            activeCategory = cat.id;
            const allButtons = filters.querySelectorAll('.emoji-filter');
            for (let j = 0; j < allButtons.length; j++) {
                allButtons[j].classList.remove('active');
            }
            btn.classList.add('active');
            renderGrid();
        };
        filters.appendChild(btn);
    }

    renderGrid();
}

// ============================================================
//  ZAPIS I USUNIĘCIE
// ============================================================

// Zapis quizu – wysyłamy formularz (FormData), bo mogą być w nim zdjęcia
document.getElementById('editor-form').onsubmit = async function (event) {
    event.preventDefault(); // bez tego przeglądarka przeładowałaby stronę

    const saveButton = document.getElementById('save');
    const errors = document.getElementById('errors');
    saveButton.disabled = true;
    showErrors(errors, []);

    const data = new FormData();
    data.set('id', quizId || '0');
    data.set('title', document.getElementById('title').value);
    data.set('description', document.getElementById('description').value);
    data.set('category', document.getElementById('category').value);

    // opcje idą jako tekst JSON, a zdjęcia jako osobne pola photo0, photo1, ...
    const list = [];
    for (let i = 0; i < options.length; i++) {
        list.push({ id: options[i].id, name: options[i].name, image: options[i].image });

        if (options[i].image === 'file') {
            data.set('photo' + i, options[i].file);
        }
    }
    data.set('options', JSON.stringify(list));

    const result = await api('save-quiz.php', data);

    if (result.ok) {
        isDirty = false;
        location.href = '/quiz.php?id=' + result.data.id; // po zapisie – na stronę quizu
        return;
    }

    if (result.status === 401) {
        showLoginRequired('Zaloguj się, żeby tworzyć i edytować quizy.');
        return;
    }

    showErrors(errors, result.data.errors);
    saveButton.disabled = false;
    window.scrollTo(0, 0);
};

// Usunięcie quizu – najpierw pytamy "na pewno?" w okienku
document.getElementById('delete-quiz').onclick = function () {
    confirmModal(
        'Usunąć quiz?',
        'Quiz zniknie razem z rankingiem i wszystkimi ocenami. Tego nie da się cofnąć.',
        'Usuń quiz',
        deleteQuiz
    );
};

async function deleteQuiz() {
    const result = await api('delete-quiz.php', { id: Number(quizId) });

    if (result.ok) {
        isDirty = false;
        location.href = '/profile.php';
        return;
    }

    showErrors(document.getElementById('errors'), result.data.errors);
    window.scrollTo(0, 0);
}
