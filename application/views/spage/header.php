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
    <?php
    $siteUrl = Identity::publicBase();
    $canonicalUrl = $siteUrl.($canonicalPath ?? $currentPath);
    $socialTitle = preg_replace('/\s*\|\s*Một Chút English$/u', '', $title) ?: $title;
    $jsonLd = [
        ['@context' => 'https://schema.org', '@type' => 'Organization', '@id' => $siteUrl.'/#organization', 'name' => 'Một Chút English',
            'url' => $siteUrl.'/', 'logo' => $siteUrl.'/android-chrome-512x512.png'],
        ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => $siteUrl.'/#website', 'name' => 'Một Chút English',
            'url' => $siteUrl.'/', 'inLanguage' => 'vi', 'publisher' => ['@id' => $siteUrl.'/#organization']],
        ...($jsonLd ?? []),
    ];
    if (!empty($breadcrumbs)) {
        $jsonLd[] = ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => array_map(
            static fn(int $i, array $crumb): array => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $crumb[0], 'item' => $siteUrl.$crumb[1]],
            array_keys($breadcrumbs), $breadcrumbs
        )];
    }
    ?>
    <link rel="canonical" href="<?= h($canonicalUrl) ?>">
    <meta property="og:site_name" content="Một Chút English">
    <meta property="og:locale" content="vi_VN">
    <meta property="og:type" content="<?= h($ogType ?? 'website') ?>">
    <meta property="og:title" content="<?= h($socialTitle) ?>">
    <?php if ($description !== ''): ?><meta property="og:description" content="<?= h($description) ?>"><?php endif; ?>
    <meta property="og:url" content="<?= h($canonicalUrl) ?>">
    <meta property="og:image" content="<?= h($siteUrl) ?>/android-chrome-512x512.png">
    <meta property="og:image:width" content="512">
    <meta property="og:image:height" content="512">
    <meta property="og:image:alt" content="Một Chút English">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="<?= h($socialTitle) ?>">
    <?php if ($description !== ''): ?><meta name="twitter:description" content="<?= h($description) ?>"><?php endif; ?>
    <meta name="twitter:image" content="<?= h($siteUrl) ?>/android-chrome-512x512.png">
    <?php if ($currentPath !== '/login'): ?>
    <script type="application/ld+json"><?= json_encode($jsonLd, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) ?></script>
    <?php endif; ?>
    <link rel="icon" href="/favicon.ico">
    <link rel="stylesheet" href="/assets/fonts/design-fonts.css">
    <?php if ($currentPath === '/login'): ?>
        <meta name="robots" content="noindex,follow">
        <meta name="csrf-token" content="<?= h($_SESSION['csrf']) ?>">
        <link rel="stylesheet" href="/assets/css/style.css">
        <link rel="stylesheet" href="/assets/css/product.css">
        <script src="/assets/js/product.js" defer></script>
    <?php endif; ?>
    <?php
    // Đường dẫn kèm phiên bản (thời điểm sửa file): sửa file là trình duyệt tải bản mới, không dùng bản cũ trong cache.
    $asset ??= static function (string $path): string {
        $time = @filemtime(dirname(__DIR__, 3).$path);
        return $path.($time ? '?v='.$time : '');
    };
    ?>
    <link rel="stylesheet" href="<?= h($asset('/assets/spage/home.css')) ?>">
    <script src="<?= h($asset('/assets/spage/menu.js')) ?>" defer></script>
    <script src="<?= h($asset('/assets/spage/speech.js')) ?>" defer></script>
    <?php if ($currentPath === '/'): ?>
        <script src="<?= h($asset('/assets/spage/home.js')) ?>" defer></script>
    <?php elseif ($currentPath !== '/login'): ?>
        <link rel="stylesheet" href="<?= h($asset('/assets/spage/library.css')) ?>">
        <script src="<?= h($asset('/assets/spage/library.js')) ?>" defer></script>
        <?php if (isset(Home::GAMES[$currentPath])): ?>
            <link rel="stylesheet" href="<?= h($asset('/assets/spage/games/'.Home::GAMES[$currentPath].'.css')) ?>">
            <script src="<?= h($asset('/assets/spage/games/'.Home::GAMES[$currentPath].'.js')) ?>" defer></script>
        <?php endif; ?>
    <?php endif; ?>
    <link rel="stylesheet" href="<?= h($asset('/assets/css/redesign.css')) ?>">
    <link rel="stylesheet" href="<?= h($asset('/assets/spage/motchut.css')) ?>">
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
