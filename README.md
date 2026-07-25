# Mèo Nhớ Anh 🐾

Web nhỏ để bạn gái tương tác (cho mèo "ăn" bằng cách chọn mức độ nhớ hoặc gửi lời nhắn),
mèo lớn dần qua 5 giai đoạn. Bạn xem lại lịch sử qua khu vực riêng tư có mật khẩu.

## Công nghệ
- Backend: Flask (Python)
- Database: PostgreSQL
- Deploy gợi ý: Render.com (có free tier, dễ setup nhất)

## Chạy thử ở máy local

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Cần 1 PostgreSQL đang chạy (local hoặc cloud), sau đó set biến môi trường:

```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/meonhoanh"
export OWNER_PIN="0000"          # mật khẩu để bạn xem lịch sử — nên đổi số khác
export SECRET_KEY="mot-chuoi-bat-ky-bao-mat"
python app.py
```

Mở `http://localhost:5000`.

## Deploy lên Render.com (miễn phí, không cần thẻ tín dụng cho free tier)

1. Đưa code này lên 1 repo GitHub (tạo repo mới, `git init`, `git add .`, `git commit`, `git push`).
2. Vào [render.com](https://render.com), đăng nhập bằng GitHub.
3. **Tạo PostgreSQL database:**
   - New → PostgreSQL → đặt tên bất kỳ → chọn Free plan → Create Database
   - Sau khi tạo xong, copy giá trị **Internal Database URL** (hoặc External nếu cần truy cập từ ngoài)
4. **Tạo Web Service:**
   - New → Web Service → chọn repo GitHub vừa đẩy code lên
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `gunicorn app:app`
   - Vào tab **Environment**, thêm các biến:
     - `DATABASE_URL` → dán Internal Database URL vừa copy ở bước 3
     - `OWNER_PIN` → mật khẩu để bạn xem lịch sử (VD: 1 dãy số bạn tự nhớ)
     - `SECRET_KEY` → 1 chuỗi ngẫu nhiên bất kỳ (VD gõ bừa 32 ký tự)
   - Create Web Service
5. Đợi build xong (~2-3 phút), Render sẽ cho bạn 1 link dạng `https://ten-app.onrender.com`
6. Gửi link đó cho bạn gái để cô ấy vào tương tác. Bạn cũng mở link đó, bấm icon 🐾 góc phải 5 lần liên tiếp để vào khu vực riêng tư, nhập `OWNER_PIN` đã set ở bước 4.

### Lưu ý về free tier của Render
- Free Web Service sẽ "ngủ" sau ~15 phút không có ai truy cập, lần vào lại đầu tiên sẽ load chậm khoảng 30-50 giây — không sao cả, đây là giới hạn bình thường của free tier.
- Free PostgreSQL của Render chỉ tồn tại trong 90 ngày miễn phí, sau đó cần nâng cấp gói nếu muốn dữ liệu tồn tại lâu dài (hoặc chuyển sang Railway/Supabase Postgres nếu muốn free lâu dài hơn).

## Deploy lên Railway.app (thay thế)

Railway cũng hỗ trợ Postgres + web service tương tự, quy trình gần giống Render:
tạo Postgres addon trước, copy connection string vào biến môi trường `DATABASE_URL`
của service chạy code Flask, set thêm `OWNER_PIN` và `SECRET_KEY`, deploy từ GitHub repo.

## Đổi mật khẩu xem lịch sử

Chỉ cần vào phần Environment Variables trên Render/Railway/Vercel, sửa giá trị `OWNER_PIN`,
sau đó redeploy lại service.

## Các tính năng hiện có

- Hỏi danh xưng ("Bạn là gì của Việt Anh?") ở lần vào đầu tiên, hiển thị mãi ở đầu trang.
- Giới hạn 3 lượt cho ăn/ngày (tính theo giờ Việt Nam, reset lúc 0h).
- "Cho ăn tình yêu" hỏi 1 trong nhiều câu ngẫu nhiên (không chỉ hỏi nhớ hay không).
- Hiệu ứng trái tim bay lên + thông báo cảm ơn mỗi lần gửi tình yêu/lời nhắn.
- Giao diện responsive, tối ưu riêng cho điện thoại (chống zoom khi gõ trên iOS, an toàn vùng notch).
- Khi đạt mốc 31 lượt tương tác (giai đoạn cuối), tự hiện màn chúc mừng + lời tỏ tình
  "Em có đồng ý làm bạn gái của anh không?" — nút "Em đang suy nghĩ" phóng to nút "Có" sau
  mỗi lần bấm, tới lần thứ 3 thì tự biến mất, chỉ còn lại nút "Có".

## Cấu trúc project

```
app.py                    # Flask app chính, toàn bộ route + logic
requirements.txt          # thư viện Python cần cài
Procfile                  # lệnh khởi động cho Render/Railway
templates/
  index.html               # trang chính cho bạn gái tương tác
  owner_login.html          # trang nhập mật khẩu
  owner_dashboard.html      # trang xem lịch sử (chỉ bạn xem được)
static/
  style.css                 # giao diện
  app.js                    # logic tương tác + vẽ mèo (SVG)
```
