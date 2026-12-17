<?php
declare(strict_types=1);
$scrambleWords = Home::gameWords(60);
?>
<section class="library-interaction scramble" id="choi-xep-chu" aria-labelledby="scramble-heading"
    data-scramble data-words="<?= h(json_encode($scrambleWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="scramble-heading">Chơi Xếp chữ</h2>

    <div data-screen="intro">
        <ul class="scramble-rules">
            <li>10 từ, mỗi từ cho sẵn nghĩa tiếng Việt và các chữ cái đã bị xáo trộn.</li>
            <li>Bấm các chữ cái theo đúng thứ tự, hoặc gõ bằng bàn phím. Bấm vào chữ đã xếp (hoặc phím Backspace) để lấy lại.</li>
            <li>Đúng được 10 điểm. Dùng gợi ý (điền đúng một chữ đang sai hoặc còn trống) thì còn 6 điểm.</li>
            <li>Bí quá thì bỏ qua để xem đáp án, không được điểm.</li>
        </ul>
        <p class="scramble-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <p class="scramble-bar" role="status">
            <span data-round></span>
            <span>⚡ <b data-score>0</b></span>
            <span>⏱ <span data-clock>0:00</span></span>
        </p>
        <div class="scramble-clue">
            <p class="scramble-label">Nghĩa của từ</p>
            <p class="scramble-meaning" lang="vi" data-meaning></p>
            <p class="scramble-count" data-count></p>
        </div>
        <div class="scramble-answer" data-answer aria-label="Từ đang xếp"></div>
        <div class="scramble-tiles" data-tiles aria-label="Các chữ cái"></div>
        <div class="scramble-actions" data-actions>
            <button class="button secondary" type="button" data-hint>💡 Gợi ý 1 chữ</button>
            <button class="button secondary" type="button" data-skip>Bỏ qua</button>
        </div>
        <div class="scramble-result" data-result hidden>
            <p class="scramble-result-title" data-result-title></p>
            <p class="scramble-result-word">
                <span lang="en" data-result-word></span>
                <button class="button secondary" type="button" data-speak hidden aria-label="Nghe phát âm">🔊</button>
            </p>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="scramble-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="scramble-headline" data-over-headline></p>
        <p data-over-detail></p>
        <dl class="scramble-stats">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Thời gian</dt><dd data-over-time></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="scramble-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <p class="small" data-missed hidden></p>
        <button class="button" type="button" data-start>↻ Chơi ván mới</button>
    </div>
</section>
