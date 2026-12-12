<?php
//operacje na tabeli uzytkownicy

class User
{
    private Database $db;

    public function __construct(Database $db)
    {
        $this->db = $db;
    }

    //uzytkownik po id - bez hasla i emaila
    public function findById(int $id): ?array
    {
        return $this->db->fetchOne(
            'SELECT id, login FROM uzytkownicy WHERE id = ?',
            [$id]
        );
    }

    //sprawdza login/email i haslo, zwraca uzytkownika albo null
    public function checkCredentials(string $loginOrEmail, string $password): ?array
    {
        $user = $this->db->fetchOne(
            'SELECT id, login, haslo FROM uzytkownicy WHERE login = ? OR email = ?',
            [$loginOrEmail, $loginOrEmail]
        );

        if ($user === null || !password_verify($password, $user['haslo'])) {
            return null;
        }

        unset($user['haslo']); //hash hasla nie wychodzi poza klase
        return $user;
    }

    public function loginExists(string $login): bool
    {
        return $this->db->fetchOne('SELECT id FROM uzytkownicy WHERE login = ?', [$login]) !== null;
    }

    //czy email jest zajety - exceptUserId pomija wlasne konto przy zmianie ustawien
    public function emailExists(string $email, int $exceptUserId = 0): bool
    {
        return $this->db->fetchOne(
            'SELECT id FROM uzytkownicy WHERE email = ? AND id <> ?',
            [$email, $exceptUserId]
        ) !== null;
    }

    //zaklada konto i zwraca id nowego uzytkownika
    public function create(string $login, string $email, string $password): int
    {
        $this->db->execute(
            'INSERT INTO uzytkownicy (login, email, haslo) VALUES (?, ?, ?)',
            [$login, $email, password_hash($password, PASSWORD_DEFAULT)]
        );

        return $this->db->lastInsertId();
    }

        //publiczny profil po loginie - bez emaila i hasla
    public function findByLogin(string $login): ?array
    {
        return $this->db->fetchOne(
            'SELECT id, login, opis AS description, data_rejestracji AS registeredAt
             FROM uzytkownicy
             WHERE login = ?',
            [$login]
        );
    }

    //statystyki do profilu: quizy, gry w tych quizach, srednia otrzymanych ocen, wystawione oceny
    public function findStats(int $userId): array
    {
        $row = $this->db->fetchOne(
            'SELECT
                (SELECT COUNT(*) FROM quizy WHERE autor_id = ? AND data_usuniecia IS NULL) AS quizzes,
                (SELECT SUM(rozegrania) FROM quizy WHERE autor_id = ? AND data_usuniecia IS NULL) AS plays,
                (SELECT AVG(o.ocena) FROM oceny o JOIN quizy q ON q.id = o.quiz_id
                 WHERE q.autor_id = ? AND q.data_usuniecia IS NULL) AS average_received,
                (SELECT COUNT(*) FROM oceny o JOIN quizy q ON q.id = o.quiz_id
                 WHERE o.uzytkownik_id = ? AND q.data_usuniecia IS NULL) AS ratings_given',
            [$userId, $userId, $userId, $userId]
        );

        return [
            'quizzes'         => $row['quizzes'],
            'plays'           => (int) $row['plays'],
            'averageReceived' => $row['average_received'] === null ? null : round((float) $row['average_received'], 2),
            'ratingsGiven'    => $row['ratings_given'],
        ];
    }

        //email i opis do ustawien konta
    public function findSettings(int $userId): ?array
    {
        return $this->db->fetchOne(
            'SELECT email, opis AS description FROM uzytkownicy WHERE id = ?',
            [$userId]
        );
    }

    //zapis emaila i opisu
    public function updateSettings(int $userId, string $email, ?string $description): void
    {
        $this->db->execute(
            'UPDATE uzytkownicy SET email = ?, opis = ? WHERE id = ?',
            [$email, $description, $userId]
        );
    }

        //czy haslo pasuje do konta
    public function checkPassword(int $userId, string $password): bool
    {
        $row = $this->db->fetchOne('SELECT haslo FROM uzytkownicy WHERE id = ?', [$userId]);

        return $row !== null && password_verify($password, $row['haslo']);
    }

    //nowe haslo - zapisujemy tylko hash
    public function changePassword(int $userId, string $newPassword): void
    {
        $this->db->execute(
            'UPDATE uzytkownicy SET haslo = ? WHERE id = ?',
            [password_hash($newPassword, PASSWORD_DEFAULT), $userId]
        );
    }

    //usuwa konto - quizy, opcje i oceny usuwa baza sama (ON DELETE CASCADE)
    public function delete(int $userId): void
    {
        $this->db->execute('DELETE FROM uzytkownicy WHERE id = ?', [$userId]);
    }
}