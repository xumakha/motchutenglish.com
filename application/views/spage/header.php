<?php
declare(strict_types=1);
$data = json_decode(file_get_contents(__DIR__.'/home-content.json'), true, flags: JSON_THROW_ON_ERROR);
$sourceLink = [Home::class, 'spageLink'];
$groups = [4 => 'Từ vựng', 8 => 'Ngữ pháp & mẫu câu', 15 => 'Chơi & luyện', 17 => 'Về Một Chút English'];
$shortcuts = ['/#features'=>'Tính năng','/#exercises'=>'Kiểu bài','/tro-choi-hoc-tieng-anh'=>'Ôn tập vui','/#titles'=>'Danh hiệu','/tu-vung'=>'Từ vựng','/#faq'=>'Hỏi đáp'];
?>
<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= h($title) ?></title>
    <?php if ($description !== ''): ?><meta name="description" content="<?= h($description) ?>"><?php endif; ?>
    <link rel="icon" href="/favicon.ico">
    <link rel="stylesheet" href="/assets/fonts/design-fonts.css">
    <?php if ($currentPath === '/login'): ?>
        <meta name="robots" content="noindex,follow">
        <meta name="csrf-token" content="<?= h($_SESSION['csrf']) ?>">
        <link rel="stylesheet" href="/assets/css/style.css">
        <link rel="stylesheet" href="/assets/css/product.css">
        <script src="/assets/js/product.js" defer></script>
    <?php endif; ?>
    <link rel="stylesheet" href="/assets/spage/home.css">
    <script src="/assets/spage/menu.js" defer></script>
    <?php if ($currentPath === '/'): ?>
        <script src="/assets/spage/home.js" defer></script>
    <?php elseif ($currentPath !== '/login'): ?>
        <link rel="stylesheet" href="/assets/spage/library.css">
        <script src="/assets/spage/library.js" defer></script>
    <?php endif; ?>
    <link rel="stylesheet" href="/assets/css/redesign.css">
    <link rel="stylesheet" href="/assets/spage/motchut.css">
</head>
<body class="redesign catalog-shell">
<aside class="sidebar">
    <a href="/" class="logo"><img src="/assets/images/logo.png" alt="" width="40" height="40"> Một Chút English</a>
    <?php require __DIR__.'/navigation.php'; ?>
</aside>
<div class="shell">
    <header class="topbar">
        <a href="/" class="logo compact"><img src="/assets/images/logo.png" alt="" width="40" height="40"> Một Chút English</a>
        <nav class="shortcuts" aria-label="Trang chủ">
            <?php foreach ($shortcuts as $path => $label): ?>
                <a href="<?= h($path) ?>"><?= h($label) ?></a>
            <?php endforeach; ?>
        </nav>
        <div class="top-actions">
            <a class="button login" href="/login"<?= $currentPath === '/login' ? ' aria-current="page"' : '' ?>>⇥ Đăng nhập</a>
            <button class="menu-toggle" type="button" aria-label="Mở menu" aria-haspopup="dialog" aria-controls="library-menu">
                <span aria-hidden="true">☰</span>
            </button>
        </div>
    </header>
    <dialog id="library-menu" class="library-menu" aria-labelledby="library-menu-title">
        <div class="menu-heading">
            <h2 id="library-menu-title">Menu</h2>
            <form method="dialog">
                <button class="menu-toggle" type="submit" aria-label="Đóng menu" autofocus>×</button>
            </form>
        </div>
        <div class="menu-account">
            <a class="button login" href="/login"<?= $currentPath === '/login' ? ' aria-current="page"' : '' ?>>⇥ Đăng nhập</a>
        </div>
        <?php require __DIR__.'/navigation.php'; ?>
    </dialog>
