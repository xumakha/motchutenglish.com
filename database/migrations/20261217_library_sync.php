<?php
// Kỷ lục trò chơi theo tài khoản (các game của thư viện mới: gõ phím, xếp chữ, ghép cặp...).
return static function(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS mce_game_scores(
        user_id BIGINT UNSIGNED NOT NULL, game VARCHAR(30) NOT NULL, variant VARCHAR(20) NOT NULL DEFAULT '',
        best INT NOT NULL, last_score INT NOT NULL, plays INT NOT NULL DEFAULT 1, updated_at DATETIME NOT NULL,
        PRIMARY KEY(user_id,game,variant), FOREIGN KEY(user_id) REFERENCES users(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
};
