<?php
declare(strict_types=1);
$parrotWords = Home::gameWords(60);
?>
<section class="library-interaction parrot-game" id="choi-cuu-chu-vet" aria-labelledby="parrot-heading"
    data-parrot data-words="<?= h(json_encode($parrotWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="parrot-heading">Chơi Cứu chú vẹt</h2>

    <div data-screen="intro">
        <ul class="parrot-rules">
            <li>Chú vẹt bay trên biển nhờ 6 quả bóng. Bạn cứu chú bằng cách đoán ra từ tiếng Anh, từng chữ cái một.</li>
            <li>Chữ có trong từ sẽ hiện ra ở mọi vị trí của nó. Chữ không có làm nổ một quả bóng và chú vẹt tụt xuống.</li>
            <li>Tìm ra cả từ trước khi hết bóng là cứu được chú. Còn càng nhiều bóng, điểm càng cao; không sai chữ nào được thưởng thêm 20 điểm.</li>
            <li>Mỗi lượt chơi có 5 từ, nghĩa tiếng Việt luôn hiện sẵn. Bấm chữ trên màn hình hoặc gõ bằng bàn phím.</li>
        </ul>
        <p class="parrot-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <p class="parrot-bar" role="status">
            <span data-round></span>
            <span data-lives-text></span>
            <span>⭐ <b data-score>0</b></span>
        </p>
        <div class="parrot-sky" aria-hidden="true">
            <div class="parrot-flyer" data-flyer>
                <div class="parrot-balloons" data-balloons></div>
                <svg class="parrot-strings" viewBox="0 0 60 26" width="60" height="26"><path d="M8 0 30 26M30 0v26M52 0 30 26" stroke="#6b7a90" stroke-width="1.5" fill="none"/></svg>
                <div class="parrot-bird" data-bird>🦜</div>
            </div>
            <div class="parrot-sea"></div>
        </div>
        <div class="parrot-clue">
            <p class="parrot-label">Nghĩa của từ</p>
            <p class="parrot-meaning" lang="vi" data-meaning></p>
        </div>
        <p class="parrot-word" data-word></p>
        <div class="parrot-keyboard" data-keyboard aria-label="Bàn phím chữ cái"></div>
        <div class="parrot-result" data-result hidden>
            <p class="parrot-result-title" data-result-title></p>
            <p class="parrot-result-word">
                <span lang="en" data-result-word></span>
                <button class="button secondary" type="button" data-speak hidden aria-label="Nghe phát âm">🔊</button>
            </p>
            <button class="button" type="button" data-next></button>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="parrot-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="parrot-headline" data-over-headline></p>
        <p data-over-detail></p>
        <dl class="parrot-stats">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Cứu được</dt><dd data-over-saved></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="parrot-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="parrot-summary">
            <h3>Các từ trong lượt này</h3>
            <ul data-summary></ul>
        </div>
        <button class="button" type="button" data-start>↻ Chơi lượt mới</button>
    </div>
</section>
