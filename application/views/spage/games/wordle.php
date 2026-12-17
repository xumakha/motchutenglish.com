<?php
declare(strict_types=1);
$wordleWords = Home::gameWords(40, 4, 6);
?>
<section class="library-interaction wordle-game" id="choi-doan-tu" aria-labelledby="wordle-heading"
    data-wordle data-words="<?= h(json_encode($wordleWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="wordle-heading">Chơi Đoán từ bí ẩn</h2>

    <div data-screen="intro">
        <ul class="wordle-rules">
            <li>5 từ bí ẩn, mỗi từ 4 đến 6 chữ cái. Gõ một từ rồi bấm Đoán. Mỗi từ có tối đa 6 lượt.</li>
            <li>Ô xanh lá: chữ đúng vị trí. Ô vàng: từ có chữ này nhưng ở vị trí khác. Ô xám: từ không có chữ này.</li>
            <li>Đoán ra càng sớm càng nhiều điểm. Nút gợi ý mở một chữ cái, đổi lại bị trừ 10 điểm. Mỗi từ dùng được 2 lần.</li>
            <li>Bàn phím bên dưới đổi màu theo những gì bạn đã biết. Trên máy tính có thể gõ thẳng bằng bàn phím.</li>
        </ul>
        <fieldset class="wordle-modes">
            <legend>Chọn cách chơi</legend>
            <label><input type="radio" name="wordle-mode" value="guided" checked>
                <span><b>💡 Có gợi ý</b><small>Thấy nghĩa tiếng Việt ngay từ đầu</small></span></label>
            <label><input type="radio" name="wordle-mode" value="blind">
                <span><b>🕵️ Thử thách</b><small>Nghĩa chỉ hiện sau 3 lượt đoán · điểm nhân đôi</small></span></label>
        </fieldset>
        <p class="wordle-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <p class="wordle-bar" role="status"><span data-round></span> <span>⭐ <b data-score>0</b></span></p>
        <div class="wordle-clue">
            <p class="wordle-label" data-clue-label></p>
            <p class="wordle-meaning" lang="vi" data-meaning></p>
        </div>
        <div class="wordle-board" data-board role="group" aria-label="Bảng đoán từ"></div>
        <p class="wordle-message" data-message aria-live="polite"></p>
        <div data-controls>
            <div class="wordle-keyboard" data-keyboard role="group" aria-label="Bàn phím"></div>
            <p class="wordle-hint-row"><button class="button secondary" type="button" data-hint></button></p>
        </div>
        <div class="wordle-result" data-result hidden>
            <p class="wordle-result-title" data-result-title></p>
            <p class="wordle-result-word">
                <span lang="en" data-result-word></span>
                <button class="button secondary" type="button" data-speak hidden aria-label="Nghe phát âm">🔊</button>
            </p>
            <button class="button" type="button" data-next></button>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="wordle-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="wordle-headline" data-over-headline></p>
        <p data-over-detail></p>
        <dl class="wordle-stats">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Tìm ra</dt><dd data-over-found></dd></div>
            <div><dt>Số lượt TB</dt><dd data-over-avg></dd></div>
        </dl>
        <p class="wordle-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <h3 class="wordle-list-title">Các từ trong lượt này</h3>
        <ul class="wordle-list" data-over-list></ul>
        <button class="button" type="button" data-again>↻ Chơi ván mới</button>
    </div>
</section>
