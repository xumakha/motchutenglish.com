<?php
declare(strict_types=1);
/**
 * Nối thư viện mới (trang tĩnh: từ vựng, từ điển, trò chơi) với phần học sau đăng nhập
 * (Sổ từ vựng, lịch ôn, phút học, chuỗi ngày, nhiệm vụ).
 * Mọi dữ liệu từ vựng đều tra ở máy chủ từ dictionary.json và trang gốc; không tin nội dung trình duyệt gửi lên.
 */
final class LibrarySync {
    public const GAMES = [
        'typing' => ['Bắn thiên thạch', '/tro-choi-hoc-tieng-anh/game-go-phim-ban-tu-vung', '🚀'],
        'scramble' => ['Xếp chữ', '/tro-choi-hoc-tieng-anh/game-xep-chu-tieng-anh', '🔠'],
        'wordle' => ['Đoán từ', '/tro-choi-hoc-tieng-anh/doan-tu-tieng-anh-wordle', '🔎'],
        'parrot' => ['Cứu chú vẹt', '/tro-choi-hoc-tieng-anh/game-treo-co-tieng-anh', '🦜'],
        'match' => ['Ghép cặp', '/tro-choi-hoc-tieng-anh/game-lat-the-ghep-cap', '🃏'],
        'abc' => ['Bé học ABC', '/tro-choi-hoc-tieng-anh/bang-chu-cai-abc', '🔤'],
        'ladder' => ['Leo thang 15 câu', '/tro-choi-hoc-tieng-anh/ai-la-trieu-phu-tieng-anh', '🪜'],
        'balloons' => ['Bóng bay từ vựng', '/tro-choi-hoc-tieng-anh/bong-bay-tu-vung', '🎈'],
        'listen' => ['Nghe nhanh đoán từ', '/tro-choi-hoc-tieng-anh/game-nghe-tieng-anh', '🎧'],
        'sprint' => ['Đua 60 giây', '/tro-choi-hoc-tieng-anh/dua-60-giay', '⏱️'],
        'crossword' => ['Ô chữ mini', '/tro-choi-hoc-tieng-anh/o-chu-tieng-anh', '🧩'],
        'keyword' => ['Giải mã ô chữ', '/tro-choi-hoc-tieng-anh/giai-ma-o-chu', '🔑'],
        'picture' => ['Nghe và chạm hình', '/tro-choi-hoc-tieng-anh/nghe-va-cham-hinh', '🖼️'],
        'math' => ['Đua tính nhẩm', '/tro-choi-hoc-tieng-anh/game-tinh-nham-tieng-anh', '🧮'],
        'runner' => ['Khủng long chạy', '/tro-choi-hoc-tieng-anh/khung-long-chay', '🦖'],
        'town' => ['Phố Tiếng Anh', '/tro-choi-hoc-tieng-anh/thi-tran-tieng-anh-3d', '🗺️'],
        'world' => ['Vòng quanh thế giới', '/tro-choi-hoc-tieng-anh/vong-quanh-the-gioi-3d', '🌏'],
        'drive' => ['Lái Xe Tiếng Anh', '/tro-choi-hoc-tieng-anh/lai-xe-theo-chi-duong', '🚗'],
    ];
    private const PREFIX = 'lib-';

    /** Slug từ trong từ điển → slug lưu trong mce_vocabulary. */
    public static function senseSlug(string $slug): string { return self::PREFIX.$slug; }
    public static function isLibrarySense(array $v): bool { return str_starts_with((string) $v['slug'], self::PREFIX); }
    public static function wordSlug(array $v): string { return substr((string) $v['slug'], strlen(self::PREFIX)); }

    private static function validSlug(mixed $slug): string {
        if (!is_string($slug) || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $slug) || strlen($slug) > 140) throw new ProductError(422, 'Từ không hợp lệ.');
        return $slug;
    }

    /** Chỉ nhận đường dẫn là một trang có thật của thư viện. */
    public static function libraryPage(mixed $path): ?array {
        if (!is_string($path) || $path === '' || $path[0] !== '/') return null;
        $page = Home::spagePages()[$path] ?? null;
        return $page && !empty($page['file']) ? $page + ['path' => $path] : null;
    }

    /** Lấy phiên âm, từ loại, câu ví dụ của từ trong thẻ từ trên trang gốc (nếu có). */
    private static function cardDetails(string $slug, ?array $page): array {
        if (!$page) return [];
        $file = APP_PATH.'/views/spage/library/'.basename((string) $page['file']);
        if (!is_file($file)) return [];
        $html = (string) file_get_contents($file);
        $at = strpos($html, 'href="/tu-dien/'.$slug.'"');
        if ($at === false) return [];
        $start = strrpos(substr($html, 0, $at), '<li');
        $end = strpos($html, '</li>', $at);
        if ($start === false || $end === false) return [];
        $card = substr($html, $start, $end - $start);
        $text = static fn(string $s): string => trim(html_entity_decode(strip_tags($s), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        $out = [];
        if (preg_match('#lang="en">[^<]*</a><span>(.*?)</span>#s', $card, $m)) $out['ipa'] = $text($m[1]);
        if (preg_match('#<span class="small bold">(.*?)</span>#s', $card, $m)) $out['pos'] = rtrim($text($m[1]), " ·");
        if (preg_match('#<p class="small subtle"><span lang="en">(.*?)</span><span>(.*?)</span>#s', $card, $m)) { $out['example'] = $text($m[1]); $out['translation'] = $text($m[2]); }
        return $out;
    }

    /** Bảo đảm từ có một dòng trong mce_vocabulary (status 'library', không hiện ở danh sách công khai cũ). */
    public static function ensureSense(string $slug, mixed $fromPath): array {
        $slug = self::validSlug($slug);
        $entry = Home::dictionaryWords()[$slug] ?? null;
        if (!$entry) throw new ProductError(404, 'Không tìm thấy từ trong từ điển.');
        $page = self::libraryPage($fromPath);
        $existing = mce_one('SELECT * FROM mce_vocabulary WHERE slug=?', [self::senseSlug($slug)]);
        if ($existing && ($existing['example'] !== '' || !$page)) return $existing;
        $d = self::cardDetails($slug, $page);
        $topic = $page ? mb_substr($page['path'], 0, 100) : '/tu-dien';
        $values = [mb_substr((string) $entry[0], 0, 150), mb_substr($d['ipa'] ?? '', 0, 150), mb_substr($d['pos'] ?? '', 0, 60), $topic,
            (string) $entry[1], $d['example'] ?? '', $d['translation'] ?? ''];
        if ($existing) {
            mce_query('UPDATE mce_vocabulary SET lemma=?,ipa=?,part_of_speech=?,topic=?,meaning=?,example=?,translation=? WHERE id=?', [...$values, $existing['id']]);
        } else {
            mce_query("INSERT INTO mce_vocabulary(slug,lemma,ipa,part_of_speech,topic,meaning,example,translation,level,status) VALUES (?,?,?,?,?,?,?,?,'A1','library') ON DUPLICATE KEY UPDATE slug=slug",
                [self::senseSlug($slug), ...$values]);
        }
        return mce_one('SELECT * FROM mce_vocabulary WHERE slug=?', [self::senseSlug($slug)]);
    }

    public static function snapshot(array $v): array {
        return ['front' => $v['lemma'], 'back' => $v['meaning'], 'ipa' => $v['ipa'], 'partOfSpeech' => $v['part_of_speech'],
            'example' => $v['example'], 'translation' => $v['translation'], 'audioId' => null, 'speak' => $v['lemma']];
    }

    public static function saveWord(int $uid, array $d): array {
        mce_limit('library-save', 300, 900);
        return mce_transaction(function () use ($uid, $d) {
            Motivation::lock($uid);
            $v = self::ensureSense((string) ($d['slug'] ?? ''), $d['from'] ?? null);
            mce_query('INSERT INTO mce_user_vocabulary(user_id,sense_id,notes,hidden) VALUES (?,?,?,0) ON DUPLICATE KEY UPDATE hidden=0', [$uid, $v['id'], '']);
            if (!array_key_exists('review', $d) || !empty($d['review'])) Review::add($uid, 'sense:'.$v['id'], self::snapshot($v));
            mce_event('vocab:'.$uid.':'.$v['id'], 'vocabulary_saved', 'sense:'.$v['id'], $uid);
            return ['saved' => true, 'slug' => self::wordSlug($v), 'count' => self::savedCount($uid)];
        });
    }

    public static function removeWord(int $uid, array $d): array {
        $slug = self::validSlug($d['slug'] ?? '');
        return mce_transaction(function () use ($uid, $slug) {
            Motivation::lock($uid);
            $v = mce_one('SELECT id FROM mce_vocabulary WHERE slug=?', [self::senseSlug($slug)]);
            if ($v) {
                mce_query('DELETE FROM mce_user_vocabulary WHERE user_id=? AND sense_id=?', [$uid, $v['id']]);
                mce_query('UPDATE mce_review_cards SET hidden=1,revision=revision+1 WHERE user_id=? AND target_key=?', [$uid, 'sense:'.$v['id']]);
            }
            return ['saved' => false, 'slug' => $slug, 'count' => self::savedCount($uid)];
        });
    }

    public static function savedCount(int $uid): int {
        return (int) mce_query('SELECT COUNT(*) FROM mce_user_vocabulary WHERE user_id=?', [$uid])->fetchColumn();
    }

    /** Slug các từ thư viện người dùng đã lưu (để tô nút ☆ trên trang). */
    public static function savedSlugs(int $uid): array {
        $rows = mce_all("SELECT v.slug FROM mce_user_vocabulary uv JOIN mce_vocabulary v ON v.id=uv.sense_id WHERE uv.user_id=? AND v.slug LIKE 'lib-%' ORDER BY uv.created_at DESC LIMIT 20000", [$uid]);
        return array_map(static fn(array $r): string => substr($r['slug'], strlen(self::PREFIX)), $rows);
    }

    /** Phút học: trình duyệt gửi tín hiệu khoảng 30 giây/lần khi người học đang tương tác. Không thể cộng nhanh hơn thời gian thực. */
    public static function pulse(int $uid): array {
        mce_limit('library-pulse', 200, 900);
        return mce_transaction(function () use ($uid) {
            $p = Motivation::lock($uid);
            $day = Motivation::day($p);
            $time = mce_one('SELECT * FROM mce_active_time WHERE user_id=? AND local_date=? FOR UPDATE', [$uid, $day]);
            $delta = 30;
            if ($time) {
                $gap = time() - (new DateTimeImmutable($time['last_pulse'], new DateTimeZone('UTC')))->getTimestamp();
                $delta = $gap <= 45 ? max(0, min(30, $gap)) : 30;
            }
            mce_query('INSERT INTO mce_active_time(user_id,local_date,seconds,last_pulse) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE seconds=seconds+VALUES(seconds),last_pulse=VALUES(last_pulse)', [$uid, $day, $delta, mce_sqltime()]);
            return ['todaySeconds' => (int) ($time['seconds'] ?? 0) + $delta];
        });
    }

    /** Kết thúc một ván game: lưu kỷ lục theo tài khoản, tính ngày học cho chuỗi, cộng nhiệm vụ. */
    public static function gameResult(int $uid, array $d): array {
        mce_limit('library-game', 120, 900);
        $game = (string) ($d['game'] ?? '');
        if (!isset(self::GAMES[$game])) throw new ProductError(422, 'Trò chơi không hợp lệ.');
        $variant = (string) ($d['variant'] ?? '');
        if (!preg_match('/^[a-z0-9-]{0,20}$/D', $variant)) throw new ProductError(422, 'Chế độ chơi không hợp lệ.');
        $score = filter_var($d['score'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 10000000]]);
        if ($score === false) throw new ProductError(422, 'Điểm không hợp lệ.');
        $lower = $game === 'match';
        return mce_transaction(function () use ($uid, $game, $variant, $score, $lower) {
            $p = Motivation::lock($uid);
            $row = mce_one('SELECT * FROM mce_game_scores WHERE user_id=? AND game=? AND variant=? FOR UPDATE', [$uid, $game, $variant]);
            $isBest = !$row || ($lower ? $score < (int) $row['best'] : $score > (int) $row['best']);
            if ($row) {
                mce_query('UPDATE mce_game_scores SET best=?,last_score=?,plays=plays+1,updated_at=? WHERE user_id=? AND game=? AND variant=?',
                    [$isBest ? $score : (int) $row['best'], $score, mce_sqltime(), $uid, $game, $variant]);
            } else {
                mce_query('INSERT INTO mce_game_scores(user_id,game,variant,best,last_score,plays,updated_at) VALUES (?,?,?,?,?,1,?)', [$uid, $game, $variant, $score, $score, mce_sqltime()]);
            }
            $streak = Motivation::streak($uid, $p, true);
            if ($p['gamification']) {
                Motivation::quests($uid, $p);
                Motivation::questEvent($uid, $p, 'game', 'game:'.$game.':'.mce_sqltime());
            }
            mce_event('game:'.$uid.':'.$game.':'.bin2hex(random_bytes(6)), 'game_finished', $game, $uid);
            return ['best' => $isBest ? $score : (int) $row['best'], 'isBest' => $isBest, 'streak' => (int) $streak['current_streak']];
        });
    }

    public static function gameRecords(int $uid): array {
        return mce_all('SELECT game,variant,best,plays,updated_at FROM mce_game_scores WHERE user_id=? ORDER BY updated_at DESC', [$uid]);
    }

    /** Gợi ý hôm nay: đổi theo ngày, khác nhau giữa người học. */
    public static function suggestions(int $uid, string $day): array {
        $pages = Home::spagePages();
        $pick = static function (string $prefix, int $n) use ($pages, $uid, $day): array {
            $list = array_values(array_filter(array_keys($pages), static fn(string $p): bool => str_starts_with($p, $prefix) && substr_count($p, '/') === 2));
            if (!$list) return [];
            $seed = crc32($uid.'|'.$day.'|'.$prefix);
            $out = [];
            for ($i = 0; $i < min($n, count($list)); $i++) {
                $path = $list[($seed + $i * 7919) % count($list)];
                $out[$path] = ['path' => $path, 'title' => self::shortTitle($pages[$path]['title'] ?? $path)];
            }
            return array_values($out);
        };
        $games = array_keys(self::GAMES);
        $game = $games[crc32($uid.'|'.$day) % count($games)];
        return ['topics' => $pick('/tu-vung/', 3), 'grammar' => $pick('/ngu-phap-tieng-anh/', 2), 'game' => $game];
    }

    public static function shortTitle(string $title): string {
        $title = preg_replace('/\s*[|:–-]\s*Một Chút English.*$/u', '', $title) ?? $title;
        return mb_strimwidth($title, 0, 80, '…');
    }

    /** Tìm trong toàn bộ thư viện mới: tên trang + từ điển. */
    public static function search(string $q, int $limit = 60): array {
        $needle = mb_strtolower(trim($q));
        if ($needle === '') return [];
        $fold = static function (string $s): string {
            if (class_exists('Normalizer')) { $n = Normalizer::normalize($s, Normalizer::FORM_D); if (is_string($n)) $s = (string) preg_replace('/\p{Mn}+/u', '', $n); }
            return mb_strtolower(str_replace(['đ', 'Đ'], ['d', 'D'], $s));
        };
        $plain = $fold($needle);
        $matches = [];
        $type = static fn(string $path): string => match (explode('/', $path)[1] ?? '') {
            'tu-vung' => 'Chủ đề từ vựng', 'ngu-phap-tieng-anh' => 'Ngữ pháp', 'bai-viet' => 'Bài viết', 'tro-choi-hoc-tieng-anh' => 'Trò chơi',
            'bai-tap-tieng-anh' => 'Bài tập', 'phrasal-verb' => 'Phrasal verb', 'dong-tu-bat-quy-tac', 'dong-tu-co-quy-tac' => 'Động từ',
            default => 'Trang học',
        };
        foreach (Home::spagePages() as $path => $page) {
            $hay = (string) ($page['title'] ?? '').' '.(string) ($page['description'] ?? '');
            $hit = mb_stripos($hay, $needle) !== false || str_contains($fold($hay), $plain);
            if ($hit) $matches[] = ['title' => self::shortTitle((string) $page['title']), 'url' => $path, 'type' => $type($path),
                'rank' => str_contains($fold((string) $page['title']), $plain) ? 0 : 1];
        }
        foreach (Home::dictionaryWords() as $slug => [$word, $meaning]) {
            $w = mb_strtolower($word);
            if ($w === $needle || str_starts_with($w, $needle) || mb_stripos($meaning, $needle) !== false) {
                $matches[] = ['title' => $word.' — '.$meaning, 'url' => '/tu-dien/'.$slug, 'type' => 'Từ điển', 'rank' => $w === $needle ? -1 : (str_starts_with($w, $needle) ? 0 : 2)];
            }
            if (count($matches) > 400) break;
        }
        usort($matches, static fn(array $a, array $b): int => $a['rank'] <=> $b['rank']);
        return array_slice($matches, 0, $limit);
    }

    /** Lộ trình từ con số 0: các chặng và khoá mục dạng "chang-a1:3". */
    public const ROADMAP_LEVELS = ['chang-so-0', 'chang-a1', 'chang-a2', 'chang-b1', 'chang-b2', 'chang-c1'];

    public static function roadmap(int $uid): array {
        $row = mce_one('SELECT level,done,time_log,quiz,updated_at FROM mce_roadmap_progress WHERE user_id=?', [$uid]);
        if (!$row) return ['level' => '', 'done' => (object) [], 'time' => ['days' => (object) [], 'levels' => (object) []], 'quiz' => (object) []];
        $json = static fn(?string $v): array => is_array($x = json_decode((string) $v, true)) ? $x : [];
        $time = $json($row['time_log']);
        return [
            'level' => (string) $row['level'],
            'done' => $json($row['done']) ?: (object) [],
            'time' => ['days' => ($time['days'] ?? []) ?: (object) [], 'levels' => ($time['levels'] ?? []) ?: (object) []],
            'quiz' => $json($row['quiz']) ?: (object) [],
            'updatedAt' => $row['updated_at'],
        ];
    }

    /** Nhận trình độ, mục đã xong (khoá → ngày), thời gian học (giây) và điểm thi vượt chặng. */
    public static function saveRoadmap(int $uid, array $d): array {
        $level = (string) ($d['level'] ?? '');
        if ($level !== '' && !in_array($level, self::ROADMAP_LEVELS, true)) throw new ProductError(422, 'Trình độ không hợp lệ.');
        $isDay = static fn(mixed $v): bool => is_string($v) && (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/D', $v);
        $done = [];
        foreach ((is_array($d['done'] ?? null) ? $d['done'] : []) as $key => $day) {
            if (count($done) >= 300) break;
            if (!is_string($key) || !preg_match('/^chang-(?:so-0|a1|a2|b1|b2|c1):\d{1,2}$/D', $key)) continue;
            $done[$key] = $isDay($day) ? $day : gmdate('Y-m-d');
        }
        $time = ['days' => [], 'levels' => []];
        $t = is_array($d['time'] ?? null) ? $d['time'] : [];
        foreach ((is_array($t['days'] ?? null) ? $t['days'] : []) as $day => $sec) {
            if ($isDay($day) && is_numeric($sec)) $time['days'][$day] = max(0, min(86400, (int) $sec));
        }
        ksort($time['days']);
        $time['days'] = array_slice($time['days'], -120, null, true);
        foreach ((is_array($t['levels'] ?? null) ? $t['levels'] : []) as $key => $sec) {
            if (in_array($key, self::ROADMAP_LEVELS, true) && is_numeric($sec)) $time['levels'][$key] = max(0, min(50000000, (int) $sec));
        }
        $quiz = [];
        foreach ((is_array($d['quiz'] ?? null) ? $d['quiz'] : []) as $key => $q) {
            if (!in_array($key, self::ROADMAP_LEVELS, true) || !is_array($q)) continue;
            $quiz[$key] = ['best' => max(0, min(10, (int) ($q['best'] ?? 0))), 'date' => $isDay($q['date'] ?? null) ? $q['date'] : gmdate('Y-m-d')];
        }
        $enc = static fn(array $v): string => json_encode($v, JSON_UNESCAPED_SLASHES);
        mce_query('INSERT INTO mce_roadmap_progress(user_id,level,done,time_log,quiz,updated_at) VALUES (?,?,?,?,?,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE level=VALUES(level),done=VALUES(done),time_log=VALUES(time_log),quiz=VALUES(quiz),updated_at=VALUES(updated_at)',
            [$uid, $level, $enc($done), $enc($time), $enc($quiz)]);
        return ['saved' => true, 'count' => count($done)];
    }
}
