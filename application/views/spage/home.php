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
// Trình độ hiện tại: cấp của lộ trình đang học, nếu chưa chọn lộ trình thì lấy mức tự đánh giá trong hồ sơ.
$homeLevel = null;
if ($homeUser && function_exists('mce_one')) {
    try {
        $homeLevel = mce_one('SELECT p.self_level, pa.title AS path_title, pa.level AS path_level FROM mce_profiles p LEFT JOIN mce_paths pa ON pa.id = p.path_id WHERE p.user_id = ?', [(int) $homeUser['id']]);
    } catch (Throwable) {
        $homeLevel = null;
    }
}
$homeLevelNames = ['Pre-A1' => 'Mới bắt đầu', 'A1' => 'Sơ cấp', 'A2' => 'Sơ trung cấp', 'B1' => 'Trung cấp', 'B2' => 'Trung cao cấp', 'C1' => 'Cao cấp'];
// Ưu tiên cấp độ từ bài kiểm tra trình độ (self_level A1–C1), sau đó cấp của lộ trình đang học.
$homeSelf = (string) ($homeLevel['self_level'] ?? 'beginner');
$homeLevelCode = isset($homeLevelNames[$homeSelf]) ? $homeSelf : ($homeLevel['path_level'] ?? null);
if (!$homeLevelCode || !isset($homeLevelNames[$homeLevelCode])) {
    $homeLevelCode = 'Pre-A1';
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
                    <p class="hero-description">Bài hôm nay đã sẵn sàng. Học vài phút, ôn lại những từ sắp quên, tiến độ được lưu tự động vào tài khoản của bạn.</p>
                    <div class="home-user">
                    <div class="hero-actions">
                        <a class="button" href="/tai-khoan/hom-nay">☀️ Học hôm nay</a>
                        <a class="button secondary" href="/tai-khoan/on-tap">🔁 Ôn tập từ đã học</a>
                    </div>
                    <div class="home-dash">
                        <div class="home-level">
                            <span class="home-level-badge"><?= h($homeLevelCode) ?></span>
                            <p class="home-level-text">
                                <small>Trình độ hiện tại</small>
                                <strong><?= h($homeLevelNames[$homeLevelCode] ?? $homeLevelCode) ?></strong>
                                <span><?= !empty($homeLevel['path_title']) ? 'Lộ trình: '.h($homeLevel['path_title']) : 'Chưa chọn lộ trình' ?></span>
                            </p>
                            <a class="home-level-check" href="/kiem-tra-trinh-do-tieng-anh">Kiểm tra lại</a>
                        </div>
                        <nav class="home-quick" aria-label="Lối tắt tài khoản">
                            <a href="/tai-khoan/bai-hoc"><span aria-hidden="true">📝</span>Bài học</a>
                            <a href="/tai-khoan/tien-do"><span aria-hidden="true">📈</span>Tiến độ</a>
                            <a href="/tai-khoan/so-tu-vung"><span aria-hidden="true">📒</span>Sổ từ vựng</a>
                            <a href="/tai-khoan/muc-tieu"><span aria-hidden="true">🎯</span>Mục tiêu</a>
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
                    <?php endif; ?>
                    <?php
                    // Featured shortcuts in the hero: each one opens a learning page directly.
                    $heroFeatures = [
                        $homeUser
                            ? ['library/1f4dd', 'Bài học của tôi', 'Bài có chấm điểm, học tiếp', '/tai-khoan/bai-hoc']
                            : ['270d', $data['highlights'][0] ?? 'Luyện dịch câu mẫu', 'Dịch thử ngay, có chấm điểm', $result['trialUrl']],
                        ['1f3a7', $data['highlights'][1] ?? 'Từ điển Anh–Việt', 'Tra nghĩa, nghe phát âm', '/tu-dien'],
                        ['1f524', $data['highlights'][2] ?? 'Từ vựng theo chủ đề', 'Học theo hình và ví dụ', '/tu-vung'],
                        ['1f3c5', $data['highlights'][4] ?? 'Ngữ pháp A1–C1', 'Giải thích dễ hiểu', '/ngu-phap-tieng-anh'],
                        ['2705', $data['highlights'][3] ?? 'Bài tập có đáp án', 'Làm bài, xem lời giải', '/bai-tap-tieng-anh'],
                        ['1f3ae', 'Ôn tập vui', 'Xếp chữ, đoán từ, cứu vẹt…', '/tro-choi-hoc-tieng-anh'],
                    ];
                    ?>
                    <?php if (!$homeUser): ?>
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
