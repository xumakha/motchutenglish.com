<?php
declare(strict_types=1);
?>
<section class="library-interaction abc-game" id="choi-abc" aria-labelledby="abc-heading" data-abc hidden>
    <h2 id="abc-heading">Chơi Bảng chữ cái ABC</h2>

    <div data-screen="intro">
        <p>Chạm vào chữ cái để nghe đọc. Thuộc rồi thì chơi tìm chữ cái nhé!</p>
        <div class="abc-modes">
            <button class="abc-mode learn" type="button" data-open="learn">
                <span class="abc-mode-icon" aria-hidden="true">📖</span>
                <span class="abc-mode-title">Học chữ cái</span>
                <span class="abc-mode-note">Nghe đọc từng chữ A → Z</span>
            </button>
            <button class="abc-mode find" type="button" data-open="find">
                <span class="abc-mode-icon" aria-hidden="true">🎯</span>
                <span class="abc-mode-title">Tìm chữ cái</span>
                <span class="abc-mode-note">Nghe rồi chạm đúng chữ</span>
            </button>
        </div>
        <p class="abc-strip" aria-hidden="true" data-strip></p>
        <p class="abc-best" data-best hidden></p>
    </div>

    <div class="abc-tabs" data-tabs hidden>
        <button type="button" data-open="learn" aria-pressed="false">📖 Học chữ</button>
        <button type="button" data-open="find" aria-pressed="false">🎯 Tìm chữ</button>
    </div>

    <div data-screen="learn" hidden>
        <button class="abc-card" type="button" data-card>
            <span class="abc-big" aria-hidden="true"><span data-upper></span><span data-lower></span></span>
            <span class="abc-example">
                <span class="abc-emoji" aria-hidden="true" data-emoji></span>
                <span>
                    <span class="abc-phrase" lang="en" data-phrase></span>
                    <span class="abc-meaning" data-meaning></span>
                </span>
            </span>
            <span class="abc-tap">🔊 Chạm để nghe</span>
        </button>
        <div class="abc-controls">
            <button class="button secondary" type="button" data-prev aria-label="Chữ trước">‹</button>
            <button class="button" type="button" data-auto aria-pressed="false">▶ Tự đọc A → Z</button>
            <button class="button secondary" type="button" data-next aria-label="Chữ sau">›</button>
        </div>
        <div class="abc-letters" data-letters aria-label="Chọn chữ cái"></div>
        <p class="abc-hint small">Mẹo: gõ một chữ cái trên bàn phím để chuyển tới chữ đó, phím ← → để đổi chữ.</p>
    </div>

    <div data-screen="find" hidden>
        <progress class="abc-progress" max="10" value="0" data-progress aria-label="Tiến độ"></progress>
        <p class="abc-status" data-status><span class="abc-score">⭐ <b data-score>0</b></span> <span data-message></span></p>
        <p class="abc-target" data-target hidden></p>
        <div class="abc-options" data-options aria-label="Các chữ cái để chọn"></div>
        <button class="button abc-replay" type="button" data-replay>🔊 Nghe lại</button>
    </div>

    <div data-screen="over" hidden>
        <p class="abc-over-emoji" aria-hidden="true" data-over-emoji></p>
        <p class="abc-over-headline" data-over-headline></p>
        <dl class="abc-stats">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Đúng ngay lần đầu</dt><dd data-over-first></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="abc-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="abc-controls">
            <button class="button" type="button" data-again>↻ Chơi lại</button>
            <button class="button secondary" type="button" data-open="learn">Quay lại bảng chữ cái</button>
        </div>
    </div>

    <p class="sr-only" aria-live="polite" data-live></p>
</section>
