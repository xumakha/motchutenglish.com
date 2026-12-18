<?php
// Bài viết /bai-viet soạn trong trang quản trị. Một dòng ở đây thay thế bài tĩnh cùng slug (nếu có).
return static function(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS mce_posts(
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(120) NOT NULL UNIQUE,
        category VARCHAR(20) NOT NULL,
        level VARCHAR(4) NOT NULL,
        title VARCHAR(200) NOT NULL,
        description VARCHAR(300) NOT NULL,
        body MEDIUMTEXT NOT NULL,
        status VARCHAR(12) NOT NULL DEFAULT 'draft',
        published_at DATETIME NULL,
        author_id BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        KEY(status, published_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
};
