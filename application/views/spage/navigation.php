<nav aria-label="Thư viện Một Chút English">
    <?php
    // Đưa nhóm "Chơi & luyện" (mục 15–16) lên ngay sau các mục chính; icon vẫn theo chỉ số gốc.
    $navOrder = [0, 1, 2, 3, 15, 16, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    $navOrder = array_merge($navOrder, array_diff(array_keys($shellData['navigation']), $navOrder));
    ?>
    <?php foreach ($navOrder as $index): $item = $shellData['navigation'][$index] ?? null; if ($item === null) continue; ?>
        <?php if (isset($groups[$index])): ?>
            <p><?= h($groups[$index]) ?></p>
        <?php endif; ?>
        <a href="<?= h($sourceLink($item['path'])) ?>" <?= $currentPath === $item['path'] ? 'aria-current="page"' : '' ?>>
            <svg aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <use href="/assets/spage/navigation.svg#nav-<?= $index ?>"></use>
            </svg>
            <?= h($item['label']) ?>
        </a>
    <?php endforeach; ?>
</nav>
