<?php
declare(strict_types=1);
$currentPath = '/';
$title = 'App học tiếng Anh online miễn phí cho mọi lứa tuổi | Một Chút English';
$description = '';
$highlightIcons = ['270d', '1f3a7', '1f524', '1f3ae', '1f3c5'];
require __DIR__.'/header.php';
?>
    <main>
        <section class="hero">
            <div class="hero-grid page-width">
                <div class="hero-copy">
                    <p class="pill hero-tag">✨ <?= h($data['heroIntro']) ?></p>
                    <h1>Học tiếng Anh <mark>một chút</mark> mỗi ngày</h1>
                    <p class="hero-description">Tra từ, khám phá ngữ pháp và luyện tiếng Anh theo từng chủ đề. Bắt đầu bằng một câu dịch hoặc chọn lộ trình phù hợp với bạn.</p>
                    <div class="hero-actions">
                        <a class="button" href="<?= h($result['trialUrl']) ?>">▷ Học thử ngay</a>
                        <small>Học bài mẫu không cần tài khoản. Xem <a href="/dieu-khoan">Điều khoản sử dụng</a> và <a href="/bao-mat">Chính sách bảo mật</a>.</small>
                        <a class="button secondary" href="/login">Đăng nhập</a>
                    </div>
                    <p class="action-note">Đăng nhập để tiếp tục học và lưu tiến độ.</p>
                    <ul class="highlights">
                        <?php foreach ($data['highlights'] as $i => $label): ?>
                            <li class="pill"><img src="/assets/spage/<?= h($highlightIcons[$i]) ?>.svg" width="16" height="16" alt=""> <?= h($label) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
                <div class="hero-illustration">
                    <img class="home-mascot" src="/assets/images/logo.png" alt="" width="196" height="196">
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
                <a class="button secondary" href="<?= h($result['trialUrl']) ?>">Học thử ngay →</a>
            </section>
        </div>
    </main>
<?php require __DIR__.'/footer.php'; ?>
