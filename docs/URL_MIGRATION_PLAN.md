# T04 - Mapping URL cũ sang URL tiếng Anh

Ngày: 22/10/2026. Trạng thái: hoàn thành thiết kế mapping theo routes trong source; chưa áp dụng redirect hoặc thay URL.

Nguồn: [routes.php](../application/config/routes.php), [Router.php](../application/core/Router.php), [Product.php](../application/controllers/Product.php), [Content.php](../application/libraries/Content.php), [Seo.php](../application/libraries/Seo.php), [header.php](../application/views/layouts/header.php), [.htaccess](../.htaccess). Kế hoạch: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Mapping đề xuất

Các slug thực tế phải export từ DB và duyệt nghĩa tiếng Anh theo ID; `{english-slug}` không phải thao tác dịch tự động. Bảng này là mapping mẫu route, chưa phải danh sách mọi URL production. Các URL bổ sung ngoài SPEC như /knowledge và /lessons giữ chức năng hiện hữu. Chỉ bật 301 khi đích có nội dung tương đương và trả 200 đúng quyền.

| URL hiện tại | URL đích đề xuất | Xử lý |
| --- | --- | --- |
| / | / | Giữ |
| /lo-trinh | /learning-paths | 301 |
| /lo-trinh/{slug} | /learning-paths/{english-slug} | 301 theo ID path |
| /bai-hoc/{slug} | /lessons/{english-slug} | 301 theo ID lesson; bài Grammar dùng URL chuyên biệt khi phân loại xong |
| /tu-vung | /vocabulary | 301 |
| /tu-vung/chu-de/{slug} | /vocabulary/{topic-slug} | 301 theo ID set/topic |
| /tu-vung/{slug} | /vocabulary/words/{word-slug} | 301; dành riêng segment words tránh đụng topic |
| /kien-thuc | /knowledge | 301; không mặc định mọi article là Grammar |
| /kien-thuc/{slug} | /knowledge/{english-slug} | 301; chuyển Grammar chỉ khi xác nhận nội dung tương đương |
| /chien-dich/{slug} | /campaigns/{english-slug} | 301 |
| /gioi-thieu | /about | 301 |
| /lien-he | /contact | 301 |
| /dieu-khoan | /terms | 301 |
| /bao-mat | /privacy | 301 |
| /tim-kiem | /search | 301 GET; noindex |
| /bat-dau | /onboarding | 301 GET; noindex |
| /kiem-tra-dau-vao | /placement-test | 301 GET; giữ noindex hiện tại đến khi duyệt chính sách SEO |
| /hoc | /learn | 301 GET; giữ xử lý POST tương thích |
| /hoc/luot/{token} | /learn/sessions/{token} | 301 GET; owner/guest guard, noindex |
| /on-tap | /review | 301 GET; noindex |
| /so-tu-vung | /my-vocabulary | 301 GET; noindex |
| /tien-do | /my-progress | 301 GET; noindex |
| /tai-khoan | /profile | 301 GET; noindex |
| /quen-mat-khau | /forgot-password | 301 GET; giữ token/query cần thiết |
| /dat-lai-mat-khau | /reset-password | 301 GET; không ghi token vào báo cáo |
| /xac-minh-email | /verify-email | Đánh giá handler có side effect trước alias; giữ token/expiry |
| /huy-nhac-hoc | /unsubscribe | Đánh giá handler có side effect; giữ token/expiry |
| /admin/paths | /admin/learning-paths | Alias/301 GET; không nhập nhằng course legacy |
| /admin/imports | /admin/import | Alias/301 GET; POST còn tương thích |
| /du-lieu/{kind} | /downloads/{kind} | Giữ auth/content disposition; alias download trước khi đổi link |
| /du-lieu/export-file/{token} | /downloads/export-file/{token} | Giữ owner/expiry/no-store; không sitemap |

## Routes giữ nguyên hoặc cần đối chiếu nội dung trước khi gộp

- `/courses`, `/courses/{course}`, `/courses/{course}/{lesson}`: giữ legacy. Không tự chuyển sang learning-paths vì nguồn dữ liệu/controller khác; mapping từng ID và nội dung trước khi gộp.
- `/listening`, `/listening/{slug}`, `/toeic`, `/placement`, `/dashboard`, `/login`, `/register`, `/account`, `/logout`, `/reward-shop`: giữ chức năng hiện có. `/placement` và `/account` không tự alias sang placement-test/profile nếu hành vi khác. Dashboard legacy cần task hợp nhất riêng.
- `/hoc/bai/{id}`, `/ket-qua/{token}`, `/admin/preview/{id}`: giữ adapter legacy đến khi có mapping lesson/attempt/version thực tế. Không đổi token hoặc chuyển result sang phiên học khác. Các trang phiên học/admin noindex.
- `/admin`, `/admin/units`, `/admin/lessons`, `/admin/questions`, `/admin/vocabulary`, `/admin/vocabulary-sets`, `/admin/articles`, `/admin/media`, `/admin/reports`, `/admin/users`, `/admin/settings`, `/admin/audit`, `/admin/operations`, `/admin/lesson-preview/{id}`: giữ; thêm menu/alias mới chỉ khi module tương ứng sẵn sàng.
- `/api/v1/*`, `/media/{id}`, `/sitemap.xml`, `/robots.txt`, `/theme.css`, `/health` và static assets: giữ contract. ID media/session/admin là định danh kỹ thuật, không đổi thành slug nội dung.
- Alias asset trong .htaccess và URL query legacy `?page=`/`index.php`: kiểm cùng mapping cuối để tránh chuỗi redirect. Giữ asset đích đang hoạt động.

## URL SPEC chưa có module đích tương đương

`/grammar`, `/grammar/{category}`, `/grammar/{category}/{lesson}`, `/exercises`, `/exercises/{slug}`, `/translation-practice`, `/writing`, `/pronunciation`, `/flashcards`, `/daily-practice`, `/games`, `/achievements`, `/leaderboard`, `/settings`, `/admin/courses`, `/admin/grammar`, `/admin/exercises`, `/admin/import/history`, `/admin/seo` cần module hoặc mapping chức năng cụ thể trước khi mở route.

Các cấp `/learning-paths/a1` đến `/learning-paths/c1` chỉ công khai khi có path/nội dung published tương ứng. Chưa có nội dung thì giữ 404 thật, không redirect hàng loạt về home hoặc tạo trang rỗng. Slug word/topic/category/path phải có uniqueness đúng namespace và danh sách segment dành riêng (ví dụ words). `/settings` không tự trùng `/profile`; xác định phần hồ sơ và tùy chọn trước khi tách UI.

## Quy tắc chuyển đổi

1. Gắn mapping với stable ID và loại entity; tiêu đề thay đổi không tự đổi slug. Nếu lesson được phân loại Grammar, chọn duy nhất URL canonical `/grammar/{category}/{slug}`; `/lessons/{slug}` nếu đã phát hành sẽ trỏ thẳng canonical đó.
2. GET/HEAD URL cũ tới đích tương đương bằng một bước 301. Router hiện áp dụng bảng redirect trước dispatch và không phân biệt phương thức: cần sửa theo task riêng trước khi thêm redirect cho route có POST. POST/PUT/PATCH/DELETE giữ adapter cũ xử lý đúng một lần hoặc dùng giải pháp bảo toàn method đã được kiểm; không dùng 301 làm mất body/CSRF.
3. Canonical tự tham chiếu URL mới tuyệt đối theo APP_URL, không query lọc/tracking/token. Trang private vẫn noindex; không để canonical thay cho kiểm quyền. Query phân trang/tìm kiếm có chính sách noindex phù hợp, không đưa vào sitemap.
4. Giữ query cần cho workflow (page/filter/draft/token) qua alias theo allowlist riêng; loại `page` của cơ chế legacy sau resolve. Token reset/verify/unsubscribe không ghi vào CSV/log công khai hoặc canonical. Không bỏ query tùy tiện làm hỏng phiên/link email.
5. Chuẩn hóa slash, legacy query, entity redirect đến URL cuối; phát hiện vòng lặp, collision, target private sai và chain. Không coi regex ASCII là xác nhận slug tiếng Anh.
6. Đích draft/archived/không tồn tại không được đưa vào sitemap; không redirect URL cũ tới draft. Nội dung bị gỡ xử lý riêng sau duyệt, không tự 410 hoặc xóa redirect.

## Những nơi phải cập nhật cùng một nhóm URL

| Phạm vi | File/chức năng cần kiểm trong task triển khai |
| --- | --- |
| Dispatch và redirects | routes.php, Router.php, Content::redirect và prefix khi publish/change slug |
| Link/menu/forms | views/layouts, views/partials, views/product, views/home; action/return URL và form error redirect |
| API/JS | Product::execute trả redirect, assets/js/product.js, client navigation/session links |
| SEO | Seo::publicPath/entityPath/metadata, header canonical/OG/noindex/breadcrumb, Product::sitemap/robots |
| Email/download/export | Identity/Jobs/Exports, token links, download URLs, ownership/expiry |
| Dữ liệu | mce_redirects, page SEO path overrides, slug/external references; kiểm draft/published workflow |
| Kiểm thử | tests/site_http.py, product_http.py, account_http.py, browser.mjs; expectations URL cũ và mới |

Không gom toàn bộ bảng này vào một task code. T31/T32/T33 và các task Grammar/exercise chuyển từng nhóm; nhóm có nhiều hơn 1–3 file phải chia adapter/router, links/SEO và regression thành task con có thứ tự phù hợp, giữ trạng thái trung gian tương thích.

## Inventory và kiểm tra trước khi áp dụng

- [ ] Export URL từ DB/routes/sitemap hiện hành và bổ sung URL được index từ nguồn chủ dự án có quyền; chưa crawl hoặc truy cập Search Console trong T04.
- [ ] Inventory từng dòng có old_path, entity_type, stable_id, current_status, new_path, reason, method_policy, canonical, indexable, verification_status; không chứa secrets/tokens người dùng.
- [ ] Duyệt slug tiếng Anh và collision; resolve target có nội dung đúng. Giữ URL chưa có mapping rõ ràng.
- [ ] HTTP test đích 200 hoặc auth/404 đúng, 301 GET/HEAD một bước, POST không mất dữ liệu/không thực thi lặp, query/token hợp lệ.
- [ ] Kiểm canonical/OG/internal links/sitemap cùng URL cuối; private noindex và không rò quyền.
- [ ] Kiểm legacy courses/listening/account/results, link email và download còn hoạt động; mobile navigation không lỗi.
- [ ] Sau deploy được duyệt, crawl lại và kiểm Search Console; chưa thực hiện trong task này.

## Kết quả và bước tiếp theo

Đã lập mapping bao phủ các nhóm route hiện tại, routes giữ tương thích, URL SPEC chưa sẵn sàng và kế hoạch canonical/301. Chưa có danh sách URL/slugs/index production đầy đủ; cần inventory riêng trước cutover. Không sửa runtime, database hoặc redirect thực tế.

Task kế tiếp đề xuất: T05 - Thiết kế dữ liệu mở rộng, chỉ tài liệu. Dừng chờ duyệt.
