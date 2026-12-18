<?php
declare(strict_types=1);
// Nghĩa ngắn để đọc kịp khi đang chạy.
$runnerWords = array_values(array_filter(
    Home::gameWords(220, 3, 8),
    static fn(array $entry): bool => mb_strlen($entry[1]) <= 32
));
$runnerWords = array_slice($runnerWords, 0, 120);
?>
<section class="library-interaction runner-game" id="choi-khung-long-chay" aria-labelledby="runner-heading"
    data-runner data-words="<?= h(json_encode($runnerWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="runner-heading">Chơi Khủng long chạy</h2>

    <div data-screen="intro">
        <ul class="runner-rules">
            <li>Phía trên hiện <b>nghĩa tiếng Việt</b>. Các viên đá mang từ tiếng Anh chạy tới theo 3 làn.</li>
            <li>Đưa khủng long vào làn có <b>từ đúng nghĩa</b>: phím <kbd>↑</kbd> <kbd>↓</kbd> (hoặc <kbd>←</kbd> <kbd>→</kbd>), vuốt lên/xuống, chạm vào làn hoặc bấm nút ▲ ▼.</li>
            <li>Ăn đúng được điểm và nghe đọc từ. Đâm vào từ sai hoặc để lỡ từ đúng thì mất <b>1 trong 3 tim</b>.</li>
            <li>Cứ <b>5 từ đúng</b> lên một cấp: chạy nhanh hơn, từ cấp 3 cả 3 làn đều có đá.</li>
        </ul>
        <p class="runner-best" data-best hidden></p>
        <button class="button runner-go" type="button" data-start>▷ Chạy thôi!</button>
    </div>

    <div data-screen="play" hidden>
        <div class="runner-hud">
            <span class="runner-hearts" data-hearts role="img" aria-label="3 tim"></span>
            <span class="runner-score">⚡ <b data-score>0</b></span>
            <span class="runner-level">Cấp <b data-level>1</b></span>
            <button class="runner-pause" type="button" data-pause aria-label="Tạm dừng">❚❚</button>
        </div>
        <p class="runner-clue"><span class="runner-clue-label">Tìm từ có nghĩa</span> <b data-meaning lang="vi"></b></p>
        <div class="runner-stage" data-stage>
            <canvas class="runner-canvas" data-canvas aria-label="Đường chạy 3 làn của khủng long"></canvas>
            <span class="runner-toast" data-toast aria-hidden="true"></span>
            <div class="runner-paused" data-paused hidden>
                <p class="runner-paused-title">Tạm dừng</p>
                <button class="button" type="button" data-resume>▶ Chạy tiếp</button>
            </div>
        </div>
        <div class="runner-controls">
            <button class="runner-move" type="button" data-move="-1" aria-label="Lên làn trên">▲</button>
            <button class="runner-move" type="button" data-move="1" aria-label="Xuống làn dưới">▼</button>
        </div>
        <p class="runner-tip">Phím <kbd>↑</kbd> <kbd>↓</kbd> hoặc <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> để đổi làn, <kbd>P</kbd> để tạm dừng.</p>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div data-screen="over" hidden>
        <p class="runner-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="runner-headline" data-over-headline></p>
        <dl class="runner-result">
            <div><dt>Điểm</dt><dd data-over-score></dd></div>
            <div><dt>Cấp</dt><dd data-over-level></dd></div>
            <div><dt>Từ đúng</dt><dd data-over-correct></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="runner-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <div class="runner-missed" data-missed-box hidden>
            <p class="runner-missed-title">Từ nên ôn lại</p>
            <ul data-missed></ul>
        </div>
        <button class="button runner-go" type="button" data-start>↻ Chạy ván mới</button>
    </div>
</section>
