<?php
/** Bảng điều khiển /admin/tong-quan. $adminData do Product::adminData('tong-quan') chuẩn bị. */
$s = $adminData;
$days = [];
$tz = new DateTimeZone('Asia/Ho_Chi_Minh');
for ($i = 13; $i >= 0; $i--) {
    $day = (new DateTimeImmutable('today', $tz))->modify("-$i day")->format('Y-m-d');
    $days[$day] = ['minutes' => 0, 'learners' => 0, 'signups' => (int) ($s['signups'][$day] ?? 0)];
}
foreach ($s['daily'] as $row) if (isset($days[$row['d']])) $days[$row['d']] = ['minutes' => (int) $row['minutes'], 'learners' => (int) $row['learners']] + $days[$row['d']];
$maxMinutes = max(1, ...array_column($days, 'minutes'));
$stats = [
    ['👥', 'Tài khoản', number_format($s['users'], 0, ',', '.'), '+'.$s['newUsers'].' trong 7 ngày', 'blue'],
    ['🔥', 'Người học tuần này', number_format($s['learners'], 0, ',', '.'), number_format($s['minutes'], 0, ',', '.').' phút học', 'orange'],
    ['✅', 'Lượt học xong (7 ngày)', number_format($s['finished'], 0, ',', '.'), number_format($s['saved'], 0, ',', '.').' từ đã được lưu', 'green'],
    ['📝', 'Bài viết đã đăng', number_format($s['published'], 0, ',', '.'), $s['drafts'].' bản nháp / đang ẩn', 'yellow'],
    ['🚩', 'Báo lỗi đang mở', number_format($s['reports'], 0, ',', '.'), 'Cần xem và phản hồi', $s['reports'] > 0 ? 'red' : 'gray'],
];
?>
<section class="admin-welcome">
    <div>
        <p class="admin-eyebrow">Xin chào, <?= h(current_user()['name'] ?? 'bạn') ?></p>
        <h2>Hôm nay mình làm gì cho người học?</h2>
    </div>
    <div class="admin-actions">
        <a class="admin-btn primary" href="/admin/bai-viet?moi=1">＋ Viết bài mới</a>
        <a class="admin-btn" href="/admin/reports">Xem báo lỗi</a>
        <a class="admin-btn" href="/admin/lessons">Quản lý bài học</a>
    </div>
</section>

<?php if (mce_role() === 'admin'): $season = Home::season(); $seasonTheme = Home::THEMES[$season] ?? null; ?>
<a class="admin-season-line<?= $seasonTheme ? ' is-on' : '' ?>" href="/admin/settings#giao-dien-theo-mua">
    <span><?= $seasonTheme ? h($seasonTheme['icon']) : '🎨' ?></span>
    <span>Giao diện theo mùa: <strong><?= $seasonTheme ? h($seasonTheme['name']) : 'Giao diện thường' ?></strong></span>
    <span class="admin-season-link">Đổi trong Cấu hình →</span>
</a>
<?php endif; ?>

<section class="admin-stats" aria-label="Số liệu chính">
    <?php foreach ($stats as [$icon, $label, $value, $hint, $tone]): ?>
        <article class="admin-stat tone-<?= h($tone) ?>">
            <span class="admin-stat-icon" aria-hidden="true"><?= $icon ?></span>
            <p class="admin-stat-label"><?= h($label) ?></p>
            <p class="admin-stat-value"><?= h($value) ?></p>
            <p class="admin-stat-hint"><?= h($hint) ?></p>
        </article>
    <?php endforeach; ?>
</section>

<div class="admin-grid">
    <section class="admin-card admin-chart-card">
        <header><h2>Phút học 14 ngày qua</h2><p>Tổng thời gian học của mọi người mỗi ngày</p></header>
        <div class="admin-chart" role="img" aria-label="Biểu đồ phút học mỗi ngày trong 14 ngày">
            <?php foreach ($days as $day => $d): ?>
                <div class="admin-bar" title="<?= h(date('d/m', strtotime($day)).': '.$d['minutes'].' phút, '.$d['learners'].' người học, '.$d['signups'].' đăng ký') ?>">
                    <span class="admin-bar-value"><?= $d['minutes'] ?: '' ?></span>
                    <span class="admin-bar-fill" style="--h: <?= round($d['minutes'] / $maxMinutes * 100) ?>%"></span>
                    <span class="admin-bar-label"><?= h(date('d/m', strtotime($day))) ?></span>
                </div>
            <?php endforeach; ?>
        </div>
        <p class="admin-muted">Đăng ký mới 14 ngày: <strong><?= array_sum(array_column($days, 'signups')) ?></strong> · Người học trong ngày nhiều nhất: <strong><?= max(array_column($days, 'learners')) ?></strong></p>
    </section>

    <section class="admin-card">
        <header><h2>Bài viết mới đăng</h2><a href="/admin/bai-viet">Tất cả →</a></header>
        <ul class="admin-list">
            <?php foreach ($s['latestPosts'] as $post): ?>
                <li><a href="/admin/bai-viet?sua=<?= h(rawurlencode($post['slug'])) ?>"><?= h($post['title']) ?></a><span><?= h(date('d/m/Y', strtotime($post['published']))) ?> · <?= h(Posts::CATEGORIES[$post['category']][0] ?? '') ?></span></li>
            <?php endforeach; ?>
        </ul>
    </section>

    <section class="admin-card">
        <header><h2>Sửa gần đây trong quản trị</h2></header>
        <?php if (!$s['recentPosts']): ?>
            <p class="admin-muted">Chưa có bài nào được soạn hoặc sửa trong quản trị.</p>
        <?php else: ?>
            <ul class="admin-list">
                <?php foreach ($s['recentPosts'] as $post): ?>
                    <li><a href="/admin/bai-viet?sua=<?= h(rawurlencode($post['slug'])) ?>"><?= h($post['title']) ?></a><span><span class="admin-pill status-<?= h($post['status']) ?>"><?= h(Posts::STATUSES[$post['status']] ?? $post['status']) ?></span></span></li>
                <?php endforeach; ?>
            </ul>
        <?php endif; ?>
    </section>

    <?php if ($s['newestUsers']): ?>
        <section class="admin-card">
            <header><h2>Tài khoản mới</h2><a href="/admin/users">Tất cả →</a></header>
            <ul class="admin-list">
                <?php foreach ($s['newestUsers'] as $user): ?>
                    <li><span class="admin-list-title"><?= h($user['name']) ?></span><span><?= h(date('d/m/Y H:i', strtotime($user['created_at']))) ?></span></li>
                <?php endforeach; ?>
            </ul>
        </section>
    <?php endif; ?>
</div>
