- Hạng 1–11 · 11 trang · HTML 0 lỗi, trùng 0–7,5%. Đã xem hạng 4 và 8 ở 390/1366 px. Hạng 9 chỉ sửa HTML vì metadata đang tạm ẩn trong parked.
- Hạng 12–25 · 14 trang · HTML 0 lỗi, trùng 0–0,7%. Hạng 12 và 17 vừa màn hình 390/1366 px. Nút in gọi đúng lệnh, bảng in hiện 44 âm.
- Hạng 26–42 · 17 trang · HTML 0 lỗi, trùng 0–5,3%. Đã mở hạng 26 và 38 ở 390/1366 px, không tràn ngang.
- Hạng 43–58 · 16 trang · HTML 0 lỗi, trùng 0–1,3%. Bài câu hỏi đuôi hiển thị đủ bốn nút nghe ở 390/1366 px.
- Hạng 59–76 · 18 trang · HTML 0 lỗi, trùng 0–2,4%. Hạng 65 hiển thị vừa khổ 390/1366 px.
- Hạng 77–93 · 17 trang · HTML 0 lỗi, trùng 0–2,2%. Kiểm tra bảng đại từ hạng 86 ở 390/1366 px.
- Hạng 94–104 · 11 trang · HTML 0 lỗi, trùng 0–2,6%. Hạng 101 có 4 nút nghe trên cả hai khổ 390/1366 px.
- Hạng 105–115 · 11 trang · HTML 0 lỗi, trùng 0–4%. Đã mở bài 30 động từ bất quy tắc ở 390/1366 px.
- Hạng 116–125 · 10 trang, giữ 579 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,5–7,5%. Khởi động lại máy chủ cục bộ, kiểm tra hạng 116 và 124 ở 390/1366 px.
- Hạng 126–135 · 10 trang, giữ 714 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,6–3,7%. Hạng 128 và 132 hiển thị vừa khổ 390/1366 px.
- Hạng 136–145 · 10 trang, giữ 748 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,5–4%. Đã mở hạng 139 và 144 ở 390/1366 px. Đủ 42 mục âm thanh trong chỉ mục cho hạng 139.
- Hạng 146–155 · 10 trang, giữ 551 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,9–4,3%. Hạng 146 và 155 vừa khổ 390/1366 px.
- Hạng 156–165 · 10 trang, giữ 589 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,1–5,4%. Hạng 156 và 165 vừa khổ 390/1366 px.
- Hạng 166–175 · 10 trang, giữ 562 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 1,2–4,3%. Hạng 166 và 175 vừa khổ 390/1366 px.
- Hạng 176–185 · 10 trang, giữ 719 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,5–3,1%. Hạng 176 và 185 vừa khổ 390/1366 px.
- Hạng 186–195 · 10 trang, giữ 533 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 1,0–4,2%. Hạng 186 và 195 vừa khổ 390/1366 px.
- Hạng 196–205 · 10 trang, giữ 660 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 1,1–6,6%. Hạng 196 và 205 vừa khổ 390/1366 px.
- Hạng 206–215 · 10 trang, giữ 511 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,9–5,3%. Hạng 206 và 215 vừa khổ 390/1366 px.
- Hạng 216–225 · 10 trang, giữ 507 thẻ từ cùng IPA và liên kết · HTML 0 lỗi, trùng 0,8–4,8%. Hạng 216 và 225 vừa khổ 390/1366 px.

## Tạm dừng ngày 18/12/2026 — tiếp tục từ hạng 226

Đã hoàn thành và kiểm tra hạng 1–225 trong [danh sách ưu tiên](prose-priority.csv). Đo lại trên các file trong thư viện, 225 trang này trùng trung bình 1,71%, cao nhất 7,53%. Toàn bộ 615 trang trùng trung bình 57,2%, còn 389 trang trên 20%. Hạng 598 đã ở mức 13,92% nên bỏ qua nếu vẫn đạt. Hạng 9 đang ẩn, giữ nguyên trạng thái đó.

1. Đọc [yêu cầu gốc](../../codex-prompts/rewrite-prose-pages.md). Đo lại các trang sắp làm bằng `python tools/seo/originality/check.py <tên-file.html> ...` vì có thể có thay đổi song song. Cần có commit gốc `3f6cd5b` trong lịch sử Git.
2. Hạng 226–231 có 6 bản nháp HTML và 6 file metadata JSON trong [prose-drafts](prose-drafts/). Chưa áp dụng vào trang đang chạy. So sánh với bản hiện tại, giữ các thay đổi mới, kiểm tra lại nội dung rồi đưa HTML vào `application/views/spage/library/` và JSON vào `tools/seo/pages/` theo đúng tên file. Không ghi đè trang đã đạt ngưỡng.
3. Viết mới từ hạng 232 (`/tu-vung/vat-chua-chat-lieu`) tới 238 để hoàn tất lượt 13 trang. Chạy validate, đo trùng, gộp metadata và cập nhật ngày theo yêu cầu gốc, mở thử trên PC và mobile rồi ghi thêm một dòng tiến độ. Hạng 239 bắt đầu nhóm mẫu câu.
- 18/12: Claude nhận hạng 503–611. Codex dừng ở hạng 502; bỏ qua tieng-anh-theo-lop/* và tu-vung-tieng-anh-theo-lop/*.
