<?php
declare(strict_types=1);

$currentPath = $result['path'];
$word = $result['word'];
$letter = $result['letter'];
$title = ($word ? $word[0].' – ' : '').'Từ điển Anh - Việt'.($letter ? ' chữ '.strtoupper($letter) : '').' - Một Chút English';
$intro = 'Tra nghĩa tiếng Việt của các từ tiếng Anh thông dụng.';
$breadcrumbs = [['Trang chủ', '/'], ['Từ điển Anh - Việt', '/tu-dien']];
if ($word) {
    $meaning = mb_strlen($word[1]) > 90 ? rtrim(mb_substr($word[1], 0, 89)).'…' : $word[1];
    $description = $word[0].' là gì? '.$word[0].' nghĩa tiếng Việt là "'.$meaning.'". Xem nghĩa, nghe phát âm và tra thêm từ liên quan trong Từ điển Anh - Việt.';
    $breadcrumbs[] = [$word[0], $currentPath];
    if (!in_array(substr($currentPath, strlen('/tu-dien/')), Home::DICTIONARY_INDEXABLE, true)) {
        $noindex = 'noindex,follow';
    }
    $jsonLd = [[
        '@context' => 'https://schema.org', '@type' => 'DefinedTerm', 'name' => $word[0], 'description' => $word[1],
        'inLanguage' => 'en', 'url' => Identity::publicBase().$currentPath,
        'inDefinedTermSet' => ['@type' => 'DefinedTermSet', 'name' => 'Từ điển Anh - Việt Một Chút English', 'url' => Identity::publicBase().'/tu-dien'],
    ]];
} elseif ($letter) {
    $upper = strtoupper($letter);
    $letterNames = ['a' => '/eɪ/', 'b' => '/biː/', 'c' => '/siː/', 'd' => '/diː/', 'e' => '/iː/', 'f' => '/ef/', 'g' => '/dʒiː/', 'h' => '/eɪtʃ/',
        'i' => '/aɪ/', 'j' => '/dʒeɪ/', 'k' => '/keɪ/', 'l' => '/el/', 'm' => '/em/', 'n' => '/en/', 'o' => '/əʊ/', 'p' => '/piː/', 'q' => '/kjuː/',
        'r' => '/ɑː/ (Anh) · /ɑːr/ (Mỹ)', 's' => '/es/', 't' => '/tiː/', 'u' => '/juː/', 'v' => '/viː/', 'w' => '/ˈdʌbəljuː/', 'x' => '/eks/', 'y' => '/waɪ/', 'z' => '/zed/ (Anh) · /ziː/ (Mỹ)'];
    $isVowel = str_contains('aeiou', $letter);
    $commonList = array_column(array_slice($result['common'], 0, 5), 0);
    $title = 'Từ tiếng Anh bắt đầu bằng chữ '.$upper.' (kèm nghĩa) - Một Chút English';
    $description = mb_substr(number_format($result['total'], 0, ',', '.').' từ tiếng Anh bắt đầu bằng chữ '.$upper.' kèm nghĩa tiếng Việt và phát âm'
        .($commonList ? ': '.implode(', ', $commonList).'…' : '.').($result['common'] && $result['long'] ? ' Có danh sách từ thông dụng và từ dài.' : ''), 0, 155);
    $breadcrumbs[] = ['Chữ '.$upper, $currentPath];
    $faq = [
        ['Có bao nhiêu từ tiếng Anh bắt đầu bằng chữ '.$upper.'?', 'Từ điển Một Chút English hiện có '.number_format($result['total'], 0, ',', '.').' từ và cụm từ tiếng Anh bắt đầu bằng chữ '.$upper.', mỗi từ đều kèm nghĩa tiếng Việt và nút nghe phát âm. Tiếng Anh nói chung có nhiều từ hơn thế, nhưng danh sách này tập trung vào những từ hay gặp khi học.'],
        ['Chữ '.$upper.' trong tiếng Anh đọc là gì?', 'Tên chữ '.$upper.' đọc là '.$letterNames[$letter].'. Đây là '.($isVowel ? 'một trong 5 nguyên âm (a, e, i, o, u)' : 'một phụ âm').' trong bảng chữ cái tiếng Anh 26 chữ.'],
    ];
    if ($commonList) {
        $faq[] = ['Những từ tiếng Anh bắt đầu bằng chữ '.$upper.' thông dụng nhất là gì?', 'Một số từ bắt đầu bằng chữ '.$upper.' gặp nhiều nhất là '.implode(', ', $commonList).'. Xem đầy đủ trong mục "Từ thông dụng" ở trang này.'];
    }
    if ($result['pageNumber'] === 1) {
        $jsonLd = [[
            '@context' => 'https://schema.org', '@type' => 'FAQPage',
            'mainEntity' => array_map(static fn(array $qa): array => ['@type' => 'Question', 'name' => $qa[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $qa[1]]], $faq),
        ]];
    }
} else {
    $description = 'Từ điển Anh - Việt miễn phí: tra nghĩa tiếng Việt của hàng nghìn từ tiếng Anh thông dụng, tìm theo chữ cái A–Z hoặc theo nghĩa.';
}
if (!$word && $result['pageNumber'] > 1) {
    $canonicalPath = $currentPath.'?trang='.$result['pageNumber'];
    $breadcrumbs[] = ['Trang '.$result['pageNumber'], $canonicalPath];
    $title = str_replace(' | ', ' – Trang '.$result['pageNumber'].' | ', $title);
}
require __DIR__.'/header.php';
?>
<main class="page-width library">
    <?php require __DIR__.'/breadcrumbs.php'; ?>
    <article class="library-content">
        <?php if ($word): ?>
            <?php
            $wordSlug = substr($currentPath, strlen('/tu-dien/'));
            $detail = Home::dictionaryDetail($wordSlug);
            $list = static fn(string $key): array => array_values(array_filter((array) ($detail[$key] ?? []), 'is_array'));
            $strings = static fn(string $key): array => array_values(array_filter((array) ($detail[$key] ?? []), static fn($v): bool => is_string($v) && trim($v) !== ''));
            $senses = $list('senses');
            $forms = $list('forms');
            $collocations = $list('collocations');
            $idioms = $list('idioms');
            $confusables = $list('confusables');
            $notes = $strings('usage_notes');
            $tips = $strings('pronunciation_tips');
            $wordGroups = array_filter(['Từ đồng nghĩa' => $strings('synonyms'), 'Từ trái nghĩa' => $strings('antonyms'), 'Từ liên quan' => $strings('related')]);
            $ipa = array_filter(['Anh – Anh (UK)' => (string) ($detail['ipa']['uk'] ?? ''), 'Anh – Mỹ (US)' => (string) ($detail['ipa']['us'] ?? '')], static fn(string $v): bool => trim($v) !== '');
            $posLabels = ['noun' => 'Danh từ', 'verb' => 'Động từ', 'adjective' => 'Tính từ', 'adverb' => 'Trạng từ', 'pronoun' => 'Đại từ', 'preposition' => 'Giới từ', 'conjunction' => 'Liên từ', 'determiner' => 'Từ hạn định', 'exclamation' => 'Thán từ', 'phrasal verb' => 'Cụm động từ', 'modal verb' => 'Động từ khuyết thiếu', 'idiom' => 'Thành ngữ', 'phrase' => 'Cụm từ', 'number' => 'Số từ', 'abbreviation' => 'Từ viết tắt', 'prefix' => 'Tiền tố', 'suffix' => 'Hậu tố'];
            $speakButton = static fn(string $text, bool $slow = false): string => '<button type="button" class="speak-word'.($slow ? ' is-slow' : '').'" data-say="'.h($text).'"'.($slow ? ' data-rate="0.6"' : '').' aria-label="'.($slow ? 'Nghe chậm ' : 'Nghe phát âm ').h($text).'" title="'.($slow ? 'Nghe chậm' : 'Nghe phát âm').'">'
                .'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>'.($slow ? '' : '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>').'</svg></button>';
            $wordLink = static function (string $text): string {
                $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($text)), '-');
                return isset(Home::dictionaryWords()[$slug]) && $slug !== ''
                    ? '<a href="/tu-dien/'.h($slug).'" lang="en">'.h($text).'</a>'
                    : '<span lang="en">'.h($text).'</span>';
            };
            // Nội dung Việt→Anh ("con chó tiếng Anh là gì") gộp thẳng vào trang này (URL /tu-dien-viet-anh/* chuyển 301 về đây).
            $viEntries = Home::viEnByEnglish($wordSlug);
            $viTitle = static fn(string $vi): string => mb_strtoupper(mb_substr($vi, 0, 1)).mb_substr($vi, 1);
            $viIpa = static function (array $answer): string {
                $uk = trim((string) ($answer['ipa_uk'] ?? $answer['ipa'] ?? ''), '/ ');
                $us = trim((string) ($answer['ipa_us'] ?? ''), '/ ');
                if ($uk === '') return '';
                return $us !== '' && $us !== $uk ? '/'.$uk.'/ (Anh) · /'.$us.'/ (Mỹ)' : '/'.$uk.'/';
            };
            if (!$ipa) {
                // Chưa có dữ liệu chi tiết: lấy IPA của chính từ này từ dữ liệu Việt→Anh.
                foreach ($viEntries as $viEntry) foreach ($viEntry['answers'] as $answer) {
                    if (($answer['slug'] ?? '') !== $wordSlug || $ipa) continue;
                    $ipa = array_filter(['Anh – Anh (UK)' => (string) ($answer['ipa_uk'] ?? ''), 'Anh – Mỹ (US)' => (string) ($answer['ipa_us'] ?? '')], static fn(string $v): bool => trim($v, '/ ') !== '');
                    $ipa = array_map(static fn(string $v): string => '/'.trim($v, '/ ').'/', $ipa);
                }
            }
            $hasDetailExamples = (bool) array_filter($senses, static fn(array $sense): bool => !empty($sense['examples']));
            $viFaq = [];
            foreach ($viEntries as $viEntry) foreach ($viEntry['faq'] ?? [] as $qa) if (is_array($qa) && count($qa) === 2) $viFaq[] = $qa;
            $sections = array_filter([
                'phat-am' => 'Phát âm',
                'tieng-viet' => $viEntries ? $viTitle((string) reset($viEntries)['vi']).' tiếng Anh' : '',
                'nghia' => $senses ? 'Nghĩa & cách dùng' : '',
                'dang-tu' => $forms ? 'Dạng từ' : '',
                'cum-tu' => $collocations ? 'Cụm từ' : '',
                'thanh-ngu' => $idioms ? 'Thành ngữ' : '',
                'luu-y' => ($notes || $confusables) ? 'Lưu ý' : '',
                'tu-lien-quan' => $wordGroups ? 'Từ liên quan' : '',
                'hoi-dap' => $viFaq ? 'Hỏi đáp' : '',
            ]);
            ?>
            <header class="word-head">
                <h1 lang="en"><?= h($word[0]) ?></h1>
                <?php if (!empty($detail['syllables'])): ?><span class="word-syllables" lang="en">[ <?= h((string) $detail['syllables']) ?> ]</span><?php endif; ?>
                <?php if (!empty($detail['level'])): ?><span class="word-level" title="Cấp độ CEFR">Cấp độ <?= h((string) $detail['level']) ?></span><?php endif; ?>
            </header>
            <p class="word-meaning"><?= h($word[1]) ?></p>
            <?php if (count($sections) > 1): ?>
                <nav class="word-nav" aria-label="Các mục của từ">
                    <?php foreach ($sections as $id => $label): ?><a href="#<?= $id ?>"><?= h($label) ?></a><?php endforeach; ?>
                </nav>
            <?php endif; ?>

            <section class="word-section" id="phat-am">
                <h2>Cách phát âm <span lang="en"><?= h($word[0]) ?></span></h2>
                <?php if ($ipa): ?>
                    <ul class="word-ipa">
                        <?php foreach ($ipa as $accent => $transcription): ?>
                            <li><span class="word-accent"><?= h($accent) ?></span> <span class="word-ipa-text"><?= h($transcription) ?></span></li>
                        <?php endforeach; ?>
                    </ul>
                <?php endif; ?>
                <p class="word-listen"><?= $speakButton($word[0]) ?> Nghe <?= $speakButton($word[0], true) ?> Nghe chậm</p>
                <?php if ($tips): ?>
                    <ul class="word-tips">
                        <?php foreach ($tips as $tip): ?><li><?= h($tip) ?></li><?php endforeach; ?>
                    </ul>
                <?php endif; ?>
            </section>

            <?php $viIndex = 0; foreach ($viEntries as $viEntry): $viName = $viTitle((string) $viEntry['vi']); $answers = array_values(array_filter((array) $viEntry['answers'], static fn($a): bool => is_array($a) && !empty($a['en']))); ?>
                <section class="word-section vi-en-block"<?= $viIndex++ === 0 ? ' id="tieng-viet"' : '' ?>>
                    <h2><?= h($viName) ?> tiếng Anh là gì?</h2>
                    <p class="vi-en-answer">
                        <strong><?= h($viName) ?></strong> trong tiếng Anh là
                        <?php foreach ($answers as $i => $answer): $isHere = ($answer['slug'] ?? '') === $wordSlug; ?><?= $i ? ($i === count($answers) - 1 ? ' hoặc ' : ', ') : '' ?><?php if (!$isHere && !empty($answer['slug']) && isset(Home::dictionaryWords()[$answer['slug']])): ?><a href="/tu-dien/<?= h((string) $answer['slug']) ?>" lang="en"><strong><?= h((string) $answer['en']) ?></strong></a><?php else: ?><strong lang="en"><?= h((string) $answer['en']) ?></strong><?php endif; ?> <?= $speakButton((string) $answer['en']) ?><?php if ($viIpa($answer)): ?> <span class="subtle" lang="en"><?= h($viIpa($answer)) ?></span><?php endif; ?><?php if (!empty($answer['pos'])): ?> <span class="small subtle">(<?= h((string) $answer['pos']) ?>)</span><?php endif; ?><?php endforeach; ?>.
                        <?= h((string) ($viEntry['summary'] ?? '')) ?>
                    </p>
                    <?php if (count($answers) > 1): ?>
                        <h3>Khi nào dùng từ nào?</h3>
                        <div class="table-scroll"><table>
                            <thead><tr><th>Tiếng Anh</th><th>Phát âm</th><th>Dùng khi</th></tr></thead>
                            <tbody>
                            <?php foreach ($answers as $answer): ?>
                                <tr><td><strong lang="en"><?= h((string) $answer['en']) ?></strong> <?= $speakButton((string) $answer['en']) ?></td><td lang="en"><?= h($viIpa($answer)) ?></td><td><?= h((string) ($answer['note'] ?? '')) ?></td></tr>
                            <?php endforeach; ?>
                            </tbody>
                        </table></div>
                    <?php elseif (!empty($answers[0]['note'])): ?>
                        <p><?= h((string) $answers[0]['note']) ?></p>
                    <?php endif; ?>
                    <?php if (!$hasDetailExamples && !empty($viEntry['examples'])): ?>
                        <h3>Ví dụ</h3>
                        <ul class="word-examples">
                            <?php foreach ($viEntry['examples'] as [$en, $viText]): ?>
                                <li><?= $speakButton((string) $en) ?><span><span lang="en"><?= h((string) $en) ?></span><span class="subtle"><?= h((string) $viText) ?></span></span></li>
                            <?php endforeach; ?>
                        </ul>
                    <?php endif; ?>
                    <?php if (!$collocations && !empty($viEntry['collocations'])): ?>
                        <h3>Cụm từ hay đi kèm</h3>
                        <ul class="word-phrases">
                            <?php foreach ($viEntry['collocations'] as [$en, $viText]): ?>
                                <li><?= $speakButton((string) $en) ?><span><strong lang="en"><?= h((string) $en) ?></strong> – <?= h((string) $viText) ?></span></li>
                            <?php endforeach; ?>
                        </ul>
                    <?php endif; ?>
                    <?php if (!$forms && !empty($viEntry['forms'])): ?>
                        <h3>Các dạng của từ</h3>
                        <p lang="en"><?= h((string) $viEntry['forms']) ?></p>
                    <?php endif; ?>
                    <?php if (!empty($viEntry['topic']) && isset(Home::spagePages()[$viEntry['topic']])): ?>
                        <p>Học trọn bộ chủ đề: <a href="<?= h((string) $viEntry['topic']) ?>"><?= h(Home::spagePages()[$viEntry['topic']]['title']) ?></a></p>
                    <?php endif; ?>
                </section>
            <?php endforeach; ?>

            <?php if ($senses): ?>
                <section class="word-section" id="nghia">
                    <h2>Nghĩa và cách dùng</h2>
                    <?php foreach ($senses as $sense): ?>
                        <?php $pos = strtolower(trim((string) ($sense['pos'] ?? ''))); $examples = array_values(array_filter((array) ($sense['examples'] ?? []), 'is_array')); ?>
                        <div class="word-sense">
                            <?php if ($pos !== ''): ?><h3><?= h($posLabels[$pos] ?? ucfirst($pos)) ?> <span class="word-pos">(<?= h($pos) ?>)</span></h3><?php endif; ?>
                            <?php if (!empty($sense['vi'])): ?><p class="word-sense-vi"><strong><?= h((string) $sense['vi']) ?></strong></p><?php endif; ?>
                            <?php if (!empty($sense['definition'])): ?><p><?= h((string) $sense['definition']) ?></p><?php endif; ?>
                            <?php if (!empty($sense['pattern'])): ?><p class="word-pattern">Cấu trúc: <span lang="en"><?= h((string) $sense['pattern']) ?></span></p><?php endif; ?>
                            <?php if ($examples): ?>
                                <ul class="word-examples">
                                    <?php foreach ($examples as $example): if (empty($example['en'])) continue; ?>
                                        <li><?= $speakButton((string) $example['en']) ?><span><span lang="en"><?= h((string) $example['en']) ?></span><?php if (!empty($example['vi'])): ?><span class="subtle"><?= h((string) $example['vi']) ?></span><?php endif; ?></span></li>
                                    <?php endforeach; ?>
                                </ul>
                            <?php endif; ?>
                        </div>
                    <?php endforeach; ?>
                </section>
            <?php endif; ?>

            <?php if ($forms): ?>
                <section class="word-section" id="dang-tu">
                    <h2>Các dạng của từ</h2>
                    <div class="table-scroll"><table class="word-forms">
                        <thead><tr><th>Dạng</th><th>Từ</th><th>Phiên âm</th></tr></thead>
                        <tbody>
                            <?php foreach ($forms as $form): if (empty($form['form'])) continue; ?>
                                <tr><td><?= h((string) ($form['label'] ?? '')) ?></td><td lang="en"><strong><?= h((string) $form['form']) ?></strong></td><td><?= h((string) ($form['ipa'] ?? '')) ?></td></tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table></div>
                </section>
            <?php endif; ?>

            <?php foreach (['cum-tu' => ['Cụm từ thường gặp với '.$word[0], $collocations], 'thanh-ngu' => ['Thành ngữ, cách nói với '.$word[0], $idioms]] as $id => [$heading, $items]): if (!$items) continue; ?>
                <section class="word-section" id="<?= $id ?>">
                    <h2><?= h($heading) ?></h2>
                    <ul class="word-phrases">
                        <?php foreach ($items as $item): if (empty($item['en'])) continue; ?>
                            <li><?= $speakButton((string) $item['en']) ?><span><strong lang="en"><?= h((string) $item['en']) ?></strong><?php if (!empty($item['vi'])): ?> – <?= h((string) $item['vi']) ?><?php endif; ?><?php if (!empty($item['example'])): ?><span class="subtle" lang="en"><?= h((string) $item['example']) ?></span><?php endif; ?></span></li>
                        <?php endforeach; ?>
                    </ul>
                </section>
            <?php endforeach; ?>

            <?php if ($notes || $confusables): ?>
                <section class="word-section" id="luu-y">
                    <h2>Lưu ý khi dùng</h2>
                    <?php if ($notes): ?>
                        <ul><?php foreach ($notes as $note): ?><li><?= h($note) ?></li><?php endforeach; ?></ul>
                    <?php endif; ?>
                    <?php if ($confusables): ?>
                        <h3>Dễ nhầm với</h3>
                        <ul>
                            <?php foreach ($confusables as $item): if (empty($item['word'])) continue; ?>
                                <li><?= $wordLink((string) $item['word']) ?><?php if (!empty($item['note'])): ?>: <?= h((string) $item['note']) ?><?php endif; ?></li>
                            <?php endforeach; ?>
                        </ul>
                    <?php endif; ?>
                </section>
            <?php endif; ?>

            <?php if ($wordGroups): ?>
                <section class="word-section" id="tu-lien-quan">
                    <h2>Từ đồng nghĩa, trái nghĩa và liên quan</h2>
                    <?php foreach ($wordGroups as $label => $words): ?>
                        <p class="word-chips"><span class="word-chips-label"><?= h($label) ?>:</span> <?php foreach ($words as $other): ?><?= $wordLink($other) ?><?php endforeach; ?></p>
                    <?php endforeach; ?>
                </section>
            <?php endif; ?>
            <?php if ($viFaq): ?>
                <section class="word-section" id="hoi-dap">
                    <h2>Câu hỏi thường gặp</h2>
                    <dl>
                        <?php foreach ($viFaq as [$question, $answerText]): ?>
                            <div class="rounded white"><dt class="bold"><?= h((string) $question) ?></dt><dd class="subtle"><?= h((string) $answerText) ?></dd></div>
                        <?php endforeach; ?>
                    </dl>
                </section>
            <?php endif; ?>
            <?php if ($result['related']): ?>
                <h2>Từ lân cận trong từ điển</h2>
                <ul class="dictionary-entries">
                    <?php foreach ($result['related'] as $slug => [$english, $vietnamese]): ?>
                        <li><a href="/tu-dien/<?= h((string) $slug) ?>" lang="en"><?= h($english) ?></a> · <?= h($vietnamese) ?></li>
                    <?php endforeach; ?>
                </ul>
            <?php endif; ?>
            <?php $initial = strtolower($word[0][0]); ?>
            <?php if (ctype_alpha($initial)): ?>
                <p><a href="/tu-dien/chu-<?= h($initial) ?>">Xem các từ bắt đầu bằng chữ <?= h(strtoupper($initial)) ?> →</a></p>
            <?php endif; ?>
        <?php else: ?>
            <?php if ($letter): ?>
                <h1>Từ tiếng Anh bắt đầu bằng chữ <?= h($upper) ?></h1>
                <p>Dưới đây là <strong><?= number_format($result['total'], 0, ',', '.') ?> từ tiếng Anh bắt đầu bằng chữ <?= h($upper) ?></strong> kèm nghĩa tiếng Việt<?= $commonList ? ', gồm những từ thông dụng như <span lang="en">'.h(implode(', ', $commonList)).'</span>' : '' ?>. Bấm 🔊 để nghe phát âm, bấm vào từ để xem nghĩa đầy đủ. Chữ <?= h($upper) ?> đọc là <span lang="en"><?= h($letterNames[$letter]) ?></span> và là <?= $isVowel ? 'một nguyên âm' : 'một phụ âm' ?> trong <a href="/tro-choi-hoc-tieng-anh/bang-chu-cai-abc">bảng chữ cái tiếng Anh</a>.</p>
            <?php else: ?>
                <h1>Từ điển Anh - Việt</h1>
                <p><?= h($intro) ?><?php if (Home::viEnEntries()): ?> Có thể gõ cả từ tiếng Việt để tra “X tiếng Anh là gì”.<?php endif; ?></p>
            <?php endif; ?>
            <form class="library-interaction" method="get" action="<?= h($currentPath) ?>">
                <label for="dictionary-query">Nhập từ tiếng Anh hoặc nghĩa tiếng Việt</label>
                <input id="dictionary-query" type="search" name="q" value="<?= h($result['query']) ?>">
                <button class="button" type="submit">Tra từ</button>
            </form>
            <nav class="section-links" aria-label="Tra từ theo chữ cái">
                <a href="/tu-dien">A–Z</a>
                <?php foreach (range('a', 'z') as $initial): ?>
                    <a href="/tu-dien/chu-<?= $initial ?>"<?= $initial === $letter ? ' aria-current="page"' : '' ?>><?= strtoupper($initial) ?></a>
                <?php endforeach; ?>
            </nav>
            <?php if ($letter && $result['pageNumber'] === 1): ?>
                <?php if ($result['common']): ?>
                    <h2>Từ tiếng Anh thông dụng bắt đầu bằng chữ <?= h($upper) ?></h2>
                    <p>Những từ nằm trong <a href="/1000-tu-vung-tieng-anh-thong-dung">1000 từ vựng tiếng Anh thông dụng</a>, nên học trước.</p>
                    <ul class="dictionary-entries">
                        <?php foreach ($result['common'] as $slug => [$english, $vietnamese]): ?>
                            <li><a href="/tu-dien/<?= h((string) $slug) ?>" lang="en"><?= h($english) ?></a> · <?= h($vietnamese) ?></li>
                        <?php endforeach; ?>
                    </ul>
                <?php endif; ?>
                <?php if ($result['long']): ?>
                    <h2>Từ tiếng Anh dài bắt đầu bằng chữ <?= h($upper) ?></h2>
                    <ul class="dictionary-entries">
                        <?php foreach ($result['long'] as $slug => [$english, $vietnamese]): ?>
                            <li><a href="/tu-dien/<?= h((string) $slug) ?>" lang="en"><?= h($english) ?></a> · <?= h($vietnamese) ?> <span class="small subtle">(<?= strlen($english) ?> chữ cái)</span></li>
                        <?php endforeach; ?>
                    </ul>
                <?php endif; ?>
                <h2>Tất cả từ bắt đầu bằng chữ <?= h($upper) ?></h2>
            <?php endif; ?>
            <?php if ($result['words']): ?>
                <ul class="dictionary-entries">
                    <?php foreach ($result['words'] as $slug => [$english, $vietnamese]): ?>
                        <li><a href="/tu-dien/<?= h((string) $slug) ?>" lang="en"><?= h($english) ?></a> · <?= h($vietnamese) ?></li>
                    <?php endforeach; ?>
                </ul>
                <?php if ($result['pageCount'] > 1): ?>
                    <?php $pageUrl = static fn(int $number): string => $currentPath.'?'.http_build_query(array_filter([
                        'q' => $result['query'],
                        'trang' => $number > 1 ? $number : '',
                    ], static fn(mixed $value): bool => $value !== '')); ?>
                    <?= pagination_html((int) $result['pageNumber'], (int) $result['pageCount'], $pageUrl, 'Phân trang từ điển') ?>
                <?php endif; ?>
            <?php else: ?>
                <p>Không tìm thấy từ phù hợp.</p>
            <?php endif; ?>
            <?php if ($letter && $result['pageNumber'] === 1): ?>
                <h2>Câu hỏi thường gặp</h2>
                <?php foreach ($faq as [$question, $answer]): ?>
                    <details><summary><?= h($question) ?></summary><p><?= h($answer) ?></p></details>
                <?php endforeach; ?>
            <?php endif; ?>
        <?php endif; ?>
    </article>
</main>
<?php require __DIR__.'/footer.php'; ?>
