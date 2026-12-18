<?php
declare(strict_types=1);

$currentPath = $result['path'];
$page = $result['page'];
$title = $page['title'].' | Một Chút English';
$description = $page['description'];
$breadcrumbs = Home::libraryBreadcrumbs($currentPath);
if (end($breadcrumbs)[1] !== $currentPath && preg_match('~^/bai-viet/[^/]+$~', $currentPath)) {
    $breadcrumbs[] = [$page['title'], $currentPath];
}
$canonicalPath = $result['canonicalPath'] ?? null;
$noindex = !empty($result['noindex']);
if (preg_match('~^/bai-viet/[^/]+$~', $currentPath)) {
    $ogType = 'article';
    $jsonLd = [[
        '@context' => 'https://schema.org', '@type' => 'Article',
        'headline' => mb_substr($page['title'], 0, 110), 'description' => $description, 'inLanguage' => 'vi',
        'mainEntityOfPage' => Identity::publicBase().$currentPath,
        'author' => ['@id' => Identity::publicBase().'/#organization'],
        'publisher' => ['@id' => Identity::publicBase().'/#organization'],
    ]];
}
require __DIR__.'/header.php';
?>
<main class="page-width library<?= preg_match('~^/bai-viet/[^/]+$~', $currentPath) ? ' library-reading' : '' ?>">
    <?php require __DIR__.'/breadcrumbs.php'; ?>
    <?php if (in_array($currentPath, ['/luyen-go-phim-10-ngon'], true)): ?>
        <section class="library-interaction" data-typing hidden>
            <h2>Luyện gõ từ tiếng Anh</h2>
            <p>Gõ từ đang hiện rồi nhấn Enter. Hoàn thành 10 từ để xem tốc độ.</p>
            <p class="typing-word" lang="en" data-word></p>
            <form>
                <label for="typing-word">Từ tiếng Anh</label>
                <input id="typing-word" autocomplete="off" autocapitalize="off" spellcheck="false" required>
                <button class="button" type="submit">Kiểm tra</button>
                <button class="button secondary" type="reset">Chơi lại</button>
            </form>
            <p data-typing-status aria-live="polite"></p>
        </section>
    <?php endif; ?>
    <?php if (in_array($currentPath, ['/dong-tu-bat-quy-tac', '/dong-tu-co-quy-tac'], true)): ?>
        <div class="library-interaction" data-table-search hidden>
            <label for="search-verbs">Tìm động từ theo tiếng Anh hoặc tiếng Việt</label>
            <input id="search-verbs" type="search">
            <output for="search-verbs" aria-live="polite"></output>
        </div>
    <?php endif; ?>
    <?php if ($currentPath === '/luyen-dich-cau-tieng-anh'): ?>
        <section class="library-interaction" id="hoc-thu" data-translation hidden>
            <h2>Thử dịch một câu</h2>
            <p data-translation-question></p>
            <form>
                <label for="translation-answer">Câu trả lời bằng tiếng Anh</label>
                <input id="translation-answer" lang="en" autocomplete="off" required>
                <button class="button" type="submit">Đối chiếu</button>
                <button class="button secondary" type="button" data-translation-next>Câu tiếp theo</button>
            </form>
            <p data-translation-feedback aria-live="polite"></p>
        </section>
    <?php endif; ?>
    <article class="library-content">
        <?php if (isset(Home::GAMES[$currentPath])): ?>
            <?php
            $articleHtml = file_get_contents(__DIR__.'/library/'.$page['file']);
            $introEnd = strpos($articleHtml, '</section>') + strlen('</section>');
            echo substr($articleHtml, 0, $introEnd);
            require __DIR__.'/games/'.Home::GAMES[$currentPath].'.php';
            echo substr($articleHtml, $introEnd);
            ?>
        <?php elseif (isset($result['html'])): ?>
            <?= $result['html'] ?>
        <?php else: ?>
            <?php readfile(__DIR__.'/library/'.$page['file']); ?>
        <?php endif; ?>
    </article>
</main>
<?php require __DIR__.'/footer.php'; ?>
