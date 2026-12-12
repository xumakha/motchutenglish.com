<?php
declare(strict_types=1);

$currentPath = $result['path'];
$word = $result['word'];
$letter = $result['letter'];
$title = ($word ? $word[0].' – ' : '').'Từ điển Anh - Việt | Một Chút English';
$description = 'Tra nghĩa tiếng Việt của các từ tiếng Anh thông dụng.';
require __DIR__.'/header.php';
?>
<main class="page-width library">
    <nav class="library-breadcrumb" aria-label="Đường dẫn">
        <a href="/">Trang chủ</a>
        <span aria-hidden="true">›</span>
        <a href="/tu-dien">Từ điển Anh - Việt</a>
    </nav>
    <article class="library-content">
        <?php if ($word): ?>
            <h1 lang="en"><?= h($word[0]) ?></h1>
            <p><?= h($word[1]) ?></p>
            <button class="button" type="button" data-pronounce="<?= h($word[0]) ?>" hidden>Nghe phát âm</button>
        <?php else: ?>
            <h1>Từ điển Anh - Việt<?= $letter ? ' · '.strtoupper($letter) : '' ?></h1>
            <p><?= h($description) ?></p>
            <form class="library-interaction" method="get" action="<?= h($currentPath) ?>">
                <label for="dictionary-query">Nhập từ tiếng Anh hoặc nghĩa tiếng Việt</label>
                <input id="dictionary-query" type="search" name="q" value="<?= h($result['query']) ?>">
                <button class="button" type="submit">Tra từ</button>
            </form>
            <nav class="section-links" aria-label="Tra từ theo chữ cái">
                <a href="/tu-dien">A–Z</a>
                <?php foreach (range('a', 'z') as $initial): ?>
                    <a href="/tu-dien/chu/<?= $initial ?>"<?= $initial === $letter ? ' aria-current="page"' : '' ?>><?= strtoupper($initial) ?></a>
                <?php endforeach; ?>
            </nav>
            <?php if ($result['words']): ?>
                <ul class="dictionary-entries">
                    <?php foreach ($result['words'] as $slug => [$english, $vietnamese]): ?>
                        <li><a href="/tu-dien/<?= h((string) $slug) ?>" lang="en"><?= h($english) ?></a> · <?= h($vietnamese) ?></li>
                    <?php endforeach; ?>
                </ul>
                <?php if ($result['pageCount'] > 1): ?>
                    <?php $pageUrl = static fn(int $number): string => $currentPath.'?'.http_build_query([
                        'q' => $result['query'],
                        'trang' => $number,
                    ]); ?>
                    <nav class="section-links" aria-label="Phân trang từ điển">
                        <?php if ($result['pageNumber'] > 1): ?>
                            <a rel="prev" href="<?= h($pageUrl($result['pageNumber'] - 1)) ?>">‹ Trang trước</a>
                        <?php endif; ?>
                        <span>Trang <?= $result['pageNumber'] ?> / <?= $result['pageCount'] ?></span>
                        <?php if ($result['pageNumber'] < $result['pageCount']): ?>
                            <a rel="next" href="<?= h($pageUrl($result['pageNumber'] + 1)) ?>">Trang sau ›</a>
                        <?php endif; ?>
                    </nav>
                <?php endif; ?>
            <?php else: ?>
                <p>Không tìm thấy từ phù hợp.</p>
            <?php endif; ?>
        <?php endif; ?>
    </article>
</main>
<?php require __DIR__.'/footer.php'; ?>
