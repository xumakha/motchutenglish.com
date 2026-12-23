<?php
declare(strict_types=1);

final class Home
{
    /** Trang trò chơi có khu chơi được: đường dẫn => tên game (views/spage/games/<tên>.php, assets/spage/games/<tên>.js|css). */
    public const GAMES = [
        '/tro-choi-hoc-tieng-anh/game-xep-chu-tieng-anh' => 'scramble',
        '/tro-choi-hoc-tieng-anh/bang-chu-cai-abc' => 'abc',
        '/tro-choi-hoc-tieng-anh/game-lat-the-ghep-cap' => 'match',
        '/tro-choi-hoc-tieng-anh/doan-tu-tieng-anh-wordle' => 'wordle',
        '/tro-choi-hoc-tieng-anh/game-treo-co-tieng-anh' => 'parrot',
        '/tro-choi-hoc-tieng-anh/game-go-phim-ban-tu-vung' => 'typing',
        '/tro-choi-hoc-tieng-anh/ai-la-trieu-phu-tieng-anh' => 'ladder',
        '/tro-choi-hoc-tieng-anh/bong-bay-tu-vung' => 'balloons',
        '/tro-choi-hoc-tieng-anh/game-nghe-tieng-anh' => 'listen',
        '/tro-choi-hoc-tieng-anh/dua-60-giay' => 'sprint',
        '/tro-choi-hoc-tieng-anh/o-chu-tieng-anh' => 'crossword',
        '/tro-choi-hoc-tieng-anh/giai-ma-o-chu' => 'keyword',
        '/tro-choi-hoc-tieng-anh/nghe-va-cham-hinh' => 'picture',
        '/tro-choi-hoc-tieng-anh/game-tinh-nham-tieng-anh' => 'math',
        '/tro-choi-hoc-tieng-anh/khung-long-chay' => 'runner',
        '/tro-choi-hoc-tieng-anh/thi-tran-tieng-anh-3d' => 'town',
        '/tro-choi-hoc-tieng-anh/vong-quanh-the-gioi-3d' => 'world',
        '/tro-choi-hoc-tieng-anh/lai-xe-theo-chi-duong' => 'drive',
    ];

    /** Từ trong từ điển có 4–10 chữ cái thường, nghĩa ngắn: dùng làm dữ liệu cho game. */
    public static function gameWords(int $count, int $minLength = 4, int $maxLength = 10): array
    {
        $words = array_values(array_filter(
            self::dictionaryWords(),
            static fn(array $entry): bool => preg_match('/^[a-z]{'.$minLength.','.$maxLength.'}$/D', $entry[0]) === 1 && mb_strlen($entry[1]) <= 60
        ));
        if ($words === []) {
            return [];
        }
        return array_map(static fn(int $key): array => $words[$key], (array) array_rand($words, min($count, count($words))));
    }

    public const LEVELS = ['Pre-A1'=>'Mới bắt đầu', 'A1'=>'Sơ cấp', 'A2'=>'Sơ trung cấp', 'B1'=>'Trung cấp', 'B2'=>'Trung cao cấp', 'C1'=>'Cao cấp'];

    // Nhóm theo độ khó phổ biến của từ trong chủ đề. Pre-A1 ưu tiên các khái niệm cụ thể, quen thuộc.
    private const TOPICS = [
        'Pre-A1' => ['mau-sac-hinh-dang', 'so-dem-thoi-gian', 'gia-dinh-con-nguoi', 'loi-noi-lich-su'],
        'A1' => ['dong-tu-hang-ngay', 'truong-hoc', 'ngay-tuan-thang-mua', 'tinh-tu-mieu-ta', 'gia-dinh-con-nguoi', 'loi-noi-lich-su'],
        'A2' => ['sinh-hoat-hang-ngay', 'con-vat', 'do-an', 'du-lich', 'quan-ao-phu-kien', 'dia-diem-trong-thanh-pho', 'mua-sam-tien-bac', 'so-thich-thoi-gian-ranh', 'co-the', 'tiec-sinh-nhat'],
        'B1' => ['cam-xuc-tinh-cach', 'nghe-nghiep', 'nha-hang-khach-san', 'van-phong-cong-so', 'the-thao', 'moi-truong', 'cong-nghe', 'am-nhac-nghe-thuat', 'suc-khoe-y-te', 'ngan-hang'],
        'B2' => ['phap-luat', 'ky-thuat-co-khi', 'quan-ly-du-an', 'bat-dong-san', 'nhan-su-tuyen-dung', 'marketing-so', 'van-hoa-viet-nam', 'vu-tru-khoa-hoc', 'y-khoa-dieu-duong'],
        'C1' => ['an-ninh-mang', 'cong-nghe-thong-tin', 'lap-trinh-phat-trien-phan-mem', 'dien-dien-tu', 'thiet-ke-do-hoa-ui-ux', 'thue-bao-cao-tai-chinh', 'sinh-vat-bien'],
    ];

    public static function learnerLevel(int $uid): array
    {
        $profile = mce_one('SELECT p.self_level, pa.title AS path_title, pa.level AS path_level FROM mce_profiles p LEFT JOIN mce_paths pa ON pa.id = p.path_id WHERE p.user_id = ?', [$uid]);
        $level = $profile['self_level'] ?? '';
        if (!isset(self::LEVELS[$level])) $level = $profile['path_level'] ?? '';
        return [isset(self::LEVELS[$level]) ? $level : 'Pre-A1', $profile['path_title'] ?? ''];
    }

    public function randomTopic(): never
    {
        header('Cache-Control: private, no-store');
        $user = current_user();
        if (!$user) auth_redirect('/login?next=/tai-khoan/hoc-tu-moi');
        [$level] = self::learnerLevel((int) $user['id']);
        $topics = array_diff(self::TOPICS[$level], [$_SESSION['last_topic'] ?? '']);
        $slug = $topics[array_rand($topics)];
        $_SESSION['last_topic'] = $slug;
        auth_redirect('/tu-vung/'.$slug);
    }

    public function index(): array
    {
        return [
            'view' => 'spage/home',
            'standalone' => true,
            'trialUrl' => '/luyen-dich-cau-tieng-anh#hoc-thu',
        ];
    }

    public static function spagePages(): array
    {
        static $pages;
        return $pages ??= json_decode(
            file_get_contents(APP_PATH.'/views/spage/library/index.json'),
            true,
            flags: JSON_THROW_ON_ERROR
        );
    }

    public static function libraryBreadcrumbs(string $path): array
    {
        $pages = self::spagePages();
        $labels = [
            '/tu-vung' => 'Từ vựng',
            '/bai-viet' => 'Bài viết',
            '/ngu-phap-tieng-anh' => 'Ngữ pháp',
            '/dong-tu-co-quy-tac' => 'Động từ có quy tắc',
            '/dong-tu-bat-quy-tac' => 'Động từ bất quy tắc',
            '/viet-thu-tieng-anh' => 'Viết thư tiếng Anh',
            '/viet-doan-van-tieng-anh' => 'Viết đoạn văn',
            '/ten-tieng-anh' => 'Tên tiếng Anh',
            '/phrasal-verb' => 'Phrasal verb',
        ];
        $crumbs = [['Trang chủ', '/']];
        $prefix = '';
        foreach (explode('/', trim($path, '/')) as $segment) {
            $prefix .= '/'.$segment;
            if (isset($pages[$prefix])) {
                $crumbs[] = [$labels[$prefix] ?? $pages[$prefix]['title'], $prefix];
            }
        }
        return $crumbs;
    }

    public static function spageLink(string $path): string
    {
        return match ($path) {
            '/', '/tu-vung', '/gioi-thieu', '/lien-he', '/login' => $path,
            '/privacy' => '/bao-mat',
            '/terms' => '/dieu-khoan',
            default => isset(self::spagePages()[$path]) || !str_starts_with($path, '/')
                ? $path
                : 'https://spage.vn'.$path,
        };
    }

    /**
     * Gộp trang trùng ý định tìm kiếm (chống ăn thịt từ khóa): URL cũ => URL giữ lại, chuyển 301.
     * Nguồn bài cũ lưu ở tools/articles/retired/.
     */
    public const REDIRECTS = [
        '/bai-viet/tong-hop-tu-vung-tieng-anh-ve-mau-sac' => '/tu-vung/mau-sac-hinh-dang',
        '/bai-viet/cach-viet-doan-van-tieng-anh-ve-gia-dinh' => '/viet-doan-van-tieng-anh/gia-dinh',
        '/bai-viet/tu-vung-tieng-anh-ve-gia-dinh' => '/tu-vung/gia-dinh-con-nguoi',
        '/bai-viet/cau-dieu-kien-loai-1' => '/ngu-phap-tieng-anh/cau-dieu-kien/cau-dieu-kien-loai-1',
        '/bai-viet/tu-vung-tieng-anh-ve-dong-vat-bien' => '/tu-vung/sinh-vat-bien',
        '/bai-viet/bang-chu-cai-tieng-anh' => '/bang-chu-cai-tieng-anh',
        '/bai-viet/tu-vung-tieng-anh-ve-cac-con-vat' => '/tu-vung/con-vat',
        // Trang tính năng không có thật (copy từ spage) đã gỡ: chuyển về trang gần nhất.
        '/luyen-noi-tieng-anh' => '/phat-am-tieng-anh',
        '/luyen-cong-thuc' => '/cong-thuc-tieng-anh',
        '/tin-tuc' => '/bai-viet',
        '/tin-tuc/tieng-anh-theo-nganh-nghe' => '/bai-viet',
    ];

    public function library(string $path): array
    {
        if (isset(self::REDIRECTS['/'.$path])) {
            header('Location: '.self::REDIRECTS['/'.$path], true, 301);
            exit;
        }
        $page = self::spagePages()['/'.$path] ?? null;
        // Mỗi chặng của lộ trình có URL riêng; cùng một trang, script chỉ hiện chặng đó.
        if (preg_match('~^(lo-trinh-hoc-tieng-anh-tu-con-so-0)/(so-0|a1|a2|b1|b2|c1)$~D', $path, $stage)) {
            $base = self::spagePages()['/'.$stage[1]] ?? null;
            if ($base === null) {
                return not_found();
            }
            $label = $stage[2] === 'so-0' ? 'Con số 0' : strtoupper($stage[2]);
            return [
                'view' => 'spage/library', 'standalone' => true, 'path' => '/'.$stage[1],
                'page' => ['title' => 'Chặng '.$label.' · '.($base['title'] ?? '')] + $base,
                'roadmapStage' => 'chang-'.$stage[2],
            ];
        }
        if ($path === 'tu-dien-viet-anh' || str_starts_with($path, 'tu-dien-viet-anh/')) {
            return $this->viEn($path);
        }
        if ($path === 'tu-dien' || str_starts_with($path, 'tu-dien/')) {
            return $this->dictionary($path);
        }
        if ($path === 'bai-viet' || str_starts_with($path, 'bai-viet/chu-de/')) {
            $pageNumber = filter_var($_GET['trang'] ?? 1, FILTER_VALIDATE_INT);
            $listing = $pageNumber ? Posts::renderListing('/'.$path, (int) $pageNumber) : null;
            if ($listing === null) {
                return not_found();
            }
            return [
                'view' => 'spage/library', 'standalone' => true, 'path' => '/'.$path, 'html' => $listing['html'],
                'page' => ['title' => $listing['title'], 'description' => $listing['description']],
                'canonicalPath' => $pageNumber > 1 ? '/'.$path.'?trang='.$pageNumber : null,
            ];
        }
        if (preg_match('~^bai-viet/([a-z0-9-]+)$~D', $path, $match) && ($post = Posts::find($match[1])) !== null) {
            if ($post['status'] !== 'published' && !self::isStaff()) {
                return not_found();
            }
            return [
                'view' => 'spage/library', 'standalone' => true, 'path' => '/'.$path, 'html' => Posts::renderArticle($post),
                'page' => ['title' => $post['title'], 'description' => $post['description']],
                'noindex' => $post['status'] !== 'published',
            ];
        }
        if ($page === null) {
            if (str_starts_with($path, 'tu-vung/')) {
                $wordSlug = substr($path, strlen('tu-vung/'));
                if (isset(self::dictionaryWords()[$wordSlug])) {
                    header('Location: /tu-dien/'.$wordSlug, true, 301);
                    exit;
                }
            }
            return not_found();
        }

        $pageNumber = filter_var($_GET['trang'] ?? 1, FILTER_VALIDATE_INT);
        if ($pageNumber > 1 && ($path === 'bai-viet' || str_starts_with($path, 'bai-viet/chu-de/'))) {
            $catalog = json_decode(
                file_get_contents(APP_PATH.'/views/spage/library/articles.json'),
                true,
                flags: JSON_THROW_ON_ERROR
            );
            $articles = $catalog['/'.$path] ?? [];
            $pageCount = (int) ceil(count($articles) / 24);
            if ($pageNumber > $pageCount) {
                return not_found();
            }

            return [
                'view' => 'spage/articles', 'standalone' => true, 'path' => '/'.$path, 'page' => $page,
                'articles' => array_slice($articles, ($pageNumber - 1) * 24, 24),
                'pageNumber' => $pageNumber, 'pageCount' => $pageCount,
            ];
        }

        return ['view' => 'spage/library', 'standalone' => true, 'path' => '/'.$path, 'page' => $page]
            + (in_array('/'.$path, self::NOINDEX_PAGES, true) ? ['noindex' => 'noindex,follow'] : []);
    }

    /** Trang tiện ích / không có nhu cầu tìm kiếm: noindex,follow và không đưa vào sitemap. */
    public const NOINDEX_PAGES = ['/cach-kiem-xu'];

    /**
     * Trang từ /tu-dien/<từ> mặc định noindex (nội dung mỏng). Thêm slug vào đây khi trang từ đó
     * đã được làm giàu nội dung (hoặc có nhiều lượt hiển thị trên Search Console) để cho index lại;
     * trang trong danh sách này cũng tự vào sitemap-tu-vung.xml.
     */
    public const DICTIONARY_INDEXABLE = [];

    /**
     * Sitemap con => các đoạn đầu của URL thuộc về nó (khớp đoạn đầu tiên của đường dẫn).
     * Trang không khớp nhóm nào rơi vào 'pages'.
     */
    public const SITEMAP_SECTIONS = [
        'ngu-phap' => ['ngu-phap-tieng-anh', 'bai-tap-tieng-anh', 'cong-thuc-tieng-anh', 'dong-tu-bat-quy-tac', 'dong-tu-co-quy-tac', 'phrasal-verb', 'phan-biet-tu-tieng-anh'],
        'tu-vung' => ['tu-vung', 'tu-vung-tieng-anh-theo-lop', '1000-tu-vung-tieng-anh-thong-dung', 'so-do-tu-duy-tu-vung-tieng-anh', 'ten-tieng-anh', 'cach-doc-so-tieng-anh', 'bang-chu-cai-tieng-anh', 'mau-chu-viet-tieng-anh', 'cac-thang-trong-tieng-anh', 'cac-thu-trong-tieng-anh'],
        'giao-tiep' => ['mau-cau-tieng-anh', '1000-cau-tieng-anh-giao-tiep', 'loi-chuc-tieng-anh', 'ngay-le', 'viet-doan-van-tieng-anh', 'viet-thu-tieng-anh'],
        'theo-lop' => ['tieng-anh-theo-lop', 'tieng-anh-theo-mon-hoc'],
        'bai-viet' => ['bai-viet'],
        'tro-choi' => ['tro-choi-hoc-tieng-anh', 'luyen-go-phim-10-ngon'],
    ];

    /**
     * URL đưa vào từng sitemap con: chỉ trang index được, canonical, trả 200.
     * @return array<string, array<string, ?string>> nhóm => [đường dẫn => lastmod (Y-m-d) hoặc null]
     */
    public static function sitemapGroups(): array
    {
        $groups = ['pages' => ['/' => null, '/dieu-khoan' => null, '/bao-mat' => null]] + array_fill_keys(array_keys(self::SITEMAP_SECTIONS), []);
        $sectionOf = [];
        foreach (self::SITEMAP_SECTIONS as $group => $segments) {
            foreach ($segments as $segment) $sectionOf[$segment] = $group;
        }
        $add = static function (string $path, ?string $lastmod) use (&$groups, $sectionOf): void {
            $first = explode('/', trim($path, '/'))[0];
            $group = str_starts_with($path, '/tu-dien/') ? 'tu-vung' : ($sectionOf[$first] ?? 'pages');
            $groups[$group][$path] = $lastmod;
        };
        $posts = [];
        try {
            foreach (Posts::catalog() as $post) $posts[$post['path']] = substr((string) ($post['updated'] ?? $post['published']), 0, 10);
        } catch (Throwable) {
            $posts = null; // Không đọc được CSDL: giữ nguyên danh sách bài tĩnh.
        }
        foreach (self::spagePages() as $path => $page) {
            if (in_array($path, self::NOINDEX_PAGES, true) || !empty($page['noindex'])) continue;
            if ($posts !== null && preg_match('~^/bai-viet/(?!chu-de/)[^/]+$~', $path)) continue; // lấy từ Posts bên dưới
            $add($path, $page['updated'] ?? null);
        }
        foreach ($posts ?? [] as $path => $lastmod) $add($path, $lastmod ?: null);
        foreach (range('a', 'z') as $letter) $add('/tu-dien/chu-'.$letter, null);
        // Nội dung Việt→Anh nằm trong trang /tu-dien/<từ> (noindex trừ DICTIONARY_INDEXABLE).
        foreach (self::DICTIONARY_INDEXABLE as $slug) {
            if (isset(self::dictionaryWords()[$slug])) $add('/tu-dien/'.$slug, null);
        }
        $groups['pages'] += ['/tu-dien' => null];
        return $groups;
    }

    /**
     * Các giao diện theo mùa. Mỗi lúc chỉ bật được một (lưu ở mce_settings.seasonal_theme),
     * nên bật giao diện này sẽ tự tắt giao diện kia.
     * Thêm giao diện mới: thêm một dòng ở đây + assets/spage/<khoá>.css và <khoá>.js.
     */
    public const THEMES = [
        'christmas' => ['name' => 'Giáng sinh', 'icon' => '🎄', 'art' => '/assets/spage/xmas-hat.svg', 'when' => 'Khoảng 1/12 – 31/12',
            'desc' => 'Tuyết rơi (người xem có nút ❄ để tắt), mũ Noel trên logo, dây đèn, lá nhựa ruồi và lời chúc Giáng sinh.'],
        'tet' => ['name' => 'Tết Nguyên đán', 'icon' => '🧧', 'art' => '/assets/spage/tet-lantern.svg', 'when' => 'Khoảng 2 tuần trước Tết – rằm tháng Giêng',
            'desc' => 'Hoa mai rơi (người xem có nút 🌼 để tắt), đèn lồng đỏ cạnh logo, viền đỏ vàng và lời chúc mừng năm mới.'],
    ];

    /** Giao diện theo mùa đang bật trong Quản trị ('' nếu không dùng). */
    public static function season(): string
    {
        $season = mce_setting('seasonal_theme', '');
        return isset(self::THEMES[$season]) ? $season : '';
    }

    public static function seasonAssets(callable $asset): string
    {
        $season = self::season();
        return $season === '' ? '' : '<link rel="stylesheet" href="'.h($asset('/assets/spage/'.$season.'.css')).'">'
            .'<script src="'.h($asset('/assets/spage/'.$season.'.js')).'" defer></script>';
    }

    public static function isStaff(): bool
    {
        try {
            return current_user() !== null && in_array(mce_role(), ['editor', 'admin'], true);
        } catch (Throwable) {
            return false;
        }
    }

    public static function dictionaryWords(): array
    {
        static $words;
        return $words ??= json_decode(
            file_get_contents(APP_PATH.'/views/spage/library/dictionary.json'),
            true,
            flags: JSON_THROW_ON_ERROR
        );
    }

    /**
     * FAQPage JSON-LD từ khối "Câu hỏi thường gặp" / "Hỏi đáp" của trang (các <details><summary>).
     * Chỉ lấy câu hỏi (<details>/<summary> hoặc <dt>/<dd>) nằm sau tiêu đề h2 đó và trước h2 kế tiếp.
     */
    public static function faqJsonLd(string $html): ?array
    {
        if (!preg_match('~<h2\b[^>]*>(?:(?!</h2>).)*(?:Câu hỏi thường gặp|Hỏi đáp|Hỏi &amp; đáp)(?:(?!</h2>).)*</h2>(.*?)(?=<h2\b|$)~su', $html, $block)) {
            return null;
        }
        preg_match_all('~<details\b[^>]*>\s*<summary\b[^>]*>(.*?)</summary>(.*?)</details>|<dt\b[^>]*>(.*?)</dt>\s*<dd\b[^>]*>(.*?)</dd>~su', $block[1], $matches, PREG_SET_ORDER);
        $items = array_map(static fn(array $m): array => ($m[3] ?? '') !== '' ? [null, $m[3], $m[4]] : [null, $m[1], $m[2]], $matches);
        $text = static fn(string $markup): string => trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags(str_replace(['</p>', '<br>', '</li>'], [' ', ' ', '; '], $markup)), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
        $questions = [];
        foreach ($items as [, $question, $answer]) {
            $question = $text($question);
            $answer = $text($answer);
            if ($question !== '' && $answer !== '') {
                $questions[] = ['@type' => 'Question', 'name' => $question, 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $answer]];
            }
        }
        return $questions ? ['@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => $questions] : null;
    }

    /**
     * Từ điển Việt → Anh: /tu-dien-viet-anh/<slug-tiếng-việt> trả lời "X tiếng Anh là gì".
     * Dữ liệu: views/spage/library/vi-en.json (tạo bằng tools/seo/vi-en/publish.py, đã qua kiểm tra chất lượng).
     */
    public static function viEnEntries(): array
    {
        static $entries;
        if ($entries === null) {
            $file = APP_PATH.'/views/spage/library/vi-en.json';
            $entries = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        }
        return $entries;
    }

    /**
     * Phần chi tiết của trang /tu-dien/<từ>: phát âm, nghĩa theo từ loại, ví dụ, dạng từ, cụm từ...
     * Dữ liệu: views/spage/library/dictionary-details/<chữ cái đầu>.json ({slug: {...}}), schema và
     * kiểm tra ở tools/seo/dictionary-details/. Từ chưa có dữ liệu thì trả về [] và trang chỉ hiện nghĩa ngắn.
     */
    public static function dictionaryDetail(string $slug): array
    {
        static $shards = [];
        $key = preg_match('/^[a-z]/', $slug) ? $slug[0] : '0';
        if (!array_key_exists($key, $shards)) {
            $file = APP_PATH.'/views/spage/library/dictionary-details/'.$key.'.json';
            $shards[$key] = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        }
        $detail = $shards[$key][$slug] ?? [];
        return is_array($detail) ? $detail : [];
    }

    /** Các mục Việt→Anh ({slug: entry}) có đáp án là từ tiếng Anh này: hiển thị ngay trên trang /tu-dien/<từ>. */
    public static function viEnByEnglish(string $englishSlug): array
    {
        static $map;
        if ($map === null) {
            $map = [];
            foreach (self::viEnEntries() as $slug => $entry) {
                foreach ($entry['answers'] as $answer) {
                    if (!empty($answer['slug'])) $map[$answer['slug']][$slug] = $entry;
                }
            }
        }
        return $map[$englishSlug] ?? [];
    }

    /**
     * URL Việt→Anh cũ /tu-dien-viet-anh[/<slug>]: nội dung đã gộp vào trang /tu-dien/<từ tiếng Anh>,
     * nên chuyển hướng 301 về đó (trang chủ mục về /tu-dien).
     */
    private function viEn(string $path): array
    {
        $target = '/tu-dien';
        if ($path !== 'tu-dien-viet-anh') {
            $entry = self::viEnEntries()[substr($path, strlen('tu-dien-viet-anh/'))] ?? null;
            $slug = $entry ? self::viEnHome($entry) : null;
            if ($slug === null) {
                return not_found();
            }
            $target .= '/'.$slug;
        }
        header('Location: '.$target, true, 301);
        exit;
    }

    /** Trang /tu-dien chứa mục Việt→Anh: đáp án đầu tiên có trong dictionary.json. */
    public static function viEnHome(array $entry): ?string
    {
        foreach ($entry['answers'] ?? [] as $answer) {
            if (!empty($answer['slug']) && isset(self::dictionaryWords()[$answer['slug']])) {
                return $answer['slug'];
            }
        }
        return null;
    }

    /** Khoá sắp xếp tiếng Việt đơn giản: bỏ dấu, đ → d. */
    public static function viSortKey(string $text): string
    {
        $plain = str_replace(['đ', 'Đ'], ['d', 'D'], $text);
        $plain = class_exists(Normalizer::class) ? preg_replace('/\p{Mn}+/u', '', Normalizer::normalize($plain, Normalizer::FORM_D)) : $plain;
        return mb_strtolower((string) $plain);
    }

    /** Slug các từ trong trang 1000 từ thông dụng, theo thứ tự thông dụng. */
    public static function commonWordSlugs(): array
    {
        static $slugs;
        if ($slugs === null) {
            $html = (string) @file_get_contents(APP_PATH.'/views/spage/library/1000-tu-vung-tieng-anh-thong-dung.html');
            preg_match_all('~href="/tu-dien/([a-z0-9-]+)"~', $html, $match);
            $slugs = array_values(array_unique($match[1]));
        }
        return $slugs;
    }

    private function dictionary(string $path): array
    {
        $words = self::dictionaryWords();
        $query = $_GET['q'] ?? '';
        $query = is_string($query) ? trim(mb_substr($query, 0, 80)) : '';
        $letter = '';
        $word = null;
        $related = [];

        if (preg_match('#^tu-dien/chu/([a-z])$#', $path, $parts)) {
            // URL cũ nhiều cấp -> /tu-dien/chu-<x> (giữ tham số trang/tìm kiếm).
            $query = http_build_query(array_intersect_key($_GET, ['trang' => 1, 'q' => 1]));
            header('Location: /tu-dien/chu-'.$parts[1].($query !== '' ? '?'.$query : ''), true, 301);
            exit;
        }
        if (preg_match('#^tu-dien/chu-([a-z])$#', $path, $parts)) {
            $letter = $parts[1];
        } elseif ($path !== 'tu-dien') {
            $slug = substr($path, strlen('tu-dien/'));
            $word = $words[$slug] ?? null;
            if ($word === null) {
                return not_found();
            }
            $slugs = array_keys($words);
            $position = (int) array_search($slug, $slugs, true);
            $start = max(0, min($position - 6, count($slugs) - 13));
            foreach (array_slice($slugs, $start, 13) as $neighbour) {
                if ($neighbour !== $slug) {
                    $related[$neighbour] = $words[$neighbour];
                }
            }
        }

        if ($word === null) {
            $words = array_filter(
                $words,
                static fn(array $entry): bool => ($letter === '' || strtolower($entry[0][0]) === $letter)
                    && ($query === '' || mb_stripos($entry[0].' '.$entry[1], $query) !== false)
            );
        }

        $common = $long = [];
        if ($letter !== '' && $query === '') {
            foreach (self::commonWordSlugs() as $slug) {
                if (isset($words[$slug]) && count($common) < 24) $common[$slug] = $words[$slug];
            }
            $single = array_filter($words, static fn(array $entry): bool => preg_match('/^[a-z]{9,}$/D', $entry[0]) === 1);
            uksort($single, static fn(string $a, string $b): int => strlen($single[$b][0]) <=> strlen($single[$a][0]) ?: strcmp($a, $b));
            $long = count($words) >= 40 ? array_slice($single, 0, 12, true) : [];
        }

        $perPage = 100;
        $pageCount = max(1, (int) ceil(count($words) / $perPage));
        $page = filter_var($_GET['trang'] ?? 1, FILTER_VALIDATE_INT);
        $page = max(1, min($pageCount, $page ?: 1));

        return [
            'view' => 'spage/dictionary',
            'standalone' => true,
            'path' => '/'.$path,
            'words' => $word === null ? array_slice($words, ($page - 1) * $perPage, $perPage, true) : [],
            'pageNumber' => $page,
            'pageCount' => $pageCount,
            'word' => $word,
            'related' => $related,
            'letter' => $letter,
            'query' => $query,
            'total' => $word === null ? count($words) : 0,
            'common' => $common,
            'long' => $long,
        ];
    }

    public function redirectOldPublicPage(string $section, string $slug = ''): never
    {
        $destination = match ($section) {
            'lo-trinh', 'courses' => '/lo-trinh-hoc-tieng-anh-tu-con-so-0',
            'kien-thuc' => isset(self::spagePages()['/bai-viet/'.$slug]) ? '/bai-viet/'.$slug : '/bai-viet',
            'listening' => '/luyen-nghe-tieng-anh',
            'placement', 'kiem-tra-dau-vao' => '/kiem-tra-trinh-do-tieng-anh',
            'toeic' => '/bai-tap-tieng-anh',
            'chu-de' => isset(self::spagePages()['/tu-vung/'.$slug]) ? '/tu-vung/'.$slug : '/tu-vung',
            'privacy' => '/bao-mat',
            'terms' => '/dieu-khoan',
        };
        header('Location: '.$destination, true, 301);
        exit;
    }

    public function redirectPreview(): never
    {
        header('Location: /', true, 301);
        exit;
    }
}
