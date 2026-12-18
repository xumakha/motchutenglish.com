<?php
declare(strict_types=1);
?>
<section class="library-interaction math-game" id="choi-dua-tinh-nham" aria-labelledby="math-heading"
    data-math data-base="/assets/spage/library/" hidden>
    <h2 id="math-heading">Chơi Đua tính nhẩm</h2>

    <div data-screen="intro">
        <p class="math-pick-title">Chọn cấp độ</p>
        <div class="math-modes" role="group" aria-label="Cấp độ">
            <button class="math-mode" type="button" data-mode="kid" aria-pressed="false">
                <span class="math-mode-icon" aria-hidden="true">🧸</span>
                <span class="math-mode-title">Bé</span>
                <span class="math-mode-note">Đếm hình, nghe số 1–10</span>
                <span class="math-mode-best" data-mode-best></span>
            </button>
            <button class="math-mode" type="button" data-mode="basic" aria-pressed="true">
                <span class="math-mode-icon" aria-hidden="true">➕</span>
                <span class="math-mode-title">Cơ bản</span>
                <span class="math-mode-note">Cộng, trừ trong phạm vi 20</span>
                <span class="math-mode-best" data-mode-best></span>
            </button>
            <button class="math-mode" type="button" data-mode="advanced" aria-pressed="false">
                <span class="math-mode-icon" aria-hidden="true">✖️</span>
                <span class="math-mode-title">Nâng cao</span>
                <span class="math-mode-note">Nhân, chia, cộng trừ đến 100</span>
                <span class="math-mode-best" data-mode-best></span>
            </button>
        </div>
        <ul class="math-rules">
            <li>Đồng hồ chạy <b>60 giây</b>. Phép tính viết bằng chữ tiếng Anh (<i lang="en">seven plus five</i>) thì chọn kết quả bằng số; viết bằng số (<i>7 + 5</i>) thì chọn kết quả bằng chữ (<i lang="en">twelve</i>).</li>
            <li>Bấm đáp án hoặc gõ phím <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd>. Máy đọc to từng câu hỏi bằng tiếng Anh.</li>
            <li>Mỗi câu đúng <b>10 điểm × hệ số</b>: đúng liên tiếp 3 câu lên <b>x2</b>, 6 câu <b>x3</b>, 10 câu <b>x4</b>. Sai thì hệ số về x1.</li>
        </ul>
        <button class="button math-go" type="button" data-start>▷ Bắt đầu đua</button>
    </div>

    <div data-screen="play" hidden>
        <div class="math-hud">
            <div class="math-timer" role="timer" aria-label="Thời gian còn lại">
                <span class="math-timer-fill" data-timer-fill></span>
                <span class="math-timer-text"><span aria-hidden="true">⏱</span> <b data-time>60</b> giây</span>
            </div>
            <p class="math-stats">
                <span class="math-score">⚡ <b data-score>0</b></span>
                <span class="math-multi" data-multi>x1</span>
                <span class="math-streak">🔥 <span data-streak>0</span></span>
                <button class="math-voice" type="button" data-voice aria-pressed="true" title="Bật/tắt đọc câu hỏi">🔊 <span data-voice-label>Đọc</span></button>
            </p>
        </div>
        <div class="math-card" data-card>
            <p class="math-label" data-label></p>
            <div class="math-pics" data-pics hidden></div>
            <p class="math-question" data-question></p>
            <button class="math-replay" type="button" data-replay aria-label="Nghe lại câu hỏi">🔊</button>
            <span class="math-float" data-float aria-hidden="true"></span>
        </div>
        <ol class="math-options" data-options aria-label="Các lựa chọn"></ol>
        <p class="math-tip">Mẹo: gõ phím 1–4 để trả lời nhanh hơn.</p>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="math-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="math-headline" data-over-headline></p>
        <dl class="math-result">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Đúng / tổng</dt><dd data-over-correct></dd></div>
            <div><dt>Chuỗi dài nhất</dt><dd data-over-streak></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="math-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="math-missed" data-missed-box hidden>
            <p class="math-missed-title">Câu nên xem lại</p>
            <ul data-missed></ul>
        </div>
        <div class="math-again">
            <button class="button" type="button" data-start>↻ Đua ván mới</button>
            <button class="button secondary" type="button" data-change>Đổi cấp độ</button>
        </div>
    </div>
</section>
