<?php $seoMeta=Seo::metadata($page,$title,$metaDescription??null); ?>
<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?=h($seoMeta['title'])?> | Một chút English</title><meta name="description" content="<?=h($seoMeta['description'])?>"><link rel="icon" href="<?=h(mce_setting('favicon_media_id')?'/media/'.(int)mce_setting('favicon_media_id'):'/favicon.ico')?>" sizes="any">
<?php if (http_response_code()>=400 || in_array($parts[0], ['hoc','admin','ket-qua','account','dashboard','bat-dau','tai-khoan','tien-do','on-tap','so-tu-vung','tim-kiem','reward-shop','login','register','quen-mat-khau','dat-lai-mat-khau','xac-minh-email','huy-nhac-hoc','kiem-tra-dau-vao'], true)): ?><meta name="robots" content="noindex, nofollow"><?php endif ?>
<meta name="csrf-token" content="<?=h($_SESSION['csrf'])?>">
<link rel="canonical" href="<?=h(Identity::publicBase().'/'.trim($page,'/'))?>"><meta property="og:title" content="<?=h($seoMeta['title'])?> | Một Chút English"><meta property="og:type" content="website"><meta property="og:url" content="<?=h(Identity::publicBase().'/'.trim($page,'/'))?>">
<script src="/assets/js/product.js" defer></script>
<meta property="og:description" content="<?=h($seoMeta['description'])?>"><meta property="og:image" content="<?=h(Identity::publicBase().(mce_setting('logo_media_id')?'/media/'.(int)mce_setting('logo_media_id'):'/android-chrome-512x512.png'))?>">
<?php if($page!==''&&http_response_code()<400&&in_array($parts[0],['lo-trinh','bai-hoc','tu-vung','kien-thuc','gioi-thieu'],true)): ?>
<script type="application/ld+json"><?=json_encode(['@context'=>'https://schema.org','@type'=>'BreadcrumbList','itemListElement'=>[['@type'=>'ListItem','position'=>1,'name'=>'Trang chủ','item'=>Identity::publicBase().'/'],['@type'=>'ListItem','position'=>2,'name'=>$title,'item'=>Identity::publicBase().'/'.trim($page,'/')]]],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_UNESCAPED_UNICODE)?></script>
<?php endif ?>
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="<?=h(mce_setting('primary','#2864dc'))?>">
<?php $asset = static function (string $path): string { $time = @filemtime(dirname(__DIR__, 3).$path); return $path.($time ? '?v='.$time : ''); }; ?>
<link rel="stylesheet" href="/assets/fonts/design-fonts.css"><link rel="stylesheet" href="<?=h($asset('/assets/spage/home.css'))?>"><link rel="stylesheet" href="/assets/css/style.css"><link rel="stylesheet" href="/assets/css/product.css"><link rel="stylesheet" href="<?=h($asset('/assets/css/redesign.css'))?>"><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="<?=h($asset('/assets/spage/motchut.css'))?>"><script src="<?=h($asset('/assets/spage/menu.js'))?>" defer></script><script src="<?=h($asset('/assets/spage/speech.js'))?>" defer></script><?php if(current_user()): ?><script src="<?=h($asset('/assets/spage/account.js'))?>" defer></script><?php endif ?><script src="<?=h($asset('/assets/js/app.js'))?>" defer></script></head><body class="redesign catalog-shell app-shell page-<?=h($parts[0]?:'home')?> <?=str_starts_with($page,'hoc/luot/')?'lesson-mode ':''?><?=current_user()&&!mce_profile((int)current_user()['id'])['animations']?'mce-no-motion':''?>">
<a class="skip-link" href="#main-content">Đến nội dung chính</a>
<?php $currentPath = '/'.trim((string) $page, '/'); require APP_PATH.'/views/spage/chrome.php'; ?>
<main id="main-content" tabindex="-1"><div class="container page">
