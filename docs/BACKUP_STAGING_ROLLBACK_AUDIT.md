# T03 - Kiểm tra backup, staging và rollback

Ngày: 22/10/2026 (Asia/Ho_Chi_Minh). Trạng thái: hoàn thành khảo sát chỉ đọc; chưa nghiệm thu vận hành.

Liên quan: [kế hoạch](IMPLEMENTATION_PLAN.md), [tiến độ](progress.md), [ma trận SPEC](SPEC_V1_GAP_ANALYSIS.md), [hướng dẫn vận hành hiện có](operations.md).

## Phạm vi và bằng chứng

Đã đọc script SQL/media backup, restore drill, migration runner, cleanup, Compose/Dockerfile, workflow CI và test restore/install/container. Chỉ kiểm phiên bản CLI và sự có mặt của binary trên máy; không mở config secrets, truy vấn DB, tạo backup, restore, chạy test tích hợp, khởi động server/container, migration hoặc deploy. File credentials và cấu hình môi trường không bị sửa.

| Thành phần | Bằng chứng | Kết luận từ source | Giới hạn |
| --- | --- | --- | --- |
| SQL backup | [backup.php](../database/backup.php) | Dump DB cấu hình vào writable/backups, single-transaction/skip-lock-tables/hex-blob; mật khẩu qua child env; xóa output khi client lỗi; chmod 0600 khi thành công | Không tự mã hóa/off-host/hash/restore verification; không có timeout ở proc_open; không bảo đảm consistency với media hoặc DDL đồng thời |
| Media backup | [media-backup.py](../database/media-backup.py) | Backup file media, bỏ symlink, archive chmod 0600 | Không tạo manifest liên kết SQL/release hoặc hash toàn gói; không khóa thay đổi media; không archive secrets |
| SQL restore drill | [restore-drill.php](../database/restore-drill.php) | Tạo DB mce_restore_test_* mới, không chủ động ghi đè DB nguồn; so count 7 bảng | So với DB nguồn đang sống, không phải manifest snapshot; ghi report nhưng không kiểm hết bảng/schema/semantic integrity; SQL đầu vào được thực thi bởi client với quyền tài khoản drill, chỉ dùng dump đáng tin cậy |
| Media restore drill | [media-backup.py](../database/media-backup.py) | Đích media-restore-* mới; kiểm đường dẫn/traversal/file, dùng tar filter data | Không tự chuyển media đang phục vụ hoặc so checksum; hash nằm trong test riêng; cần dung lượng đích |
| Functional restore test | [restore.py](../tests/restore.py), [restore_probe.php](../tests/restore_probe.php) | Có kiểm login/catalog/progress/history qua process mới và hash file media phục hồi | Phụ thuộc fixture learner/progress; không chạy trực tiếp trên DB ứng dụng mới/rỗng. Restore probe chặn DB sai prefix; wrapper vẫn phải dùng DB test cô lập |
| Fresh install/container | [install_smoke.py](../tests/install_smoke.py), [container_smoke.py](../tests/container_smoke.py) | Có test riêng cho cài mới, backup, media restore; container resources tạo riêng | Chưa chạy T03; container smoke không thay full SQL restore, HTTPS hoặc persistent Compose volume acceptance |
| Retention | [Jobs.php](../application/libraries/Jobs.php), hàm cleanup | Xóa backup-*.sql và media-*.tar.gz trực tiếp trong backups quá 30 ngày; có kiểm symlink/root | Chỉ có hiệu lực nếu cleanup được lên lịch; không kiểm bản off-host hợp lệ trước xóa; chưa thấy cleanup media-restore-* hoặc DB drill |
| Migrations | [migrate.php](../database/migrate.php), [apply-migrations.php](../database/apply-migrations.php) | Chạy schema rồi migration chưa ghi ledger, ghi version sau thành công | Không có down runner hoặc transaction bao toàn bộ; DDL có thể commit một phần. Phải kiểm trạng thái trước retry, không coi thông báo preserved là bảo đảm rollback |
| FK integrity | [20261020_integrity.php](../database/migrations/20261020_integrity.php) | Phát hiện orphan thì dừng, không tự xóa để thêm FK | Các constraint trước đó có thể đã áp dụng khi constraint sau lỗi; cần fixture lỗi và thử chạy lại trên DB test |
| Runtime mẫu | [Dockerfile](../Dockerfile), [compose.yaml](../compose.yaml) | PHP 8.5 Apache, MariaDB 10.11, writable/database volumes, web bind localhost, DB healthcheck | Compose chưa tạo cron/worker/backup service, HTTPS proxy hoặc off-host store; volume không phải backup |
| Cách ly secrets/private | [.dockerignore](../.dockerignore), [.htaccess](../.htaccess), [php-production.ini](../config-example/php-production.ini) | Image loại local database.php/.env/test/docs/writable; Apache deny private paths; secure cookies/error settings | Cần kiểm HTTP và reverse proxy thật; SESSION_SECURE=1 cần HTTPS; không suy ra cPanel/nginx đã có deny tương đương |
| CI | [php.yml](../.github/workflows/php.yml) | Có container build/Compose validation và isolated MariaDB integration/restore; upload reports chọn lọc | Workflow tồn tại không chứng minh job đã PASS; T03 không truy cập CI từ xa |

## Điều kiện local quan sát được

- PHP CLI 8.5.11; Python 3.14.3. Đây là CLI của host, không chứng minh PHP mà XAMPP web đang dùng hoặc MariaDB server version.
- Có mysql và mysqldump tại thư mục bin XAMPP; chưa chạy binary hoặc kiểm quyền backup/CREATE DATABASE.
- Không tìm thấy docker trong PATH của phiên khảo sát; chưa build image hay validate Compose bằng runtime.
- DB local đã được khởi tạo theo yêu cầu riêng trước T01. T03 không kiểm đếm dữ liệu, backup hay xác nhận quyền của tài khoản hiện cấu hình.
- Script SQL backup mặc định tìm mysqldump qua PATH; khi thử sau này cần cấu hình MYSQLDUMP_BIN/MYSQL_BIN theo binary đã xác nhận. PHP không tự đọc file .env.

## Checklist trước task migration local/test

Các ô chưa đánh dấu là điều kiện chưa được kiểm chứng, không khẳng định hệ thống chắc chắn lỗi.

- [ ] Xác nhận đích DB test cô lập, host/port/tên/prefix và quyền; không dùng production hoặc DB ứng dụng để chạy fixture.
- [ ] Xác nhận binary client tương thích server và quyền dump, disk space, private storage, extension/runtime thực tế.
- [ ] Nếu DB có dữ liệu cần giữ: tạo backup SQL + media + cấu hình bí mật qua kho riêng, ghi release/schema ledger, timestamp, hashes và vị trí khôi phục; không ghi secrets vào tài liệu/Git.
- [ ] Có khoảng dừng ghi phù hợp hoặc snapshot strategy để SQL/media nhất quán; không chạy DDL đồng thời với dump. Không coi hai lệnh backup tuần tự là snapshot nguyên tử.
- [ ] Thử restore bản backup vào đích mới; kiểm counts theo snapshot, quan hệ, login/history/progress và media references/hashes. Với DB rỗng dùng fixture test riêng.
- [ ] Kiểm migration trên DB test: chạy mới, chạy lặp, dữ liệu cũ, FK lỗi, lỗi giữa chừng và cách phục hồi; không tự xóa orphan.
- [ ] Xác nhận code cũ đọc được schema additive trước khi dùng rollback code; thêm schema không mặc nhiên có backward compatibility.
- [ ] Task migration được người dùng duyệt riêng; không ghép UI lớn. T03 không đáp ứng thay cho backup thực tế này.

T04/T05 là phân tích tài liệu có thể tiếp tục sau duyệt; các ô vận hành chưa đạt không ngăn công việc thiết kế chỉ đọc. Chưa đủ bằng chứng để coi cổng an toàn migration có dữ liệu đã đạt.

## Checklist trước staging/production

- [ ] Chọn hosting, runtime/engine, domain HTTPS/reverse proxy; xác nhận image thực sự build/chạy và phiên bản mục tiêu.
- [ ] Staging có DB, storage và secrets riêng; bản sao dữ liệu production phải được giảm/ẩn thông tin cá nhân trước khi dùng để test; không gửi mail/analytics thật từ fixture.
- [ ] Tách runtime CRUD, migration DDL và restore-drill CREATE DATABASE; root không mật khẩu chỉ dành local, không đưa vào hosting.
- [ ] Persistent media/session/storage có quyền service phù hợp; deny private paths được kiểm qua HTTP; có dung lượng và giám sát.
- [ ] Lên lịch tick/run/cleanup/reconcile và backup có chống overlap; có người nhận cảnh báo failed jobs, disk, backup tuổi cao, HTTP/DB/SMTP lỗi.
- [ ] Kho backup ngoài máy được mã hóa và kiểm truy cập, hashes, retention; thử lấy bản từ kho ngoài để phục hồi. Tệp trong cùng volume không đủ.
- [ ] Đo restore trên dataset phù hợp để xác nhận mục tiêu RPO/RTO; các số đo cũ trên local không chứng minh production.
- [ ] Có smoke/acceptance các luồng auth, học, tiến độ/history, media, import/worker, SEO/redirect và HTTPS cookie trên staging.
- [ ] Có bản release cũ, config tương thích, cutover/maintenance plan, người vận hành và tiêu chí rollback được duyệt.
- [ ] Có yêu cầu/cho phép riêng trước migration production, deploy hoặc chuyển cấu hình thật. Không tự push/commit/publish.

## Runbook rollback đề xuất để duyệt sau

1. Xác định phạm vi sự cố và mốc dữ liệu cần bảo toàn; tạm dừng ghi và worker/cron liên quan trong cửa sổ được duyệt. Không để worker release cũ tiếp tục ghi trong lúc cutover.
2. Nếu chỉ code lỗi và schema tương thích: đưa về release code/config đã kiểm, giữ schema additive; chạy smoke trước mở lại traffic.
3. Nếu dữ liệu/schema lỗi: phục hồi SQL/media tin cậy vào DB/thư mục mới, giữ nguồn để điều tra; kiểm schema ledger, quan hệ, lịch sử/progress, media hashes và dữ liệu phát sinh sau backup.
4. Lập phương án xử lý ghi sau snapshot để tránh mất dữ liệu âm thầm. Kiểm job/delivery với trạng thái provider; không replay email/analytics đã gửi hoặc delivery uncertain.
5. Sau duyệt cutover, đổi kết nối/storage có kiểm soát, invalidation cache phù hợp; kiểm HTTP/auth/history/media/worker. Mở lại worker có giám sát và lưu báo cáo.
6. Không chạy DROP/down migration để thử rollback. Chỉ dọn đích drill/backup theo task được duyệt và retention, sau khi chứng minh phục hồi được.

Đây là hướng dẫn đề xuất, không phải các bước đã thực hiện. Cần task riêng khi thử restore hoặc triển khai môi trường.

## Task bổ sung đề xuất, chưa duyệt

| ID | Mục tiêu nhỏ | Tiêu chí hoàn thành |
| --- | --- | --- |
| T03.1 | Kiểm runtime/client/quyền trên DB test | Đích cô lập và binary/version/quyền được xác nhận; không sửa DB ứng dụng |
| T03.2 | Drill SQL trên fixture nhỏ | Backup/restore đích mới, counts/integrity/history được kiểm; không dùng DB production |
| T03.3 | Drill media nhỏ | So hash, kiểm traversal và nguyên trạng nguồn trong fixture riêng |
| T03.4 | Chuẩn bị manifest SQL/media/release | Thiết kế snapshot/hash/retention; nếu cần code, xin duyệt task riêng trước sửa |
| T03.5 | Kiểm packaged runtime trên môi trường có Docker | Build/config/container smoke có kết quả mới; không tự triển khai staging |

Task đề xuất tiếp theo trong backlog: **T04 - Lập mapping URL cũ → URL tiếng Anh**, chỉ phân tích/tài liệu. Dừng chờ duyệt.
