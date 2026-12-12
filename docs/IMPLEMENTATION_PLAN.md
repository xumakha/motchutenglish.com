# Kế hoạch triển khai SPEC V1.0 - Một Chút English

Ngày lập: 22/10/2026 (Asia/Ho_Chi_Minh). Tiến độ duy nhất: [progress.md](progress.md).

## Nguồn và baseline

Áp dụng SPEC V1.0 người dùng đính kèm trong hội thoại, không thay bằng bản khác trong [specification.md](specification.md). Khảo sát ban đầu đã đọc SPEC, cấu trúc, routes, bootstrap, service chính, tài liệu schema/import và tiến độ cũ; chưa xác minh toàn bộ hành vi hoặc production.

Giữ PHP MVC/PDO/MariaDB, SSR, JavaScript/CSS thuần; Next.js nằm trong legacy. Tái sử dụng auth, Content, Assessment, Study, Review, Motivation, queue, media, SEO và tests. Chi tiết baseline/rủi ro tại file tiến độ. Không viết lại website.

## Quy trình và giới hạn

1. Mỗi lượt chỉ phân tích task kế tiếp, đọc file liên quan, nêu phạm vi file/chức năng và cách kiểm tra rồi dừng chờ câu duyệt rõ ràng “Triển khai task này”.
2. Chỉ triển khai task đã được duyệt, ưu tiên 1–3 file và khoảng 5–10 phút. Phạm vi trong bảng là dự kiến; chốt tên file sau khảo sát task. File test/tài liệu bổ sung chỉ khi cần.
3. Nếu task vượt quy mô, tách task con trước khi thực hiện; không làm migration cùng thay đổi UI lớn. Các dòng có “Nhóm” chưa được triển khai nguyên khối.
4. Kiểm syntax/test phù hợp, không full build lặp lại. Báo trước nếu cần full build hoặc migration production. Không tự sửa lỗi ngoài phạm vi.
5. Cập nhật hai file này trong task được duyệt, báo ID/tên/trạng thái/đã làm/files/kiểm tra/vấn đề/task tiếp theo rồi dừng.
6. Không sửa secrets, production, destructive migration, commit, push hoặc deploy khi chưa được yêu cầu. Dữ liệu mới mặc định draft; không tự publish.

## Backlog và thứ tự phụ thuộc

ID giữ ổn định để theo dõi; thứ tự thực thi theo cột phụ thuộc, không chỉ số ID (ví dụ T29 phải trước T26). T03 là cổng kiểm tra điều kiện an toàn trước mọi migration/triển khai môi trường liên quan. T05 chỉ thiết kế; mỗi thay đổi schema thực tế cần migration được duyệt và test riêng.

| ID | Mục tiêu | Phạm vi dự kiến | Phụ thuộc | Tiêu chí hoàn thành |
| --- | --- | --- | --- | --- |
| T01 | Kế hoạch và tiến độ | Hai file tài liệu này | — | Có baseline, backlog, phụ thuộc, tiêu chí; giữ lịch sử |
| T02 | Ma trận SPEC mới → hiện trạng | Tài liệu đối chiếu; đọc file liên quan | T01 | Mỗi yêu cầu có code/test tham chiếu, trạng thái và khoảng trống |
| T03 | Kiểm tra backup/staging/rollback | Tài liệu vận hành, CLI; chỉ đọc | T02 | Có checklist và điều kiện thiếu; không tác động production |
| T04 | Mapping URL | Routes, SEO, link; chỉ lập tài liệu | T02 | Có URL đích, 301, canonical và xử lý trang chưa có nội dung |
| T05 | Thiết kế dữ liệu mở rộng | Tài liệu schema, Content, Assessment; chưa migration | T02 | Mapping bảng/ID/version, tương thích cũ và phương án rollback |
| T06 | Quan hệ lesson–unit nhiều–nhiều | Migration và kiểm DB test | T05 | Additive; dữ liệu cũ được bảo toàn; không sửa UI |
| T07 | Service lộ trình dùng quan hệ mới | Content/Study và test liên quan | T06 | Thứ tự, tiến độ đúng; luồng cũ hoạt động |
| T08 | Schema danh mục Grammar | Migration và kiểm DB test | T05 | Schema/index phù hợp; không sửa UI |
| T09 | CRUD danh mục Grammar | Content, controller và CMS liên quan | T08 | Tạo/sửa/sắp xếp/archive có quyền và validation |
| T10 | Schema rich blocks | Assessment và test validator | T02, T05 | Nhận block mới; chặn dữ liệu nguy hiểm; giữ document cũ |
| T11 | Render blocks mới | View/player và test renderer | T10 | SSR an toàn, tương thích document cũ |
| T12 | Danh sách/danh mục Grammar | Routes, controller, view | T09, T04 | Chỉ published, URL sai trả 404 |
| T13 | Chi tiết Grammar | View, CSS/JS liên quan | T11, T12 | TOC, objectives, ví dụ, trước/sau lấy từ dữ liệu |
| T14 | Schema question bank/version | Migration và test DB | T05 | ID ổn định; không thay attempt cũ |
| T15 | Service question versions | Content/service và test | T14 | Update tạo version; snapshot cũ giữ nguyên |
| T16 | Liên kết exercise–question–lesson | Migration/service và test; tách schema khỏi UI | T15 | Dùng chung câu hỏi, thứ tự ổn định, liên kết hợp lệ |
| T17 | Adapter choice/fill/order | Assessment và test | T16 | Tương thích cũ; multi-blank/đáp án thay thế đúng |
| T18 | Translation theo rule | Assessment, player và test | T17 | Nhiều đáp án hợp lệ; tối đa ba cấp hint; chưa bật AI |
| T19 | Listening ordering | Assessment/player và test audio | T17 | Nghe/xếp token, chấm backend |
| T20 | Dictation | Assessment/player và test | T17 | Rule hoa thường/dấu câu cấu hình được |
| T21 | Trang exercises | Routes, controller, view | T17, T18, T19, T20, T04 | URL Anh; practice/quiz feedback đúng và không lộ key |
| T22 | Parser envelope JSON 1.0 | Parser/import service và test | T02, T05 | Nhận envelope mới và giữ import cũ |
| T23 | Import lesson create/update/upsert | Content/import và test | T22, T10 | Lặp không trùng; update draft/version; rollback lỗi |
| T24 | Import questions/exercises | Import service và test | T23, T16 | Reference đúng; giữ lịch sử; transaction an toàn |
| T25 | Import course/unit/lesson links | Import service và test | T23, T07 | External ID ánh xạ đúng, không nhân bản |
| T26 | Import vocabulary/topic | Import service và test | T23, T29 | Field/reference đúng; mặc định draft |
| T27 | Import bundle | Import orchestration và test | T24, T25, T26 | Resolve phụ thuộc; lỗi rollback cả gói |
| T28 | Export tương thích schema mới | Exports/template và test | T23, T24, T25, T26, T27 | Export → sửa → import cập nhật đúng |
| T29 | Dữ liệu vocabulary còn thiếu | Schema/validator; tách migration nếu cần | T05 | Đủ field SPEC và tương thích dữ liệu cũ |
| T30 | Nhóm: học từ theo topic | Tách flashcard/listening/quiz thành task con | T29 | Từng mode có tiêu chí riêng, mobile và thiếu ảnh/audio được xử lý |
| T31 | URL learning paths tiếng Anh | Routes/controller/SEO và test | T04, T07 | Route, canonical, link và 301 cùng nhóm thống nhất |
| T32 | URL vocabulary tiếng Anh | Routes/controller/SEO và test | T04, T26 | Route, canonical, link và 301 cùng nhóm thống nhất |
| T33 | URL khu vực cá nhân tiếng Anh | Routes/controller/link và test | T04 | Giữ auth, owner check, noindex và tương thích cũ |
| T34 | Tiêu chí hoàn thành và progress | Study/progress và test | T07, T21 | Mở trang không tự hoàn thành; không cộng lặp |
| T35 | XP cấu hình/chống farm | Motivation/settings và test | T34 | Quy tắc từ DB; ledger và idempotency đúng |
| T36 | Daily practice | Question selection/service và test | T16, T35 | Cấu trúc cấu hình; không import riêng mỗi ngày |
| T37 | Nhóm: achievements/leaderboard | Tách đối chiếu, badge và leaderboard | T35 | Dùng sự kiện thật; từng task con được kiểm riêng |
| T38 | Nhóm: games | Mỗi game một task; dùng data hiện có | T16, T29 | Không có ngân hàng nội dung riêng; chấm/XP an toàn |
| T39 | Nhóm: CMS còn thiếu | Tách question CRUD, block editor, schedule, bulk | T09, T16, T23 | Mỗi task con có quyền, validation, audit và kiểm riêng |
| T40 | Nhóm: SEO | Tách sitemap, structured data, internal links | T12, T21, T31, T32, T33 | Chỉ canonical published indexable; private noindex |
| T41 | Trang chủ theo module sẵn sàng | Home/view/CSS liên quan | T12, T21, T31, T32, T36 | Chỉ giới thiệu nội dung có thật; kiểm mobile |
| T42 | Nhóm: nghiệm thu/staging | Tách từng luồng, security, restore, mobile, runtime | Các task trong phạm vi phát hành | Có bằng chứng mới, điều kiện triển khai và giới hạn; không tự deploy |

## Cách kiểm tra theo loại task

- Tài liệu: kiểm diff, link, ID/phụ thuộc, bảo toàn lịch sử; không cần build.
- Migration: DB test riêng, kiểm dữ liệu/quan hệ cũ, chạy lặp khi phù hợp và khả năng phục hồi; không dùng tài khoản production.
- Backend/import: syntax PHP và test tập trung cho validation, quyền, transaction, idempotency, version/history và che đáp án theo phạm vi.
- UI/routes/SEO: HTTP/render, 404/301/canonical/noindex khi liên quan; kiểm browser/mobile/keyboard cho hành vi thay đổi.
- Vận hành: dùng môi trường được duyệt, ghi rõ runtime/dataset/ngày và giới hạn. Bằng chứng local không thay nghiệm thu staging/production.

## Các nhánh chưa chốt thành task triển khai

T02 phải bao phủ toàn SPEC, kể cả các phần chưa có dòng độc lập: writing, pronunciation, flashcards công khai, translation practice, FAQ, analytics chất lượng nội dung, publishing nâng cao, cache/revalidation và AI grading tùy chọn. Khoảng trống được xác nhận phải có task con nhỏ, phụ thuộc và duyệt trước; không tự mở rộng task hiện tại.

Nội dung A1–C1, 14 danh mục Grammar và các nhóm Vocabulary cần gói biên tập/import được duyệt riêng. Không coi nội dung seed là chương trình production hoàn chỉnh. Multiplayer để sau; AI grading chỉ khi được bật/cấu hình và có timeout/rate limit/fallback.

## Trạng thái và điểm dừng

T01–T05 đã hoàn thành trong phạm vi tài liệu/khảo sát tĩnh. T06 đã có migration và test DB fixture riêng; chưa áp dụng DB ứng dụng/production. [Ma trận T02](SPEC_V1_GAP_ANALYSIS.md) có các task con CMS/SEO/nghiệm thu; [audit T03](BACKUP_STAGING_ROLLBACK_AUDIT.md) có checklist backup/staging/rollback và T03.1–T03.5 đề xuất chưa duyệt. Hoàn thành khảo sát T03 không có nghĩa đã đạt cổng an toàn migration: backup/restore/runtime/quyền phải được xác minh trên môi trường liên quan trước khi thay đổi dữ liệu.

[Mapping T04](URL_MIGRATION_PLAN.md) đã có kế hoạch route/canonical/301; inventory production và cutover chưa thực hiện.

[Thiết kế T05](DATA_EXTENSION_DESIGN.md) ghi schema đề xuất và invariants. T07/T16 phải chia writer/reader/schema/adapter thành task con trước triển khai.

Task tiếp theo đề xuất: T07.1 - Đồng bộ writer primary membership; chốt file/phạm vi trước duyệt. T07.2 reader/fallback và T07.3 regression sẽ được duyệt riêng. Không tự chạy migration hoặc triển khai task kế tiếp.
