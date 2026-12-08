# Bảng điểm 12A10 - THPT Chi Lăng

Cổng tra cứu điểm nội bộ lớp 12A10.

🔗 https://kimkenpkl.github.io/bao-diem-12A10-web/

## Hai lối vào

### 1. Giáo viên — bảng điểm đầy đủ

Mở link gốc, nhập mật khẩu giáo viên. Trang tải `gv/data.json` (mã hóa
AES-256-GCM, khóa = PBKDF2-SHA256 250.000 vòng) và giải mã ngay trong trình duyệt.
Mật khẩu lưu trên máy ở `giao-vien-private.txt` (không nằm trong repo).

### 2. Phụ huynh — phiếu điểm của con

Mỗi em một link riêng: `xem-diem.html#<token 20 ký tự>`.
Trang tải `p/data/<SHA-256(token)>.json`, suy khóa từ token rồi giải mã AES-256-GCM.
Không có token thì không đọc được gì, kể cả khi tải toàn bộ repo về.

## Cập nhật dữ liệu

```powershell
# 1. Cập nhật data.js từ Excel
python build_data.py

# 2. Mã hóa bảng điểm giáo viên (giữ mật khẩu cũ)
python build_teacher.py

# 3. Cập nhật phiếu phụ huynh (giữ token cũ, link đã gửi không đổi)
python build_parent.py --rebuild

# 4. Push
git add gv p && git commit -m "cap nhat diem" && git push
```

Đổi mật khẩu giáo viên: `python build_teacher.py --new-pass`.

## Bảo mật

| Nguyên tắc | Lý do |
|---|---|
| Không đưa dữ liệu gốc lên public | Chỉ `gv/data.json` + `p/` (đã mã hóa) được publish |
| Tên file không chứa token hay SBD | Tránh lộ khóa, tránh liệt kê học sinh |
| Token nằm trong `#fragment` | Fragment không gửi lên máy chủ, không vào log/referer |
| `robots.txt` chặn toàn bộ | Không bị đánh chỉ mục vào công cụ tìm kiếm |
| Mật khẩu + token lưu offline | `giao-vien-private.txt`, `tokens-private.json` không nằm trong repo |

## Tệp trong repo

- `index.html` — cổng vào (giáo viên + phụ huynh), không chứa dữ liệu.
- `app.js` — giao diện bảng điểm, chỉ nạp sau khi giải mã thành công.
- `gv/data.json` — bảng điểm đầy đủ đã mã hóa.
- `xem-diem.html` — phiếu điểm tự giải mã phía client.
- `p/data/*.json`, `p/img/*.jpg` — 33 payload phụ huynh đã mã hóa.
- `build_data.py`, `build_teacher.py`, `build_parent.py` — pipeline dữ liệu.
- `robots.txt`.

> Dữ liệu điểm gốc, ảnh gốc theo SBD, danh sách token, mật khẩu và trang quản lý
> link chỉ nằm trên máy giáo viên.
