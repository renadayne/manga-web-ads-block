# Khảo sát quảng cáo trên truyenqqko.com

Ngày 27/11/2026, trên một trang đọc chap, thu bằng [`tools/survey.js`](../tools/survey.js).

## Nguồn quảng cáo

| Nguồn | Nội dung thấy được |
|---|---|
| `mplmncb.com` | `popup/qqgopopup-qqto.js`, `popup/qqgopopunder-qqto.js`, `banners-web/*.js` |
| `avalanchetremorunfilled.com` | `bn.js` (3 lần), đi kèm script nhúng mã hoá bắt đầu bằng `decodeURI(` |
| `st.truyenqqko.com/template/frontend/js/widget/` | `loader.js`, `widget-core.js`, `popunder-core.js`, `consent-core.js` |
| `assets.yougetwhatyoupayfor.net`, `ipinfo.io` | Có request, chưa rõ vai trò; nghi phục vụ quảng cáo |

Chưa đọc được nội dung các script trên. Vai trò của chúng được suy ra từ tên file và các lớp phủ trên trang.

## Lớp phủ

`.w-overlay-catfish`, `.w-overlay-flying` (hai bên), `.w-overlay-popup`, `.w-backdrop`, đều có `z-index` khoảng 2147483000.

## Không được chặn nhầm

- `.chapter_control` và `.chapter-control` (thanh chuyển chap, `z-index: 9999`), `#back-to-top`.
- Ảnh truyện từ `i178.truyenvua.com`.
- jQuery từ `ajax.googleapis.com`.
- Script của trang trên `st.truyenqqko.com` ngoài thư mục `widget/`.

## Hiện tượng

- Vào chap thì có lớp phủ che và làm mờ nội dung.
- Bấm "chap sau" thì tự mở link quảng cáo, có khi là cờ bạc, cá độ.
