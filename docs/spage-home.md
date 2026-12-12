# Thư viện Một Chút English

Giao diện sử dụng thiết kế Một Chút English, phông Baloo 2 và Be Vietnam Pro. Các
trang công khai chạy trên PHP từ nội dung công khai đã lưu cục bộ. Chạy
`php -S 127.0.0.1:8765 router.php` ở thư mục gốc rồi mở
[trang chủ](http://127.0.0.1:8765/).

## URL và dữ liệu

- Menu desktop và mobile dùng URL nội bộ.
- `application/views/spage/library/index.json` ánh xạ 1.242 trang nội dung,
  gồm 123 chủ đề từ vựng. Bài viết có phân trang cục bộ và tệp chỉ mục riêng.
- Từ điển có 7.564 mục Anh–Việt, 26 trang chữ cái, tìm kiếm, phân trang và giọng
  đọc của trình duyệt. Mục từ dùng dữ liệu định nghĩa công khai của danh sách A–Z.
- Các URL công khai trong sitemap nguồn có điểm đến cục bộ, ngoại trừ trang cài đặt đã gỡ. `/privacy` và
  `/terms` chuyển sang chính sách hiện tại của Một Chút English.
- `/spage-preview`, các URL cũ của lộ trình, khóa học, luyện nghe, TOEIC, kiến
  thức và kiểm tra đầu vào chuyển hướng đến các mục tương ứng trong thư viện.
- Học thử mở bài dịch mẫu cục bộ và đối chiếu với đáp án có sẵn. Trang gõ phím
  có bài thử 10 từ. Bảng động từ có bộ lọc.
- Tuyến đăng nhập, quản trị và dữ liệu tiến độ đang dùng của Một Chút English
  tiếp tục phục vụ hệ thống hiện tại.

## Phạm vi chức năng

Bản chuyển gồm nội dung công khai và các tương tác mô tả ở trên. Kho bài riêng,
chấm tự động như bản gốc, logic trò chơi gốc, bảng xếp hạng, dữ liệu tài khoản,
hình minh họa đầy đủ và âm thanh gốc chưa được phục dựng. Liên kết vào những
chức năng còn thiếu có thể mở trên website nguồn. Giấy phép tài nguyên
giao diện nằm cùng các tệp trong `assets/fonts` và `assets/spage`.
