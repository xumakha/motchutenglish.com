<?php
declare(strict_types=1);
$matchWords = Home::gameWords(150);
$matchLevels = [
    'easy' => ['Dễ', '🌱', 6],
    'normal' => ['Vừa', '⭐', 8],
    'hard' => ['Khó', '🔥', 10],
    'expert' => ['Siêu khó', '🧠', 12],
];
?>
<section class="library-interaction match-game" id="choi-ghep-cap" aria-labelledby="match-heading"
    data-match data-words="<?= h(json_encode($matchWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="match-heading">Chơi Ghép cặp</h2>

    <div data-screen="intro">
        <ul class="match-rules">
            <li>Các thẻ đều úp: một nửa là từ tiếng Anh (tím), một nửa là nghĩa tiếng Việt (vàng).</li>
            <li>Mỗi lượt lật 2 thẻ. Đúng một cặp từ và nghĩa thì cặp đó được giữ lại.</li>
            <li>Không khớp thì hai thẻ úp lại: hãy nhớ vị trí của chúng.</li>
            <li>Ghép hết các cặp với càng ít lượt càng tốt. Thẻ tiếng Anh được đọc to khi lật.</li>
        </ul>
        <p class="match-choose" id="match-level-label">Chọn độ khó</p>
        <div class="match-levels" role="radiogroup" aria-labelledby="match-level-label">
            <?php foreach ($matchLevels as $key => [$name, $icon, $pairs]): ?>
                <button type="button" role="radio" aria-checked="<?= $key === 'normal' ? 'true' : 'false' ?>"
                    tabindex="<?= $key === 'normal' ? '0' : '-1' ?>" data-level="<?= h($key) ?>" data-pairs="<?= $pairs ?>" data-name="<?= h($name) ?>">
                    <span class="match-level-icon" aria-hidden="true"><?= $icon ?></span>
                    <span class="match-level-name"><?= h($name) ?></span>
                    <span class="match-level-size"><?= $pairs ?> cặp · <?= $pairs * 2 ?> thẻ</span>
                </button>
            <?php endforeach; ?>
        </div>
        <p class="match-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <p class="match-bar" role="status">
            <span>🃏 <b data-found>0</b>/<span data-total>0</span></span>
            <span>🔁 <span data-moves>0</span> lượt</span>
            <span>⏱ <span data-clock>0:00</span></span>
            <span class="match-streak" data-streak hidden></span>
        </p>
        <div class="match-progress" role="progressbar" aria-label="Số cặp đã ghép" aria-valuemin="0" data-progress>
            <span data-progress-fill></span>
        </div>
        <ul class="match-board" data-board aria-label="Các thẻ"></ul>
        <p class="match-legend"><b class="en">Tím</b>: tiếng Anh · <b class="vi">Vàng</b>: nghĩa tiếng Việt</p>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="match-stars" data-over-stars aria-hidden="true"></p>
        <p class="match-headline" data-over-headline></p>
        <p data-over-detail></p>
        <dl class="match-stats">
            <div><dt>Số lượt</dt><dd data-over-moves></dd></div>
            <div><dt>Thời gian</dt><dd data-over-time></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="match-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <p class="small" data-missed hidden></p>
        <div class="match-over-actions">
            <button class="button" type="button" data-start>↻ Chơi ván mới</button>
            <button class="button secondary" type="button" data-level-up hidden></button>
            <button class="button secondary" type="button" data-change-level>Đổi độ khó</button>
        </div>
    </div>
</section>
