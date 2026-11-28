<?php
//opcje quizow (tabela opcje) - zawodnicy w turnieju

class QuizOption
{
    private Database $db;

    public function __construct(Database $db)
    {
        $this->db = $db;
    }

    //ranking opcji quizu - najpierw te ktore najczesciej wygrywaly caly turniej
    public function findRanking(int $quizId): array
    {
        $rows = $this->db->fetchAll(
            'SELECT id, nazwa AS name, obrazek AS image,
                    wygrane AS wins, pojedynki AS duels, mistrzostwa AS titles
             FROM opcje
             WHERE quiz_id = ?
             ORDER BY mistrzostwa DESC, wygrane / NULLIF(pojedynki, 0) DESC, nazwa',
            [$quizId]
        );

        $options = [];
        foreach ($rows as $row) {
            $row['winRate'] = $this->winRate($row['wins'], $row['duels']);
            $options[] = $row;
        }

        return $options;
    }

    //rozmiary turnieju: 4, 8, 16... ale nie wiecej niz liczba opcji
    public static function tournamentSizes(int $optionCount): array
    {
        $sizes = [];
        for ($size = 4; $size <= $optionCount; $size *= 2) {
            $sizes[] = $size;
        }

        return $sizes;
    }

    //procent wygranych pojedynkow albo null gdy opcja jeszcze nie grala
    private function winRate(int $wins, int $duels): ?int
    {
        if ($duels === 0) {
            return null;
        }

        return (int) round($wins * 100 / $duels);
    }

    //ile opcji ma quiz
    public function countForQuiz(int $quizId): int
    {
        $row = $this->db->fetchOne('SELECT COUNT(*) AS total FROM opcje WHERE quiz_id = ?', [$quizId]);

        return $row['total'];
    }

    //losowe opcje do turnieju w losowej kolejnosci
    public function findRandom(int $quizId, int $count): array
    {
        return $this->db->fetchAll(
            'SELECT id, nazwa AS name, obrazek AS image
             FROM opcje
             WHERE quiz_id = ?
             ORDER BY RAND()
             LIMIT ' . $count,
            [$quizId]
        );
    }

        //id wszystkich opcji quizu - do sprawdzania wyniku turnieju
    public function findIds(int $quizId): array
    {
        $rows = $this->db->fetchAll('SELECT id FROM opcje WHERE quiz_id = ?', [$quizId]);

        return array_column($rows, 'id');
    }

    //dopisuje opcji rozegrane i wygrane pojedynki
    public function addDuels(int $optionId, int $duels, int $wins): void
    {
        $this->db->execute(
            'UPDATE opcje SET pojedynki = pojedynki + ?, wygrane = wygrane + ? WHERE id = ?',
            [$duels, $wins, $optionId]
        );
    }

    //opcja wygrala caly turniej
    public function addTitle(int $optionId): void
    {
        $this->db->execute('UPDATE opcje SET mistrzostwa = mistrzostwa + 1 WHERE id = ?', [$optionId]);
    }

    //opcje w kolejnosci dodania - do edytora
    public function findForEditor(int $quizId): array
    {
        return $this->db->fetchAll(
            'SELECT id, nazwa AS name, obrazek AS image FROM opcje WHERE quiz_id = ? ORDER BY id',
            [$quizId]
        );
    }
    //nowa opcja quizu, image to adres obrazka albo null
    public function create(int $quizId, string $name, ?string $image): void
    {
        $this->db->execute(
            'INSERT INTO opcje (quiz_id, nazwa, obrazek) VALUES (?, ?, ?)',
            [$quizId, $name, $image]
        );
    }


        //zmiana nazwy i obrazka opcji
    public function update(int $optionId, string $name, ?string $image): void
    {
        $this->db->execute(
            'UPDATE opcje SET nazwa = ?, obrazek = ? WHERE id = ?',
            [$name, $image, $optionId]
        );
    }

    //usuniecie opcji
    public function delete(int $optionId): void
    {
        $this->db->execute('DELETE FROM opcje WHERE id = ?', [$optionId]);
    }

    //obrazki opcji ze wszystkich quizow autora - do sprzatania po usunieciu konta
    public function findImagesByAuthor(int $userId): array
    {
        $rows = $this->db->fetchAll(
            'SELECT o.obrazek AS image
             FROM opcje o
             JOIN quizy q ON q.id = o.quiz_id
             WHERE q.autor_id = ? AND o.obrazek IS NOT NULL',
            [$userId]
        );

        return array_column($rows, 'image');
    }
}