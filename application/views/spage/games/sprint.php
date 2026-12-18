<?php
declare(strict_types=1);
$sprintWords = Home::gameWords(140, 3, 10);
?>
<section class="library-interaction sprint-game" id="choi-dua-60-giay" aria-labelledby="sprint-heading"
    data-sprint data-words="<?= h(json_encode($sprintWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="sprint-heading">Đua 60 giây</h2>

    <div data-screen="intro">
        <ul class="sprint-rules">
            <li>Đồng hồ chạy <b>60 giây</b>. Mỗi câu hiện một từ tiếng Anh, chọn nghĩa tiếng Việt đúng trong 4 đáp án.</li>
            <li>Bấm đáp án hoặc gõ phím <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd>.</li>
            <li>Mỗi câu đúng được <b>10 điểm × hệ số</b>. Đúng liên tiếp 3 câu lên <b>x2</b>, 6 câu lên <b>x3</b>, 10 câu lên <b>x4</b>.</li>
            <li>Sai thì hệ số về x1 và bạn mất một nhịp để xem đáp án đúng.</li>
        </ul>
        <p class="sprint-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu đua</button>
    </div>

    <div data-screen="play" hidden>
        <div class="sprint-hud">
            <div class="sprint-timer" role="timer" aria-label="Thời gian còn lại">
                <span class="sprint-timer-fill" data-timer-fill></span>
                <span class="sprint-timer-text"><span aria-hidden="true">⏱</span> <b data-time>60</b> giây</span>
            </div>
            <p class="sprint-stats" role="status">
                <span class="sprint-score">⚡ <b data-score>0</b></span>
                <span class="sprint-multi" data-multi>x1</span>
                <span class="sprint-streak">🔥 <span data-streak>0</span></span>
            </p>
        </div>
        <div class="sprint-card" data-card>
            <p class="sprint-label">Từ này nghĩa là gì?</p>
            <p class="sprint-word" lang="en" data-word></p>
            <span class="sprint-float" data-float aria-hidden="true"></span>
        </div>
        <ol class="sprint-options" data-options aria-label="Các lựa chọn"></ol>
        <p class="sprint-tip">Mẹo: gõ phím 1–4 để trả lời nhanh hơn.</p>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="sprint-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="sprint-headline" data-over-headline></p>
        <dl class="sprint-result">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Đúng / tổng</dt><dd data-over-correct></dd></div>
            <div><dt>Chuỗi dài nhất</dt><dd data-over-streak></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="sprint-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="sprint-missed" data-missed-box hidden>
            <p class="sprint-missed-title">Từ nên ôn lại</p>
            <ul data-missed></ul>
        </div>
        <button class="button" type="button" data-start>↻ Đua ván mới</button>
    </div>
</section>
