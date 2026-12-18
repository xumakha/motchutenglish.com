# Codex task: viết lại nội dung các trang thư viện cho khác hẳn spage.vn

> **18/12: BỎ QUA toàn bộ `tu-vung__*.html` (các trang chủ đề /tu-vung/*).** Người dùng muốn các trang này chỉ là danh sách từ phẳng (không chia mục, không câu ví dụ); Claude đã chuyển bằng `tools/seo/rebuild/flatten_vocab.py`. Đừng ghi đè, kể cả bản nháp đang làm trong prose-drafts.

> **QUY TẮC MỚI 18/12 (người dùng yêu cầu): viết RÕ NGHĨA, KHÔNG VĂN HOA.** Tiêu đề H1/H2/H3 và tên nhóm phải gọi thẳng tên chủ đề, ví dụ “Động vật”, “Vật nuôi”, “Trái cây nhiệt đới”, “Phòng bếp”, chứ không viết kiểu “Muông thú quanh ta”, “Leo dốc vào buổi sớm”, “Gặp biển”, “Mở tủ bếp”, “Chặng 1: …”. Câu văn ngắn, dùng từ phổ thông, nói thẳng vào việc; không mở bài bằng tình huống vòng vo (“Nếu chiều nay đi chợ…”).

> **CẬP NHẬT 18/12: Claude đang viết lại hạng 503–611** (tieng-anh-theo-mon-hoc/*, tro-choi-hoc-tieng-anh/*, các trang tính năng ở cuối danh sách). Codex làm tiếp từ hạng hiện tại và **dừng ở hạng 502**. Bỏ qua luôn `tieng-anh-theo-lop/*` và `tu-vung-tieng-anh-theo-lop/*` (tạm dừng vì bản quyền sách giáo khoa).


## Vì sao
Thư viện trang tĩnh của motchutenglish.com ban đầu được sao từ spage.vn. Google có thể coi là nội dung trùng lặp.
Mục tiêu: **mọi trang phải là nội dung riêng**: diễn đạt khác, ví dụ khác, bố cục và các mục khác, chứ không chỉ đổi vài chữ.

## Phạm vi
Danh sách trang và thứ tự làm nằm ở `tools/seo/rebuild/prose-priority.csv`, khoảng 615 trang, làm từ hạng 1 trở đi.
Mỗi trang là một fragment HTML trong `application/views/spage/library/<file>`.

**Không đụng tới:**
- `dong-tu-co-quy-tac__*`, `dong-tu-bat-quy-tac__*`, `phrasal-verb__*`: Claude đang dựng lại bằng script.
- `bai-viet__*`: được sinh từ `tools/articles/src/*.json`.
- Các trang đã viết mới, tức đã ≤ 20% trong báo cáo.
- File PHP/JS/CSS, `dictionary.json`.
- Không commit.

## Đo mức trùng
```
python tools/seo/originality/check.py <file1.html> <file2.html> ...   # mức trùng từng trang (so với bản sao gốc)
python tools/seo/originality/check.py                                # tổng hợp toàn bộ + ghi report.csv
```
**Đạt khi mỗi trang ≤ 20%, tốt nhất ≤ 10%.** Các bảng dữ kiện thuần (danh sách từ + IPA) có thể còn trùng một phần. Khi đó hãy đổi cách trình bày: thêm cột, gom nhóm khác, viết ví dụ mới, bỏ bớt mục thừa, để kéo tỉ lệ xuống.

## Cách viết lại một trang
1. Đọc trang hiện tại để nắm **chủ đề, ý định tìm kiếm và dữ kiện**: quy tắc ngữ pháp, danh sách từ, IPA, công thức. Dữ kiện giữ được, còn câu chữ thì không.
2. Viết lại từ đầu bằng giọng của Một Chút English: thân thiện, ngắn gọn, hướng tới người Việt tự học.
   - **Trả lời ngay câu hỏi chính ở đoạn đầu.** Ví dụ: "Thì hiện tại đơn dùng để…, công thức S + V(s/es)."
   - **Câu ví dụ tiếng Anh và bản dịch phải mới 100%**: đổi tình huống, tên người, bối cảnh Việt Nam.
   - **Đổi bố cục:** thứ tự mục khác, tiêu đề H2/H3 khác, gộp hoặc tách mục cho hợp lý.
   - **Bỏ phần thừa:** đoạn lan man, câu chung chung, mục lặp lại ý.
   - **Thêm phần có giá trị riêng**, tùy trang:
     - "Lỗi người Việt hay mắc" (câu sai → câu đúng + lý do);
     - "Mẹo nhớ nhanh";
     - "Tự kiểm tra" 3–5 câu, đáp án để trong `<details><summary>`;
     - bảng so sánh;
     - "Áp dụng ngay" (gợi ý luyện tập 5 phút).
   - Cuối trang có mục `<h2>Câu hỏi thường gặp</h2>` với 3–5 câu hỏi mới, viết bằng `<dl><div class="rounded white"><dt class="bold">…</dt><dd class="subtle">…</dd></div></dl>` hoặc `<details><summary>`. Site tự sinh FAQPage JSON-LD từ mục này.
3. Nếu tiêu đề hoặc mô tả trang (trong `index.json`) còn giống spage, ghi lại ở sidecar `tools/seo/pages/<file không .html>.json`:
   - nội dung: `{"path": "...", "title": "...", "description": "...", "file": "..."}`;
   - title ≤ 60 ký tự, description ≤ 155 ký tự;
   - giữ từ khóa chính của trang.

## Quy ước HTML (bắt buộc)
- Chỉ là fragment: không `<html>`, `<head>`, `<script>`, `<style>` hay thuộc tính `style=""`. CSP chặn script inline.
- **Heading:**
  - đúng 1 `<h1>`, nằm đầu trang;
  - không nhảy cấp (H2 → H4);
  - không đặt nút hay biểu tượng vào trong heading;
  - các nhãn giao diện thuần không làm heading.
- Dùng lại các class có sẵn của site: `rounded white|yellow|blue|purple`, `grid cols-2|cols-3|cols-4`, `wrap`, `subtle`, `small`, `bold`, `overflow` (bọc `<table>` để cuộn ngang), `align-center`, `panel bordered`.
- **Thẻ từ vựng có nút loa tự động:**
  - viết `<h3 class="wrap"><a class="bold" href="/tu-dien/<slug>" lang="en">word</a><span>IPA</span></h3>`;
  - chỉ link `/tu-dien/<slug>` khi slug có trong `application/views/spage/library/dictionary.json`; nếu không có thì dùng `<span lang="en">`;
  - muốn có nút nghe cho câu tiếng Anh bất kỳ: `<button type="button" class="speak-word" data-say="câu tiếng Anh" aria-label="Nghe">🔊</button>`, đặt bên ngoài heading.
- Tiếng Anh luôn bọc `lang="en"`.
- **Giữ nguyên các thứ JS dùng tới:**
  - các phần tử có `data-*`;
  - các `id` mà file `assets/spage/library/page-<tên trang>.js` hoặc `assets/spage/*.js` tham chiếu (grep trước khi đổi id);
  - khối `<section class="rounded panel bordered">` chứa `id="page-feedback-heading"` ở cuối trang.
- Không thêm link sang spage.vn.
- Link nội bộ phải trỏ tới trang có thật (`index.json`).
- `id` không trùng trong một trang.

## Kiểm tra sau mỗi lượt (10–20 trang)
```
python tools/seo/rebuild/validate.py <các file vừa sửa>     # phải 0 lỗi
python tools/seo/originality/check.py <các file vừa sửa>    # mỗi trang ≤ 20%
python tools/seo/merge-pages.py && python tools/seo/stamp-updated.py   # nếu có sidecar mới
```
Mở thử 1–2 trang trên `http://localhost:8000<path>` ở khổ PC và mobile.

Ghi tiến độ vào `tools/seo/rebuild/prose-progress.md`, mỗi lượt một dòng: hạng đã làm, số trang, các trang có vấn đề.

## Chất lượng
- **Đúng trước, khác sau:** quy tắc ngữ pháp, IPA, nghĩa từ phải chính xác.
- **Không viết dài để độn chữ.** Trang mới có thể ngắn hơn trang cũ nếu đủ ý và hữu ích hơn.
- **Không bịa:** không bịa số liệu, nguồn hay tính năng mà site không có. Các tính năng site có: trò chơi `/tro-choi-hoc-tieng-anh/*`, từ điển `/tu-dien`, lộ trình, bài tập, tài khoản lưu từ.
- Tiếng Việt có dấu đầy đủ, tự nhiên.
