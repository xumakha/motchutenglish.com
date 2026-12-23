<?php
// Only these route patterns can select controllers. User input is never a filename.
$librarySections = array_unique(array_map(
    static fn(string $path): string => explode('/', ltrim($path, '/'))[0],
    array_keys(Home::spagePages())
));
$libraryPattern = '#^((?:'.implode('|', array_map(
    static fn(string $section): string => preg_quote($section, '#'),
    $librarySections
)).')(?:/[a-z0-9-]+)*)$#';

return [
    '#^api/v1/(.+)$#' => [Product::class, 'api'],
    '#^(sitemap\.xml|sitemap-[a-z-]+\.xml|robots\.txt|theme\.css|health)$#' => [Product::class, 'sitemap'],
    '#^media/([0-9]+)$#' => [Product::class, 'media'],
    '#^du-lieu/(export|content-export|template-lesson|template-import|template-exercises|template-csv|template-paths|template-units|template-articles|template-vocabulary_sets)$#' => [Product::class, 'download'],
    '#^du-lieu/export-file/([a-f0-9]{32})$#' => [Product::class, 'exportFile'],
    '#^(admin/lesson-preview/[0-9]+)$#' => [Product::class, 'page'],
    '#^(admin/(?:tong-quan|bai-viet|paths|units|lessons|questions|vocabulary|vocabulary-sets|articles|media|imports|reports|users|settings|audit|operations))$#' => [Product::class, 'page'],
    '#^(lo-trinh|courses|kien-thuc|listening|placement|kiem-tra-dau-vao|toeic)(?:/([a-z0-9-]+)(?:/[a-z0-9-]+)*)?$#' => [Home::class, 'redirectOldPublicPage'],
    '#^(privacy|terms)$#' => [Home::class, 'redirectOldPublicPage'],
    '#^tu-vung/(chu-de)/([a-z0-9-]+)$#' => [Home::class, 'redirectOldPublicPage'],
    '#^(tu-dien-viet-anh(?:/[a-z0-9-]+)?)$#' => [Home::class, 'library'],
    '#^(luyen-noi-tieng-anh|luyen-cong-thuc|tin-tuc(?:/[a-z0-9-]+)?)$#' => [Home::class, 'library'],
    $libraryPattern => [Home::class, 'library'],
    // Khu vực tài khoản: mọi trang cá nhân nằm dưới /tai-khoan. URL cũ chuyển hướng 301.
    '#^tai-khoan/hoc-tu-moi$#' => [Home::class, 'randomTopic'],
    '#^tai-khoan(?:/(hom-nay|on-tap|so-tu-vung|tien-do|goc-trang-tri|muc-tieu|cai-dat|bao-mat|bai-hoc))?$#' => [Product::class, 'account'],
    '#^(hoc|bat-dau|on-tap|so-tu-vung|tien-do|reward-shop|account)$#' => [Product::class, 'legacyAccount'],
    '#^(hoc/luot/[a-f0-9]{32}|bai-hoc/[a-z0-9-]+|chien-dich/[a-z0-9-]+|tim-kiem|quen-mat-khau|dat-lai-mat-khau|xac-minh-email|huy-nhac-hoc|dieu-khoan|bao-mat)$#' => [Product::class, 'page'],
    '#^admin/preview/([0-9]+)$#' => [Learning::class, 'preview'],
    '#^(hoc|admin)$#' => [Learning::class, 'index'],
    '#^hoc/bai/([0-9]+)$#' => [Learning::class, 'start'],
    '#^ket-qua/([a-f0-9]{32})$#' => [Learning::class, 'attempt'],
    '#^spage-preview$#' => [Home::class, 'redirectPreview'],
    '#^$#' => [Home::class, 'index'],
    '#^dashboard$#' => [Pages::class, 'dashboard'],
    '#^(login|register|account|logout)$#' => [Auth::class, 'index'],
];
