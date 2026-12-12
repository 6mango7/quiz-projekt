<?php
//oceny i komentarze quizow (tabela oceny)

class Rating
{
    private Database $db;

    public function __construct(Database $db)
    {
        $this->db = $db;
    }

    //oceny quizu: srednia, liczba, rozklad gwiazdek i komentarze (najnowsze pierwsze)
    public function findForQuiz(int $quizId): array
    {
        $list = $this->db->fetchAll(
            'SELECT u.login, o.ocena AS rating, o.komentarz AS comment, o.data_dodania AS createdAt
             FROM oceny o
             JOIN uzytkownicy u ON u.id = o.uzytkownik_id
             WHERE o.quiz_id = ?
             ORDER BY o.data_dodania DESC, o.id DESC',
            [$quizId]
        );

        //ile razy padla kazda liczba gwiazdek
        $distribution = [1 => 0, 2 => 0, 3 => 0, 4 => 0, 5 => 0];
        $sum = 0;

        foreach ($list as $rating) {
            $distribution[$rating['rating']]++;
            $sum += $rating['rating'];
        }

        $count = count($list);

        return [
            'average'      => $count > 0 ? round($sum / $count, 1) : null,
            'count'        => $count,
            'distribution' => $distribution,
            'list'         => $list,
        ];
    }

    //ocena zalogowanej osoby albo null
    public function findMine(int $quizId, int $userId): ?array
    {
        return $this->db->fetchOne(
            'SELECT ocena AS rating, komentarz AS comment
             FROM oceny
             WHERE quiz_id = ? AND uzytkownik_id = ?',
            [$quizId, $userId]
        );
    }

    //dodaje ocene albo zmienia ja, jesli ta osoba juz oceniala ten quiz
    public function save(int $quizId, int $userId, int $rating, ?string $comment): void
    {
        $this->db->execute(
            'INSERT INTO oceny (quiz_id, uzytkownik_id, ocena, komentarz)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE ocena = ?, komentarz = ?, data_dodania = NOW()',
            [$quizId, $userId, $rating, $comment, $rating, $comment]
        );
    }

    //usuwa ocene tej osoby, zwraca czy cos usunieto
    public function delete(int $quizId, int $userId): bool
    {
        $deleted = $this->db->execute(
            'DELETE FROM oceny WHERE quiz_id = ? AND uzytkownik_id = ?',
            [$quizId, $userId]
        );

        return $deleted > 0;
    }

    //ostatnie oceny wystawione przez uzytkownika - do profilu
    public function findByUser(int $userId, int $limit): array
    {
        $rows = $this->db->fetchAll(
            'SELECT q.id AS quiz_id, q.tytul AS quiz_title,
                    o.ocena AS rating, o.komentarz AS comment, o.data_dodania AS created_at
             FROM oceny o
             JOIN quizy q ON q.id = o.quiz_id
             WHERE o.uzytkownik_id = ? AND q.data_usuniecia IS NULL
             ORDER BY o.data_dodania DESC, o.id DESC
             LIMIT ' . $limit,
            [$userId]
        );

        $ratings = [];
        foreach ($rows as $row) {
            $ratings[] = [
                'quiz'      => ['id' => $row['quiz_id'], 'title' => $row['quiz_title']],
                'rating'    => $row['rating'],
                'comment'   => $row['comment'],
                'createdAt' => $row['created_at'],
            ];
        }

        return $ratings;
    }
}