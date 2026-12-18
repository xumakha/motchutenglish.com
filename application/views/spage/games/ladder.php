<?php
declare(strict_types=1);
// Leo thang 15 câu: chia từ thành 3 tầng độ khó theo độ dài từ (ngắn ⇒ dễ, dài ⇒ khó).
$ladderTiers = [];
$ladderAll = array_values(array_filter(
    Home::dictionaryWords(),
    static fn(array $entry): bool => preg_match('/^[a-z]{3,12}$/D', $entry[0]) === 1
        && mb_strlen($entry[1]) <= 48
        && stripos($entry[1], $entry[0]) === false
));
foreach ([1 => [3, 5], 2 => [5, 7], 3 => [7, 12]] as $tier => [$min, $max]) {
    $candidates = array_values(array_filter(
        $ladderAll,
        static fn(array $entry): bool => strlen($entry[0]) >= $min && strlen($entry[0]) <= $max
    ));
    $picked = [];
    $seen = [];
    foreach ((array) array_rand($candidates, min(80, count($candidates))) as $key) {
        [$word, $meaning] = $candidates[$key];
        $norm = mb_strtolower(trim($meaning));
        if (isset($seen[$norm])) {
            continue;
        }
        $seen[$norm] = true;
        $picked[] = [$word, $meaning];
        if (count($picked) >= 40) {
            break;
        }
    }
    shuffle($picked);
    $ladderTiers[(string) $tier] = $picked;
}
?>
<section class="library-interaction ladder-game" id="choi-leo-thang" aria-labelledby="ladder-heading"
    data-ladder data-words="<?= h(json_encode($ladderTiers, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>" hidden>
    <h2 id="ladder-heading">Leo thang 15 câu</h2>

    <div data-screen="intro">
        <ul class="ladder-rules">
            <li>15 câu từ vựng, mỗi câu 4 lựa chọn. Câu càng lên cao, từ càng dài và khó.</li>
            <li>Mỗi bậc đúng được <b>+100 điểm</b>, leo hết thang là <b>1500 điểm</b>.</li>
            <li>Bậc 5 và bậc 10 là <b>mốc an toàn</b>: trả lời sai thì về điểm của mốc an toàn gần nhất.</li>
            <li>Bấm <b>Dừng lại</b> bất cứ lúc nào để giữ nguyên số điểm đang có.</li>
            <li>Có 3 quyền trợ giúp, mỗi quyền dùng 1 lần: <b>50:50</b>, <b>Hỏi mọi người</b>, <b>Đổi câu</b>.</li>
        </ul>
        <p class="ladder-best" data-best hidden></p>
        <button class="button" type="button" data-start>▷ Bắt đầu leo</button>
    </div>

    <div data-screen="play" hidden>
        <div class="ladder-layout">
            <div class="ladder-main">
                <p class="ladder-bar" role="status">
                    <span data-round></span>
                    <span>💰 <b data-score>0</b> điểm</span>
                    <span>🛡️ <span data-safe>0</span></span>
                </p>
                <div class="ladder-helps" role="group" aria-label="Quyền trợ giúp">
                    <button type="button" class="ladder-help" data-help="half" aria-label="Trợ giúp 50:50, bỏ 2 đáp án sai">
                        <span aria-hidden="true">✂️</span> 50:50
                    </button>
                    <button type="button" class="ladder-help" data-help="crowd" aria-label="Trợ giúp hỏi mọi người">
                        <span aria-hidden="true">👥</span> Hỏi mọi người
                    </button>
                    <button type="button" class="ladder-help" data-help="swap" aria-label="Trợ giúp đổi câu hỏi khác">
                        <span aria-hidden="true">🔄</span> Đổi câu
                    </button>
                </div>
                <div class="ladder-question">
                    <p class="ladder-label" data-prompt-label></p>
                    <p class="ladder-prompt" data-prompt></p>
                    <button class="ladder-speak" type="button" data-speak-prompt hidden aria-label="Nghe phát âm">🔊</button>
                </div>
                <div class="ladder-crowd" data-crowd hidden>
                    <p class="ladder-crowd-title">👥 Mọi người bình chọn</p>
                    <ol class="ladder-crowd-bars" data-crowd-bars></ol>
                </div>
                <ol class="ladder-options" data-options aria-label="Các lựa chọn"></ol>
                <div class="ladder-feedback" data-feedback hidden>
                    <p class="ladder-feedback-title" data-feedback-title></p>
                    <p class="ladder-feedback-word">
                        <span lang="en" data-feedback-word></span>
                        <span class="ladder-feedback-meaning" lang="vi" data-feedback-meaning></span>
                        <button class="ladder-speak" type="button" data-speak-answer hidden aria-label="Nghe lại phát âm">🔊</button>
                    </p>
                </div>
                <div class="ladder-actions">
                    <button class="button secondary" type="button" data-stop>✋ Dừng lại, giữ <span data-stop-points>0</span> điểm</button>
                </div>
                <p class="sr-only" aria-live="polite" data-live></p>
            </div>
            <ol class="ladder-rungs" data-rungs aria-label="Các bậc thang điểm"></ol>
        </div>
    </div>

    <div data-screen="over" hidden>
        <p class="ladder-emoji" data-over-emoji aria-hidden="true"></p>
        <p class="ladder-headline" data-over-headline></p>
        <p data-over-detail></p>
        <dl class="ladder-stats">
            <div><dt>Điểm giữ được</dt><dd data-over-score></dd></div>
            <div><dt>Số câu đúng</dt><dd data-over-correct></dd></div>
            <div><dt>Kỷ lục</dt><dd data-over-best></dd></div>
        </dl>
        <p class="ladder-new-best" data-new-best hidden>🎉 Kỷ lục mới!</p>
        <p class="ladder-review" data-review hidden></p>
        <button class="button" type="button" data-start>↻ Leo lại từ đầu</button>
    </div>
</section>
