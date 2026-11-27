# manga-web-ads-block

Extension **Truyện Sạch** (Chrome/Edge, Manifest V3) chặn quảng cáo trên web đọc truyện, hiện cấu hình sẵn cho `truyenqqko.com`.

> Bản 0.1.0 mới được test trên trang mô phỏng, chưa kiểm chứng trên trang thật.

## Chặn những gì

- Bấm "chap sau" mà bị mở tab mới hoặc bị chuyển sang link quảng cáo.
- Banner nổi, popup, nền tối, làm mờ nội dung.
- Script từ mạng quảng cáo, kể cả khi họ đổi tên miền.

## Cài đặt

1. Tải code: `git clone https://github.com/renadayne/manga-web-ads-block` (hoặc Code → Download ZIP rồi giải nén).
2. Mở `chrome://extensions` (Edge: `edge://extensions`) và bật **Developer mode**.
3. Bấm **Load unpacked**, chọn thư mục `extension`.
4. Mở trang truyện và nhấn `Ctrl+Shift+R` một lần để bỏ qua bản đã lưu trong bộ nhớ đệm.

Cập nhật: `git pull`, rồi bấm nút tải lại (Reload) của extension.

Chrome trên điện thoại không cài được extension này.

## Sử dụng

Bấm biểu tượng extension để:

- **Bật/Tắt cho trang này.**
- **Dọn lớp phủ ngay**, dùng khi gặp kiểu quảng cáo mới.

## Khi trang thay đổi

- **Đổi tên miền:** mở trang mới, bấm biểu tượng, chọn "Bật cho trang này" và đồng ý cấp quyền.
- **Đổi mạng quảng cáo:** dán nội dung [`tools/survey.js`](tools/survey.js) vào Console (F12) của trang chap, rồi dựa vào kết quả để sửa [`extension/config.js`](extension/config.js).

## Tác dụng phụ cần biết

Trên trang truyện đã bật:

- Link ra ngoài và `window.open` bị chặn, trừ Facebook, Discord, Telegram, Google.
- Script, iframe, XHR bên thứ ba bị chặn nếu không nằm trong `ALLOWED_RESOURCES` (kể cả Google Analytics).
- Nếu một chức năng của trang bị hỏng, thử tắt extension cho trang đó để xác định nguyên nhân.

Các web khác không bị ảnh hưởng.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `extension/config.js` | Danh sách tên miền chặn và cho phép |
| `extension/background.js` | Luật chặn mạng, đăng ký script, đóng tab lạ |
| `extension/content/guard.js` | Chặn popup, popunder, tráo link, chuyển hướng |
| `extension/content/clean.js`, `clean.css` | Dọn lớp phủ và làm mờ |
| `extension/popup/` | Giao diện bật/tắt |
| `test/run.py` | Test tự động |

## Test

Cần Python 3, `openssl` và Playwright:

```sh
pip install playwright && playwright install chromium
python3 test/run.py
```

Test dùng máy chủ giả trên cổng 8443 với trang dựng theo [kết quả khảo sát](docs/khao-sat.md). Các kiểu popunder trong test là giả lập, không phải script thật của trang. Log `BrokenPipeError` từ máy chủ giả có thể bỏ qua.

## Tài liệu

- [Kế hoạch và việc cần làm tiếp](docs/ke-hoach.md)
- [Kết quả khảo sát quảng cáo](docs/khao-sat.md)
