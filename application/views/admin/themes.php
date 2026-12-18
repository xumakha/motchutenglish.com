<?php
// Quản trị → Cấu hình: chọn MỘT giao diện theo mùa. Bật cái này thì cái đang bật tự tắt.
$activeTheme = Home::season();
$themeChoices = ['' => ['name' => 'Giao diện thường', 'icon' => '🌤️', 'art' => '', 'when' => 'Dùng quanh năm',
    'desc' => 'Không trang trí theo mùa. Chọn khi hết dịp lễ.']] + Home::THEMES;
?>
<section class="admin-card admin-themes" id="giao-dien-theo-mua">
    <div class="admin-card-head">
        <h2>🎨 Giao diện theo mùa</h2>
        <p class="admin-muted">Mỗi lúc chỉ bật được một giao diện. Bật giao diện mới thì giao diện đang bật sẽ tự tắt. Hết dịp thì chọn “Giao diện thường”.</p>
    </div>
    <div class="admin-theme-grid">
        <?php foreach ($themeChoices as $key => $theme): $on = $activeTheme === $key; ?>
            <article class="admin-theme<?= $on ? ' is-on' : '' ?>">
                <div class="admin-theme-art" aria-hidden="true">
                    <?php if ($theme['art'] !== ''): ?><img src="<?= h($theme['art']) ?>" alt="" width="44" height="44"><?php else: ?><span><?= h($theme['icon']) ?></span><?php endif; ?>
                </div>
                <div class="admin-theme-copy">
                    <h3><?= h($theme['icon'].' '.$theme['name']) ?></h3>
                    <p class="admin-theme-when"><?= h($theme['when']) ?></p>
                    <p class="admin-muted"><?= h($theme['desc']) ?></p>
                </div>
                <?php if ($on): ?>
                    <span class="admin-pill status-published">✓ Đang dùng</span>
                <?php else: product_form('admin/season-theme', $key === '' ? 'Về giao diện thường' : 'Bật giao diện này', ['value' => $key], 'admin-btn'.($key === '' ? '' : ' primary')); endif; ?>
            </article>
        <?php endforeach; ?>
    </div>
</section>
