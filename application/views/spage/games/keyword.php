<?php
declare(strict_types=1);
$keywordWords = Home::gameWords(500, 3, 9);
?>
<section class="library-interaction keyword-game" id="choi-giai-ma" aria-labelledby="keyword-heading"
    data-keyword data-words="<?= h(json_encode($keywordWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="keyword-heading">Chơi Giải mã ô chữ</h2>

    <div data-screen="intro">
        <div class="kw-intro-art" aria-hidden="true">
            <span></span><span>C</span><span class="key on">A</span><span>T</span>
            <span>B</span><span>O</span><span class="key on">X</span><span></span>
            <span></span><span></span><span class="key">?</span><span></span>
        </div>
        <ul class="kw-rules">
            <li>Mỗi hàng ngang là một từ tiếng Anh, gợi ý bằng nghĩa tiếng Việt. Giải đúng một hàng được <b>50 điểm</b>.</li>
            <li>Các chữ nằm trong <b>cột tím</b> ghép lại thành <b>từ khóa</b>. Giải được 2 hàng thì hiện nghĩa của từ khóa.</li>
            <li>Đoán từ khóa bất cứ lúc nào: đoán đúng sớm được thưởng lớn (thêm 60 điểm cho mỗi hàng chưa giải), đoán sai trừ 20 điểm.</li>
            <li>Gợi ý 1 chữ trong hàng đang chọn: trừ 15 điểm.</li>
        </ul>
        <p class="kw-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <div class="kw-bar">
            <span class="kw-chip">📜 <b data-progress>0/0</b></span>
            <span class="kw-chip">⏱ <b data-time>0:00</b></span>
            <span class="kw-chip">⭐ <b data-score>0</b></span>
        </div>
        <div class="kw-current" data-current>
            <button class="kw-nav" type="button" data-prev aria-label="Hàng trên">‹</button>
            <p aria-hidden="true"><span class="kw-current-tag" data-current-tag></span>
                <span class="kw-current-text" lang="vi" data-current-text></span></p>
            <button class="kw-nav" type="button" data-next aria-label="Hàng dưới">›</button>
        </div>
        <div class="kw-board-wrap" data-board-wrap>
            <div class="kw-board" data-board role="grid" aria-label="Ô chữ giải mã"></div>
            <input class="kw-input" data-input type="text" lang="en" inputmode="text" autocomplete="off"
                autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"
                aria-label="Gõ chữ cái vào hàng đang chọn">
        </div>
        <p class="kw-message" data-message aria-live="polite"></p>
        <div class="kw-actions">
            <button class="button secondary" type="button" data-hint>💡 Gợi ý 1 chữ <small>−15</small></button>
            <button class="button secondary" type="button" data-reveal>👀 Xem đáp án</button>
            <button class="button secondary" type="button" data-new>↻ Ô mới</button>
        </div>

        <div class="kw-key">
            <p class="kw-key-title">🔑 Từ khóa <span data-key-length></span></p>
            <p class="kw-key-clue" lang="vi" data-key-clue></p>
            <button class="button secondary kw-key-buy" type="button" data-key-buy>Xem nghĩa ngay <small>−30</small></button>
            <form class="kw-guess" data-guess>
                <label for="kw-guess-input" class="sr-only">Đoán từ khóa</label>
                <input id="kw-guess-input" data-guess-input type="text" lang="en" autocomplete="off" autocorrect="off"
                    autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Gõ từ khóa…">
                <button class="button" type="submit">Đoán từ khóa</button>
            </form>
        </div>

        <div class="kw-clues">
            <h3>Gợi ý từng hàng</h3>
            <ol data-clues></ol>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="kw-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="kw-headline" data-over-headline></p>
        <p data-over-detail></p>
        <div class="kw-reveal">
            <span class="kw-reveal-word" lang="en" data-over-keyword></span>
            <button class="button secondary" type="button" data-over-speak hidden aria-label="Nghe từ khóa">🔊</button>
            <span class="kw-reveal-meaning" lang="vi" data-over-meaning></span>
        </div>
        <dl class="kw-stats">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Thời gian</dt><dd data-over-time></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="kw-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <h3 class="kw-list-title">Các từ hàng ngang</h3>
        <ul class="kw-list" data-over-list></ul>
        <button class="button" type="button" data-again>↻ Chơi ô mới</button>
    </div>
</section>
