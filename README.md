# Email QR chuyển khoản VietQR cho học viên chọn Bản mềm

Công cụ Google Apps Script gắn với Google Sheet (tab `HocVien`) giúp tự động tính học phí, tạo link ảnh mã QR VietQR và gửi email thông tin chuyển khoản (kèm ảnh QR hiển thị trực tiếp trong thân email và file đính kèm) cho từng học viên đăng ký hình thức **Bản mềm**.

---

## 1. Cách cài đặt

### Bước 1: Tạo Google Sheet và nhập dữ liệu mẫu
1. Tạo một Google Sheet mới, đổi tên tab đầu tiên thành **`HocVien`**.
2. Nhập dữ liệu từ file `sample_data/hoc_vien_gia.csv` (**Tệp → Nhập → Tải lên**):
   - **Lưu ý quan trọng:** Bỏ chọn **"Chuyển đổi văn bản thành số, ngày và công thức"** (*Convert text to numbers, dates, and formulas*) để tránh bị mất số `0` ở đầu cột `SĐT` hoặc `MSSV`.
3. Kiểm tra hàng 1 có đủ 12 cột tiêu đề:
   `Họ tên`, `MSSV`, `SĐT`, `Email`, `Hình thức`, `Số khoá`, `Số tiền`, `Nội dung CK`, `Link QR`, `Trạng thái gửi`, `Thời gian gửi`, `Ghi chú lỗi`.

### Bước 2: Dán mã nguồn Apps Script
1. Trên Google Sheet, chọn **Tiện ích mở rộng → Apps Script**.
2. Xoá toàn bộ nội dung mặc định trong trình soạn thảo, sao chép toàn bộ nội dung file `src/Code.gs` dán vào.
3. Tạo thêm file mới bằng cách bấm dấu **`+`** cạnh mục **Tệp → Tập lệnh**, đặt tên là **`Logo`** (tạo thành `Logo.gs`), dán toàn bộ nội dung file `src/Logo.gs` vào và nhấn **Lưu** (`Ctrl + S`).

### Bước 3: Cấu hình Script Properties
Trong trình soạn Apps Script, vào **Cài đặt dự án** (biểu tượng bánh răng) → **Thuộc tính tập lệnh (Script Properties)** → **Thêm thuộc tính tập lệnh** cho các tên sau (chỉ liệt kê tên thuộc tính, bạn tự điền giá trị phù hợp):

- `BANK_ID` *(bắt buộc)*
- `BANK_NAME` *(bắt buộc)*
- `ACCOUNT_NO` *(bắt buộc)*
- `ACCOUNT_NAME` *(bắt buộc)*
- `PRICE` *(bắt buộc)*
- `PREFIX` *(tuỳ chọn, có thể để trống)*
- `TEST_EMAIL` *(bắt buộc)*
- `CLB_NAME` *(bắt buộc)*
- `CLB_HOTLINE` *(tuỳ chọn, có thể để trống; nếu trống thì ẩn dòng Hotline trong email)*

Sau đó quay lại Google Sheet và **tải lại trang** (`F5`) để menu **Công cụ CLB** xuất hiện.

---

## 2. Cách sử dụng menu "Công cụ CLB"

1. **1. Tính tiền & tạo QR**
   - Kiểm tra dữ liệu từng dòng, chuẩn hoá `Hình thức`, tính `Số tiền = PRICE × Số khoá`, tạo `Nội dung CK` và `Link QR`, cập nhật trạng thái (`Sẵn sàng`, `Bỏ qua - Bản cứng`, hoặc `Lỗi`) theo khối lên sheet. Không gửi email. Các dòng đang là `Đã gửi` được giữ nguyên.
2. **2. Gửi thử (về TEST_EMAIL)**
   - Chạy lại bước tính toán & kiểm tra, sau đó gửi email của tất cả dòng `Sẵn sàng` về địa chỉ `TEST_EMAIL` với tiền tố `[TEST] ` ở đầu tiêu đề. Gửi xong cập nhật trạng thái thành `Đã gửi thử` (không ghi `Đã gửi`).
3. **3. Gửi thật**
   - Chạy lại bước tính toán & kiểm tra, đếm số dòng `Sẵn sàng` và hiện hộp thoại xác nhận `Sẽ gửi N email. Tiếp tục?`.
   - Nếu đồng ý, gửi email tới địa chỉ từng học viên. Gửi xong dòng nào sẽ ghi ngay `Đã gửi` và `Thời gian gửi` (`dd/MM/yyyy HH:mm`) cho dòng đó để tránh gửi trùng nếu script dừng giữa chừng.

---

## 3. Kiểm thử tự động (Node.js)

Chạy bộ test logic thuần và tạo email bằng lệnh:

```bash
node --test tests/logic.test.js
```

---

## 4. Đổi logo

1. Thay file logo mới vào `assets/logo.png` (định dạng PNG, dung lượng tối đa 50 KB).
2. Chạy lệnh tạo lại chuỗi base64:
   ```bash
   node scripts/build-logo.js
   ```
3. Sao chép toàn bộ nội dung file `src/Logo.gs` vừa cập nhật và dán đè vào file `Logo.gs` trong trình soạn Apps Script, sau đó lưu lại.

---

## 5. Xem trước email

Chạy lệnh sau để xuất giao diện email mẫu ra HTML:

```bash
node scripts/preview-email.js
```

Sau đó mở file `preview/email_preview.html` bằng trình duyệt để kiểm tra bố cục và màu sắc.

---

## 6. Bảng kiểm thử trên dữ liệu giả (`sample_data/hoc_vien_gia.csv`, `PREFIX` để trống)

| Hàng | Họ tên | Số tiền | Nội dung CK | Sau mục 1 | Sau mục 3 | Kết quả thực tế |
|---|---|---|---|---|---|---|
| 2 | Nguyễn Văn An | 69000 | 20240001 | Sẵn sàng | Đã gửi | |
| 3 | Trần Thị Bình | 138000 | 20240002 | Sẵn sàng | Đã gửi | |
| 4 | Lê Hoàng Cường | 207000 | 20240003 | Sẵn sàng | Đã gửi | |
| 5 | Phạm Thu Dung | 69000 | 0900000004 | Sẵn sàng | Đã gửi | |
| 6 | Hoàng Minh Em | | | Bỏ qua - Bản cứng | Bỏ qua - Bản cứng | |
| 7 | Vũ Ngọc Giang | | | Lỗi: Thiếu MSSV và SĐT | Lỗi: Thiếu MSSV và SĐT | |
| 8 | Đỗ Quang Huy | | | Lỗi: Email không hợp lệ | Lỗi: Email không hợp lệ | |
| 9 | Bùi Lan Hương | | | Lỗi: Số khoá không hợp lệ | Lỗi: Số khoá không hợp lệ | |
| 10 | Ngô Đức Khang | | | Đã gửi (không đổi) | Đã gửi (không gửi lại) | |

---

## 7. Hạn chế & lưu ý bảo mật

- **Dịch vụ tạo QR bên thứ ba:** Số tài khoản (`ACCOUNT_NO`), tên chủ tài khoản (`ACCOUNT_NAME`), mã ngân hàng (`BANK_ID`), số tiền và nội dung chuyển khoản được truyền qua tham số URL tới dịch vụ `https://img.vietqr.io` để tạo ảnh QR.
- **Giới hạn gửi email:** Phụ thuộc hạn mức gửi email hằng ngày của tài khoản Google/Apps Script (`MailApp.getRemainingDailyQuota()`).
- **Ngoài phạm vi:** Công cụ không tự động đối soát giao dịch ngân hàng, không nhận webhook và không gửi email nhắc nợ.
