<?php
/** /admin/bai-viet: danh sách bài viết và trình soạn bài. $adminData = Posts::catalog(true). */
$posts = $adminData;
$isAdmin = mce_role() === 'admin';
$editSlug = is_string($_GET['sua'] ?? null) ? (string) $_GET['sua'] : null;
$isNew = !empty($_GET['moi']);
$failed = ($failedForm['command'] ?? '') === 'admin/post-save' ? $failedForm : null;
$errors = $failed ? ($fieldErrors ?? []) : [];

if ($editSlug !== null || $isNew || $failed):
    $entry = null;
    foreach ($posts as $p) if ($p['slug'] === ($failed['originalSlug'] ?? $editSlug)) $entry = $p;
    if ($editSlug !== null && !$entry && !$failed): ?>
        <p class="feedback retry">Không tìm thấy bài này. <a href="/admin/bai-viet">Về danh sách bài viết</a></p>
        <?php return;
    endif;
    $row = $entry ? Posts::find($entry['slug']) : null;
    $form = $failed ?? [
        'originalSlug' => $entry['slug'] ?? '',
        'slug' => $entry['slug'] ?? '',
        'title' => $entry['title'] ?? '',
        'description' => $entry['description'] ?? '',
        'category' => $entry['category'] ?? 'ngu-phap',
        'level' => $entry['level'] ?? 'A2',
        'status' => $entry['status'] ?? 'draft',
        'body' => $entry ? Posts::editorBody($entry['slug']) : "Mở bài bằng một tình huống quen thuộc...\n\n## Mục đầu tiên\n\nNội dung mục đầu tiên.\n\n## Mục thứ hai\n\n- Ý thứ nhất\n- Ý thứ hai\n",
    ];
    $lockedSlug = $entry && $entry['source'] === 'static';
    $err = static fn(string $field): string => isset($errors[$field]) ? '<span class="admin-field-error">'.h($errors[$field]).'</span>' : '';
    ?>
    <p class="admin-crumb"><a href="/admin/bai-viet">← Tất cả bài viết</a></p>
    <div class="admin-editor">
        <form method="post" class="admin-editor-main admin-card" id="post-form">
            <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
            <input type="hidden" name="command" value="admin/post-save">
            <input type="hidden" name="originalSlug" value="<?= h($form['originalSlug'] ?? '') ?>">
            <label class="admin-field">Tiêu đề <?= $err('title') ?>
                <input name="title" required maxlength="200" value="<?= h($form['title'] ?? '') ?>" placeholder="Ví dụ: Too và enough: nói “quá” và “đủ” sao cho đúng">
            </label>
            <label class="admin-field">Đường dẫn <?= $err('slug') ?>
                <span class="admin-slug"><span>/bai-viet/</span><input name="slug" maxlength="80" value="<?= h($form['slug'] ?? '') ?>" placeholder="để trống: tạo từ tiêu đề"<?= $lockedSlug ? ' readonly' : '' ?>></span>
                <?php if ($lockedSlug): ?><small>Bài đã đăng sẵn nên giữ nguyên đường dẫn để không mất link và thứ hạng tìm kiếm.</small><?php endif; ?>
            </label>
            <label class="admin-field">Mô tả ngắn (hiện trên Google và trong danh sách) <?= $err('description') ?>
                <textarea name="description" rows="2" maxlength="300" required><?= h($form['description'] ?? '') ?></textarea>
            </label>
            <label class="admin-field">Nội dung bài <?= $err('body') ?>
                <textarea name="body" class="admin-body" rows="28" spellcheck="false" required data-editor><?= h($form['body'] ?? '') ?></textarea>
            </label>
        </form>

        <aside class="admin-editor-side">
            <section class="admin-card">
                <h2>Đăng bài</h2>
                <?php if ($entry): ?>
                    <p class="admin-muted">Trạng thái: <span class="admin-pill status-<?= h($entry['status']) ?>"><?= h(Posts::STATUSES[$entry['status']] ?? $entry['status']) ?></span></p>
                <?php endif; ?>
                <?= $err('status') ?>
                <label class="admin-field">Chủ đề <?= $err('category') ?>
                    <select name="category" form="post-form"><?php foreach (Posts::CATEGORIES as $key => [$name]): ?><option value="<?= h($key) ?>"<?= ($form['category'] ?? '') === $key ? ' selected' : '' ?>><?= h($name) ?></option><?php endforeach; ?></select>
                </label>
                <label class="admin-field">Trình độ <?= $err('level') ?>
                    <select name="level" form="post-form"><?php foreach (Posts::LEVELS as $key => $name): ?><option value="<?= h($key) ?>"<?= ($form['level'] ?? '') === $key ? ' selected' : '' ?>><?= h($key.' · '.$name) ?></option><?php endforeach; ?></select>
                </label>
                <div class="admin-stack">
                    <?php if ($isAdmin): ?>
                        <button class="admin-btn primary" form="post-form" name="status" value="published"><?= ($entry['status'] ?? '') === 'published' ? 'Cập nhật bài đang đăng' : 'Đăng bài' ?></button>
                    <?php endif; ?>
                    <button class="admin-btn" form="post-form" name="status" value="draft">Lưu bản nháp</button>
                    <?php if ($isAdmin && $entry && $entry['status'] === 'published'): ?>
                        <button class="admin-btn ghost" form="post-form" name="status" value="hidden">Ẩn bài khỏi trang web</button>
                    <?php endif; ?>
                    <?php if ($entry): ?>
                        <a class="admin-btn ghost" href="<?= h($entry['path']) ?>" target="_blank" rel="noopener"><?= $entry['status'] === 'published' ? 'Xem bài trên web ↗' : 'Xem trước ↗' ?></a>
                    <?php endif; ?>
                </div>
                <?php if (!$isAdmin): ?><p class="admin-muted">Biên tập viên lưu bản nháp; quản trị viên sẽ duyệt và đăng.</p><?php endif; ?>
                <?php if ($isAdmin && $row): ?>
                    <hr>
                    <?php product_form('admin/post-delete', $entry['source'] === 'static' ? 'Khôi phục bản gốc' : 'Xoá bài này', ['slug' => $entry['slug']], 'admin-btn danger'); ?>
                    <p class="admin-muted"><?= $entry['source'] === 'static' ? 'Bỏ mọi chỉnh sửa trong quản trị, trở về nội dung gốc của bài.' : 'Xoá hẳn bài khỏi trang web.' ?></p>
                <?php endif; ?>
            </section>

            <details class="admin-card admin-help">
                <summary>Gõ tắt (không bắt buộc)</summary><p class="admin-muted">Dùng các nút trên thanh công cụ là đủ. Ai quen gõ nhanh có thể dùng cú pháp sau:</p>
                <table>
                    <tr><td><code>## Tên mục</code></td><td>Mục lớn (vào mục lục)</td></tr>
                    <tr><td><code>### Mục nhỏ</code></td><td>Mục con</td></tr>
                    <tr><td><code>**đậm**</code> <code>*nghiêng*</code></td><td>Nhấn mạnh</td></tr>
                    <tr><td><code>- ý</code> / <code>1. ý</code></td><td>Danh sách</td></tr>
                    <tr><td><code>&gt; mẹo</code></td><td>Khung ghi nhớ</td></tr>
                    <tr><td><code>| A | B |</code></td><td>Bảng (dòng đầu là tiêu đề)</td></tr>
                    <tr><td><code>[chữ](/tu-dien/hello)</code></td><td>Liên kết</td></tr>
                    <tr><td><code>![mô tả](/media/12)</code></td><td>Ảnh</td></tr>
                    <tr><td><code>==tô sáng==</code></td><td>Tô màu chữ</td></tr>
                </table>
                <p class="admin-muted">Để trống một dòng giữa các đoạn. Có thể dán HTML (ví dụ <code>&lt;details&gt;</code> cho đáp án ẩn); mã nguy hiểm sẽ tự bị lọc bỏ.</p>
            </details>
        </aside>
    </div>
    <?php return;
endif;

$q = is_string($_GET['q'] ?? null) ? trim((string) $_GET['q']) : '';
$fStatus = is_string($_GET['trang-thai'] ?? null) ? (string) $_GET['trang-thai'] : '';
$fCategory = is_string($_GET['chu-de'] ?? null) ? (string) $_GET['chu-de'] : '';
$shown = array_values(array_filter($posts, static function (array $p) use ($q, $fStatus, $fCategory): bool {
    if ($fStatus !== '' && $p['status'] !== $fStatus) return false;
    if ($fCategory !== '' && $p['category'] !== $fCategory) return false;
    return $q === '' || mb_stripos($p['title'].' '.$p['slug'], $q) !== false;
}));
$counts = array_count_values(array_column($posts, 'status'));
?>
<section class="admin-toolbar">
    <form method="get" class="admin-filters">
        <input type="search" name="q" value="<?= h($q) ?>" placeholder="Tìm theo tiêu đề…" aria-label="Tìm bài viết">
        <select name="chu-de" aria-label="Chủ đề"><option value="">Mọi chủ đề</option><?php foreach (Posts::CATEGORIES as $key => [$name]): ?><option value="<?= h($key) ?>"<?= $fCategory === $key ? ' selected' : '' ?>><?= h($name) ?></option><?php endforeach; ?></select>
        <select name="trang-thai" aria-label="Trạng thái"><option value="">Mọi trạng thái</option><?php foreach (Posts::STATUSES as $key => $name): ?><option value="<?= h($key) ?>"<?= $fStatus === $key ? ' selected' : '' ?>><?= h($name).' ('.($counts[$key] ?? 0).')' ?></option><?php endforeach; ?></select>
        <button class="admin-btn">Lọc</button>
    </form>
    <a class="admin-btn primary" href="/admin/bai-viet?moi=1">＋ Viết bài mới</a>
</section>

<section class="admin-card admin-table-card">
    <table class="admin-table">
        <thead><tr><th>Bài viết</th><th>Chủ đề</th><th>Trạng thái</th><th>Ngày đăng</th><th><span class="sr-only">Thao tác</span></th></tr></thead>
        <tbody>
        <?php foreach ($shown as $p): ?>
            <tr>
                <td><a class="admin-table-title" href="/admin/bai-viet?sua=<?= h(rawurlencode($p['slug'])) ?>"><?= h($p['title']) ?></a><small>/bai-viet/<?= h($p['slug']) ?><?= $p['edited'] && $p['source'] === 'static' ? ' · đã sửa trong quản trị' : '' ?></small></td>
                <td><?= h(Posts::CATEGORIES[$p['category']][0] ?? $p['category']) ?> · <?= h($p['level']) ?></td>
                <td><span class="admin-pill status-<?= h($p['status']) ?>"><?= h(Posts::STATUSES[$p['status']] ?? $p['status']) ?></span></td>
                <td><?= $p['status'] === 'published' ? h(date('d/m/Y', strtotime($p['published']))) : '—' ?></td>
                <td class="admin-row-actions"><a href="/admin/bai-viet?sua=<?= h(rawurlencode($p['slug'])) ?>">Sửa</a><a href="<?= h($p['path']) ?>" target="_blank" rel="noopener">Xem ↗</a></td>
            </tr>
        <?php endforeach; ?>
        <?php if (!$shown): ?><tr><td colspan="5" class="admin-muted">Không có bài nào khớp bộ lọc.</td></tr><?php endif; ?>
        </tbody>
    </table>
</section>
