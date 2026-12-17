<nav aria-label="Thư viện Một Chút English">
    <?php foreach ($shellData['navigation'] as $index => $item): ?>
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
