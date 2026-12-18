<?php
// Tiến độ "Lộ trình từ con số 0": trình độ đang học, mục đã xong, thời gian học và điểm thi vượt chặng.
return static function(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS mce_roadmap_progress(
        user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY, level VARCHAR(16) NOT NULL DEFAULT '',
        done TEXT NOT NULL, time_log TEXT NULL, quiz TEXT NULL, updated_at DATETIME NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
};
