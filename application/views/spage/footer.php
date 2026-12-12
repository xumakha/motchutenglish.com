    <footer class="site-footer catalog-footer">
        <nav class="page-width" aria-label="Liên kết cuối trang">
            <?php foreach ($data['footer'] as $item): ?>
                <a href="<?= h($sourceLink($item['path'])) ?>"><?= h($item['path'] === '/' ? '© Một Chút English' : $item['label']) ?></a>
            <?php endforeach; ?>
        </nav>
    </footer>
    <nav class="mobile-nav" aria-label="Điều hướng nhanh">
        <a href="/tu-vung">📖 Từ vựng</a><a href="/#exercises">📐 Kiểu bài</a>
        <a href="/#faq">💬 Hỏi đáp</a><a href="/tro-choi-hoc-tieng-anh">🎮 Ôn tập vui</a>
    </nav>
</div>
</body>
</html>
