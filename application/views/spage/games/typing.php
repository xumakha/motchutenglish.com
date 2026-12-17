<?php
declare(strict_types=1);
// Từ ngắn (3–9 chữ cái) để gõ nhanh; nghĩa tiếng Việt hiện dưới mỗi thiên thạch.
$typingWords = Home::gameWords(160, 3, 9);
?>
<section class="library-interaction typing-game" id="choi-ban-tu" aria-labelledby="typing-heading"
    data-typing-game data-words="<?= h(json_encode($typingWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="typing-heading" class="sr-only">Chơi Bắn từ vũ trụ</h2>
    <div class="typing-stage" data-stage>
        <div class="typing-hud" data-hud hidden>
            <p class="typing-stats" role="status">
                <span class="typing-hearts" data-hearts aria-label="Mạng"></span>
                <span class="typing-chip">Cấp <b data-level>1</b></span>
                <span class="typing-chip typing-combo" data-combo-wrap>🔥 x<b data-combo>1</b></span>
                <span class="typing-chip typing-score">⭐ <b data-score>0</b></span>
            </p>
            <div class="typing-tools">
                <button type="button" class="typing-tool" data-pause aria-label="Tạm dừng" title="Tạm dừng">⏸</button>
                <button type="button" class="typing-tool" data-fullscreen aria-label="Toàn màn hình" title="Toàn màn hình">⛶</button>
                <button type="button" class="typing-tool" data-sound aria-pressed="true" aria-label="Âm thanh và đọc từ" title="Âm thanh và đọc từ">🔊</button>
            </div>
        </div>

        <canvas class="typing-canvas" data-canvas aria-hidden="true"></canvas>
        <p class="typing-typed" data-typed aria-hidden="true"></p>
        <p class="typing-hint" data-hint hidden>Gõ trực tiếp trên bàn phím · Backspace để xoá · Esc để đổi mục tiêu</p>
        <input class="typing-input" data-input type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Gõ từ tiếng Anh">

        <div class="typing-overlay" data-screen="intro">
            <p class="typing-badge">🚀 Bắn từ vũ trụ</p>
            <p class="typing-title">Gõ đúng từ để bắn hạ thiên thạch</p>
            <ul class="typing-rules">
                <li>⌨️ Chữ đầu tiên khoá mục tiêu, gõ đủ từ là bắn.</li>
                <li>❤️ Thiên thạch đâm vào tên lửa: mất 1 mạng (có 5).</li>
                <li>🔥 Gõ liền mạch không sai để nhân điểm.</li>
                <li>🔊 Bắn hạ xong, từ đó được đọc to.</li>
            </ul>
            <p class="typing-best" data-best hidden></p>
            <button class="typing-play" type="button" data-start>▶ Bắt đầu</button>
            <p class="typing-note">Chơi tốt nhất bằng bàn phím máy tính. Trên điện thoại, chạm vào màn chơi để mở bàn phím.</p>
        </div>

        <div class="typing-overlay" data-screen="paused" hidden>
            <p class="typing-title">Tạm dừng</p>
            <button class="typing-play" type="button" data-resume>▶ Chơi tiếp</button>
            <button class="typing-ghost" type="button" data-quit>Kết thúc lượt</button>
        </div>

        <div class="typing-overlay typing-over" data-screen="over" hidden>
            <p class="typing-emoji" data-over-emoji aria-hidden="true"></p>
            <p class="typing-title" data-over-headline></p>
            <p class="typing-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
            <dl class="typing-result">
                <div><dt>Điểm</dt><dd data-over-score></dd></div>
                <div><dt>Bắn hạ</dt><dd data-over-kills></dd></div>
                <div><dt>Chính xác</dt><dd data-over-accuracy></dd></div>
                <div><dt>Tốc độ</dt><dd data-over-wpm></dd></div>
            </dl>
            <div class="typing-missed" data-missed-wrap hidden>
                <p class="typing-missed-title">Từ cần ôn lại</p>
                <ul data-missed></ul>
            </div>
            <button class="typing-play" type="button" data-start>↻ Chơi lại</button>
        </div>
    </div>
    <p class="sr-only" aria-live="polite" data-live></p>
</section>
