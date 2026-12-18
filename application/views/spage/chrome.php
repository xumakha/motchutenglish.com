<?php
// Khung chung (sidebar + topbar + menu) cho cả trang công khai và trang sau khi đăng nhập.
$shellData ??= json_decode(file_get_contents(__DIR__.'/home-content.json'), true, flags: JSON_THROW_ON_ERROR);
$sourceLink ??= [Home::class, 'spageLink'];
$groups ??= [4 => 'Từ vựng', 8 => 'Ngữ pháp & mẫu câu', 15 => 'Chơi & luyện', 17 => 'Về Một Chút English'];
$shortcuts ??= ['/lo-trinh-hoc-tieng-anh-tu-con-so-0'=>'Lộ trình','/tu-vung'=>'Từ vựng','/tu-dien'=>'Từ điển','/tro-choi-hoc-tieng-anh'=>'Game tiếng Anh','/bai-viet'=>'Bài viết'];
$currentPath ??= '/';
$chromeUser = current_user();
$chromeName = $chromeUser ? trim((string) $chromeUser['name']) : '';
$chromeInitial = $chromeName !== '' ? mb_strtoupper(mb_substr($chromeName, 0, 1, 'UTF-8'), 'UTF-8') : '?';
$loginHref = '/login'.(in_array($currentPath, ['/', '/login', '/register', '/logout'], true) ? '' : '?next='.rawurlencode($currentPath));
?>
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
            <?php if ($chromeUser): ?>
                <a class="account-chip" href="/tai-khoan" title="<?= h($chromeName) ?>" aria-label="Tài khoản của <?= h($chromeName) ?>"<?= str_starts_with($currentPath, '/tai-khoan') ? ' aria-current="page"' : '' ?>><?= h($chromeInitial) ?></a>
            <?php else: ?>
                <a class="button login" href="<?= h($loginHref) ?>"<?= $currentPath === '/login' ? ' aria-current="page"' : '' ?>>⇥ Đăng nhập</a>
            <?php endif; ?>
            <button class="menu-toggle" type="button" aria-label="Mở menu" aria-haspopup="dialog" aria-controls="library-menu">
                <span aria-hidden="true">☰</span>
            </button>
        </div>
    </header>
    <dialog id="library-menu" class="library-menu" aria-labelledby="library-menu-title">
        <div class="menu-heading">
            <p id="library-menu-title" class="menu-title">Menu</p>
            <form method="dialog">
                <button class="menu-toggle" type="submit" aria-label="Đóng menu" autofocus>×</button>
            </form>
        </div>
        <div class="menu-account">
            <?php if ($chromeUser): ?>
                <p class="menu-user"><span class="account-chip" aria-hidden="true"><?= h($chromeInitial) ?></span><span><small>Xin chào</small><strong><?= h($chromeName) ?></strong></span></p>
                <a class="button login" href="/tai-khoan">Tài khoản của tôi</a>
            <?php else: ?>
                <a class="button login" href="<?= h($loginHref) ?>"<?= $currentPath === '/login' ? ' aria-current="page"' : '' ?>>⇥ Đăng nhập</a>
            <?php endif; ?>
        </div>
        <?php require __DIR__.'/navigation.php'; ?>
    </dialog>
