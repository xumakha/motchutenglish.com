<?php
declare(strict_types=1);

$currentPath = $result['path'];
$word = $result['word'];
$letter = $result['letter'];
$title = ($word ? $word[0].' – ' : '').'Từ điển Anh - Việt'.($letter ? ' chữ '.strtoupper($letter) : '').' | Một Chút English';
$intro = 'Tra nghĩa tiếng Việt của các từ tiếng Anh thông dụng.';
$breadcrumbs = [['Trang chủ', '/'], ['Từ điển Anh - Việt', '/tu-dien']];
if ($word) {
    $meaning = mb_strlen($word[1]) > 90 ? rtrim(mb_substr($word[1], 0, 89)).'…' : $word[1];
    $description = $word[0].' là gì? '.$word[0].' nghĩa tiếng Việt là "'.$meaning.'". Xem nghĩa, nghe phát âm và tra thêm từ liên quan trong Từ điển Anh - Việt.';
    $breadcrumbs[] = [$word[0], $currentPath];
    $jsonLd = [[
        '@context' => 'https://schema.org', '@type' => 'DefinedTerm', 'name' => $word[0], 'description' => $word[1],
        'inLanguage' => 'en', 'url' => Identity::publicBase().$currentPath,
        'inDefinedTermSet' => ['@type' => 'DefinedTermSet', 'name' => 'Từ điển Anh - Việt Một Chút English', 'url' => Identity::publicBase().'/tu-dien'],
    ]];
} elseif ($letter) {
    $description = 'Danh sách từ tiếng Anh bắt đầu bằng chữ '.strtoupper($letter).' kèm nghĩa tiếng Việt. Tra nhanh nghĩa và cách dùng từ trong Từ điển Anh - Việt.';
    $breadcrumbs[] = ['Chữ '.strtoupper($letter), $currentPath];
} else {
    $description = 'Từ điển Anh - Việt miễn phí: tra nghĩa tiếng Việt của hàng nghìn từ tiếng Anh thông dụng, tìm theo chữ cái A–Z hoặc theo nghĩa.';
}
if (!$word && $result['pageNumber'] > 1) {
    $canonicalPath = $currentPath.'?trang='.$result['pageNumber'];
    $title = str_replace(' | ', ' – Trang '.$result['pageNumber'].' | ', $title);
}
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
            <?php if ($result['related']): ?>
                <h2>Từ lân cận trong từ điển</h2>
                <ul class="dictionary-entries">
                    <?php foreach ($result['related'] as $slug => [$english, $vietnamese]): ?>
                        <li><a href="/tu-dien/<?= h((string) $slug) ?>" lang="en"><?= h($english) ?></a> · <?= h($vietnamese) ?></li>
                    <?php endforeach; ?>
                </ul>
            <?php endif; ?>
            <?php $initial = strtolower($word[0][0]); ?>
            <?php if (ctype_alpha($initial)): ?>
                <p><a href="/tu-dien/chu/<?= h($initial) ?>">Xem các từ bắt đầu bằng chữ <?= h(strtoupper($initial)) ?> →</a></p>
            <?php endif; ?>
        <?php else: ?>
            <h1>Từ điển Anh - Việt<?= $letter ? ' · '.strtoupper($letter) : '' ?></h1>
            <p><?= h($intro) ?></p>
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
                    <?php $pageUrl = static fn(int $number): string => $currentPath.'?'.http_build_query(array_filter([
                        'q' => $result['query'],
                        'trang' => $number,
                    ], static fn(mixed $value): bool => $value !== '')); ?>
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
