# T05 - Thiết kế dữ liệu mở rộng SPEC V1.0

Ngày: 22/10/2026. Thiết kế đề xuất, chưa có migration/schema/code mới được áp dụng.

Nguồn: [product.sql](../database/product.sql), [Content.php](../application/libraries/Content.php), [Study.php](../application/libraries/Study.php), [Assessment.php](../application/libraries/Assessment.php), [data-model.md](data-model.md). Điều kiện triển khai: [audit T03](BACKUP_STAGING_ROLLBACK_AUDIT.md). Tiến độ: [progress.md](progress.md).

## Nguyên tắc và mapping

Giữ PHP/PDO/MariaDB, ID BIGINT UNSIGNED nội bộ và bảng mce_ hiện có. ID JSON ổn định ánh xạ qua namespace/external ID; slug chỉ phục vụ URL, không làm khóa quan hệ. Không đổi tên bảng chỉ để giống SPEC. Timestamps nghiệp vụ UTC; timezone người học giữ tại profile.

| SPEC | Tái sử dụng / mở rộng đề xuất |
| --- | --- |
| courses, course_units | mce_paths, mce_units; giữ legacy courses riêng đến khi có mapping nội dung |
| lessons, content_revisions | mce_lessons và mce_versions; published version bất biến |
| lesson_blocks | Giữ blocks có stable ID trong versioned JSON; chưa cần bảng riêng nếu không có truy vấn độc lập |
| lesson_units | Thêm mce_lesson_units với FK tới lesson/unit |
| grammar_categories | Thêm mce_grammar_categories; gắn category vào snapshot lesson và projection published |
| vocabulary_topics/items | Tận dụng mce_vocabulary_sets/set_items, mở rộng parent_id theo workflow |
| vocabulary_entries | Giữ mce_vocabulary mỗi row là một nghĩa; mở rộng word/image/relations khi T29 được duyệt |
| exercises/questions/versions | Thêm entity và version riêng; không đổi mce_items.exercise_id lịch sử |
| learning_sessions/question_attempts | Giữ mce_attempts/mce_items cho lesson cũ; session exercise độc lập thiết kế adapter riêng ở T16/T21 |
| user_progress/review | Giữ mce_progress/review_cards/review_events; tính aggregate từ membership và tiến độ |
| XP/streak/achievements | Giữ reward_ledger/streak/badges; cấu hình rules versioned ở T35/T37 |
| import/media/SEO/redirect/audit | Tận dụng mce_imports/external_refs/media/page_seo/redirects/audit/entity_drafts |

## Lesson tham gia nhiều unit/path

Bảng đề xuất `mce_lesson_units`: unit_id, lesson_id (BIGINT UNSIGNED), sort_order (INT), required (TINYINT). PK(unit_id, lesson_id), FK RESTRICT tới hai bảng nguồn; index(lesson_id,unit_id) và (unit_id,sort_order,lesson_id). Cho phép trùng sort_order nhưng luôn sort phụ lesson_id. Không cascade xóa lịch sử.

Backfill một membership từ mỗi lesson.unit_id, sao chép sort_order/required. Không xóa hoặc đổi unit_id cũ; nó là primary legacy placement. Quan hệ phụ không ghi đè primary. T06 chỉ tạo bảng/index/backfill và kiểm tính lặp, orphan, nguyên trạng dữ liệu cũ; không sửa UI.

T07 cần chia nhỏ trước triển khai: writer đồng bộ primary membership trong cùng transaction (CMS/import/seed liên quan), sau đó reader dùng membership mới. Trong giai đoạn chuyển tiếp, nếu primary membership chưa có do code cũ tạo lesson, reader có fallback/đối soát theo unit_id; không merge mù gây duplicate. Chỉ bỏ fallback sau khi mọi writer được chuyển và kiểm coverage. Không xóa primary qua thao tác unlink; chuyển primary phải explicit, có kiểm unit/path và giao dịch.

Hoàn thành lesson là thành tích toàn cục theo (user,lesson), tái sử dụng ở các path; không thưởng lại khi lesson xuất hiện nhiều nơi. Tiến độ unit tính required lessons distinct của unit; path dùng distinct lesson toàn path để tránh đếm hai lần. Locked là trạng thái suy ra từ chính sách, không ghi đè completion. Việc thay membership có thể đổi mẫu số tiến độ: phải giải thích trên UI; nếu cần curriculum snapshot theo enrollment thì là task riêng, chưa bổ sung ngầm.

Activity type và unlock rules đưa vào cấu hình được validate ở T07/T34; không tạo generic polymorphic FK không kiểm được. Vocabulary/practice/listening activity phải có target type/ID hợp lệ, được chốt schema riêng trước mở rộng.

## Grammar và rich content

`mce_grammar_categories`: id BIGINT UNSIGNED PK, slug VARCHAR(150) UNIQUE, title VARCHAR(200), description TEXT, sort_order INT, status VARCHAR(20), timestamps; index(status,sort_order,id). Archive danh mục thay xóa; danh mục đang có nội dung không được xóa vật lý. Danh mục mới không tự publish.

Lesson draft snapshot có grammar_category_id, title_en, level và metadata mới; projection category trên lesson chỉ đổi trong publish transaction. FK RESTRICT cho projection; references trong JSON kiểm service trước publish. Đổi category làm đổi URL thì cần mapping 301 của T04. Không chuyển mọi article cũ thành Grammar.

Giữ document schemaVersion cũ và thêm adapter schema mới; objectives mảng/chuỗi được chuyển có chủ đích. Block ID ổn định trong một version, whitelist field/type và media references. Published document không được sửa tại chỗ. Không tách blocks thành bảng mới chỉ vì SPEC liệt kê bảng nếu version JSON đáp ứng quản trị/import/render.

## Question bank, exercise và version bất biến

| Bảng đề xuất | Khóa/fields quan trọng | Ràng buộc/index |
| --- | --- | --- |
| mce_questions | id, current_version_id nullable, archived | FK version; kiểm version thuộc question trong service hoặc composite FK khi chốt DDL |
| mce_question_versions | id, question_id, version_number, schema_version, document JSON, status, author_id, created_at/published_at | UNIQUE(question_id,version_number), FK question/author, index(status,question_id) |
| mce_exercises | id, slug, current_version_id nullable, archived | UNIQUE slug; current version phải cùng exercise |
| mce_exercise_versions | id, exercise_id, version_number, title, level, mode, grading_config JSON, status, author/timestamps | UNIQUE(exercise_id,version_number), FK nguồn/author |
| mce_exercise_questions | exercise_version_id, item_key VARCHAR(80), question_version_id, sort_order | PK(exercise_version_id,item_key), FK tới version; index(version,sort_order,item_key) |
| mce_lesson_exercises | lesson_version_id, exercise_version_id, sort_order | PK(lesson_version_id,exercise_version_id), FK versions; index(lesson_version_id,sort_order,exercise_version_id) |

Cả exercise và question phải pin phiên bản: không resolve current_version khi mở attempt cũ. Item key là vị trí logic ổn định trong bộ bài, tách khỏi question ID để không đụng câu dùng nhiều nơi. Nếu cho phép cùng câu xuất hiện nhiều lần, mỗi occurrence có item_key khác; blueprint/XP phải tránh thưởng lặp theo question stable ID.

Published question thay đổi tạo version mới; exercise đã publish không tự trỏ version mới. Biên tập tạo exercise revision rồi lesson revision, duyệt/publish rõ ràng. Version cũ vẫn đọc được sau archive để giữ lịch sử. Không xóa câu vắng mặt trong file import.

T14 tạo question schema; T15 service/version validation; T16 phải tách schema exercise/relations và adapter runtime thành task con trước triển khai. Không đưa toàn bộ các bảng trên vào một migration lớn.

## Tương thích attempt và nội dung cũ

`mce_items.exercise_id` hiện là ID câu trong lesson document, không phải ID bộ exercise mới. Giữ nguyên CHAR/VARCHAR và PK hiện tại; không thêm FK từ cột này tới mce_exercises. `mce_attempts.version_id` tiếp tục trỏ mce_versions; không rewrite document/version/response/grading/presented_order cũ.

Adapter cho lesson mới materialize snapshot câu đã pin vào document tương thích engine hoặc tạo snapshot runtime riêng được thiết kế ở T16. Snapshot phải lưu question/version/item mapping phía server; không gửi answer key trước thời điểm feedback hợp lệ. Việc chọn adapter cụ thể cần fixture/test trước viết migration runtime.

Không tự deduplicate câu legacy có cùng ID/text giữa hai lessons. Nếu backfill bank sau này, khóa nguồn phải gồm lesson ID + stable question ID; mỗi lesson version có mapping version riêng. Không suy ra equivalence chỉ từ prompt. Thử trên fixture có ID trùng giữa lesson, text trùng và đáp án thay đổi.

Session exercise độc lập không ép vào lesson giả hoặc sửa attempt cũ. Cần task thiết kế nhỏ xác định session storage và adapter shared grading trước T21. Progress in-progress lấy từ active attempt; completed giữ tiêu chí server ở T34, không đặt chỉ vì GET trang.

## Vocabulary, taxonomy và media

T29 dùng sense ID hiện hữu, mở rộng word riêng lemma khi cần, image_id FK media và references grammar có bảng nối typed FK. Synonym/antonym đề xuất quan hệ sense-to-sense có relation_type, unique(source,target,type), cấm self relation; nếu chỉ text chưa có sense thì cần field riêng, không giả ID.

Topic parent_id nullable trên vocabulary_sets có FK self RESTRICT; service cấm cycle và quản lý draft/published membership/parent đồng bộ. Giữ topic string cũ để tương thích, không tự dịch hoặc đổi topic slug. Vocabulary_set_items giữ many-to-many. Tất cả các thay đổi field thực tế cần migration riêng, validation và export/import adapter.

Media chỉ tham chiếu ID được kiểm MIME/quyền/license/publication; không cho JSON tự fetch URL tùy ý. Không xóa media đang được immutable version hoặc review snapshot sử dụng.

## Import identity, transaction và workflow

Envelope mới schema_version/content_type/operation được normalize về model nội bộ. External key xác định theo namespace + type + external ID; không tự match bằng title. mce_external_refs hiện là polymorphic registry, không thể có FK entity_id tới nhiều bảng: giữ registry tương thích, validate loại/target trong transaction; nếu tách typed reference tables phải task riêng.

create: từ chối identity đã tồn tại; update: yêu cầu identity tồn tại; upsert: tạo hoặc tạo draft revision trên entity đã có. Slug collision khác ID trả lỗi cụ thể, không nhận nhầm đối tượng. Request lặp dùng payload hash/operation/identity và import job idempotency để không sinh draft/version trùng; cùng identity nhưng nội dung khác là bản sửa mới, kiểm expected/base version để chống ghi đè stale.

Commit bundle resolve references theo ID, validate toàn bộ rồi transaction nội dung; job telemetry không là bằng chứng đã commit. Lỗi rollback cả content bundle, báo field path và record. Không tự publish; published projection chỉ đổi sau workflow. Publish phải kiểm FK/reference/version/current pointer, cập nhật SEO/redirect/cache generation cùng thay đổi logic có cơ chế phục hồi nhất quán.

## Trình tự migration và rollback

1. Xác minh điều kiện T03 trên DB test; ghi counts/checksum/ledger trước khi thay dữ liệu cần giữ.
2. T06 additive membership + backfill; kiểm orphan thì dừng, không tự sửa/xóa dữ liệu. T07 writer/read adapter triển khai sau duyệt riêng.
3. T08 Grammar; T14 question bank; T16 exercise/version/relations chia migration nhỏ. T29 vocabulary độc lập.
4. Mỗi migration kiểm schema hiện hữu và chạy lặp; không đánh dấu ledger thành công khi chưa hoàn tất. DDL có thể commit một phần nên cần kiểm trạng thái sau lỗi trước retry.
5. Rollback code chỉ khi đã kiểm tương thích với schema additive. Không DROP bảng/cột hoặc sửa published snapshots; lỗi dữ liệu dùng restore đích mới theo kế hoạch T03 được duyệt.

## Tiêu chí kiểm thử cho các task sau

- Backfill membership đủ/mỗi lesson một primary, chạy lặp không trùng, sort/required đúng và nguồn nguyên trạng.
- Một lesson hai path, đổi membership, archive và quyền guest không làm đếm/thưởng lặp.
- Một question nhiều exercise; publish version mới không đổi attempt hoặc exercise đã pin.
- Legacy ID trùng giữa bài không bị gộp; responses/grading/history cũ đọc đúng sau migration.
- Import create/update/upsert lặp, stale base, collision, broken reference và lỗi giữa bundle đều có kết quả xác định.
- Chặn delete referenced version/media; JSON XSS/URL media không hợp lệ bị từ chối.
- Đo query/index bằng dataset test phù hợp; chưa giả định tạo index đồng nghĩa đạt hiệu năng production.

## Phạm vi hoàn thành và điểm còn mở

T05 hoàn thành thiết kế quan hệ cốt lõi, quy tắc ID/version/import/compatibility và thứ tự migration. DDL chính xác, adapter standalone exercise, unlock/activity schema và cấu hình XP/badges cần chốt trong task nhỏ tương ứng; không coi thiết kế này là schema đã chạy.

Task tiếp theo đề xuất: T06 - migration membership lesson–unit trên DB test riêng, chỉ sau khi kiểm điều kiện T03 trong phạm vi được duyệt. Nếu thiếu điều kiện runtime/backup thì tách T03.1 trước, không chạy migration trên DB ứng dụng.
