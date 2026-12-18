<?php
declare(strict_types=1);
$data = json_decode(file_get_contents(__DIR__.'/home-content.json'), true, flags: JSON_THROW_ON_ERROR);
$sourceLink = [Home::class, 'spageLink'];
$groups = [4 => 'Từ vựng', 8 => 'Ngữ pháp & mẫu câu', 15 => 'Chơi & luyện', 17 => 'Về Một Chút English'];
$shortcuts = ['/lo-trinh-hoc-tieng-anh-tu-con-so-0'=>'Lộ trình','/tu-vung'=>'Từ vựng','/tu-dien'=>'Từ điển','/tro-choi-hoc-tieng-anh'=>'Game tiếng Anh','/bai-viet'=>'Bài viết'];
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
            'url' => $siteUrl.'/', 'logo' => $siteUrl.'/android-chrome-512x512.png',
            'sameAs' => ['https://www.youtube.com/@motchutenglish2026', 'https://www.tiktok.com/@motchutenglish2026', 'https://www.facebook.com/motchutenglish2026']],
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
    <?php
    if ($currentPath === '/') {
        $socialTitle = 'Một Chút English – Học tiếng Anh miễn phí mỗi ngày';
    }
    $socialDescription = $description;
    require __DIR__.'/../layouts/social-meta.php';
    ?>
    <?php if ($currentPath !== '/login'): ?>
    <script type="application/ld+json"><?= json_encode($jsonLd, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) ?></script>
    <?php endif; ?>
    <link rel="icon" href="/favicon.ico">
    <link rel="stylesheet" href="/assets/fonts/design-fonts.css">
    <?php if (!empty($noindex)): ?><meta name="robots" content="<?= is_string($noindex) ? h($noindex) : 'noindex,nofollow' ?>"><?php endif; ?>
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
    <script src="<?= h($asset('/assets/spage/roadmap-timer.js')) ?>" defer></script>
    <script src="<?= h($asset('/assets/spage/speech.js')) ?>" defer></script>
    <script src="<?= h($asset('/assets/spage/dialog.js')) ?>" defer></script>
    <?php if ($currentPath === '/'): ?>
        <script src="<?= h($asset('/assets/spage/home.js')) ?>" defer></script>
    <?php elseif ($currentPath !== '/login'): ?>
        <link rel="stylesheet" href="<?= h($asset('/assets/spage/library.css')) ?>">
        <script src="<?= h($asset('/assets/spage/library.js')) ?>" defer></script>
        <link rel="stylesheet" href="<?= h($asset('/assets/spage/toc.css')) ?>">
        <script src="<?= h($asset('/assets/spage/toc.js')) ?>" defer></script>
        <?php if (isset(Home::GAMES[$currentPath])): ?>
            <link rel="stylesheet" href="<?= h($asset('/assets/spage/games/'.Home::GAMES[$currentPath].'.css')) ?>">
            <script src="<?= h($asset('/assets/spage/games/'.Home::GAMES[$currentPath].'.js')) ?>" defer></script>
        <?php endif; ?>
    <?php endif; ?>
    <link rel="stylesheet" href="<?= h($asset('/assets/css/redesign.css')) ?>">
    <link rel="stylesheet" href="<?= h($asset('/assets/spage/motchut.css')) ?>">
    <?php if ($currentPath === '/che-do-cho-be'): ?>
        <link rel="stylesheet" href="<?= h($asset('/assets/spage/kids.css')) ?>">
    <?php endif; ?>
    <?php if ($currentPath === '/kiem-tra-trinh-do-tieng-anh'): ?>
        <link rel="stylesheet" href="<?= h($asset('/assets/spage/level-test.css')) ?>">
    <?php endif; ?>
    <?php if ($currentPath === '/lo-trinh-hoc-tieng-anh-tu-con-so-0'): ?>
        <link rel="stylesheet" href="<?= h($asset('/assets/spage/roadmap.css')) ?>">
        <script src="<?= h($asset('/assets/spage/roadmap.js')) ?>" defer></script>
    <?php endif; ?>
    <?php
    // Trang tĩnh có công cụ riêng: assets/spage/library/page-<đường-dẫn, "/" thành "__">.css|js tự được nạp nếu có.
    $pageAssetName = 'page-'.str_replace('/', '__', trim($currentPath, '/'));
    foreach (['css', 'js'] as $pageAssetType):
        if ($currentPath !== '/' && is_file(dirname(APP_PATH).'/assets/spage/library/'.$pageAssetName.'.'.$pageAssetType)):
            $pageAssetUrl = $asset('/assets/spage/library/'.$pageAssetName.'.'.$pageAssetType); ?>
        <?php if ($pageAssetType === 'css'): ?><link rel="stylesheet" href="<?= h($pageAssetUrl) ?>"><?php else: ?><script src="<?= h($pageAssetUrl) ?>" defer></script><?php endif; ?>
    <?php endif; endforeach; ?>
    <?= Home::seasonAssets($asset) ?>
    <?php if (current_user()): ?>
        <?php if ($currentPath !== '/login'): ?><meta name="csrf-token" content="<?= h($_SESSION['csrf']) ?>"><?php endif; ?>
        <script src="<?= h($asset('/assets/spage/account.js')) ?>" defer></script>
    <?php endif; ?>
</head>
<body class="redesign catalog-shell<?= Home::season() !== '' ? ' theme-'.Home::season() : '' ?>">
<?php require __DIR__.'/chrome.php'; ?>
