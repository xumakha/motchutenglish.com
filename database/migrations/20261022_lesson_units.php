<?php
declare(strict_types=1);
return function(PDO $pdo): void {
    // Fail before DDL/backfill; never repair legacy orphans by deleting data.
    $orphans = (int)$pdo->query('SELECT COUNT(*) FROM mce_lessons l LEFT JOIN mce_units u ON u.id=l.unit_id WHERE u.id IS NULL')->fetchColumn();
    if ($orphans) throw new RuntimeException('Repair lesson unit references before membership migration');
    $pdo->exec('CREATE TABLE IF NOT EXISTS mce_lesson_units (
        unit_id BIGINT UNSIGNED NOT NULL,
        lesson_id BIGINT UNSIGNED NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        required TINYINT NOT NULL DEFAULT 1,
        PRIMARY KEY(unit_id,lesson_id),
        KEY idx_lesson_units_lesson(lesson_id,unit_id),
        KEY idx_lesson_units_order(unit_id,sort_order,lesson_id),
        CONSTRAINT fk_lesson_units_unit FOREIGN KEY(unit_id) REFERENCES mce_units(id) ON DELETE RESTRICT,
        CONSTRAINT fk_lesson_units_lesson FOREIGN KEY(lesson_id) REFERENCES mce_lessons(id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    // Preserve existing memberships on retry; do not reset editor changes.
    $pdo->exec('INSERT INTO mce_lesson_units(unit_id,lesson_id,sort_order,required)
        SELECT l.unit_id,l.id,l.sort_order,l.required FROM mce_lessons l
        LEFT JOIN mce_lesson_units m ON m.unit_id=l.unit_id AND m.lesson_id=l.id
        WHERE m.lesson_id IS NULL');
};
