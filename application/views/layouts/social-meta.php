<?php
declare(strict_types=1);

$shareImage = Identity::publicBase().'/assets/spage/mot-chut-english-share.png';
$shareAlt = 'Một Chút English – Mỗi ngày một chút, tự tin thêm một chút';
if (trim($socialDescription) === '') {
    $socialDescription = 'Học tiếng Anh miễn phí với từ vựng theo chủ đề, bài tập ngữ pháp và trò chơi ôn tập.';
}
?>
<link rel="canonical" href="<?= h($canonicalUrl) ?>">
<meta property="og:site_name" content="Một Chút English">
<meta property="og:locale" content="vi_VN">
<meta property="og:type" content="<?= h($ogType ?? 'website') ?>">
<meta property="og:title" content="<?= h($socialTitle) ?>">
<meta property="og:description" content="<?= h($socialDescription) ?>">
<meta property="og:url" content="<?= h($canonicalUrl) ?>">
<meta property="og:image" content="<?= h($shareImage) ?>">
<meta property="og:image:secure_url" content="<?= h($shareImage) ?>">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="2033">
<meta property="og:image:height" content="774">
<meta property="og:image:alt" content="<?= h($shareAlt) ?>">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="<?= h($socialTitle) ?>">
<meta name="twitter:description" content="<?= h($socialDescription) ?>">
<meta name="twitter:image" content="<?= h($shareImage) ?>">
<meta name="twitter:image:alt" content="<?= h($shareAlt) ?>">
