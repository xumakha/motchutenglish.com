# Viết bài cho /bai-viet (Một Chút English)

Mỗi bài là một file `tools/articles/src/<slug>.json`. Build bằng `python tools/articles/build.py`;
kiểm tra không ghi gì bằng `python tools/articles/build.py --check`.
Bài mẫu: `tools/articles/src/cach-dung-too-va-enough.json`.

## Định dạng

```json
{
  "slug": "<giữ nguyên slug cũ>",
  "category": "tu-vung | ngu-phap | giao-tiep | viet",
  "level": "A1 | A2 | B1",
  "title": "Tiêu đề viết hoa kiểu câu (chỉ chữ đầu và tên riêng), 40–75 ký tự",
  "description": "Mô tả 120–160 ký tự, nói người đọc sẽ làm được gì",
  "intro": "<p>…</p>",
  "sections": [{"title": "Tiêu đề mục (thành mục lục)", "html": "…"}],
  "cta": {"href": "/duong-dan-noi-bo", "label": "Lời mời hành động"}
}
```

- `sections`: 5–9 mục. Tiêu đề mục là h2 (build tự thêm), trong `html` chỉ dùng:
  p, h3, h4, ul, ol, li, strong, em, a, br, table/thead/tbody/tr/th/td, blockquote,
  details/summary, span, code, mark, s.
- Không dùng ảnh, không dùng class/style, không link ra ngoài.
- Link nội bộ: chỉ dùng đường dẫn có trong `tools/articles/links.txt`, đường dẫn
  `/bai-viet/<slug>` của bài khác, hoặc `/tu-dien/<slug>` khi slug có trong
  `application/views/spage/library/dictionary.json`. Link sai sẽ bị gỡ khi build.
- Từ vựng chính có thể viết thành thẻ: `<h3><a href="/tu-dien/pencil" lang="en">pencil</a></h3>`
  (trang sẽ tự gắn nút nghe phát âm và nút lưu từ). Nếu từ không có trong từ điển, dùng
  `<h3><span lang="en">pencil case</span></h3>`. Chỉ đặt đúng từ/cụm từ tiếng Anh trong thẻ h3 đó.
- Ví dụ tiếng Anh in nghiêng `<em>`, nghĩa tiếng Việt để ngay sau, không cần ngoặc.
- Đáp án bài tập đặt trong `<details><summary>Xem đáp án</summary>…</details>`.

## Phong cách Một Chút English

- Xưng “mình/chúng mình”, gọi người đọc là “bạn”. Thân thiện, ngắn gọn, không hô hào.
- Mở bài bằng một tình huống đời thường của người Việt, không mở bằng định nghĩa.
- Đi từ ví dụ đến quy tắc. Đoạn văn ngắn (2–4 câu). Có mẹo nhớ trong `<blockquote>`.
- Không dùng các cụm sáo: “đầy đủ nhất”, “chuẩn xác nhất”, “chi tiết nhất”, “A-Z”,
  “trong bài viết này chúng ta sẽ”, “hãy cùng tìm hiểu”, “không thể bỏ qua”.
- Không có dấu gạch ngang dài (—) trong câu văn; dùng dấu phẩy, dấu chấm, dấu hai chấm.
- Độ dài 900–1500 chữ. Ưu tiên chính xác hơn dài.
- IPA đặt giữa hai dấu /…/, theo giọng Mỹ, nhất quán trong bài. Không chắc thì bỏ IPA.

## Trình tự gợi ý theo loại bài (khác với cách trình bày phổ biến)

- **Ngữ pháp / phân biệt từ**: tình huống → ví dụ đặt cạnh nhau → quy tắc gói trong bảng
  hoặc 30 giây → chi tiết từng trường hợp (h3) → bẫy hay gặp → mini quiz có đáp án → ghi nhớ.
- **Từ vựng**: một cảnh/câu chuyện → nhóm từ nhỏ theo tình huống (thẻ h3 cho 8–14 từ quan
  trọng nhất, phần còn lại dùng bảng) → cụm từ đi kèm → hội thoại ngắn → mẹo nhớ → trò chơi nhỏ.
- **Giao tiếp**: chia theo dòng thời gian của tình huống (trước, trong, sau) → câu mẫu cho cả
  hai vai → hội thoại mẫu → câu “cứu nguy” khi không nghe kịp → bài tập nhập vai.
- **Mẹo học**: một vấn đề cụ thể → vì sao hay thất bại → kế hoạch theo ngày/tuần dạng checklist
  → công cụ trên web (link nội bộ) → câu hỏi thường gặp.
- **Luyện viết**: đoạn văn mẫu ngắn trước → tháo dàn ý từ chính đoạn đó → cụm từ hữu ích →
  thêm một bài mẫu trình độ cao hơn → lỗi hay gặp → đề tự luyện với gợi ý.
