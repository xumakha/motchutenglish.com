<?php
declare(strict_types=1);
$dictionary = Home::dictionaryWords();
$keytapWords = [];
foreach (Home::commonWordSlugs() as $slug) {
    if (!isset($dictionary[$slug])) continue;
    [$word, $meaning] = $dictionary[$slug];
    if (preg_match('/^[a-z]{3,8}$/D', $word) && mb_strlen($meaning) <= 42) {
        $keytapWords[] = [$word, $meaning];
    }
}
?>
<section id="choi-thu" class="keytap" data-typing hidden aria-label="Thử thách gõ 10 từ"
    data-words="<?= h(json_encode($keytapWords, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)) ?>">
    <header class="kt-bar">
        <span class="kt-score"><img src="/assets/spage/2b50.svg" width="22" height="22" alt=""> <b data-count>0/10 từ</b></span>
        <progress max="10" value="0" aria-label="Số từ hoàn thành"></progress>
        <span class="kt-stat">Thời gian <b data-time>0:00</b></span>
        <span class="kt-stat">Chính xác <b data-accuracy>100%</b></span>
        <button class="kt-reset" type="button" data-reset><span aria-hidden="true">↻</span> Chơi lại</button>
    </header>
    <div class="kt-stage">
        <span class="kt-prompt" data-prompt>Gõ chữ màu vàng để bắt đầu</span>
        <div class="kt-letters" data-word lang="en" aria-hidden="true"></div>
        <strong class="kt-meaning" data-meaning></strong>
        <span class="kt-next" data-next></span>
        <span class="sr-only" role="status" data-status></span>
    </div>
    <div class="kt-deck">
        <div class="kt-keys" role="group" aria-label="Bàn phím ảo">
            <?php foreach (['QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,./'] as $row): ?>
                <div class="kt-row">
                    <?php foreach (str_split($row) as $key): ?>
                        <button type="button" data-key="<?= h($key) ?>"><?= h($key) ?></button>
                    <?php endforeach ?>
                </div>
            <?php endforeach ?>
        </div>
        <footer class="kt-footer">
            <span>Vừa bấm <kbd data-last>–</kbd></span>
            <span class="kt-hint" data-hint></span>
        </footer>
    </div>
</section>
<noscript>Hãy bật JavaScript để luyện gõ trực tiếp trên trang.</noscript>
