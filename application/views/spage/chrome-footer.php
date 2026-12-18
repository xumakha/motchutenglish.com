    <?php
    $footerCols = [
        'Học tiếng Anh' => ['/tu-vung' => 'Từ vựng theo chủ đề', '/tu-dien' => 'Từ điển Anh - Việt', '/ngu-phap-tieng-anh' => 'Ngữ pháp', '/mau-cau-tieng-anh' => 'Mẫu câu giao tiếp', '/bai-tap-tieng-anh' => 'Bài tập có đáp án'],
        'Luyện tập' => ['/lo-trinh-hoc-tieng-anh-tu-con-so-0' => 'Lộ trình từ số 0', '/kiem-tra-trinh-do-tieng-anh' => 'Kiểm tra trình độ', '/tro-choi-hoc-tieng-anh' => 'Game tiếng Anh', '/bai-viet' => 'Bài viết'],
        'Về chúng tôi' => ['/gioi-thieu' => 'Giới thiệu', '/lien-he' => 'Liên hệ', '/bao-mat' => 'Quyền riêng tư', '/dieu-khoan' => 'Điều khoản sử dụng'],
    ];
    $footerSocial = [
        ['https://www.youtube.com/@motchutenglish2026', 'YouTube', '<path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8z" fill="currentColor"/><path d="m10 15 5.2-3L10 9z" fill="var(--ink, #142957)"/>'],
        ['https://www.tiktok.com/@motchutenglish2026', 'TikTok', '<path d="M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v3a7 7 0 0 1-3.9-1.2v6.1a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.7 2.4V3z" fill="currentColor"/>'],
        ['https://www.facebook.com/motchutenglish2026', 'Facebook', '<path d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.4V21z" fill="currentColor"/>'],
    ];
    ?>
    <footer class="site-footer catalog-footer mce-footer">
        <div class="page-width mce-footer-inner">
            <div class="mce-footer-brand">
                <a class="mce-footer-logo" href="/"><img src="/assets/images/logo.png" alt="" width="48" height="48" loading="lazy"><span>Một Chút English</span></a>
                <p>Học tiếng Anh online miễn phí: từ vựng có phát âm, ngữ pháp dễ hiểu, bài tập và game cho mọi lứa tuổi.</p>
                <ul class="mce-footer-social" aria-label="Mạng xã hội">
                    <?php foreach ($footerSocial as [$url, $name, $svg]): ?>
                        <li><a href="<?= h($url) ?>" target="_blank" rel="noopener me" aria-label="Một Chút English trên <?= h($name) ?>" title="<?= h($name) ?>"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><?= $svg ?></svg></a></li>
                    <?php endforeach; ?>
                </ul>
            </div>
            <?php foreach ($footerCols as $colTitle => $links): ?>
                <nav class="mce-footer-col" aria-label="<?= h($colTitle) ?>">
                    <p class="mce-footer-title"><?= h($colTitle) ?></p>
                    <ul>
                        <?php foreach ($links as $href => $label): ?>
                            <li><a href="<?= h($href) ?>"><?= h($label) ?></a></li>
                        <?php endforeach; ?>
                    </ul>
                </nav>
            <?php endforeach; ?>
        </div>
        <p class="page-width mce-footer-copy">© <?= date('Y') ?> Một Chút English</p>
    </footer>
    <?php
    $mobileNavPath = $currentPath ?? '/';
    $mobileNavIcon = static fn(string $paths): string => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$paths.'</svg>';
    $mobileNavItems = [
        ['/', 'Trang chủ', '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'],
        ['/lo-trinh-hoc-tieng-anh-tu-con-so-0', 'Lộ trình', '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16"/>'],
        ['/tro-choi-hoc-tieng-anh', 'Game', ''],
        ['/tu-vung', 'Từ vựng', '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'],
        ['/tu-dien', 'Từ điển', '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 13.5 11 7.5l2.5 6M9.3 11.6h3.4"/>'],
    ];
    ?>
    <nav class="mobile-nav" aria-label="Điều hướng nhanh">
        <?php foreach ($mobileNavItems as [$href, $label, $icon]): ?>
            <?php $isCurrent = $href === '/' ? $mobileNavPath === '/' : ($href[1] !== '#' && str_starts_with($mobileNavPath, $href)); ?>
            <?php if ($icon === ''): ?>
                <a class="mobile-nav-play" href="<?= h($href) ?>" aria-label="<?= h($label === 'Game' ? 'Game tiếng Anh' : $label) ?>"<?= $isCurrent ? ' aria-current="page"' : '' ?>>
                    <span class="mobile-nav-play-button"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 3.6a2.4 2.4 0 0 1-4.1 1.1L14.5 15h-5L7 17.7a2.4 2.4 0 0 1-4.1-1.1L2.1 13A5 5 0 0 1 7 7z"/><path d="M7 10v3M5.5 11.5h3"/><circle cx="16" cy="10.5" r=".6" fill="currentColor"/><circle cx="17.8" cy="12.4" r=".6" fill="currentColor"/></svg></span>
                </a>
            <?php else: ?>
                <a href="<?= h($href) ?>"<?= $isCurrent ? ' aria-current="page"' : '' ?>><?= $mobileNavIcon($icon) ?><span class="mobile-nav-label"><?= h($label) ?></span></a>
            <?php endif; ?>
        <?php endforeach; ?>
    </nav>
