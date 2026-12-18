<?php
declare(strict_types=1);
// Nhiều từ để chọn được phương án nhiễu giống từ đúng (cùng chữ cái đầu, độ dài gần bằng).
$listenWords = Home::gameWords(400, 3, 9);
?>
<section class="library-interaction listen-game" id="choi-nghe-nhanh" aria-labelledby="listen-heading"
    data-listen data-words="<?= h(json_encode($listenWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="listen-heading">🎧 Chơi Nghe nhanh đoán từ</h2>

    <div data-screen="intro">
        <div class="listen-intro-art" aria-hidden="true"><span>🔊</span><span class="listen-wave"><i></i><i></i><i></i><i></i><i></i></span><span>👂</span></div>
        <ul class="listen-rules">
            <li>🔊 Máy đọc một từ tiếng Anh, bạn chọn đúng từ vừa nghe trong 4 đáp án.</li>
            <li>⚡ Trả lời trong 2 giây được 100 điểm, chậm hơn thì điểm giảm dần (còn 30 điểm sau 10 giây).</li>
            <li>🔁 Bấm “Nghe lại” thoải mái, nhưng mỗi lần nghe lại bớt 10 điểm của câu đó.</li>
            <li class="listen-keys-tip">⌨️ Phím 1–4 để chọn, phím R hoặc Space để nghe lại, Enter để sang câu tiếp.</li>
        </ul>
        <p class="listen-best" data-best hidden></p>
        <p class="listen-unsupported" data-unsupported hidden>😢 Trình duyệt này chưa hỗ trợ đọc tiếng Anh thành tiếng nên chưa chơi được trò này. Bạn hãy thử mở trang bằng Chrome, Edge hoặc Safari bản mới nhé!</p>
        <button class="listen-btn" type="button" data-start>▶ Bắt đầu nghe</button>
        <p class="listen-note">Nhớ bật loa hoặc đeo tai nghe 🎧</p>
    </div>

    <div data-screen="play" hidden>
        <p class="listen-bar" role="status">
            <span class="listen-chip" data-round></span>
            <span class="listen-chip listen-score">⭐ <b data-score>0</b></span>
        </p>
        <div class="listen-progress" aria-hidden="true"><span data-progress></span></div>
        <div class="listen-speaker">
            <button class="listen-replay" type="button" data-replay>
                <span class="listen-replay-icon" aria-hidden="true">🔊</span>
                <span>Nghe lại</span>
            </button>
            <div class="listen-points" aria-hidden="true">
                <span class="listen-points-bar"><span data-points-bar></span></span>
                <span class="listen-points-value"><b data-points>100</b> điểm</span>
            </div>
        </div>
        <div class="listen-options" data-options role="group" aria-label="Chọn từ bạn nghe được"></div>
        <div class="listen-feedback" data-feedback hidden>
            <p class="listen-feedback-title" data-feedback-title></p>
            <p class="listen-feedback-word"><b lang="en" data-feedback-word></b> <span data-feedback-meaning></span></p>
            <p class="listen-feedback-picked" data-feedback-picked hidden></p>
            <button class="listen-btn" type="button" data-next>Câu tiếp ▶</button>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="listen-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="listen-headline" data-over-headline></p>
        <p class="listen-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <dl class="listen-result">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Nghe đúng</dt><dd data-over-correct></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <div class="listen-review">
            <p class="listen-review-title">Ôn lại 10 từ vừa nghe</p>
            <ul data-review></ul>
        </div>
        <button class="listen-btn" type="button" data-start>↻ Chơi ván mới</button>
    </div>
</section>
