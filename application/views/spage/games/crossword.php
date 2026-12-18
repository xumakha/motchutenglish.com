<?php
declare(strict_types=1);
$crosswordWords = Home::gameWords(400, 3, 9);
?>
<section class="library-interaction crossword" id="choi-o-chu" aria-labelledby="crossword-heading"
    data-crossword data-words="<?= h(json_encode($crosswordWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="crossword-heading">Chơi Ô chữ mini</h2>

    <div data-screen="intro">
        <div class="cw-intro-art" aria-hidden="true">
            <span class="cw-mini">C</span><span class="cw-mini">A</span><span class="cw-mini on">T</span>
            <span class="cw-mini blank"></span><span class="cw-mini blank"></span><span class="cw-mini on">E</span>
            <span class="cw-mini blank"></span><span class="cw-mini blank"></span><span class="cw-mini on">A</span>
        </div>
        <ul class="cw-rules">
            <li><b>7 từ tiếng Anh</b> đan vào nhau. Gợi ý là nghĩa tiếng Việt, chia thành <b>Hàng ngang</b> và <b>Hàng dọc</b>.</li>
            <li>Chạm một ô hoặc một gợi ý để chọn từ, rồi gõ chữ. Chạm lại ô đang chọn để đổi chiều ngang/dọc.</li>
            <li>Mỗi từ đúng được <b>100 điểm</b>, ô chuyển xanh. Mỗi chữ gợi ý trừ 30 điểm của từ đó. Giải nhanh được thưởng thêm.</li>
            <li>Trên máy tính: phím mũi tên để di chuyển, Tab để sang từ tiếp theo.</li>
        </ul>
        <p class="cw-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu chơi</button>
    </div>

    <div data-screen="play" hidden>
        <div class="cw-bar">
            <span class="cw-chip">✅ <b data-progress>0/7</b></span>
            <span class="cw-chip">⏱ <b data-time>0:00</b></span>
            <span class="cw-chip">⭐ <b data-score>0</b></span>
        </div>
        <div class="cw-layout">
            <div class="cw-main">
                <div class="cw-current" data-current>
                    <button class="cw-nav" type="button" data-prev aria-label="Từ trước">‹</button>
                    <p aria-hidden="true"><span class="cw-current-tag" data-current-tag></span>
                        <span class="cw-current-text" lang="vi" data-current-text></span></p>
                    <button class="cw-nav" type="button" data-next aria-label="Từ tiếp theo">›</button>
                </div>
                <div class="cw-board-wrap" data-board-wrap>
                    <div class="cw-board" data-board role="grid" aria-label="Ô chữ"></div>
                    <input class="cw-input" data-input type="text" lang="en" inputmode="text" autocomplete="off"
                        autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next"
                        aria-label="Gõ chữ cái vào ô đang chọn">
                </div>
                <p class="cw-message" data-message aria-live="polite"></p>
                <div class="cw-actions">
                    <button class="button secondary" type="button" data-check>✔ Kiểm tra</button>
                    <button class="button secondary" type="button" data-hint>💡 Gợi ý 1 chữ <small>−30</small></button>
                    <button class="button secondary" type="button" data-reveal>👀 Xem đáp án</button>
                    <button class="button secondary" type="button" data-new>↻ Ô mới</button>
                </div>
            </div>
            <div class="cw-clues">
                <section aria-labelledby="cw-across-title">
                    <h3 id="cw-across-title">➡ Hàng ngang</h3>
                    <ol data-clues="across"></ol>
                </section>
                <section aria-labelledby="cw-down-title">
                    <h3 id="cw-down-title">⬇ Hàng dọc</h3>
                    <ol data-clues="down"></ol>
                </section>
            </div>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="cw-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="cw-headline" data-over-headline></p>
        <p data-over-detail></p>
        <dl class="cw-stats">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Thời gian</dt><dd data-over-time></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="cw-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="cw-over-board" data-over-board></div>
        <h3 class="cw-list-title">Các từ trong ô chữ</h3>
        <ul class="cw-list" data-over-list></ul>
        <button class="button" type="button" data-again>↻ Chơi ô mới</button>
    </div>
</section>
