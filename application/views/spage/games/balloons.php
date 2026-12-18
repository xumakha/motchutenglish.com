<?php
declare(strict_types=1);
// Từ ngắn (3–8 chữ cái) để vừa trong quả bóng; nghĩa tiếng Việt hiện ở thẻ gợi ý phía trên.
$balloonWords = Home::gameWords(160, 3, 8);
?>
<section class="library-interaction balloons" id="choi-bong-bay" aria-labelledby="balloons-heading"
    data-balloons data-words="<?= h(json_encode($balloonWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="balloons-heading">🎈 Chơi Bóng bay từ vựng</h2>

    <div data-screen="intro">
        <div class="balloons-intro-art" aria-hidden="true">
            <span class="balloons-mini" style="--b:#2864dc"></span>
            <span class="balloons-mini" style="--b:#f5823b"></span>
            <span class="balloons-mini" style="--b:#f9d64b"></span>
            <span class="balloons-mini" style="--b:#2ec993"></span>
        </div>
        <ul class="balloons-rules">
            <li>🎯 Phía trên hiện <b>nghĩa tiếng Việt</b>, các quả bóng mang từ tiếng Anh bay lên.</li>
            <li>👆 Chạm đúng quả bóng mang từ đó trước khi nó bay mất. Chạm càng nhanh càng nhiều điểm.</li>
            <li>❤️ Có 3 mạng: chạm nhầm bóng hoặc để bóng đúng bay mất thì mất 1 mạng.</li>
            <li>🚀 Bóng bay nhanh dần. Chơi đến khi hết mạng!</li>
        </ul>
        <p class="balloons-best" data-best hidden></p>
        <button class="balloons-btn" type="button" data-start>▶ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <div class="balloons-hud">
            <p class="balloons-stats" role="status">
                <span class="balloons-hearts" data-hearts aria-label="Còn 3 mạng"></span>
                <span class="balloons-chip">🎈 <b data-popped>0</b></span>
                <span class="balloons-chip balloons-score">⭐ <b data-score>0</b></span>
            </p>
            <button class="balloons-tool" type="button" data-pause aria-label="Tạm dừng" title="Tạm dừng">⏸</button>
        </div>
        <div class="balloons-clue">
            <p class="balloons-label">Tìm quả bóng có nghĩa là</p>
            <p class="balloons-meaning" lang="vi" data-meaning></p>
        </div>
        <div class="balloons-stage" data-stage>
            <span class="balloons-cloud c1" aria-hidden="true"></span>
            <span class="balloons-cloud c2" aria-hidden="true"></span>
            <span class="balloons-cloud c3" aria-hidden="true"></span>
            <div class="balloons-field" data-field></div>
            <span class="balloons-grass" aria-hidden="true"></span>
            <p class="balloons-toast" data-toast hidden></p>
            <div class="balloons-overlay" data-paused hidden>
                <p class="balloons-overlay-title">⏸ Tạm dừng</p>
                <button class="balloons-btn" type="button" data-resume>▶ Chơi tiếp</button>
                <button class="balloons-ghost" type="button" data-quit>Kết thúc lượt</button>
            </div>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="balloons-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="balloons-headline" data-over-headline></p>
        <p class="balloons-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <dl class="balloons-result">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Bóng đã nổ</dt><dd data-over-popped></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <div class="balloons-missed" data-missed-wrap hidden>
            <p class="balloons-missed-title">Từ cần ôn lại</p>
            <ul data-missed></ul>
        </div>
        <button class="balloons-btn" type="button" data-start>↻ Chơi ván mới</button>
    </div>
</section>
