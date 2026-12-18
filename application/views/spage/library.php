<?php
declare(strict_types=1);

$currentPath = $result['path'];
$page = $result['page'];
$title = $page['title'].' - Một Chút English';
$description = $page['description'];
$breadcrumbs = Home::libraryBreadcrumbs($currentPath);
if (end($breadcrumbs)[1] !== $currentPath && preg_match('~^/bai-viet/[^/]+$~', $currentPath)) {
    $breadcrumbs[] = [$page['title'], $currentPath];
}
$canonicalPath = $result['canonicalPath'] ?? null;
$noindex = $result['noindex'] ?? false;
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
$bodyHtml = $result['html'] ?? (isset($page['file']) ? (string) @file_get_contents(__DIR__.'/library/'.$page['file']) : '');
if (!$noindex && ($faqLd = Home::faqJsonLd($bodyHtml)) !== null) {
    $jsonLd = [...($jsonLd ?? []), $faqLd];
}
require __DIR__.'/header.php';
?>
<main class="page-width library<?= preg_match('~^/bai-viet/[^/]+$~', $currentPath) ? ' library-reading' : '' ?>">
    <?php require __DIR__.'/breadcrumbs.php'; ?>
    <?php if (in_array($currentPath, ['/luyen-go-phim-10-ngon'], true)): ?>
        <section class="library-interaction" data-typing hidden>
            <p class="interaction-title">Luyện gõ từ tiếng Anh</p>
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
            <p class="interaction-title">Thử dịch một câu</p>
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
            $intro = substr($articleHtml, 0, $introEnd);
            // Game lên ngay dưới tiêu đề; đoạn giới thiệu chuyển xuống dưới game.
            preg_match('~<h1\b.*?</h1>~s', $intro, $h1);
            preg_match('~<p class="small bold subtle">.*?</p>~s', $intro, $meta);
            $about = preg_replace(['~^<section[^>]*>~', '~</section>$~', '~<h1\b.*?</h1>~s', '~<p class="small bold subtle">.*?</p>~s'], '', $intro);
            // Bỏ link "Chơi ngay bên dưới" (game đã ở ngay trên), giữ phần còn lại của câu.
            $about = preg_replace(['~<a [^>]*href="#choi-[^"]*"[^>]*>.*?</a>\s*(·\s*)?~s', '~<p>\s*</p>~'], '', $about);
            echo '<header class="game-head">'.($h1[0] ?? '').($meta[0] ?? '').'</header>';
            require __DIR__.'/games/'.Home::GAMES[$currentPath].'.php';
            if (trim(strip_tags($about)) !== '') {
                echo '<section class="game-about" aria-labelledby="game-about-heading"><h2 class="bold" id="game-about-heading">Về trò chơi này</h2>'.$about.'</section>';
            }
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
