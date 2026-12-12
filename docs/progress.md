# Theo dõi triển khai SPEC V1.0 mới

Cập nhật: 22/10/2026 (Asia/Ho_Chi_Minh).

Đây là file theo dõi tiến độ duy nhất. Git đang theo dõi tên `docs/progress.md`; giữ tên này để không phá link hiện có hoặc tạo hai file chỉ khác chữ hoa/thường. Trên filesystem macOS hiện tại, `docs/PROGRESS.md` truy cập cùng file. Dùng tên lowercase trong link để tương thích Linux.

Kế hoạch, phụ thuộc và tiêu chí: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Trạng thái task

- [x] T01 - Thiết lập kế hoạch và sổ tiến độ.
- [x] T02 - Ma trận SPEC mới → code/test hiện có (khảo sát tĩnh).
- [x] T03 - Kiểm tra backup/staging/rollback (chỉ đọc).
- [x] T04 - Mapping URL theo routes và kế hoạch 301/canonical.
- [x] T05 - Thiết kế dữ liệu mở rộng và tương thích phiên bản.
- [x] T06 - Migration lesson–unit và kiểm thử DB fixture riêng.
- Đang thực hiện: không có.
- Chưa triển khai: T07–T42; các nhóm lớn phải được tách task con trước khi xin duyệt.
- Task tiếp theo đề xuất: T07.1 - Đồng bộ writer primary membership; phân tích phạm vi trước duyệt.
- Chờ người dùng duyệt task tiếp theo; không tự chuyển task.

## Nhật ký T06

- Trạng thái: Hoàn thành migration và kiểm thử trên database test riêng; chưa áp dụng DB ứng dụng/production.
- Thêm mce_lesson_units: PK(unit_id,lesson_id), hai index đọc theo lesson/thứ tự, FK RESTRICT. Backfill sort_order/required từ lesson; kiểm orphan trước DDL; chạy lặp không ghi đè membership đã chỉnh.
- Files thay đổi: `database/migrations/20261022_lesson_units.php`, `tests/lesson_units_migration.php`, `docs/IMPLEMENTATION_PLAN.md`, `docs/progress.md`. Bốn file cần thiết gồm migration, regression test và hai tài liệu tiến độ bắt buộc.
- Kiểm tra: PHP lint cả hai file PASS; MariaDB local integration PASS cho backfill, repeat, shared membership, nguồn nguyên trạng, FK và orphan rejection. Fixture mới `mce_membership_test_1020cc79f487` được giữ lại; không ghi credentials vào file.
- Điều kiện T03: runner chỉ cho local host, tự tạo DB test tên ngẫu nhiên, không USE DB cấu hình ứng dụng. Không cần backup DB ứng dụng vì không chạm DB đó; chưa chứng minh restore/staging/production.
- Giới hạn: runner kiểm migration trực tiếp trên schema thật và fixture nhỏ; chưa kiểm tải lớn/concurrent migration. Bảng chưa được runtime đọc/ghi, writer cũ vẫn hoạt động; không áp dụng migration trên DB ứng dụng tự động.
- Quyết định: deployment migration cần một runner tại một thời điểm; không chạy đồng thời backfill và thay primary placement. Không DROP hoặc sửa dữ liệu nguồn.
- Task đề xuất: T07.1 - khảo sát/chốt writer primary membership trước triển khai; T07.2 reader/fallback và T07.3 regression sau đó, duyệt riêng.

## Nhật ký T05

- Trạng thái: Hoàn thành thiết kế; chưa tạo/chạy migration.
- Báo cáo: [DATA_EXTENSION_DESIGN.md](DATA_EXTENSION_DESIGN.md).
- Đã thiết kế membership nhiều–nhiều, question/exercise versions, Grammar/vocabulary, identity/upsert và rollback additive.
- Quyết định quan trọng: giữ version JSON và attempt cũ; mce_items.exercise_id là ID câu cũ, không FK sang bộ exercise mới. Published exercise pin question version; primary unit cũ giữ tương thích trong thời gian chuyển đổi.
- Files thay đổi: `docs/DATA_EXTENSION_DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/progress.md`.
- Kiểm tra tài liệu/link/diff; không sửa code, DB hoặc chạy test ứng dụng.
- Còn mở: DDL chi tiết và standalone exercise adapter phải chốt khi task tương ứng được duyệt; T07/T16 cần chia nhỏ trước triển khai.
- Task tiếp theo: T06 trên DB test riêng sau kiểm điều kiện T03; dừng chờ duyệt.

## Nhật ký T04

- Trạng thái: Hoàn thành thiết kế theo source; chưa áp dụng URL/redirect.
- Báo cáo: [URL_MIGRATION_PLAN.md](URL_MIGRATION_PLAN.md), mapping routes, legacy giữ lại, canonical/301, query/method policy và checklist inventory.
- Quyết định: chỉ redirect khi nội dung tương đương; không gộp courses/articles legacy vào learning-paths/Grammar tự động. Router hiện redirect không phân biệt method nên phải xử lý POST tương thích trước cutover.
- Files thay đổi: `docs/URL_MIGRATION_PLAN.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/progress.md`.
- Kiểm tra: link nội bộ, diff và lịch sử tiến độ; không chạy HTTP test, DB hoặc crawl production.
- Còn thiếu: inventory slug/URL index thực tế, xác nhận collision và kiểm chuyển đổi trên staging.
- Task kế tiếp: T05; dừng chờ duyệt.

## Nhật ký T03

- Trạng thái: Hoàn thành khảo sát chỉ đọc; chưa nghiệm thu backup/staging/rollback thực tế.
- Báo cáo: [BACKUP_STAGING_ROLLBACK_AUDIT.md](BACKUP_STAGING_ROLLBACK_AUDIT.md).
- Đã đối chiếu SQL/media backup, restore/drill tests, migration runner, retention, Docker/Compose, CI và private-path protection; lập checklist trước migration và staging/production, cùng runbook rollback đề xuất.
- Kết quả chính: có restore vào đích mới, nhưng SQL/media chưa có snapshot/manifest chung; migration có thể áp dụng một phần và không có down runner; cron/worker, HTTPS và off-host backup cần hạ tầng riêng. Docker không có trong PATH; có binary client XAMPP nhưng chưa kiểm quyền/phiên bản server.
- Files thay đổi: `docs/BACKUP_STAGING_ROLLBACK_AUDIT.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/progress.md`.
- Kiểm tra: links/tham chiếu, diff và bảo toàn lịch sử. Chỉ đọc phiên bản PHP/Python và kiểm binary có mặt; không truy vấn DB, chạy backup/restore/test tích hợp, migration, server hoặc deploy.
- Rủi ro còn lại: cổng an toàn migration có dữ liệu chưa được chứng minh; cần drill riêng trên DB test. Không suy diễn CI/config có sẵn thành staging đã hoạt động.
- Quyết định: giữ rollback additive/code tương thích hoặc restore sang đích mới; không tự DROP/down migration. T03.1–T03.5 là đề xuất chưa duyệt.
- Task tiếp theo: T04 (tài liệu mapping URL); dừng chờ duyệt.

## Nhật ký T02

- Trạng thái: Hoàn thành khảo sát tĩnh; chưa nghiệm thu chức năng mới.
- Báo cáo: [SPEC_V1_GAP_ANALYSIS.md](SPEC_V1_GAP_ANALYSIS.md), bao phủ các nhóm yêu cầu trong 18 mục SPEC; có code/test tham chiếu và giới hạn bằng chứng.
- Khác biệt chính: schema import/upsert, question bank/version độc lập, lesson nhiều unit, URL tiếng Anh, guest học bị giới hạn preview, rich blocks/Grammar, XP cấu hình và các module chưa có.
- Đã đề xuất task con CMS/SEO/nghiệm thu; chưa duyệt và chưa triển khai. Các nhóm còn lớn phải chia tiếp khi đến lượt.
- Files thay đổi: `docs/SPEC_V1_GAP_ANALYSIS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/progress.md`.
- Kiểm tra: diff tài liệu, link nội bộ và ID/phụ thuộc tham chiếu; không chạy test ứng dụng/build, không truy vấn DB hoặc migration trong T02.
- Rủi ro: kết luận dựa trên source đã khảo sát; nội dung thực, staging, SEO index và kết quả runtime chưa xác minh. Không dùng artifacts cũ như kiểm thử mới.
- Task đề xuất tiếp theo: T03; dừng chờ duyệt.

## Nhật ký T01

- Trạng thái: Hoàn thành.
- Đã tạo backlog có phạm vi, phụ thuộc, tiêu chí và cách kiểm tra.
- Files thay đổi: `docs/IMPLEMENTATION_PLAN.md`, `docs/progress.md`.
- Kiểm tra: link tài liệu nội bộ, đủ ID T01–T42, lịch sử bên dưới được giữ nguyên và diff chỉ gồm hai file tài liệu.
- Không chạy test ứng dụng/build/migration trong T01 vì chỉ thay đổi tài liệu.

## Baseline và quyết định kỹ thuật

- Nguồn yêu cầu cho backlog mới là SPEC V1.0 đính kèm trong hội thoại ngày 22/10/2026. `docs/specification.md` là bản khác; chưa sửa hoặc dùng nó thay SPEC mới.
- Giữ PHP MVC/PDO/MariaDB và HTML SSR; Next.js trong `legacy/nextjs` không phải runtime chính.
- Tái sử dụng Content/Assessment/Study/Review/Motivation, auth, CMS, queue, SEO và test hiện có.
- Giữ ID/version/attempt cũ; mở rộng schema bằng migration additive sau khi được duyệt. Không đổi production trong task local.
- URL mới dùng tiếng Anh; phải có mapping/301 trước khi chuyển URL cũ.
- Nhập JSON phải giữ tương thích định dạng cũ, mặc định draft, không tự publish.
- Không đánh dấu đạt SPEC mới chỉ vì module tương tự đã tồn tại.

## Công việc local đã thực hiện trước T01

Theo yêu cầu riêng trong hội thoại, đã tạo DB local `motchutenglish` bằng script `database/setup-local.php`, sau khi xác nhận DB không có bảng. `database/check.php` đã PASS kiểm kết nối/schema bằng thông tin kết nối local được truyền qua biến môi trường của lệnh. Không sửa file cấu hình, không seed nội dung hoặc tạo admin trong bước này. Đây không phải migration T06 hoặc nghiệm thu production.

## Rủi ro và phần chưa xác minh

- Import hiện tại khác envelope mới và chưa có upsert nội dung theo SPEC.
- Lesson hiện gắn một unit; question bank độc lập và quan hệ nhiều–nhiều cần thiết kế trước khi mở rộng.
- URL chính còn tiếng Việt; chưa kiểm URL được index hoặc production.
- Bằng chứng test/audit bên dưới thuộc lịch sử và SPEC trước; chưa chạy lại trong T01. Số lượng nội dung cũ không mô tả DB local vừa tạo.
- Staging, SMTP, quyền audio, backup ngoài máy, hiệu năng mục tiêu và nghiệm thu accessibility còn cần xác minh theo từng task.

## Quy tắc cập nhật sau mỗi task được duyệt

Ghi ID/tên, trạng thái, việc đã làm, files đã sửa, kiểm tra và kết quả thực tế, rủi ro còn lại, quyết định kỹ thuật và task kế tiếp. Task chưa kiểm chứng không ghi hoàn thành. Sau báo cáo phải dừng chờ duyệt.

---

## Lịch sử trước backlog SPEC mới (giữ nguyên)

# Tiến độ — 22/10/2026

Đã cập nhật đến A14, A02 local và renderer flashcard trong lesson. Chưa hoàn tất toàn bộ spec hoặc nghiệm thu ra mắt. Đối chiếu chi tiết tại [traceability](spec-traceability.md) và [audit cùng các phần cập nhật](spec-audit-2026-10-21.md).

## Checklist hiện tại

> Đã hoàn tác hai đợt chỉnh nút/CSS và bố cục UI gần nhất theo yêu cầu. Giữ các sửa logic, flashcard và accessibility trước đợt UI.



- [x] Cách ly review/concept: preview và guest chưa claim không tạo thẻ ôn tài khoản; API kiểm server, player dùng canSaveConcepts. Hồi quy/Chrome kiểm claim hợp lệ, retry chống trùng và account khác bị chặn.

- [x] A01/A13: phục hồi worker, retry có giới hạn, xử lý delivery chưa rõ; đồng nhất timezone API/HTML/job và kiểm thử DST.
- [x] A03/A04: workflow xuất bản và membership bộ từ; sửa đúng draft, phát hiện bản sửa cũ, trả duyệt có lý do.
- [x] A05: phân trang sổ từ và quản lý thẻ, giữ tìm kiếm/bộ lọc và quyền owner.
- [x] A06: POS/audio trong snapshot thẻ mới; phát audio, tốc độ, lỗi/thử lại và tương thích snapshot cũ.
- [x] A07: thống kê tuần và lịch sử lượt học có phân trang, mở lại đúng phiên bản cũ. Chưa có biểu đồ tương tác.
- [x] A08/A09: funnel theo consent, retention và thời điểm event; SEO override qua workflow, mặc định và kiểm quyền. Chưa xác nhận GA4 ingestion thật.
- [x] A10: field errors, giữ dữ liệu không nhạy cảm, order/match; bổ sung menu Enter/Escape, skip link focus main, scroll-padding theo chiều cao header và status không che focus. Chrome kiểm main landmark/tên textbox/mặt thẻ ẩn. [Phạm vi và checklist](accessibility-a10.md).
- [x] A11: lỗi import theo field path, processed/total thực, polling đúng quyền, rollback nguyên tử và retry.
- [x] A12: sửa hướng dẫn và kiểm fresh install/SQL-media restore local; mở rộng CI từ backup rỗng sang packaged runtime/schema/admin/HTTP/worker/backup/media hash, lưu reports và loại evidence cũ. [Phạm vi](container-a12.md).
- [x] A14: đồng bộ số đo, trạng thái và phạm vi bằng chứng trong tài liệu.
- [ ] A02: đã giảm truy vấn profile và vòng lặp dựng attempt, thêm runner benchmark độc lập; CGI p95 1151.40 ms chưa đạt; Apache/PHP 8.5 FastCGI ba lượt 607.98/613.66/642.30 ms, đều 0/50 lỗi và đạt ngưỡng local. Còn nghiệm thu staging. Xem [báo cáo A02](performance-a02.md).
- [ ] A10: audit screen reader thủ công và WCAG; kết quả Chrome không thay nghiệm thu này.
- [ ] A12: runner container đã viết và kiểm cú pháp; chưa có Docker CLI để build/chạy thật, CI từ xa chưa chạy. Còn xác nhận runtime triển khai mục tiêu.
- [x] Lesson flashcard: có mặt trước/mặt sau, ghi nhớ tùy chọn, lật bằng bàn phím sau server xác nhận; test chỉ hiện đáp án sau finish. Kiểm offline/reconnect/resume và điểm null qua Chrome. Luồng này không dùng ratings/lịch ôn của `/on-tap`.
- [ ] Nghiệm thu staging theo mục 26–29; xác nhận SMTP, nội dung audio có quyền, pháp lý, HTTPS, cron, cảnh báo và backup ngoài máy.

## Bằng chứng và giới hạn

| Artifact | Kết quả ghi nhận | Phạm vi |
|---|---|---|
| [Hồi quy](artifacts/test-report.json) | 2026-10-22T05:06:02.759591+00:00, `all_passed=true` | DB local riêng; gồm kiểm review/concept preview/guest/claim và Chrome, mail sink. Không chạy lại performance/restore. |
| [Chrome](artifacts/browser-report.json) | 2026-10-22T06:40:36.704Z; 360/390/768/1440 px, không overflow/exception trong các case đã chạy | Chạy lại sau hoàn tác hai đợt UI/CSS. Giữ kiểm logic học, flashcard, accessibility và preview isolation trước đó; public route smoke qua. Không chạy lại performance/restore. |
| [Cài đặt A12](artifacts/a12-install-report.json) | 22/10/2026 04:05 UTC, 15 checks qua | Fresh install, migration lặp, tạo admin, seed/worker, SQL/media backup/restore. Docker chưa chạy do máy chưa có Docker. |
| [Hiệu năng](artifacts/performance.json) | 22/10/2026 04:33 UTC; 50 phiên, 0 lỗi, p95 **642.30 ms**, `target_met=true` | Apache riêng + một PHP 8.5 FastCGI worker, đạt ngưỡng local ở 3 lượt (607.98/613.66/642.30 ms). Chưa staging. CGI trước đó 1151.40 ms vẫn được giữ riêng. [Chi tiết](performance-a02.md). |
| [Phục hồi chức năng](artifacts/restore-report.json) | **1.219 giây**, login/catalog/progress/history/restart và media hashes đạt | Dataset test nhỏ, báo cáo lịch sử không có timestamp nội tại; không suy ra RPO/RTO production hoặc backup ngoài máy. Khác smoke test fresh install A12. |

Môi trường đã kiểm local: Windows, PHP 8.5.11, XAMPP MariaDB 10.4.32. Apache 2.4.58 riêng + PHP 8.5.11 FastCGI đã đo local; PHP module 8.2 của XAMPP không dùng cho benchmark. Docker/CI được chuẩn bị cho runtime mới; chưa có kết quả build hoặc chạy từ xa. Báo cáo targeted A04/A08/A11 bổ sung bằng chứng từng phần, không phải nghiệm thu toàn spec.

## Nội dung và giới hạn sản phẩm

Snapshot nội dung từ audit 21/10: 2 lộ trình, 15 bài/checkpoint công khai (4 checkpoint), bài gợi ý 20 câu riêng, 40 nghĩa từ/4 bộ và 3 bài kiến thức; 2 bản nháp nghe cần audio hợp lệ. Không kiểm đếm lại database chính trong A14. Seed không tạo học viên/thành tích giả; WAV trong test không chứng minh nội dung nghe production sẵn sàng.

CMS dùng document JSON, câu hỏi là màn tra cứu; chưa có visual block builder hoặc question bank CRUD độc lập. Quản lý thẻ không phải màn lịch sử mọi lần rating. Số đo kiểm thử không thay kiểm duyệt nội dung, quyền media hoặc thông tin pháp lý.

## Chạy và bàn giao

Theo [README](../README.md), [vận hành](operations.md) và [kiểm thử](testing.md). CLI tạo admin dùng email, tên và `--local`; không ghi mật khẩu hoặc đường dẫn file credentials cá nhân vào handoff. Không sửa tài khoản admin đang có trong A14.

Chủ dự án cần cung cấp domain/hosting/HTTPS, SMTP, media có quyền, thông tin vận hành/pháp lý và cấu hình analytics nếu muốn bật. Việc enqueue không có nghĩa email đã gửi hoặc GA4 đã nhận.
