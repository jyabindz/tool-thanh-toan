# TASK: Email QR chuyển khoản cho học viên chọn Bản mềm

## 1. Mục tiêu
Viết tool Google Apps Script gắn với một Google Sheet. Mỗi học viên chọn "Bản mềm" nhận một email có mã QR VietQR với:
- Số tiền = PRICE × Số khoá (PRICE = 69000)
- Nội dung chuyển khoản = MSSV; nếu không có MSSV thì dùng SĐT

Hoàn thành khi quét thử QR bằng app ngân hàng và màn hình xác nhận hiển thị đúng tài khoản, số tiền, nội dung.

Ngoài phạm vi (KHÔNG làm): đối soát giao dịch, webhook ngân hàng, nhắc nợ, giao diện web.

## 2. Quy tắc cho agent
1. Chỉ dùng dữ liệu giả trong sample_data/. Không yêu cầu và không xử lý dữ liệu học viên thật.
2. Không ghi số tài khoản, mật khẩu, token hay email thật vào bất kỳ file nào. Code đọc cấu hình từ Script Properties. Ví dụ và test dùng số tài khoản 0000000000.
3. Toàn bộ code Apps Script nằm trong một file duy nhất src/Code.gs. Người dùng tự copy-paste file này vào trình soạn Apps Script. Không dùng clasp trừ khi người dùng yêu cầu.
4. Không đăng nhập hay thao tác tài khoản Google, không mở Google Sheets trong trình duyệt. Những việc đó do người dùng làm.
5. Không cài thư viện ngoài. Test chạy bằng Node có sẵn (node:test, node:vm).
6. Không git push. Chỉ commit khi người dùng yêu cầu.
7. Không sửa TASK.md. Nếu đặc tả mâu thuẫn hoặc chưa rõ thì dừng lại hỏi người dùng.
8. Không bịa API. Link QR dùng đúng định dạng ở mục 5.
9. Mỗi lần chỉ làm đúng bước được giao, xong thì dừng và báo kết quả.

## 3. Sheet
Tab tên HocVien. Hàng 1 là tiêu đề, dữ liệu bắt đầu từ hàng 2. Code xác định cột theo tên tiêu đề ở hàng 1, không phụ thuộc vị trí cột.

| Cột | Tiêu đề | Ai điền |
|---|---|---|
| A | Họ tên | Đầu vào |
| B | MSSV | Đầu vào (dạng văn bản) |
| C | SĐT | Đầu vào (dạng văn bản) |
| D | Email | Đầu vào |
| E | Hình thức | Đầu vào: "Bản mềm" hoặc "Bản cứng" |
| F | Số khoá | Đầu vào |
| G | Số tiền | Tool |
| H | Nội dung CK | Tool |
| I | Link QR | Tool |
| J | Trạng thái gửi | Tool |
| K | Thời gian gửi | Tool |
| L | Ghi chú lỗi | Tool |

Các giá trị của Trạng thái gửi: Sẵn sàng, Bỏ qua - Bản cứng, Lỗi, Đã gửi thử, Đã gửi.

## 4. Cấu hình (Script Properties)
| Tên | Ý nghĩa |
|---|---|
| BANK_ID | Mã ngân hàng dùng trong link QR: BIN hoặc tên viết tắt (vd 970415 hoặc ICB cho VietinBank) |
| BANK_NAME | Tên ngân hàng hiển thị trong email (vd VietinBank) |
| ACCOUNT_NO | Số tài khoản nhận tiền |
| ACCOUNT_NAME | Tên chủ tài khoản, viết hoa không dấu |
| PRICE | 69000 |
| PREFIX | Tiền tố nội dung CK, có thể để trống |
| TEST_EMAIL | Email nhận mail khi gửi thử |
| CLB_NAME | Tên CLB hiển thị trong email |

Mọi thuộc tính đều bắt buộc, trừ PREFIX. Thiếu thuộc tính nào thì báo lỗi nêu rõ tên thuộc tính đó và không chạy tiếp.

## 5. Xử lý mỗi dòng
Làm theo đúng thứ tự sau:
1. Trạng thái gửi đúng bằng "Đã gửi": bỏ qua, không thay đổi ô nào của dòng.
2. Chuẩn hoá Hình thức: bỏ khoảng trắng thừa, viết thường, bỏ dấu tiếng Việt (gồm cả đ → d).
   - "ban mem": xử lý tiếp.
   - "ban cung": Trạng thái = "Bỏ qua - Bản cứng", xoá Số tiền, Nội dung CK, Link QR, Ghi chú lỗi.
   - Giá trị khác hoặc trống: Trạng thái = "Lỗi", Ghi chú lỗi = "Hình thức không hợp lệ".
3. Kiểm tra theo thứ tự dưới đây. Gặp lỗi đầu tiên thì Trạng thái = "Lỗi", ghi lý do vào Ghi chú lỗi, xoá Số tiền, Nội dung CK, Link QR:
   - Số khoá không phải số nguyên ≥ 1: "Số khoá không hợp lệ"
   - Email sai định dạng cơ bản (phải có @ và tên miền): "Email không hợp lệ"
   - Không có cả MSSV lẫn SĐT: "Thiếu MSSV và SĐT"
4. SĐT gồm đúng 9 chữ số (bị mất số 0 ở đầu): thêm "0" vào đầu.
5. Số tiền = PRICE × Số khoá (số nguyên).
6. Nội dung CK = PREFIX + " " (chỉ khi PREFIX không rỗng) + MSSV (nếu MSSV trống thì dùng SĐT). Sau đó bỏ dấu, chỉ giữ A–Z, a–z, 0–9 và dấu cách, gộp khoảng trắng thừa, cắt tối đa 25 ký tự.
7. Link QR, trong đó addInfo và accountName phải qua encodeURIComponent:
   https://img.vietqr.io/image/{BANK_ID}-{ACCOUNT_NO}-compact2.png?amount={Số tiền}&addInfo={Nội dung CK}&accountName={ACCOUNT_NAME}
8. Trạng thái = "Sẵn sàng", xoá Ghi chú lỗi cũ.

Logic trên viết thành hàm thuần processRow(row, config), không gọi SpreadsheetApp, GmailApp, PropertiesService, Utilities, để test được bằng Node.

## 6. Menu "Công cụ CLB" (tạo trong onOpen)
1. "1. Tính tiền & tạo QR": chạy mục 5 cho mọi dòng và ghi kết quả vào sheet. Không gửi mail.
2. "2. Gửi thử (về TEST_EMAIL)": chạy lại mục 5, rồi gửi mail của mọi dòng "Sẵn sàng" tới TEST_EMAIL, tiêu đề thêm "[TEST] " ở đầu. Gửi xong ghi Trạng thái = "Đã gửi thử". Tuyệt đối không ghi "Đã gửi".
3. "3. Gửi thật": chạy lại mục 5, hiện hộp thoại "Sẽ gửi N email. Tiếp tục?". Người dùng đồng ý thì gửi tới email của từng dòng "Sẵn sàng". Gửi xong dòng nào ghi NGAY "Đã gửi" và Thời gian gửi (dd/MM/yyyy HH:mm) cho dòng đó, không đợi đến cuối lượt.

Áp dụng cho cả mục 2 và 3:
- Kiểm tra MailApp.getRemainingDailyQuota() trước khi gửi. Không đủ quota thì chỉ gửi trong phạm vi còn lại và báo cho người dùng.
- Dùng LockService để không có hai lượt chạy cùng lúc.
- Lỗi ở một dòng (tải QR thất bại, gửi mail thất bại…): ghi "Lỗi" kèm lý do rồi chạy tiếp các dòng khác.
- Cuối lượt hiện tổng kết: số đã gửi / bỏ qua / lỗi.
- Dùng chung một hàm gửi cho cả hai mục, chỉ khác người nhận, tiêu đề và trạng thái ghi lại.

## 7. Email
- Tải ảnh QR bằng UrlFetchApp. Mã phản hồi khác 200 là lỗi.
- Gửi bằng GmailApp.sendEmail với: htmlBody; inlineImages (QR hiển thị trong thân mail qua cid:qr); đính kèm file QR_<Nội dung CK>.png; body dạng text thuần để dự phòng; name = CLB_NAME.
- Tiêu đề: [{CLB_NAME}] Thông tin chuyển khoản Bản mềm - {Họ tên}
- Thân mail gồm:
  - Lời chào theo Họ tên.
  - Bảng: ngân hàng (BANK_NAME), số tài khoản, chủ tài khoản, số tiền (định dạng 138.000đ), nội dung CK (in đậm, kèm lời nhắc ghi đúng nội dung).
  - Ảnh QR.
  - Hướng dẫn: "Nếu bạn đang đọc mail trên điện thoại, hãy lưu ảnh QR, mở app ngân hàng → Quét QR → chọn ảnh từ thư viện."
  - Lời cảm ơn.
- Phần tạo nội dung email viết thành hàm thuần để test được bằng Node.

## 8. Kết quả mong đợi với sample_data/hoc_vien_gia.csv (PREFIX để trống)
Cách đọc bảng: "Lỗi: X" nghĩa là Trạng thái gửi = Lỗi và Ghi chú lỗi = X.

| Hàng | Họ tên | Số tiền | Nội dung CK | Sau mục 1 | Sau mục 3 |
|---|---|---|---|---|---|
| 2 | Nguyễn Văn An | 69000 | 20240001 | Sẵn sàng | Đã gửi |
| 3 | Trần Thị Bình | 138000 | 20240002 | Sẵn sàng | Đã gửi |
| 4 | Lê Hoàng Cường | 207000 | 20240003 | Sẵn sàng | Đã gửi |
| 5 | Phạm Thu Dung | 69000 | 0900000004 | Sẵn sàng | Đã gửi |
| 6 | Hoàng Minh Em | | | Bỏ qua - Bản cứng | Bỏ qua - Bản cứng |
| 7 | Vũ Ngọc Giang | | | Lỗi: Thiếu MSSV và SĐT | Lỗi: Thiếu MSSV và SĐT |
| 8 | Đỗ Quang Huy | | | Lỗi: Email không hợp lệ | Lỗi: Email không hợp lệ |
| 9 | Bùi Lan Hương | | | Lỗi: Số khoá không hợp lệ | Lỗi: Số khoá không hợp lệ |
| 10 | Ngô Đức Khang | | | Đã gửi (không đổi) | Đã gửi (không gửi lại) |

Kiểm tra thêm:
- Hàng 4: "bản mềm" viết thường vẫn được nhận ra. Hàng 5: thiếu MSSV nên dùng SĐT.
- Mục 3 gửi đúng 4 mail, tới các địa chỉ tenban+1 … tenban+4 (sau khi người dùng đổi "tenban" thành Gmail của họ).
- Chạy mục 3 lần thứ hai: không gửi thêm mail nào.

## 9. Bàn giao
- Repo gồm: TASK.md, README.md, src/Code.gs, tests/, sample_data/hoc_vien_gia.csv, docs/.
- docs/ gồm ảnh: kết quả sheet sau mục 1; một mail [TEST]; một mail thật; ít nhất 2 ảnh màn hình xác nhận khi quét QR, với hai số tiền khác nhau. Video 1–2 phút (tuỳ chọn): bấm menu → mail đến → quét QR → màn hình xác nhận.
- Ảnh và video phải che số tài khoản nếu dùng tài khoản thật.
- Repo không được chứa số tài khoản hay email thật.
