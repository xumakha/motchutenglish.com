<?php
// Giao diện riêng cho trang quản trị (/admin/...): sidebar tối, thanh trên cùng và vùng nội dung.
$adminRole = 'guest';
try { $adminRole = current_user() ? mce_role() : 'guest'; } catch (Throwable) {}
$adminCurrent = '/'.trim((string) $page, '/');
$adminGroups = [
    'Tổng quan' => [['/admin/tong-quan', '📊', 'Bảng điều khiển', false]],
    'Nội dung' => [
        ['/admin/bai-viet', '📝', 'Bài viết', false],
        ['/admin/lessons', '🎯', 'Bài học', false],
        ['/admin/questions', '❓', 'Câu hỏi', false],
        ['/admin/paths', '🧭', 'Lộ trình', false],
        ['/admin/units', '📦', 'Chương', false],
        ['/admin/vocabulary', '🔤', 'Từ vựng', false],
        ['/admin/vocabulary-sets', '🗂️', 'Bộ từ', false],
        ['/admin/articles', '📚', 'Kiến thức (cũ)', false],
        ['/admin/media', '🖼️', 'Thư viện media', false],
        ['/admin/imports', '📥', 'Nhập / xuất', false],
    ],
    'Người học' => [
        ['/admin/reports', '🚩', 'Báo lỗi', false],
        ['/admin/users', '👥', 'Tài khoản', true],
    ],
    'Hệ thống' => [
        ['/admin/settings', '⚙️', 'Cấu hình', true],
        ['/admin/operations', '📈', 'Vận hành', true],
        ['/admin/audit', '🧾', 'Nhật ký', true],
    ],
];
$adminTitle = 'Quản trị';
foreach ($adminGroups as $items) foreach ($items as [$href, , $label]) if ($adminCurrent === $href) $adminTitle = $label;
if ($adminCurrent === '/admin') $adminTitle = 'Bài học (trình soạn cũ)';
if (str_starts_with($adminCurrent, '/admin/lesson-preview')) $adminTitle = 'Xem trước bài học';
$adminUser = current_user();
$adminAsset = static function (string $path): string { $time = @filemtime(dirname(__DIR__, 3).$path); return $path.($time ? '?v='.$time : ''); };
?>
<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h($adminTitle) ?> · Quản trị Một Chút English</title>
<meta name="robots" content="noindex, nofollow">
<meta name="csrf-token" content="<?= h($_SESSION['csrf']) ?>">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/assets/fonts/design-fonts.css">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="stylesheet" href="/assets/css/product.css">
<link rel="stylesheet" href="<?= h($adminAsset('/assets/spage/admin.css')) ?>">
<script src="/assets/js/product.js" defer></script>
<script src="<?= h($adminAsset('/assets/js/app.js')) ?>" defer></script>
<script src="<?= h($adminAsset('/assets/spage/admin-editor.js')) ?>" defer></script>
</head>
<body class="admin-shell page-<?= h(str_replace('/', '-', trim($adminCurrent, '/'))) ?>">
<input type="checkbox" id="admin-nav-toggle" class="admin-nav-toggle" aria-hidden="true" tabindex="-1">
<aside class="admin-side" aria-label="Menu quản trị">
    <a class="admin-brand" href="/admin/tong-quan"><img src="/assets/images/logo.png" alt="" width="36" height="36"><span><strong>Một Chút English</strong><small>Quản trị</small></span></a>
    <nav>
        <?php if (!in_array($adminRole, ['editor', 'admin'], true)) $adminGroups = []; ?>
        <?php foreach ($adminGroups as $group => $items): ?>
            <?php $visible = array_filter($items, static fn(array $item): bool => !$item[3] || $adminRole === 'admin'); if (!$visible) continue; ?>
            <p class="admin-group"><?= h($group) ?></p>
            <ul>
                <?php foreach ($visible as [$href, $icon, $label]): ?>
                    <li><a href="<?= h($href) ?>"<?= $adminCurrent === $href ? ' aria-current="page"' : '' ?>><span aria-hidden="true"><?= $icon ?></span><?= h($label) ?></a></li>
                <?php endforeach; ?>
            </ul>
        <?php endforeach; ?>
    </nav>
    <a class="admin-back" href="/tai-khoan">← Về trang tài khoản</a>
</aside>
<label class="admin-scrim" for="admin-nav-toggle" aria-hidden="true"></label>
<div class="admin-main">
    <header class="admin-top">
        <label class="admin-menu-button" for="admin-nav-toggle"><span aria-hidden="true">☰</span><span class="sr-only">Mở menu quản trị</span></label>
        <h1><?= h($adminTitle) ?></h1>
        <div class="admin-top-actions">
            <a class="admin-link" href="/" target="_blank" rel="noopener">Xem trang web ↗</a>
            <?php if ($adminUser): ?>
                <span class="admin-user" title="<?= h($adminRole) ?>"><span class="admin-avatar"><?= h(mb_strtoupper(mb_substr((string) $adminUser['name'], 0, 1))) ?></span><span class="admin-user-name"><?= h($adminUser['name']) ?><small><?= $adminRole === 'admin' ? 'Quản trị viên' : ($adminRole === 'editor' ? 'Biên tập viên' : '') ?></small></span></span>
            <?php endif; ?>
        </div>
    </header>
    <main id="main-content" class="admin-content" tabindex="-1">
