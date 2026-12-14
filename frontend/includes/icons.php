<?php
    // Ikony SVG. Same rysunki są w jednym pliku: img/icons.svg (każda ikona to <symbol id="nazwa">).
    // Ta funkcja tylko wstawia odnośnik do wybranej ikony, np.
    //   svgIcon('eye', 'small')
    // daje
    //   <svg class="icon small" aria-hidden="true"><use href="/img/icons.svg?v=18#eye"></use></svg>
    // $version pochodzi z includes/header.php – po zmianie ikon przeglądarka pobierze plik od nowa.
    // To samo robi w JS funkcja makeIcon() z js/common.js.
    function svgIcon($name, $class = '') {
        global $version;
        $cls = trim('icon ' . $class);
        return "<svg class=\"$cls\" aria-hidden=\"true\"><use href=\"/img/icons.svg?v=$version#$name\"></use></svg>";
    }
?>
