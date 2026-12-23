<?php
declare(strict_types=1);
$currentPath = '/';
$title = 'Học tiếng Anh online miễn phí cho mọi lứa tuổi - Một Chút English';
$homeContent = json_decode(file_get_contents(__DIR__.'/home-content.json'), true, flags: JSON_THROW_ON_ERROR);
$description = 'Học tiếng Anh online miễn phí từ A1 đến C1: tra từ điển Anh - Việt, học ngữ pháp, từ vựng theo chủ đề, luyện dịch câu và làm bài tập có đáp án.';
$faqCards = array_values(array_filter($homeContent['sections'], static fn(array $s): bool => $s['id'] === 'faq'))[0]['cards'] ?? [];
$jsonLd = $faqCards ? [[
    '@context' => 'https://schema.org', '@type' => 'FAQPage',
    'mainEntity' => array_map(static fn(array $card): array => [
        '@type' => 'Question', 'name' => $card['title'],
        'acceptedAnswer' => ['@type' => 'Answer', 'text' => $card['text']],
    ], $faqCards),
]] : [];
// Đã đăng nhập: lời chào riêng, nút dẫn thẳng vào khu học của tài khoản thay cho Học thử/Đăng nhập.
$homeUser = current_user();
$homeName = $homeUser ? trim((string) $homeUser['name']) : '';
$homeFirst = $homeName !== '' ? (string) preg_replace('~^.*\s~u', '', $homeName) : '';
$homeLevelCode = 'Pre-A1';
$homePathTitle = '';
if ($homeUser) {
    try {
        [$homeLevelCode, $homePathTitle] = Home::learnerLevel((int) $homeUser['id']);
    } catch (Throwable) {
        // Trang chủ vẫn dùng được khi chưa tải được hồ sơ.
    }
}
require __DIR__.'/header.php';
?>
    <main>
        <section class="hero">
            <div class="hero-grid page-width">
                <div class="hero-copy">
                    <p class="pill hero-tag"><?= $homeUser ? '👋 Chào '.h($homeFirst !== '' ? $homeFirst : 'bạn').', học tiếp nhé!' : '✨ '.h($data['heroIntro']) ?></p>
                    <h1>Học tiếng Anh <mark>một chút</mark> mỗi ngày</h1>
                    <?php if ($homeUser): ?>
                    <p class="hero-description">Học tiếp bài hôm nay hoặc khám phá một chủ đề từ vựng ngẫu nhiên phù hợp với trình độ của bạn.</p>
                    <div class="home-user">
                    <div class="hero-actions">
                        <a class="button" href="/tai-khoan/hom-nay">☀️ Học hôm nay</a>
                        <a class="button secondary" href="/tai-khoan/hoc-tu-moi">📚 Học từ mới theo chủ đề</a>
                    </div>
                    <div class="home-dash">
                        <div class="home-level">
                            <span class="home-level-badge"><?= h($homeLevelCode) ?></span>
                            <p class="home-level-text">
                                <small>Trình độ hiện tại</small>
                                <strong><?= h(Home::LEVELS[$homeLevelCode]) ?></strong>
                                <span><?= !empty($homePathTitle) ? 'Lộ trình: '.h($homePathTitle) : 'Chưa chọn lộ trình' ?></span>
                            </p>
                            <a class="home-level-check" href="/kiem-tra-trinh-do-tieng-anh">Kiểm tra lại</a>
                        </div>
                        <nav class="home-quick" aria-label="Chức năng học tập">
                            <a href="/tro-choi-hoc-tieng-anh"><img src="/assets/spage/1f3ae.svg" width="28" height="28" alt="">Chơi game</a>
                            <a href="/tu-vung"><img src="/assets/spage/1f524.svg" width="28" height="28" alt="">Từ vựng</a>
                            <a href="/tu-dien"><img src="/assets/spage/library/1f4d6.svg" width="28" height="28" alt="">Từ điển</a>
                            <a href="/lo-trinh-hoc-tieng-anh-tu-con-so-0"><img src="/assets/spage/library/1f5fa.svg" width="28" height="28" alt="">Lộ trình</a>
                        </nav>
                    </div>
                    </div>
                    <?php else: ?>
                    <p class="hero-description">Tra từ, khám phá ngữ pháp và luyện tiếng Anh theo từng chủ đề. Bắt đầu bằng một câu dịch hoặc chọn lộ trình phù hợp với bạn.</p>
                    <div class="hero-actions">
                        <a class="button" href="<?= h($result['trialUrl']) ?>">▷ Học thử ngay</a>
                        <small>Học bài mẫu không cần tài khoản. Xem <a href="/dieu-khoan">Điều khoản sử dụng</a> và <a href="/bao-mat">Chính sách bảo mật</a>.</small>
                        <a class="button secondary" href="/login">Đăng nhập</a>
                    </div>
                    <p class="action-note">Đăng nhập để tiếp tục học và lưu tiến độ.</p>
                    <?php
                    // Featured shortcuts in the hero: each one opens a learning page directly.
                    $heroFeatures = [
                        ['270d', $data['highlights'][0] ?? 'Luyện dịch câu mẫu', 'Dịch thử ngay, có chấm điểm', $result['trialUrl']],
                        ['1f3a7', $data['highlights'][1] ?? 'Từ điển Anh–Việt', 'Tra nghĩa, nghe phát âm', '/tu-dien'],
                        ['1f524', $data['highlights'][2] ?? 'Từ vựng theo chủ đề', 'Học theo hình và ví dụ', '/tu-vung'],
                        ['1f3c5', $data['highlights'][4] ?? 'Ngữ pháp A1–C1', 'Giải thích dễ hiểu', '/ngu-phap-tieng-anh'],
                        ['2705', $data['highlights'][3] ?? 'Bài tập có đáp án', 'Làm bài, xem lời giải', '/bai-tap-tieng-anh'],
                        ['1f3ae', 'Ôn tập vui', 'Xếp chữ, đoán từ, cứu vẹt…', '/tro-choi-hoc-tieng-anh'],
                    ];
                    ?>
                    <ul class="hero-features" aria-label="Học ngay">
                        <?php foreach ($heroFeatures as [$icon, $label, $sub, $href]): ?>
                            <li><a href="<?= h($href) ?>"><img src="/assets/spage/<?= h($icon) ?>.svg" width="28" height="28" alt=""><span><strong><?= h($label) ?></strong><small><?= h($sub) ?></small></span></a></li>
                        <?php endforeach; ?>
                    </ul>
                    <?php endif; ?>
                </div>
                <div class="hero-illustration">
                    <img class="home-mascot" src="/assets/images/logo.png" alt="Linh vật Một Chút English" width="196" height="196">
                    <article class="demo" aria-label="Ví dụ dịch câu">
                    <span class="demo-streak">🔥 7 ngày liền</span><span class="demo-xp">⚡ +10 XP</span>
                    <div class="demo-progress"><progress value="6" max="10" aria-label="Tiến độ câu mẫu"></progress> <b>6/10</b></div>
                    <p class="eyebrow">Dịch sang tiếng Anh</p>
                    <div class="demo-question"><button type="button" data-speak aria-label="Nghe câu mẫu tiếng Anh">🔊</button><strong>Cuối tuần này tôi sẽ đi thăm ông bà.</strong></div>
                    <p class="demo-answer" lang="en">I will visit my grandparents this weekend.</p>
                    <div class="demo-feedback"><strong>✓ Chính xác!</strong><br>Cách khác: <span lang="en">I'm going to visit my grandparents this weekend.</span></div>
                    <div class="demo-tags"><span>grandparents · ông bà</span><span>will + V</span></div>
                    </article>
                </div>
            </div>
        </section>
        <div class="page-width">
            <dl class="stats">
                <?php foreach ($data['stats'] as $stat): ?>
                    <div><dt><?= h($stat['label']) ?></dt><dd><?= h($stat['value']) ?></dd></div>
                <?php endforeach; ?>
            </dl>
            <?php foreach ($data['sections'] as $section): ?>
                <section class="content-section" id="<?= h($section['id']) ?>" aria-labelledby="<?= h($section['id']) ?>-heading">
                    <div class="section-heading">
                        <h2 id="<?= h($section['id']) ?>-heading"><?= h($section['title']) ?></h2>
                        <?php if ($section['intro'] !== ''): ?><p><?= h($section['intro']) ?></p><?php endif; ?>
                    </div>
                    <?php if ($section['id'] === 'faq'): ?>
                        <div class="questions">
                            <?php foreach ($section['cards'] as $card): ?>
                                <details><summary><?= h($card['title']) ?></summary>
                                    <?php foreach (explode("\n\n", $card['text']) as $paragraph): ?>
                                        <p><?= h($paragraph) ?></p>
                                    <?php endforeach; ?>
                                </details>
                            <?php endforeach; ?>
                        </div>
                    <?php elseif ($section['cards']): ?>
                        <ul class="cards">
                            <?php foreach ($section['cards'] as $index => $card): ?>
                                <li>
                                    <?php if (!empty($card['icon'])): ?>
                                        <img src="/assets/spage/<?= h($card['icon']) ?>" loading="lazy" alt="" width="34" height="34">
                                    <?php elseif ($section['id'] === 'levels'): ?>
                                        <span class="card-badge"><?= ['A1','A2','B1','B2','C1'][$index] ?></span>
                                    <?php elseif ($section['id'] === 'how'): ?>
                                        <span class="card-badge"><?= $index + 1 ?></span>
                                    <?php endif; ?>
                                    <h3><?= h($card['title']) ?></h3>
                                    <?php if ($card['text'] !== ''): ?><p><?= h($card['text']) ?></p><?php endif; ?>
                                </li>
                            <?php endforeach; ?>
                        </ul>
                    <?php endif; ?>
                    <?php if ($section['links']): ?>
                        <nav class="section-links" aria-label="<?= h($section['title']) ?>">
                            <?php foreach ($section['links'] as $item): ?>
                                <a class="text-link" href="<?= h($sourceLink($item['path'])) ?>"><?= h($item['label']) ?> →</a>
                            <?php endforeach; ?>
                        </nav>
                    <?php endif; ?>
                </section>
            <?php endforeach; ?>
            <section class="end-cta">
                <h2>Mỗi ngày vài câu, tiếng Anh tiến bộ thấy rõ</h2>
                <?php if ($homeUser): ?>
                <a class="button secondary" href="/tai-khoan/hom-nay">Vào học hôm nay →</a>
                <?php else: ?>
                <a class="button secondary" href="<?= h($result['trialUrl']) ?>">Học thử ngay →</a>
                <?php endif; ?>
            </section>
        </div>
    </main>
<?php require __DIR__.'/footer.php'; ?>
