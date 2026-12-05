# Phiếu điểm phụ huynh — 12A10

Cổng tra cứu điểm **nội bộ** cho phụ huynh lớp 12A10.

🌐 https://kimkenpkl.github.io/bao-diem-12A10-web/

## Cách hoạt động

Mỗi học sinh có **một link riêng**. Link chứa một token 20 ký tự; token vừa là
định danh vừa là khoá giải mã. Mở link:

`xem-diem.html#<token>`

Trang tải `p/data/<SHA-256(token)>.json`, dùng token để suy khoá
(PBKDF2-SHA256, 200.000 vòng) rồi giải mã AES-256-GCM ngay trong trình duyệt.

**Không có token thì không đọc được gì**, kể cả khi tải toàn bộ repo về:

- Tên file là **SHA-256(token)**, không phải token → không đoán ngược ra khoá.
- Payload là bản mã AES-GCM (có xác thực toàn vẹn).
- Không có backend, không có cơ sở dữ liệu, không lưu gì trên máy chủ.

## Nội dung một phiếu

- Điểm KTĐK hằng tuần (Toán, Hoá, Sinh, Văn) và tổng khối B.
- Điểm giữa kì 1 (11 môn), B00 và tổng.
- **Không hiển thị xếp hạng, không so sánh giữa học sinh.**

## Sinh / cập nhật phiếu

```powershell
# cập nhật dữ liệu, GIỮ NGUYÊN token cũ (link đã gửi không đổi)
python build_parent.py --rebuild

# sinh token mới toàn bộ (dùng khi link bị lộ)
python build_parent.py
```

Sau đó:

```powershell
git add p && git commit -m "cap nhat phieu diem" && git push
```

## Quy ước bảo mật của repo này

| Nguyên tắc | Lý do |
|---|---|
| Không đưa dữ liệu gốc lên public | Chỉ `p/` (đã mã hoá) được publish |
| Tên file không chứa token hay SBD | Tránh lộ khoá và tránh liệt kê học sinh |
| Token nằm trong `#fragment` | Fragment không gửi lên máy chủ, không vào log/referer |
| `robots.txt` chặn toàn bộ | Không bị đánh chỉ mục vào công cụ tìm kiếm |
| Danh sách token lưu offline | `tokens-private.json` không nằm trong repo |

## Tệp trong repo

- `xem-diem.html` — trang phiếu điểm, tự giải mã phía client.
- `p/data/*.json` — 33 payload đã mã hoá.
- `p/img/*.jpg` — ảnh thẻ, tên file = SHA-256(token).
- `build_parent.py` — sinh token, mã hoá payload, xuất trang link nội bộ.
- `build_data.py` — đọc Excel → sinh dữ liệu nguồn.
- `robots.txt` — chặn công cụ tìm kiếm.

> Dữ liệu điểm gốc, ảnh gốc theo SBD, danh sách token và trang quản lý link
> **chỉ nằm trên máy giáo viên**, không đưa lên mạng.
