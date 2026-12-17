<?php
// Khung chung (sidebar + topbar + menu) cho cả trang công khai và trang sau khi đăng nhập.
$shellData ??= json_decode(file_get_contents(__DIR__.'/home-content.json'), true, flags: JSON_THROW_ON_ERROR);
$sourceLink ??= [Home::class, 'spageLink'];
$groups ??= [4 => 'Từ vựng', 8 => 'Ngữ pháp & mẫu câu', 15 => 'Chơi & luyện', 17 => 'Về Một Chút English'];
$shortcuts ??= ['/#features'=>'Tính năng','/#exercises'=>'Kiểu bài','/tro-choi-hoc-tieng-anh'=>'Ôn tập vui','/#titles'=>'Danh hiệu','/tu-vung'=>'Từ vựng','/#faq'=>'Hỏi đáp'];
$currentPath ??= '/';
$chromeUser = current_user();
$chromeIsStaff = false;
if ($chromeUser) {
    try { $chromeIsStaff = in_array(mce_role(), ['editor', 'admin'], true); } catch (Throwable) { $chromeIsStaff = false; }
}
$chromeName = $chromeUser ? trim((string) $chromeUser['name']) : '';
$chromeInitial = $chromeName !== '' ? mb_strtoupper(mb_substr($chromeName, 0, 1, 'UTF-8'), 'UTF-8') : '?';
$loginHref = '/login'.(in_array($currentPath, ['/', '/login', '/register', '/logout'], true) ? '' : '?next='.rawurlencode($currentPath));
$learnNav = $chromeUser ? array_filter([
    '/hoc' => ['Hôm nay', '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.5"/>'],
    '/lo-trinh' => ['Lộ trình', '<path d="M4 19c4 0 4-6 8-6s4 6 8 6"/><circle cx="4" cy="19" r="1.5"/><circle cx="20" cy="19" r="1.5"/><path d="M12 13V4l5 2.5L12 9"/>'],
    '/on-tap' => ['Ôn tập', '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'],
    '/so-tu-vung' => ['Sổ từ vựng', '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'],
    '/tim-kiem' => ['Tìm kiếm', '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'],
    '/tai-khoan' => ['Tài khoản', '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'],
    '/admin/lessons' => $chromeIsStaff ? ['Quản trị', '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>'] : null,
]) : [];
$isCurrentLearn = static fn(string $href): bool => $currentPath === $href || ($href !== '/' && str_starts_with($currentPath, $href.'/'));
$learnLinks = static function () use ($learnNav, $isCurrentLearn): void {
    if (!$learnNav) return;
    echo '<p>Học của bạn</p>';
    foreach ($learnNav as $href => [$label, $icon]) {
        echo '<a href="'.h($href).'"'.($isCurrentLearn($href) ? ' aria-current="page"' : '').'>'
            .'<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'.$icon.'</svg>'
            .h($label).'</a>';
    }
};
$logoutForm = static function (string $class): void {
    echo '<form method="post" action="/logout" class="'.h($class).'"><input type="hidden" name="csrf" value="'.h($_SESSION['csrf'] ?? '').'"><button type="submit" class="button secondary">Đăng xuất</button></form>';
};
?>
<aside class="sidebar">
    <a href="/" class="logo"><img src="/assets/images/logo.png" alt="" width="40" height="40"> Một Chút English</a>
    <?php if ($learnNav): ?><nav class="learn-nav" aria-label="Học của bạn"><?php $learnLinks(); ?></nav><?php endif; ?>
    <?php require __DIR__.'/navigation.php'; ?>
    <?php if ($chromeUser) $logoutForm('sidebar-logout'); ?>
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
                <a class="button login" href="/hoc"<?= $currentPath === '/hoc' ? ' aria-current="page"' : '' ?>>📚 Học hôm nay</a>
                <a class="account-chip" href="/tai-khoan" title="<?= h($chromeName) ?>" aria-label="Tài khoản của <?= h($chromeName) ?>"<?= $currentPath === '/tai-khoan' || $currentPath === '/account' ? ' aria-current="page"' : '' ?>><?= h($chromeInitial) ?></a>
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
            <h2 id="library-menu-title">Menu</h2>
            <form method="dialog">
                <button class="menu-toggle" type="submit" aria-label="Đóng menu" autofocus>×</button>
            </form>
        </div>
        <div class="menu-account">
            <?php if ($chromeUser): ?>
                <p class="menu-user"><span class="account-chip" aria-hidden="true"><?= h($chromeInitial) ?></span><span><small>Xin chào</small><strong><?= h($chromeName) ?></strong></span></p>
                <a class="button login" href="/hoc">📚 Học hôm nay</a>
            <?php else: ?>
                <a class="button login" href="<?= h($loginHref) ?>"<?= $currentPath === '/login' ? ' aria-current="page"' : '' ?>>⇥ Đăng nhập</a>
            <?php endif; ?>
        </div>
        <?php if ($learnNav): ?><nav class="learn-nav" aria-label="Học của bạn (menu)"><?php $learnLinks(); ?></nav><?php endif; ?>
        <?php require __DIR__.'/navigation.php'; ?>
        <?php if ($chromeUser) $logoutForm('menu-logout'); ?>
    </dialog>
