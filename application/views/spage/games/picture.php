<?php
declare(strict_types=1);
?>
<section class="library-interaction picture-game" id="choi-nghe-va-cham-hinh" aria-labelledby="picture-heading"
    data-picture data-base="/assets/spage/library/" hidden>
    <h2 id="picture-heading">Chơi Nghe và chạm hình</h2>

    <div data-screen="intro">
        <div class="picture-hero" aria-hidden="true">
            <img src="/assets/spage/library/1f431.svg" alt="">
            <span class="picture-hero-ear">🔊</span>
            <img src="/assets/spage/library/1f34e.svg" alt="">
            <img src="/assets/spage/library/1f697.svg" alt="">
        </div>
        <ul class="picture-rules">
            <li>Máy đọc một từ tiếng Anh. Bé chạm vào <b>hình đúng</b> với từ vừa nghe.</li>
            <li>Bấm nút <b>loa to</b> để nghe lại bao nhiêu lần cũng được.</li>
            <li>Chạm sai cũng không sao: hình đó lắc nhẹ, bé nghe lại và chọn hình khác.</li>
            <li>Một ván <b>10 hình</b>. Đúng ngay lần đầu được nhiều điểm nhất, cuối ván nhận sao.</li>
        </ul>
        <p class="picture-best" data-best hidden></p>
        <button class="button picture-go" type="button" data-start>▶ Chơi nào!</button>
    </div>

    <div data-screen="play" hidden>
        <div class="picture-progress" data-progress role="img"></div>
        <div class="picture-stage" data-stage>
            <button class="picture-replay" type="button" data-replay aria-label="Nghe lại từ tiếng Anh">
                <span aria-hidden="true">🔊</span>
            </button>
            <p class="picture-reveal" data-reveal aria-hidden="true" hidden></p>
        </div>
        <p class="picture-no-voice" data-no-voice hidden>Trình duyệt này không đọc được tiếng Anh. Hãy thử Chrome, Edge hoặc Safari nhé.</p>
        <div class="picture-grid" data-grid aria-label="Các hình để chọn"></div>
        <p class="picture-tip">Bố mẹ có thể bấm phím <kbd>1</kbd>–<kbd>4</kbd> để chọn, phím cách để nghe lại.</p>
    </div>

    <div data-screen="over" hidden>
        <p class="picture-stars" data-over-stars role="img"></p>
        <p class="picture-headline" data-over-headline></p>
        <dl class="picture-result">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Đúng ngay lần đầu</dt><dd data-over-first></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="picture-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="picture-missed" data-missed-box hidden>
            <p class="picture-missed-title">Cùng nghe lại các từ này nhé</p>
            <ul data-missed></ul>
        </div>
        <button class="button picture-go" type="button" data-start>↻ Chơi lại</button>
    </div>

    <p class="sr-only" aria-live="polite" data-live></p>
</section>
