<?php
declare(strict_types=1);

$currentPath = $result['path'];
$page = $result['page'];
$title = $page['title'].' – Trang '.$result['pageNumber'].' | Một Chút English';
$description = $page['description'];
$previous = $result['pageNumber'] - 1;
$canonicalPath = $currentPath.'?trang='.$result['pageNumber'];
$breadcrumbs = Home::libraryBreadcrumbs($currentPath);
$breadcrumbs[] = ['Trang '.$result['pageNumber'], $canonicalPath];
require __DIR__.'/header.php';
?>
<main class="page-width library">
    <?php require __DIR__.'/breadcrumbs.php'; ?>
    <article class="library-content">
        <h1><?= h($page['title']) ?></h1>
        <ul class="cards">
            <?php foreach ($result['articles'] as $article): ?>
                <li>
                    <h2><a href="<?= h($article['path']) ?>"><?= h($article['title']) ?></a></h2>
                    <p><?= h($article['description']) ?></p>
                </li>
            <?php endforeach; ?>
        </ul>
        <nav class="section-links" aria-label="Phân trang bài viết">
            <a rel="prev" href="<?= h($currentPath.($previous > 1 ? '?trang='.$previous : '')) ?>">‹ Trang trước</a>
            <span>Trang <?= $result['pageNumber'] ?> / <?= $result['pageCount'] ?></span>
            <?php if ($result['pageNumber'] < $result['pageCount']): ?>
                <a rel="next" href="<?= h($currentPath.'?trang='.($result['pageNumber'] + 1)) ?>">Trang sau ›</a>
            <?php endif; ?>
        </nav>
    </article>
</main>
<?php require __DIR__.'/footer.php'; ?>
