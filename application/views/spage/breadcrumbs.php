<nav class="library-breadcrumb" aria-label="Đường dẫn">
    <?php foreach ($breadcrumbs as $index => [$label, $href]): ?>
        <?php if ($index > 0): ?><span aria-hidden="true">›</span><?php endif; ?>
        <?php if ($index === array_key_last($breadcrumbs)): ?>
            <span class="breadcrumb-current" aria-current="page"><?= h($label) ?></span>
        <?php else: ?>
            <a href="<?= h($href) ?>"><?= h($label) ?></a>
        <?php endif; ?>
    <?php endforeach; ?>
</nav>
