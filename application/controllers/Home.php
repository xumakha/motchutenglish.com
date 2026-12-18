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

    public function library(string $path): array
    {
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

        return ['view' => 'spage/library', 'standalone' => true, 'path' => '/'.$path, 'page' => $page];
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

    private function dictionary(string $path): array
    {
        $words = self::dictionaryWords();
        $query = $_GET['q'] ?? '';
        $query = is_string($query) ? trim(mb_substr($query, 0, 80)) : '';
        $letter = '';
        $word = null;
        $related = [];

        if (preg_match('#^tu-dien/chu/([a-z])$#', $path, $parts)) {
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
