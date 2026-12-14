<?php
    // Wstawia ikonę z img/icons.svg, np. svgIcon('eye', 'small'). W JS to samo robi makeIcon().
    // $version jest z includes/header.php.
    function svgIcon($name, $class = '') {
        global $version;
        $cls = trim('icon ' . $class);
        return "<svg class=\"$cls\" aria-hidden=\"true\"><use href=\"/img/icons.svg?v=$version#$name\"></use></svg>";
    }
?>
