<?php
declare(strict_types=1);

/**
 * Bài viết /bai-viet.
 *
 * Có hai nguồn: bài tĩnh (tools/articles/build.py sinh ra trong views/spage/library) và bài soạn
 * trong trang quản trị (bảng mce_posts). Bài trong bảng thay thế bài tĩnh cùng slug; trạng thái
 * "hidden" dùng để ẩn một bài tĩnh. Khi cơ sở dữ liệu lỗi, trang vẫn hiển thị bài tĩnh.
 */
final class Posts
{
    public const CATEGORIES = [
        'tu-vung' => ['Từ vựng', '📚', '/assets/spage/library/1f4da.svg', 'blue', 'Bài viết từ vựng tiếng Anh', 'Từ vựng theo chủ đề, có phiên âm, ví dụ và mẹo nhớ.'],
        'ngu-phap' => ['Ngữ pháp', '🧩', '/assets/spage/library/1f9e9.svg', '', 'Bài viết ngữ pháp tiếng Anh', 'Ngữ pháp giải thích bằng tiếng Việt, đi từ ví dụ đến quy tắc.'],
        'giao-tiep' => ['Giao tiếp', '💬', '/assets/spage/library/1f4ac.svg', '', 'Bài viết giao tiếp tiếng Anh', 'Mẫu câu dùng được ngay và cách tự luyện nói, luyện nghe.'],
        'viet' => ['Luyện viết', '✍️', '/assets/spage/270d.svg', 'yellow', 'Bài viết luyện viết tiếng Anh', 'Dàn ý, câu mẫu và bài viết tham khảo từ dễ đến khó.'],
        'doc-hieu' => ['Đọc hiểu', '📖', '/assets/spage/library/1f4d6.svg', '', 'Bài viết đọc hiểu tiếng Anh', 'Bài đọc ngắn có câu hỏi và giải thích.'],
    ];
    public const LEVELS = ['A1' => 'Mới bắt đầu', 'A2' => 'Sơ cấp', 'B1' => 'Trung cấp', 'B2' => 'Trung cao cấp'];
    public const STATUSES = ['draft' => 'Bản nháp', 'published' => 'Đã đăng', 'hidden' => 'Đang ẩn'];
    private const PER_PAGE = 24;
    private const TAGS = ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'u', 's', 'a', 'br', 'table', 'thead',
        'tbody', 'tr', 'th', 'td', 'blockquote', 'details', 'summary', 'span', 'code', 'mark', 'sub', 'sup', 'figure', 'figcaption', 'img'];
    private const DROP = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'svg', 'math',
        'template', 'noscript', 'link', 'meta', 'base', 'frame', 'frameset', 'video', 'audio', 'canvas', 'head', 'title'];

    private static ?array $rows = null;

    /** Các dòng trong bảng, theo slug. Rỗng nếu chưa có bảng hoặc cơ sở dữ liệu lỗi. */
    public static function rows(): array
    {
        if (self::$rows === null) {
            try {
                self::$rows = [];
                foreach (mce_all('SELECT * FROM mce_posts') as $row) self::$rows[$row['slug']] = $row;
            } catch (Throwable) {
                self::$rows = [];
            }
        }
        return self::$rows;
    }

    public static function find(string $slug): ?array
    {
        return self::rows()[$slug] ?? null;
    }

    private static function staticEntries(): array
    {
        static $entries;
        if ($entries === null) {
            $catalog = json_decode((string) file_get_contents(APP_PATH.'/views/spage/library/articles.json'), true) ?: [];
            $entries = [];
            foreach ($catalog['/bai-viet'] ?? [] as $a) {
                $slug = substr($a['path'], strlen('/bai-viet/'));
                $entries[$slug] = [
                    'slug' => $slug, 'path' => $a['path'], 'title' => $a['title'], 'description' => $a['description'],
                    'category' => $a['category'] ?? 'ngu-phap', 'level' => $a['level'] ?? 'A2', 'minutes' => (int) ($a['minutes'] ?? 5),
                    'published' => $a['published'], 'source' => 'static', 'status' => 'published', 'edited' => false,
                ];
            }
        }
        return $entries;
    }

    /** Danh sách bài (mới nhất trước). $all = cả nháp và bài ẩn, dùng cho trang quản trị. */
    public static function catalog(bool $all = false): array
    {
        $items = self::staticEntries();
        foreach (self::rows() as $slug => $row) {
            $items[$slug] = [
                'slug' => $slug, 'path' => '/bai-viet/'.$slug, 'title' => $row['title'], 'description' => $row['description'],
                'category' => $row['category'], 'level' => $row['level'], 'minutes' => self::minutes(self::toHtml($row['body'])),
                'published' => self::isoTime($row['published_at'] ?? $row['created_at']),
                'source' => isset($items[$slug]) ? 'static' : 'db', 'status' => $row['status'], 'edited' => true,
                'updated' => $row['updated_at'],
            ];
        }
        if (!$all) $items = array_filter($items, static fn(array $a): bool => $a['status'] === 'published');
        usort($items, static fn(array $a, array $b): int => strcmp($b['published'], $a['published']));
        return array_values($items);
    }

    private static function isoTime(string $sql): string
    {
        return (new DateTimeImmutable($sql, new DateTimeZone('UTC')))->format(DATE_ATOM);
    }

    public static function slugify(string $text): string
    {
        $text = str_replace(['đ', 'Đ'], ['d', 'D'], $text);
        if (class_exists('Normalizer')) {
            $n = Normalizer::normalize($text, Normalizer::FORM_D);
            if (is_string($n)) $text = (string) preg_replace('/\p{Mn}+/u', '', $n);
        }
        $text = strtolower((string) preg_replace('/[^A-Za-z0-9]+/', '-', $text));
        return substr(trim($text, '-'), 0, 80) ?: 'muc';
    }

    private static function minutes(string $html): int
    {
        return max(3, (int) ceil(count(preg_split('/\s+/u', trim(strip_tags($html))) ?: []) / 200));
    }

    // ---------------------------------------------------------------- Soạn thảo

    /** Nội dung soạn thảo của một bài: bản trong bảng, hoặc dựng lại từ nguồn của bài tĩnh. */
    public static function editorBody(string $slug): string
    {
        if ($row = self::find($slug)) return $row['body'];
        $file = ROOT_PATH.'/tools/articles/src/'.$slug.'.json';
        if (is_file($file)) {
            $src = json_decode((string) file_get_contents($file), true);
            $body = self::htmlToEditor((string) ($src['intro'] ?? ''));
            foreach ($src['sections'] ?? [] as $section) $body .= "\n\n## ".$section['title']."\n\n".self::htmlToEditor((string) $section['html']);
            $body = trim($body);
            if (!empty($src['cta'])) $body .= "\n\n[".$src['cta']['label'].']('.$src['cta']['href'].')';
            return $body;
        }
        $page = Home::spagePages()['/bai-viet/'.$slug] ?? null;
        if ($page) {
            $html = (string) file_get_contents(APP_PATH.'/views/spage/library/'.$page['file']);
            if (preg_match('~<div class="rounded panel bordered white"><div>(.*?)</div></div><p class="rounded muted~s', $html, $m)) return trim($m[1]);
        }
        return '';
    }

    /** HTML đơn giản -> cú pháp soạn thảo (## mục, **đậm**, - danh sách...). Phần phức tạp giữ nguyên HTML. */
    public static function htmlToEditor(string $html): string
    {
        $doc = new DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="utf-8"?><div id="mce-root">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);
        $root = $doc->getElementById('mce-root');
        if (!$root) return $html;
        $blocks = [];
        foreach (iterator_to_array($root->childNodes) as $node) {
            if ($node instanceof DOMText) {
                if (trim($node->textContent) !== '') $blocks[] = self::mdInline($node, $doc);
                continue;
            }
            if (!$node instanceof DOMElement) continue;
            $tag = strtolower($node->tagName);
            $simple = !self::hasBlockChild($node);
            $blocks[] = match (true) {
                $tag === 'p' && $simple => self::mdInline($node, $doc),
                in_array($tag, ['h2', 'h3', 'h4'], true) && $simple
                    => str_repeat('#', (int) $tag[1]).' '.self::mdInline($node, $doc),
                in_array($tag, ['ul', 'ol'], true) && self::simpleList($node) => implode("\n", array_map(
                    static fn(int $i, DOMElement $li): string => ($tag === 'ul' ? '- ' : ($i + 1).'. ').self::mdInline($li, $doc),
                    array_keys($items = array_values(array_filter(iterator_to_array($node->childNodes), static fn($n): bool => $n instanceof DOMElement))), $items)),
                $tag === 'blockquote' && $simple => '> '.str_replace(['<br>', '<br/>'], "\n> ", self::mdInline($node, $doc)),
                $tag === 'table' && self::simpleTable($node) => self::mdTable($node, $doc),
                default => trim($doc->saveHTML($node)),
            };
        }
        return implode("\n\n", array_filter($blocks, static fn(string $b): bool => trim($b) !== ''));
    }

    private static function hasBlockChild(DOMElement $node): bool
    {
        foreach ($node->getElementsByTagName('*') as $el) {
            if (in_array(strtolower($el->tagName), ['p', 'ul', 'ol', 'table', 'blockquote', 'details', 'figure', 'h2', 'h3', 'h4', 'div'], true)) return true;
        }
        return false;
    }

    private static function simpleList(DOMElement $list): bool
    {
        if ($list->hasAttribute('start')) return false;
        foreach ($list->childNodes as $child) {
            if ($child instanceof DOMText && trim($child->textContent) !== '') return false;
            if ($child instanceof DOMElement && (strtolower($child->tagName) !== 'li' || self::hasBlockChild($child))) return false;
        }
        return true;
    }

    private static function simpleTable(DOMElement $table): bool
    {
        if (self::hasBlockChild($table) && $table->getElementsByTagName('table')->length > 0) return false;
        foreach ($table->getElementsByTagName('*') as $el) {
            $t = strtolower($el->tagName);
            if (in_array($t, ['td', 'th'], true) && (self::hasBlockChild($el) || str_contains($el->textContent, '|') || $el->hasAttribute('colspan') || $el->hasAttribute('rowspan'))) return false;
        }
        $rows = $table->getElementsByTagName('tr');
        return $rows->length > 0 && $rows->item(0)->getElementsByTagName('th')->length > 0;
    }

    private static function mdTable(DOMElement $table, DOMDocument $doc): string
    {
        $lines = [];
        foreach ($table->getElementsByTagName('tr') as $i => $tr) {
            $cells = [];
            foreach ($tr->childNodes as $cell) if ($cell instanceof DOMElement) $cells[] = self::mdInline($cell, $doc);
            $lines[] = '| '.implode(' | ', $cells).' |';
            if ($i === 0) $lines[] = '|'.str_repeat(' --- |', count($cells));
        }
        return implode("\n", $lines);
    }

    private static function mdInline(DOMNode $node, DOMDocument $doc): string
    {
        if ($node instanceof DOMText) {
            return (string) preg_replace('/\s+/u', ' ', htmlspecialchars($node->textContent, ENT_NOQUOTES));
        }
        $inner = '';
        foreach ($node->childNodes as $child) {
            if ($child instanceof DOMText) { $inner .= self::mdInline($child, $doc); continue; }
            if (!$child instanceof DOMElement) continue;
            $tag = strtolower($child->tagName);
            $text = self::mdInline($child, $doc);
            $plain = $child->attributes->length === 0;
            $inner .= match (true) {
                in_array($tag, ['strong', 'b'], true) && $plain && trim($text) !== '' && !str_contains($text, '*') => '**'.$text.'**',
                in_array($tag, ['em', 'i'], true) && $plain && trim($text) !== '' && !str_contains($text, '*') && !preg_match('/^\s|\s$/u', $text) => '*'.$text.'*',
                $tag === 'code' && $plain && !str_contains($text, '`') => '`'.$text.'`',
                $tag === 'mark' && $plain => '=='.$text.'==',
                $tag === 'a' && $child->attributes->length === 1 && $child->hasAttribute('href') && !preg_match('/[\[\]]/u', $text)
                    => '['.$text.']('.$child->getAttribute('href').')',
                default => $doc->saveHTML($child),
            };
        }
        return trim($inner);
    }

    public static function save(array $d): string
    {
        mce_staff();
        $original = (string) ($d['originalSlug'] ?? '');
        $slug = self::slugify(trim((string) ($d['slug'] ?? '')) ?: (string) ($d['title'] ?? ''));
        $title = trim(mce_text($d['title'] ?? '', 200, false));
        $description = trim(mce_text($d['description'] ?? '', 300, false));
        $category = (string) ($d['category'] ?? '');
        $level = (string) ($d['level'] ?? '');
        $status = (string) ($d['status'] ?? 'draft');
        $body = str_replace("\r\n", "\n", (string) ($d['body'] ?? ''));
        $errors = [];
        if (mb_strlen($title) < 5) $errors['title'] = 'Tiêu đề cần ít nhất 5 ký tự.';
        if (mb_strlen($description) < 20) $errors['description'] = 'Mô tả cần ít nhất 20 ký tự.';
        if (!isset(self::CATEGORIES[$category])) $errors['category'] = 'Chọn chủ đề.';
        if (!isset(self::LEVELS[$level])) $errors['level'] = 'Chọn trình độ.';
        if (!isset(self::STATUSES[$status])) $errors['status'] = 'Trạng thái không hợp lệ.';
        if (strlen($body) > 400000) $errors['body'] = 'Nội dung quá dài.';
        if (mb_strlen(trim(strip_tags(self::toHtml($body)))) < 50) $errors['body'] = 'Nội dung bài còn quá ngắn.';
        if ($status !== 'draft' && mce_role() !== 'admin') $errors['status'] = 'Chỉ quản trị viên được đăng hoặc ẩn bài. Hãy lưu bản nháp.';
        $taken = isset(self::staticEntries()[$slug]) || self::find($slug) !== null;
        if ($slug !== $original && $taken) $errors['slug'] = 'Đường dẫn này đã có bài khác dùng.';
        if (isset(self::staticEntries()[$original]) && $slug !== $original) $errors['slug'] = 'Không đổi đường dẫn của bài đã đăng sẵn (để giữ link và SEO).';
        if ($errors) throw new ProductError(422, reset($errors), $errors);

        $now = mce_sqltime();
        $existing = $original !== '' ? self::find($original) : null;
        $publishedAt = $existing['published_at'] ?? null;
        if ($status === 'published' && $publishedAt === null) {
            $static = self::staticEntries()[$slug] ?? null;
            $publishedAt = $static ? mce_sqltime(new DateTimeImmutable($static['published'])) : $now;
        }
        if ($existing) {
            mce_query('UPDATE mce_posts SET slug=?,category=?,level=?,title=?,description=?,body=?,status=?,published_at=?,updated_at=? WHERE id=?',
                [$slug, $category, $level, $title, $description, $body, $status, $publishedAt, $now, $existing['id']]);
        } else {
            mce_query('INSERT INTO mce_posts(slug,category,level,title,description,body,status,published_at,author_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                [$slug, $category, $level, $title, $description, $body, $status, $publishedAt, mce_uid(), $now, $now]);
        }
        mce_audit('post.save', $slug, ['status' => $status]);
        self::$rows = null;
        return $slug;
    }

    public static function remove(string $slug): void
    {
        mce_staff(true);
        mce_query('DELETE FROM mce_posts WHERE slug=?', [$slug]);
        mce_audit('post.delete', $slug);
        self::$rows = null;
    }

    // ---------------------------------------------------------------- Chuyển nội dung sang HTML

    /**
     * Nội dung soạn thảo -> HTML an toàn. Hỗ trợ: "## Mục", "### Mục con", danh sách "- " và "1. ",
     * "> trích dẫn", bảng "| a | b |", ảnh "![mô tả](/media/1)", **đậm**, *nghiêng*, `mã`, [chữ](/link).
     * Đoạn bắt đầu bằng "<" được giữ nguyên là HTML (vẫn qua bộ lọc).
     */
    public static function toHtml(string $body): string
    {
        $out = [];
        $para = $quote = $table = $raw = [];
        $list = null;
        $flush = static function () use (&$out, &$para, &$quote, &$table, &$raw, &$list): void {
            if ($para) $out[] = '<p>'.self::inline(implode("\n", $para)).'</p>';
            if ($quote) $out[] = '<blockquote>'.self::inline(implode('<br>', $quote)).'</blockquote>';
            if ($list) $out[] = '<'.$list[0].'>'.implode('', array_map(static fn(string $i): string => '<li>'.self::inline($i).'</li>', $list[1])).'</'.$list[0].'>';
            if ($table) {
                $rows = array_values(array_filter($table, static fn(string $r): bool => !preg_match('/^\|?[\s|:\-]+\|?$/', $r)));
                $cells = static fn(string $r): array => array_map('trim', explode('|', trim(trim($r), '|')));
                $html = '<table>';
                foreach ($rows as $i => $r) {
                    $tag = $i === 0 ? 'th' : 'td';
                    $row = '<tr>'.implode('', array_map(static fn(string $c): string => "<$tag>".self::inline($c)."</$tag>", $cells($r))).'</tr>';
                    $html .= $i === 0 ? '<thead>'.$row.'</thead><tbody>' : $row;
                }
                $out[] = $html.'</tbody></table>';
            }
            if ($raw) $out[] = implode("\n", $raw);
            $para = $quote = $table = $raw = [];
            $list = null;
        };
        foreach (preg_split('/\R/u', $body) ?: [] as $line) {
            $line = rtrim($line);
            if ($raw) {
                if ($line === '') $flush(); else $raw[] = $line;
                continue;
            }
            if ($line === '') { $flush(); continue; }
            if (preg_match('/^(#{2,4})\s+(.+)$/u', $line, $m)) {
                $flush();
                $n = strlen($m[1]);
                $out[] = "<h$n>".self::inline($m[2])."</h$n>";
            } elseif (preg_match('/^\s*[-*+]\s+(.+)$/u', $line, $m)) {
                if ($list && $list[0] !== 'ul' || $para || $quote || $table) $flush();
                $list ??= ['ul', []];
                $list[1][] = $m[1];
            } elseif (preg_match('/^\s*\d+[.)]\s+(.+)$/u', $line, $m)) {
                if ($list && $list[0] !== 'ol' || $para || $quote || $table) $flush();
                $list ??= ['ol', []];
                $list[1][] = $m[1];
            } elseif (preg_match('/^>\s?(.*)$/u', $line, $m)) {
                if ($para || $list || $table) $flush();
                $quote[] = $m[1];
            } elseif (preg_match('/^\|.*\|$/u', trim($line))) {
                if ($para || $list || $quote) $flush();
                $table[] = trim($line);
            } elseif (preg_match('/^!\[([^\]]*)\]\(([^)\s]+)\)$/u', trim($line), $m)) {
                $flush();
                $alt = htmlspecialchars($m[1], ENT_QUOTES);
                $out[] = '<figure><img src="'.htmlspecialchars($m[2], ENT_QUOTES).'" alt="'.$alt.'" loading="lazy">'.($m[1] !== '' ? '<figcaption>'.$alt.'</figcaption>' : '').'</figure>';
            } elseif (preg_match('~^\s*</?(p|div|ul|ol|li|table|thead|tbody|tr|td|th|blockquote|details|summary|figure|figcaption|h[1-6]|section|article|aside|header|footer|hr|pre|dl|dt|dd|img|br|script|style|iframe|object|embed|form|template|svg|math)\b~i', $line) && !$para && !$list && !$quote && !$table) {
                $raw[] = $line;
            } else {
                if ($list || $quote || $table) $flush();
                $para[] = $line;
            }
        }
        $flush();
        return self::sanitize(implode("\n", $out));
    }

    private static function inline(string $text): string
    {
        $text = (string) preg_replace('/`([^`]+)`/u', '<code>$1</code>', $text);
        $text = (string) preg_replace('/\*\*(.+?)\*\*/u', '<strong>$1</strong>', $text);
        $text = (string) preg_replace('/(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/u', '<em>$1</em>', $text);
        $text = (string) preg_replace('/==(.+?)==/u', '<mark>$1</mark>', $text);
        return (string) preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/u',
            static fn(array $m): string => '<a href="'.htmlspecialchars($m[2], ENT_QUOTES).'">'.$m[1].'</a>', $text);
    }

    /** Lọc HTML theo danh sách cho phép: bỏ script, thuộc tính sự kiện, link javascript:... */
    public static function sanitize(string $html): string
    {
        if (trim($html) === '') return '';
        $doc = new DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="utf-8"?><div id="mce-root">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);
        $root = $doc->getElementById('mce-root');
        if (!$root) return '';
        self::clean($root);
        $out = '';
        foreach (iterator_to_array($root->childNodes) as $child) $out .= $doc->saveHTML($child);
        return $out;
    }

    private static function clean(DOMNode $node): void
    {
        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child instanceof DOMComment || $child instanceof DOMProcessingInstruction) { $node->removeChild($child); continue; }
            if (!$child instanceof DOMElement) continue;
            $tag = strtolower($child->tagName);
            if (in_array($tag, self::DROP, true)) { $node->removeChild($child); continue; }
            self::clean($child);
            if (!in_array($tag, self::TAGS, true)) {
                while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                $node->removeChild($child);
                continue;
            }
            foreach (iterator_to_array($child->attributes) as $attr) {
                $name = strtolower($attr->name);
                $value = trim($attr->value);
                $keep = match (true) {
                    $name === 'lang' => in_array($value, ['en', 'vi'], true),
                    $name === 'id' => (bool) preg_match('/^[a-z0-9-]{1,80}$/D', $value),
                    $tag === 'a' && $name === 'href' => (bool) preg_match('~^(/(?!/)|#|https?://)~i', $value),
                    $tag === 'img' && $name === 'src' => (bool) preg_match('~^/(media|assets)/[A-Za-z0-9/_.\-]+$~D', $value),
                    $tag === 'img' && in_array($name, ['alt', 'width', 'height'], true) => true,
                    $tag === 'ol' && $name === 'start' => ctype_digit($value),
                    in_array($tag, ['td', 'th'], true) && in_array($name, ['colspan', 'rowspan'], true) => ctype_digit($value),
                    $tag === 'details' && $name === 'open' => true,
                    default => false,
                };
                if (!$keep) $child->removeAttribute($attr->name);
            }
            if ($tag === 'img') {
                if (!$child->hasAttribute('src')) { $node->removeChild($child); continue; }
                $child->setAttribute('loading', 'lazy');
            }
            if ($tag === 'a' && preg_match('~^https?://~i', $child->getAttribute('href'))) {
                $child->setAttribute('rel', 'noopener nofollow');
                $child->setAttribute('target', '_blank');
            }
        }
    }

    /** Tách HTML thành phần mở đầu và các mục theo thẻ h2, gắn id cho h2/h3. */
    private static function sections(string $html): array
    {
        $doc = new DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="utf-8"?><div id="mce-root">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);
        $root = $doc->getElementById('mce-root');
        $used = [];
        $unique = static function (string $base) use (&$used): string {
            $id = $base;
            for ($n = 2; isset($used[$id]); $n++) $id = $base.'-'.$n;
            $used[$id] = true;
            return $id;
        };
        $intro = '';
        $sections = [];
        foreach ($root ? iterator_to_array($root->childNodes) : [] as $child) {
            if ($child instanceof DOMElement && $child->tagName === 'h2') {
                $title = trim($child->textContent);
                $child->setAttribute('id', $unique(self::slugify($title)));
                $sections[] = ['id' => $child->getAttribute('id'), 'title' => $title, 'html' => $doc->saveHTML($child)];
                continue;
            }
            if ($child instanceof DOMElement) {
                foreach ($child->tagName === 'h3' ? [$child] : iterator_to_array($child->getElementsByTagName('h3')) as $h3) {
                    if (!$h3->hasAttribute('id')) $h3->setAttribute('id', $unique(self::slugify($h3->textContent)));
                }
            }
            $part = $doc->saveHTML($child);
            if ($sections) $sections[count($sections) - 1]['html'] .= $part; else $intro .= $part;
        }
        return [$intro, $sections];
    }

    // ---------------------------------------------------------------- Hiển thị

    private static function emoji(string $char, string $src): string
    {
        return '<img alt="'.$char.'" loading="lazy" src="'.$src.'"/>';
    }

    private static function card(array $a): string
    {
        [$name, , , $color] = self::CATEGORIES[$a['category']] ?? self::CATEGORIES['ngu-phap'];
        return '<li><a class="rounded panel bordered white" href="'.h($a['path']).'"><span class="align-center'.($color ? ' '.$color : '').'">'
            .'<span class="small bold">'.h($a['level']).'</span></span><span><span class="small bold">'.h($name).'</span>'
            .'<span class="bold">'.h($a['title']).'</span><span class="align-center small"> '.(int) $a['minutes'].' phút đọc</span></span></a></li>';
    }

    private static function toc(array $sections, bool $details): string
    {
        $items = '';
        foreach ($sections as $i => $s) {
            $items .= '<li><a class="rounded small subtle" href="#'.h($s['id']).'"><span class="bold">'.($i + 1).'.</span><span>'.h($s['title']).'</span></a></li>';
        }
        if ($sections === []) return '';
        return $details
            ? '<details class="rounded panel bordered white"><summary class="align-center bold">Trong bài này</summary><div><ol>'.$items.'</ol></div></details>'
            : '<nav class="rounded panel bordered white"><p class="align-center bold"> Trong bài này</p><ol>'.$items.'</ol></nav>';
    }

    private static function feedback(): string
    {
        return '<section class="rounded panel bordered"><h2 class="bold" id="page-feedback-heading">Nội dung này có hữu ích với bạn không?</h2>'
            .'<p class="small subtle">Nội dung được biên soạn với sự hỗ trợ của AI và được kiểm tra lại, nhưng vẫn có thể có sai sót. '
            .'Nếu bạn thấy chỗ nào chưa đúng, vui lòng <a href="/lien-he">báo cho chúng mình</a> để chúng mình sửa sớm nhất.</p></section>';
    }

    public static function renderArticle(array $row): string
    {
        [$intro, $sections] = self::sections(self::toHtml($row['body']));
        $category = self::CATEGORIES[$row['category']] ?? self::CATEGORIES['ngu-phap'];
        [$name, $char, $icon] = $category;
        $minutes = self::minutes($intro.implode('', array_column($sections, 'html')));
        $published = $row['published_at'] ?? $row['updated_at'];
        $time = new DateTimeImmutable($published, new DateTimeZone('UTC'));
        $local = $time->setTimezone(new DateTimeZone('Asia/Ho_Chi_Minh'))->format('d/m/Y');
        $related = array_slice(array_values(array_filter(self::catalog(),
            static fn(array $a): bool => $a['category'] === $row['category'] && $a['slug'] !== $row['slug'])), 0, 4);
        $share = rawurlencode(Identity::publicBase().'/bai-viet/'.$row['slug']);
        $draft = $row['status'] !== 'published'
            ? '<p class="feedback retry" role="status">'.h(self::STATUSES[$row['status']] ?? $row['status']).': chỉ người quản trị nhìn thấy trang này.</p>'
            : '';
        $body = $intro.implode('', array_column($sections, 'html'));
        return $draft.'<article><div class="wrap align-center"><a href="/bai-viet/chu-de/'.h($row['category']).'"><span class="align-center small bold">'
            .self::emoji($char, $icon).' '.h($name).'</span></a><span class="align-center small bold white">'.h($row['level']).' · '.h(self::LEVELS[$row['level']] ?? '').'</span>'
            .'<span class="align-center small bold white subtle"> '.$minutes.' phút đọc</span></div>'
            .'<h1 class="bold">'.h($row['title']).'</h1><p class="subtle">'.h($row['description']).'</p>'
            .'<p class="align-center small bold"><time datetime="'.h($time->format(DATE_ATOM)).'">'.$local.'</time></p>'
            .'<div class="grid"><div>'.self::toc($sections, true).'<div class="rounded panel bordered white"><div>'.$body.'</div></div>'
            .'<p class="rounded muted small subtle"><span>'.self::emoji('💡', '/assets/spage/library/1f4a1.svg').'</span><span>'
            .'Thấy chỗ nào chưa đúng hoặc muốn có thêm ví dụ? <a class="bold" href="/lien-he">Nhắn cho Một Chút English</a> nhé.</span></p>'
            .'<section class="align-center rounded center"><span>'.self::emoji('✨', '/assets/spage/library/2728.svg').'</span><div class="align-center">'
            .'<h2 class="bold" id="share-h">Chia sẻ bài này '.self::emoji('💌', '/assets/spage/library/1f48c.svg').'</h2>'
            .'<p class="small subtle">Gửi cho bạn bè, người thân cùng biết nhé.</p></div><div class="align-center"><span>'
            .'<a class="align-center rounded bold" href="https://www.facebook.com/sharer/sharer.php?u='.$share.'&amp;hashtag=%23MotChutEnglish">'
            .'<span>Chia sẻ lên Facebook</span></a></span></div></section></div>'.self::toc($sections, false).'</div>'
            .($related ? '<section><h2 class="bold" id="more-articles-h">'.self::emoji('📚', '/assets/spage/library/1f4da.svg').' Đọc tiếp về '.h(mb_strtolower($name)).'</h2>'
                .'<ul class="grid cols-2">'.implode('', array_map([self::class, 'card'], $related)).'</ul></section>' : '')
            .'</article>'."\n".self::feedback();
    }

    /** Trang danh sách /bai-viet hoặc /bai-viet/chu-de/<chủ đề>, trang số $pageNumber. Null nếu quá số trang. */
    public static function renderListing(string $path, int $pageNumber): ?array
    {
        $current = str_starts_with($path, '/bai-viet/chu-de/') ? substr($path, strlen('/bai-viet/chu-de/')) : '';
        if ($current !== '' && !isset(self::CATEGORIES[$current])) return null;
        $items = self::catalog();
        if ($current !== '') $items = array_values(array_filter($items, static fn(array $a): bool => $a['category'] === $current));
        $pages = max(1, (int) ceil(count($items) / self::PER_PAGE));
        if ($pageNumber < 1 || $pageNumber > $pages) return null;
        if ($current !== '') {
            [, $char, $icon, , $title, $lead] = self::CATEGORIES[$current];
        } else {
            [$char, $icon] = ['📚', '/assets/spage/library/1f4da.svg'];
            $title = 'Bài viết học tiếng Anh';
            $lead = 'Bài mới mỗi ngày: từ vựng có phiên âm, ngữ pháp dễ hiểu, mẫu câu giao tiếp và luyện viết, từ A1 đến B1.';
        }
        $tabs = '<li><a class="align-center panel small bold'.($current === '' ? '' : ' bordered white subtle').'" href="/bai-viet">'.self::emoji('✨', '/assets/spage/library/2728.svg').' Tất cả</a></li>';
        foreach (self::CATEGORIES as $key => [$name, $c, $i]) {
            $tabs .= '<li><a class="align-center panel small bold'.($key === $current ? '' : ' bordered white subtle').'" href="/bai-viet/chu-de/'.$key.'">'.self::emoji($c, $i).' '.h($name).'</a></li>';
        }
        $html = '<div><p>'.self::emoji($char, $icon).'</p><h1 class="bold">'.h($title).'</h1><p class="subtle">'.h($lead).'</p></div>'."\n"
            .'<nav class="overflow"><ul>'.$tabs.'</ul></nav>'."\n";
        $slice = array_slice($items, ($pageNumber - 1) * self::PER_PAGE, self::PER_PAGE);
        if ($slice === []) {
            $html .= '<div class="align-center rounded panel center"><span>'.self::emoji('📝', '/assets/spage/library/1f4dd.svg').'</span><p class="bold">Bài viết đầu tiên đang được soạn</p>'
                .'<p class="small subtle">Trong lúc chờ, vào học vài phút cho vui nhé!</p></div>'."\n";
        } else {
            if ($pageNumber === 1) {
                $first = array_shift($slice);
                [$cname, , , $color] = self::CATEGORIES[$first['category']] ?? self::CATEGORIES['ngu-phap'];
                $html .= '<a class="rounded panel bordered white article-feature" href="'.h($first['path']).'"><span><span class="wrap align-center small bold">'
                    .'<span>'.self::emoji('🆕', '/assets/spage/library/1f195.svg').' Mới nhất</span><span'.($color ? ' class="'.$color.'"' : '').'>'.h($cname).'</span>'
                    .'<span class="muted">'.h($first['level']).'</span></span><span class="bold">'.h($first['title']).'</span>'
                    .'<span class="subtle">'.h($first['description']).'</span><span class="align-center small bold"><span class="align-center">Đọc ngay </span>'
                    .'<span class="align-center"> '.(int) $first['minutes'].' phút</span></span></span></a>'."\n";
            }
            $html .= '<ul class="grid cols-2 cols-3">'.implode('', array_map([self::class, 'card'], $slice)).'</ul>'."\n";
        }
        if ($pages > 1) {
            $html .= '<nav class="align-center">';
            if ($pageNumber > 1) $html .= '<a class="align-center panel bordered white small bold" href="'.h($path.($pageNumber > 2 ? '?trang='.($pageNumber - 1) : '')).'"> Trước</a>';
            $html .= '<span class="small bold subtle">Trang '.$pageNumber.'/'.$pages.'</span>';
            if ($pageNumber < $pages) $html .= '<a class="align-center panel bordered white small bold" href="'.h($path.'?trang='.($pageNumber + 1)).'">Sau </a>';
            $html .= '</nav>'."\n";
        }
        return ['title' => $title.($pageNumber > 1 ? ' – Trang '.$pageNumber : ''), 'description' => $lead ?: $title, 'html' => $html.self::feedback()];
    }
}
