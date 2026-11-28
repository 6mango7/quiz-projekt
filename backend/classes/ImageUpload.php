<?php
//zdjecia opcji wgrane przez uzytkownikow (folder uploads)

class ImageUpload
{
    //najwiekszy rozmiar zdjecia - 5 MB, tak samo jak na froncie i w php.ini
    private const MAX_SIZE = 5 * 1024 * 1024;

    //dozwolone typy plikow i rozszerzenia, ktore im nadajemy
    private const TYPES = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/gif'  => 'gif',
        'image/webp' => 'webp',
    ];

    //folder na dysku i adres, pod ktorym front widzi zdjecia (przez /api/)
    private const FOLDER = __DIR__ . '/../uploads/';
    private const URL = 'api/uploads/';

    //sprawdza plik z $_FILES, zwraca tresc bledu albo null gdy wszystko w porzadku
    public static function validate(array $file): ?string
    {
        if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['size'] > self::MAX_SIZE) {
            return 'Zdjęcie jest za duże - najwyżej 5 MB';
        }

        if ($file['error'] !== UPLOAD_ERR_OK) {
            return 'Nie udało się wgrać zdjęcia';
        }

        //prawdziwy typ sprawdzamy po zawartosci pliku, a nie po tym co przyslal klient
        $type = mime_content_type($file['tmp_name']);

        if (!isset(self::TYPES[$type])) {
            return 'Dozwolone są tylko zdjęcia JPG, PNG, GIF i WEBP';
        }

        return null;
    }

    //zapisuje sprawdzone zdjecie pod losowa nazwa, zwraca adres dla frontu
    public static function store(array $file): string
    {
        $type = mime_content_type($file['tmp_name']);
        $name = bin2hex(random_bytes(16)) . '.' . self::TYPES[$type];

        if (!move_uploaded_file($file['tmp_name'], self::FOLDER . $name)) {
            throw new RuntimeException('Nie udało się zapisać zdjęcia ' . $name);
        }

        return self::URL . $name;
    }

    //usuwa zdjecie z dysku, jesli adres wskazuje na wgrany plik (emoji i null pomijamy)
    public static function delete(?string $url): void
    {
        if ($url === null || !str_starts_with($url, self::URL)) {
            return;
        }

        $path = self::FOLDER . basename($url);

        if (is_file($path)) {
            unlink($path);
        }
    }
}