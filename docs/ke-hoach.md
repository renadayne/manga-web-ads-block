# Kế hoạch

## Mục tiêu

Đọc và chuyển chap không bị quảng cáo chen ngang. Quan trọng nhất: bấm "chap sau" không được mở hay chuyển sang link quảng cáo.

## Thiết kế (Chrome Manifest V3)

| Lớp | Việc làm |
|---|---|
| Chống popup | Script chạy sớm trong ngữ cảnh trang: chặn `window.open`, click giả lập, tráo link, tự chuyển hướng |
| Dọn lớp phủ | CSS và `MutationObserver` gỡ banner nổi, popup, nền tối, làm mờ |
| Chặn mạng | `declarativeNetRequest`: tên miền quảng cáo, thư mục widget, script bên thứ ba lạ |
| Điều khiển | Bật/tắt theo trang, thêm tên miền mới, nút dọn thủ công |

## Các bước

1. Khảo sát quảng cáo trên trang thật.
2. Chặn popup và chuyển hướng.
3. Dọn lớp phủ.
4. Chặn ở tầng mạng.
5. Giao diện bật/tắt.
6. Bộ test.
7. Hướng dẫn cài đặt.

## Tiêu chí đạt

Chuyển chap 10 lần liên tiếp không có tab lạ hay lớp phủ, ảnh tải đủ, nút chap trước/sau và đổi server ảnh vẫn chạy.

## Việc cần làm tiếp

- Kiểm tra trên trang thật theo tiêu chí trên.
- Đọc nội dung các script trong `/template/frontend/js/widget/` để chắc chúng chỉ phục vụ quảng cáo.
- Xác định `/frontend/public/popup` là popup quảng cáo hay chức năng của trang.
- Thử luồng "Bật cho trang này" với một tên miền mới (hộp thoại cấp quyền của Chrome).
- Kiểm tra nhãn "Quảng cáo" trên và dưới ảnh truyện có còn để lại khoảng trống không.
