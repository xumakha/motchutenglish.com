    <footer class="site-footer catalog-footer">
        <nav class="page-width" aria-label="Liên kết cuối trang">
            <?php foreach ($data['footer'] as $item): ?>
                <a href="<?= h($sourceLink($item['path'])) ?>"><?= h($item['path'] === '/' ? '© Một Chút English' : $item['label']) ?></a>
            <?php endforeach; ?>
        </nav>
    </footer>
    <?php
    $mobileNavPath = $currentPath ?? '/';
    $mobileNavIcon = static fn(string $paths): string => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$paths.'</svg>';
    $mobileNavItems = [
        ['/', 'Trang chủ', '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'],
        ['/tu-vung', 'Từ vựng', '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'],
        ['/tro-choi-hoc-tieng-anh', 'Ôn tập vui', ''],
        ['/#exercises', 'Kiểu bài', '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'],
        ['/#faq', 'Hỏi đáp', '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>'],
    ];
    ?>
    <nav class="mobile-nav" aria-label="Điều hướng nhanh">
        <?php foreach ($mobileNavItems as [$href, $label, $icon]): ?>
            <?php $isCurrent = $href === '/' ? $mobileNavPath === '/' : ($href[1] !== '#' && str_starts_with($mobileNavPath, $href)); ?>
            <?php if ($icon === ''): ?>
                <a class="mobile-nav-play" href="<?= h($href) ?>" aria-label="<?= h($label) ?>"<?= $isCurrent ? ' aria-current="page"' : '' ?>>
                    <span class="mobile-nav-play-button"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 3.6a2.4 2.4 0 0 1-4.1 1.1L14.5 15h-5L7 17.7a2.4 2.4 0 0 1-4.1-1.1L2.1 13A5 5 0 0 1 7 7z"/><path d="M7 10v3M5.5 11.5h3"/><circle cx="16" cy="10.5" r=".6" fill="currentColor"/><circle cx="17.8" cy="12.4" r=".6" fill="currentColor"/></svg></span>
                    <span class="mobile-nav-label"><?= h($label) ?></span>
                </a>
            <?php else: ?>
                <a href="<?= h($href) ?>"<?= $isCurrent ? ' aria-current="page"' : '' ?>><?= $mobileNavIcon($icon) ?><span class="mobile-nav-label"><?= h($label) ?></span></a>
            <?php endif; ?>
        <?php endforeach; ?>
    </nav>
</div>
</body>
</html>
