var BRAND = {
  signatureTitle: 'Ban Điều hành CLB SoDiTEC',
  signatureOrg: 'SoDiTEC — CLB Chuyển đổi số trong Giáo dục - SOICT - HUST',
  slogan: '--- Connecting Learners, Innovating Education ---',
  email: 'soditec.hust@gmail.com',
  pageText: 'facebook.com/soditec.soict.hust',
  pageUrl: 'https://facebook.com/soditec.soict.hust',
  tiktokText: '@soditec.soict.hust',
  tiktokUrl: 'https://www.tiktok.com/@soditec.soict.hust'
};

/**
 * Bỏ dấu tiếng Việt, bao gồm xử lý riêng đ/Đ.
 * @param {*} str
 * @returns {string}
 */
function removeVietnameseDiacritics(str) {
  if (str === null || str === undefined) {
    return '';
  }
  return String(str)
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Chuẩn hoá Hình thức: bỏ khoảng trắng thừa, viết thường, bỏ dấu tiếng Việt.
 * @param {*} hinhThuc
 * @returns {string}
 */
function normalizeHinhThuc(hinhThuc) {
  if (hinhThuc === null || hinhThuc === undefined) {
    return '';
  }
  return removeVietnameseDiacritics(String(hinhThuc))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Kiểm tra định dạng email cơ bản (phải có @ và tên miền).
 * @param {*} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  if (email === null || email === undefined) {
    return false;
  }
  var trimmed = String(email).trim();
  if (!trimmed) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Chuẩn hoá SĐT: nếu gồm đúng 9 chữ số thì thêm "0" vào đầu.
 * @param {*} sdt
 * @returns {string}
 */
function normalizePhone(sdt) {
  if (sdt === null || sdt === undefined) {
    return '';
  }
  var trimmed = String(sdt).trim();
  if (/^\d{9}$/.test(trimmed)) {
    return '0' + trimmed;
  }
  return trimmed;
}

/**
 * Tạo nội dung chuyển khoản:
 * PREFIX + " " (khi PREFIX không rỗng) + MSSV (hoặc SĐT nếu MSSV trống),
 * bỏ dấu, chỉ giữ A-Z, a-z, 0-9 và dấu cách, gộp khoảng trắng thừa, cắt tối đa 25 ký tự.
 * @param {*} prefix
 * @param {*} mssv
 * @param {*} sdt
 * @returns {string}
 */
function buildTransferContent(prefix, mssv, sdt) {
  var cleanPrefix = prefix === null || prefix === undefined ? '' : String(prefix).trim();
  var cleanMssv = mssv === null || mssv === undefined ? '' : String(mssv).trim();
  var cleanSdt = sdt === null || sdt === undefined ? '' : String(sdt).trim();

  var identifier = cleanMssv ? cleanMssv : cleanSdt;
  var raw = cleanPrefix ? cleanPrefix + ' ' + identifier : identifier;

  var ascii = removeVietnameseDiacritics(raw)
    .replace(/[^A-Za-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return ascii.slice(0, 25).trim();
}

/**
 * Tạo link VietQR với addInfo và accountName được encodeURIComponent.
 * @param {Object} config
 * @param {number} amount
 * @param {string} addInfo
 * @returns {string}
 */
function buildQrLink(config, amount, addInfo) {
  var bankId = String(config && config.BANK_ID ? config.BANK_ID : '').trim();
  var accountNo = String(config && config.ACCOUNT_NO ? config.ACCOUNT_NO : '').trim();
  var accountName = String(config && config.ACCOUNT_NAME ? config.ACCOUNT_NAME : '').trim();

  return (
    'https://img.vietqr.io/image/' +
    bankId +
    '-' +
    accountNo +
    '-compact2.png?amount=' +
    amount +
    '&addInfo=' +
    encodeURIComponent(addInfo) +
    '&accountName=' +
    encodeURIComponent(accountName)
  );
}

/**
 * Định dạng tiền kiểu 138.000đ (không dùng toLocaleString).
 * @param {number} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  var num = Math.round(Number(amount));
  if (!isFinite(num)) {
    return '0đ';
  }
  var sign = num < 0 ? '-' : '';
  var str = String(Math.abs(num));
  var withDots = str.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return sign + withDots + 'đ';
}

/**
 * Kiểm tra Số khoá có phải số nguyên >= 1 hay không.
 * @param {*} value
 * @returns {number|null} Trả về số nguyên hợp lệ hoặc null nếu không hợp lệ.
 */
function parseCourseCount(value) {
  if (value === null || value === undefined) {
    return null;
  }
  var trimmed = String(value).trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  var num = Number(trimmed);
  if (!Number.isInteger(num) || num < 1) {
    return null;
  }
  return num;
}

/**
 * Xử lý một dòng dữ liệu học viên theo đúng thứ tự ở mục 5.
 * @param {Object} row
 * @param {Object} config
 * @returns {{
 *   unchanged: boolean,
 *   status: string,
 *   amount: number|string,
 *   transferContent: string,
 *   qrLink: string,
 *   errorNote: string
 * }}
 */
function processRow(row, config) {
  var safeRow = row || {};
  var safeConfig = config || {};

  var currentStatus = safeRow['Trạng thái gửi'] === null || safeRow['Trạng thái gửi'] === undefined
    ? ''
    : String(safeRow['Trạng thái gửi']).trim();

  if (currentStatus === 'Đã gửi') {
    return {
      unchanged: true,
      status: 'Đã gửi',
      amount: safeRow['Số tiền'] !== undefined && safeRow['Số tiền'] !== null ? safeRow['Số tiền'] : '',
      transferContent: safeRow['Nội dung CK'] !== undefined && safeRow['Nội dung CK'] !== null ? safeRow['Nội dung CK'] : '',
      qrLink: safeRow['Link QR'] !== undefined && safeRow['Link QR'] !== null ? safeRow['Link QR'] : '',
      errorNote: safeRow['Ghi chú lỗi'] !== undefined && safeRow['Ghi chú lỗi'] !== null ? safeRow['Ghi chú lỗi'] : ''
    };
  }

  var hinhThuc = normalizeHinhThuc(safeRow['Hình thức']);
  if (hinhThuc === 'ban cung') {
    return {
      unchanged: false,
      status: 'Bỏ qua - Bản cứng',
      amount: '',
      transferContent: '',
      qrLink: '',
      errorNote: ''
    };
  }
  if (hinhThuc !== 'ban mem') {
    return {
      unchanged: false,
      status: 'Lỗi',
      amount: '',
      transferContent: '',
      qrLink: '',
      errorNote: 'Hình thức không hợp lệ'
    };
  }

  var courseCount = parseCourseCount(safeRow['Số khoá']);
  if (courseCount === null) {
    return {
      unchanged: false,
      status: 'Lỗi',
      amount: '',
      transferContent: '',
      qrLink: '',
      errorNote: 'Số khoá không hợp lệ'
    };
  }

  if (!isValidEmail(safeRow['Email'])) {
    return {
      unchanged: false,
      status: 'Lỗi',
      amount: '',
      transferContent: '',
      qrLink: '',
      errorNote: 'Email không hợp lệ'
    };
  }

  var mssv = safeRow['MSSV'] === null || safeRow['MSSV'] === undefined ? '' : String(safeRow['MSSV']).trim();
  var sdt = safeRow['SĐT'] === null || safeRow['SĐT'] === undefined ? '' : String(safeRow['SĐT']).trim();
  if (!mssv && !sdt) {
    return {
      unchanged: false,
      status: 'Lỗi',
      amount: '',
      transferContent: '',
      qrLink: '',
      errorNote: 'Thiếu MSSV và SĐT'
    };
  }

  var normalizedPhone = normalizePhone(sdt);
  var price = Number(safeConfig.PRICE);
  var amount = Math.round(price * courseCount);
  var transferContent = buildTransferContent(safeConfig.PREFIX, mssv, normalizedPhone);
  var qrLink = buildQrLink(safeConfig, amount, transferContent);

  return {
    unchanged: false,
    status: 'Sẵn sàng',
    amount: amount,
    transferContent: transferContent,
    qrLink: qrLink,
    errorNote: ''
  };
}

/**
 * Escape ký tự HTML đặc biệt để chèn an toàn vào htmlBody.
 * @param {*} str
 * @returns {string}
 */
function escapeHtml(str) {
  if (str === null || str === undefined) {
    return '';
  }
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Hàm thuần tạo nội dung email (tiêu đề, HTML, text thuần) theo nhận diện CLB SoDiTEC.
 * @param {Object} row
 * @param {Object} processed Kết quả từ processRow
 * @param {Object} config
 * @param {boolean} isTest
 * @returns {{ subject: string, htmlBody: string, textBody: string }}
 */
function buildEmailContent(row, processed, config, isTest) {
  var hoTen = row && row['Họ tên'] ? String(row['Họ tên']).trim() : 'bạn';
  var clbName = config && config.CLB_NAME ? String(config.CLB_NAME).trim() : '';
  var bankName = config && config.BANK_NAME ? String(config.BANK_NAME).trim() : '';
  var accountNo = config && config.ACCOUNT_NO ? String(config.ACCOUNT_NO).trim() : '';
  var accountName = config && config.ACCOUNT_NAME ? String(config.ACCOUNT_NAME).trim() : '';
  var hotline = config && config.CLB_HOTLINE ? String(config.CLB_HOTLINE).trim() : '';

  var formattedAmount = formatCurrency(processed.amount);
  var transferContent = String(processed.transferContent || '');

  var courseCount = parseCourseCount(row && row['Số khoá']);
  var unitPrice = config && config.PRICE ? Number(config.PRICE) : 0;
  if (courseCount === null && unitPrice > 0 && processed.amount > 0) {
    courseCount = Math.max(1, Math.round(Number(processed.amount) / unitPrice));
  }
  if (courseCount === null) {
    courseCount = 1;
  }
  if (!isFinite(unitPrice) || unitPrice <= 0) {
    unitPrice = Math.round(Number(processed.amount || 0) / courseCount);
  }
  var formattedUnitPrice = formatCurrency(unitPrice);
  var courseSubtitle = courseCount + ' khoá — ' + clbName;
  var amountBreakdown = formattedUnitPrice + ' × ' + courseCount + ' khoá';

  var baseSubject = '[' + clbName + '] Thông tin chuyển khoản Bản mềm - ' + hoTen;
  var subject = isTest ? '[TEST] ' + baseSubject : baseSubject;

  var preheaderText = 'Chuyển khoản ' + formattedAmount + ' – nội dung ' + transferContent;

  var hotlineHtml = hotline
    ? '<tr><td align="center" style="padding:2px 0;font-size:13px;line-height:1.5;color:#5A6B7D;">Hotline: ' + escapeHtml(hotline) + '</td></tr>'
    : '';

  var htmlBody =
    '<div style="display:none;font-size:1px;color:#EEF6FD;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all;">' +
      escapeHtml(preheaderText) +
    '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#EEF6FD;margin:0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#2D3748;">' +
      '<tr>' +
        '<td align="center" style="padding:0;">' +
          '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #D6E6F5;">' +
            '<tr>' +
              '<td align="center" style="background-color:#DCEEFB;padding:28px 24px;text-align:center;">' +
                '<img src="cid:logo" alt="Logo CLB SoDiTEC" width="79" height="64" style="display:block;margin:0 auto 14px auto;height:64px;width:auto;border:0;">' +
                '<div style="font-size:13px;line-height:1.4;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#2F7BC4;margin:0 0 8px 0;">THÔNG TIN THANH TOÁN</div>' +
                '<div style="font-size:28px;line-height:1.25;font-weight:bold;color:#1D5C99;margin:0 0 8px 0;">Thanh toán Bản mềm</div>' +
                '<div style="font-size:14px;line-height:1.5;color:#5A6B7D;margin:0;">' + escapeHtml(courseSubtitle) + '</div>' +
              '</td>' +
            '</tr>' +
            '<tr>' +
              '<td style="background-color:#FFFFFF;padding:28px 24px;font-size:15px;line-height:1.6;color:#2D3748;">' +
                '<p style="margin:0 0 12px 0;">Chào <strong>' + escapeHtml(hoTen) + '</strong>,</p>' +
                '<p style="margin:0 0 20px 0;">Cảm ơn bạn đã đăng ký nhận Bản mềm. Bạn vui lòng chuyển khoản theo thông tin dưới đây.</p>' +
                '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 22px 0;background-color:#EEF6FD;border:1px solid #D6E6F5;border-radius:12px;">' +
                  '<tr>' +
                    '<td align="center" style="padding:18px 16px;text-align:center;">' +
                      '<div style="font-size:32px;line-height:1.2;font-weight:bold;color:#1D5C99;margin:0 0 4px 0;">' + escapeHtml(formattedAmount) + '</div>' +
                      '<div style="font-size:13px;line-height:1.4;color:#5A6B7D;margin:0;">' + escapeHtml(amountBreakdown) + '</div>' +
                    '</td>' +
                  '</tr>' +
                '</table>' +
                '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 22px 0;">' +
                  '<tr>' +
                    '<td align="center" style="text-align:center;">' +
                      '<img src="cid:qr" alt="Mã QR chuyển khoản" width="240" height="240" style="display:block;margin:0 auto 8px auto;width:240px;max-width:100%;height:auto;border:1px solid #D6E6F5;border-radius:8px;">' +
                      '<div style="font-size:13px;line-height:1.4;color:#5A6B7D;">Quét mã bằng app ngân hàng</div>' +
                    '</td>' +
                  '</tr>' +
                '</table>' +
                '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin:0 0 20px 0;">' +
                  '<tr>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;background-color:#F8FBFE;color:#5A6B7D;font-size:14px;width:40%;">Ngân hàng</td>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;color:#2D3748;font-size:15px;">' + escapeHtml(bankName) + '</td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;background-color:#F8FBFE;color:#5A6B7D;font-size:14px;">Số tài khoản</td>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;color:#2D3748;font-size:15px;">' + escapeHtml(accountNo) + '</td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;background-color:#F8FBFE;color:#5A6B7D;font-size:14px;">Chủ tài khoản</td>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;color:#2D3748;font-size:15px;">' + escapeHtml(accountName) + '</td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;background-color:#F8FBFE;color:#5A6B7D;font-size:14px;">Số tiền</td>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;color:#1D5C99;font-size:15px;font-weight:bold;">' + escapeHtml(formattedAmount) + '</td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;background-color:#F8FBFE;color:#5A6B7D;font-size:14px;vertical-align:top;">Nội dung CK</td>' +
                    '<td style="padding:10px 12px;border:1px solid #D6E6F5;background-color:#EEF6FD;color:#1D5C99;font-size:15px;">' +
                      '<strong>' + escapeHtml(transferContent) + '</strong><br>' +
                      '<span style="font-size:12px;line-height:1.4;color:#5A6B7D;">Vui lòng giữ nguyên nội dung để CLB đối soát.</span>' +
                    '</td>' +
                  '</tr>' +
                '</table>' +
                '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 24px 0;background-color:#EEF6FD;border-radius:8px;">' +
                  '<tr>' +
                    '<td style="padding:14px 16px;font-size:14px;line-height:1.5;color:#2D3748;">' +
                      'Đang đọc trên điện thoại? Lưu ảnh QR (có trong file đính kèm) → mở app ngân hàng → Quét QR → chọn ảnh từ thư viện.' +
                    '</td>' +
                  '</tr>' +
                '</table>' +
                '<p style="margin:0 0 4px 0;">Trân trọng,</p>' +
                '<p style="margin:0 0 2px 0;font-weight:bold;color:#1D5C99;">' + escapeHtml(BRAND.signatureTitle) + '</p>' +
                '<p style="margin:0;font-size:14px;color:#5A6B7D;">' + escapeHtml(BRAND.signatureOrg) + '</p>' +
              '</td>' +
            '</tr>' +
            '<tr>' +
              '<td align="center" style="padding:20px 24px 24px 24px;border-top:1px solid #D6E6F5;background-color:#FFFFFF;text-align:center;">' +
                '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">' +
                  '<tr>' +
                    '<td align="center" style="padding:0 0 12px 0;font-size:13px;font-weight:bold;color:#5A6B7D;">' + escapeHtml(BRAND.slogan) + '</td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td align="center" style="padding:0 0 12px 0;">' +
                      '<img src="cid:logo" alt="Logo CLB SoDiTEC" width="50" height="40" style="display:block;margin:0 auto;height:40px;width:auto;border:0;">' +
                    '</td>' +
                  '</tr>' +
                  hotlineHtml +
                  '<tr>' +
                    '<td align="center" style="padding:2px 0;font-size:13px;line-height:1.5;color:#5A6B7D;">Email: <a href="mailto:' + escapeHtml(BRAND.email) + '" style="color:#2F7BC4;text-decoration:none;">' + escapeHtml(BRAND.email) + '</a></td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td align="center" style="padding:2px 0;font-size:13px;line-height:1.5;color:#5A6B7D;">Page: <a href="' + escapeHtml(BRAND.pageUrl) + '" style="color:#2F7BC4;text-decoration:none;">' + escapeHtml(BRAND.pageText) + '</a></td>' +
                  '</tr>' +
                  '<tr>' +
                    '<td align="center" style="padding:2px 0;font-size:13px;line-height:1.5;color:#5A6B7D;">Tiktok: <a href="' + escapeHtml(BRAND.tiktokUrl) + '" style="color:#2F7BC4;text-decoration:none;">' + escapeHtml(BRAND.tiktokText) + '</a></td>' +
                  '</tr>' +
                '</table>' +
              '</td>' +
            '</tr>' +
          '</table>' +
        '</td>' +
      '</tr>' +
    '</table>';

  var textLines = [
    'Chào ' + hoTen + ',',
    '',
    'Cảm ơn bạn đã đăng ký nhận Bản mềm (' + courseCount + ' khoá — ' + clbName + '). Bạn vui lòng chuyển khoản theo thông tin dưới đây:',
    '- Ngân hàng: ' + bankName,
    '- Số tài khoản: ' + accountNo,
    '- Chủ tài khoản: ' + accountName,
    '- Số tiền: ' + formattedAmount + ' (' + amountBreakdown + ')',
    '- Nội dung CK: ' + transferContent + ' (Vui lòng giữ nguyên nội dung để CLB đối soát.)',
    '',
    'Đang đọc trên điện thoại? Lưu ảnh QR (có trong file đính kèm) → mở app ngân hàng → Quét QR → chọn ảnh từ thư viện.',
    '',
    'Trân trọng,',
    BRAND.signatureTitle,
    BRAND.signatureOrg,
    '',
    BRAND.slogan
  ];
  if (hotline) {
    textLines.push('Hotline: ' + hotline);
  }
  textLines.push('Email: ' + BRAND.email);
  textLines.push('Page: ' + BRAND.pageText);
  textLines.push('Tiktok: ' + BRAND.tiktokText);

  return {
    subject: subject,
    htmlBody: htmlBody,
    textBody: textLines.join('\n')
  };
}

/**
 * Tạo menu "Công cụ CLB" khi mở Google Sheet.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Công cụ CLB')
    .addItem('1. Tính tiền & tạo QR', 'menuCalculateAndCreateQr')
    .addItem('2. Gửi thử (về TEST_EMAIL)', 'menuSendTestEmail')
    .addItem('3. Gửi thật', 'menuSendRealEmail')
    .addToUi();
}

/**
 * Đọc cấu hình từ Script Properties và kiểm tra các thuộc tính bắt buộc.
 * @returns {Object}
 */
function loadConfig() {
  var props = PropertiesService.getScriptProperties().getProperties();
  var requiredKeys = [
    'BANK_ID',
    'BANK_NAME',
    'ACCOUNT_NO',
    'ACCOUNT_NAME',
    'PRICE',
    'TEST_EMAIL',
    'CLB_NAME'
  ];

  var missing = [];
  for (var i = 0; i < requiredKeys.length; i++) {
    var key = requiredKeys[i];
    var val = props[key];
    if (val === undefined || val === null || String(val).trim() === '') {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    throw new Error('Thiếu thuộc tính bắt buộc trong Script Properties: ' + missing.join(', '));
  }

  var priceNum = Number(String(props.PRICE).trim());
  if (!isFinite(priceNum) || priceNum <= 0) {
    throw new Error('Thuộc tính PRICE trong Script Properties phải là số dương hợp lệ.');
  }

  return {
    BANK_ID: String(props.BANK_ID).trim(),
    BANK_NAME: String(props.BANK_NAME).trim(),
    ACCOUNT_NO: String(props.ACCOUNT_NO).trim(),
    ACCOUNT_NAME: String(props.ACCOUNT_NAME).trim(),
    PRICE: priceNum,
    PREFIX: props.PREFIX !== undefined && props.PREFIX !== null ? String(props.PREFIX).trim() : '',
    TEST_EMAIL: String(props.TEST_EMAIL).trim(),
    CLB_NAME: String(props.CLB_NAME).trim(),
    CLB_HOTLINE: props.CLB_HOTLINE !== undefined && props.CLB_HOTLINE !== null ? String(props.CLB_HOTLINE).trim() : ''
  };
}

/**
 * Đọc tab HocVien và xác định vị trí các cột theo tiêu đề ở hàng 1.
 * @returns {{
 *   sheet: GoogleAppsScript.Spreadsheet.Sheet,
 *   headers: string[],
 *   colMap: Object<string, number>,
 *   dataRows: Array<Array<*>>
 * }}
 */
function readHocVienSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('HocVien');
  if (!sheet) {
    throw new Error('Không tìm thấy tab "HocVien".');
  }

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 1 || lastCol < 1) {
    throw new Error('Tab "HocVien" chưa có hàng tiêu đề.');
  }

  var allValues = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headerRow = allValues[0];
  var colMap = {};
  var headers = [];

  for (var c = 0; c < headerRow.length; c++) {
    var headerName = String(headerRow[c] || '').trim();
    headers.push(headerName);
    if (headerName && colMap[headerName] === undefined) {
      colMap[headerName] = c;
    }
  }

  var requiredHeaders = [
    'Họ tên',
    'MSSV',
    'SĐT',
    'Email',
    'Hình thức',
    'Số khoá',
    'Số tiền',
    'Nội dung CK',
    'Link QR',
    'Trạng thái gửi',
    'Thời gian gửi',
    'Ghi chú lỗi'
  ];

  var missingHeaders = [];
  for (var i = 0; i < requiredHeaders.length; i++) {
    if (colMap[requiredHeaders[i]] === undefined) {
      missingHeaders.push(requiredHeaders[i]);
    }
  }

  if (missingHeaders.length > 0) {
    throw new Error('Tab "HocVien" thiếu cột tiêu đề ở hàng 1: ' + missingHeaders.join(', '));
  }

  var dataRows = lastRow > 1 ? allValues.slice(1) : [];
  return {
    sheet: sheet,
    headers: headers,
    colMap: colMap,
    dataRows: dataRows
  };
}

/**
 * Chuyển một mảng giá trị của dòng thành object theo colMap.
 * @param {Array<*>} rowValues
 * @param {Object<string, number>} colMap
 * @returns {Object}
 */
function rowArrayToObject(rowValues, colMap) {
  var obj = {};
  var keys = Object.keys(colMap);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    obj[key] = rowValues[colMap[key]];
  }
  return obj;
}

/**
 * Menu mục 1: Tính tiền & tạo QR cho mọi dòng và ghi kết quả theo khối vào sheet.
 */
function menuCalculateAndCreateQr() {
  var ui = SpreadsheetApp.getUi();
  try {
    var config = loadConfig();
    var sheetData = readHocVienSheet();
    var dataRows = sheetData.dataRows;

    if (dataRows.length === 0) {
      ui.alert('Không có dữ liệu học viên trong tab "HocVien".');
      return;
    }

    var colMap = sheetData.colMap;
    var readyCount = 0;
    var skippedCount = 0;
    var errorCount = 0;

    for (var r = 0; r < dataRows.length; r++) {
      var rowObj = rowArrayToObject(dataRows[r], colMap);
      var result = processRow(rowObj, config);

      if (result.unchanged) {
        skippedCount++;
        continue;
      }

      dataRows[r][colMap['Số tiền']] = result.amount;
      dataRows[r][colMap['Nội dung CK']] = result.transferContent;
      dataRows[r][colMap['Link QR']] = result.qrLink;
      dataRows[r][colMap['Trạng thái gửi']] = result.status;
      dataRows[r][colMap['Ghi chú lỗi']] = result.errorNote;

      if (result.status === 'Sẵn sàng') {
        readyCount++;
      } else if (result.status === 'Bỏ qua - Bản cứng') {
        skippedCount++;
      } else {
        errorCount++;
      }
    }

    sheetData.sheet
      .getRange(2, 1, dataRows.length, sheetData.headers.length)
      .setValues(dataRows);

    ui.alert(
      'Hoàn tất tính tiền & tạo QR:\n' +
      '- Sẵn sàng: ' + readyCount + '\n' +
      '- Bỏ qua: ' + skippedCount + '\n' +
      '- Lỗi: ' + errorCount
    );
  } catch (err) {
    ui.alert('Lỗi: ' + (err && err.message ? err.message : String(err)));
  }
}

/**
 * Hàm gửi email dùng chung cho mục 2 (Gửi thử) và mục 3 (Gửi thật).
 * @param {{
 *   isTest: boolean,
 *   successStatus: string,
 *   recordTimestamp: boolean,
 *   confirmBeforeSend: boolean
 * }} options
 */
function sendBatchEmails(options) {
  var ui = SpreadsheetApp.getUi();
  var lock = LockService.getScriptLock();

  if (!lock.tryLock(10000)) {
    ui.alert('Đang có một lượt chạy khác. Vui lòng đợi hoàn tất rồi thử lại.');
    return;
  }

  try {
    var config = loadConfig();
    var sheetData = readHocVienSheet();
    var dataRows = sheetData.dataRows;

    if (dataRows.length === 0) {
      ui.alert('Không có dữ liệu học viên trong tab "HocVien".');
      return;
    }

    var colMap = sheetData.colMap;
    var readyItems = [];
    var skippedCount = 0;
    var errorCount = 0;

    for (var r = 0; r < dataRows.length; r++) {
      var rowObj = rowArrayToObject(dataRows[r], colMap);
      var result = processRow(rowObj, config);

      if (result.unchanged) {
        skippedCount++;
        continue;
      }

      dataRows[r][colMap['Số tiền']] = result.amount;
      dataRows[r][colMap['Nội dung CK']] = result.transferContent;
      dataRows[r][colMap['Link QR']] = result.qrLink;
      dataRows[r][colMap['Trạng thái gửi']] = result.status;
      dataRows[r][colMap['Ghi chú lỗi']] = result.errorNote;

      if (result.status === 'Sẵn sàng') {
        readyItems.push({
          rowIndex: r,
          rowObj: rowObj,
          processed: result
        });
      } else if (result.status === 'Bỏ qua - Bản cứng') {
        skippedCount++;
      } else {
        errorCount++;
      }
    }

    if (readyItems.length === 0) {
      sheetData.sheet
        .getRange(2, 1, dataRows.length, sheetData.headers.length)
        .setValues(dataRows);
      ui.alert(
        'Không có dòng nào ở trạng thái "Sẵn sàng" để gửi.\n' +
        '- Bỏ qua: ' + skippedCount + '\n' +
        '- Lỗi: ' + errorCount
      );
      return;
    }

    if (options.confirmBeforeSend) {
      var confirmResp = ui.alert(
        'Xác nhận gửi email',
        'Sẽ gửi ' + readyItems.length + ' email. Tiếp tục?',
        ui.ButtonSet.YES_NO
      );
      if (confirmResp !== ui.Button.YES) {
        return;
      }
    }

    sheetData.sheet
      .getRange(2, 1, dataRows.length, sheetData.headers.length)
      .setValues(dataRows);
    SpreadsheetApp.flush();

    var remainingQuota = MailApp.getRemainingDailyQuota();
    if (remainingQuota <= 0) {
      ui.alert('Đã hết hạn mức gửi email hôm nay (quota = 0). Không thể gửi thêm.');
      return;
    }

    var limit = Math.min(readyItems.length, remainingQuota);
    var quotaShortage = readyItems.length - limit;
    var sentCount = 0;
    var tz = Session.getScriptTimeZone();

    for (var i = 0; i < limit; i++) {
      var item = readyItems[i];
      var sheetRow = item.rowIndex + 2;
      var recipient = options.isTest
        ? config.TEST_EMAIL
        : String(item.rowObj['Email'] || '').trim();

      try {
        var email = buildEmailContent(item.rowObj, item.processed, config, options.isTest);
        var response = UrlFetchApp.fetch(item.processed.qrLink, { muteHttpExceptions: true });
        var code = response.getResponseCode();
        if (code !== 200) {
          throw new Error('Tải ảnh QR thất bại (HTTP ' + code + ')');
        }

        var qrBlob = response.getBlob().setName('QR_' + item.processed.transferContent + '.png');
        var inlineImages = { qr: qrBlob };
        if (typeof getLogoBase64 === 'function') {
          var logoBase64 = getLogoBase64();
          if (logoBase64) {
            inlineImages.logo = Utilities.newBlob(
              Utilities.base64Decode(logoBase64),
              'image/png',
              'logo.png'
            );
          }
        }
        GmailApp.sendEmail(recipient, email.subject, email.textBody, {
          htmlBody: email.htmlBody,
          inlineImages: inlineImages,
          attachments: [qrBlob.copyBlob()],
          name: config.CLB_NAME
        });

        sheetData.sheet.getRange(sheetRow, colMap['Trạng thái gửi'] + 1).setValue(options.successStatus);
        sheetData.sheet.getRange(sheetRow, colMap['Ghi chú lỗi'] + 1).setValue('');
        if (options.recordTimestamp) {
          var timestamp = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm');
          sheetData.sheet.getRange(sheetRow, colMap['Thời gian gửi'] + 1).setValue(timestamp);
        }
        SpreadsheetApp.flush();
        sentCount++;
      } catch (sendErr) {
        var errMsg = sendErr && sendErr.message ? sendErr.message : String(sendErr);
        sheetData.sheet.getRange(sheetRow, colMap['Trạng thái gửi'] + 1).setValue('Lỗi');
        sheetData.sheet.getRange(sheetRow, colMap['Ghi chú lỗi'] + 1).setValue(errMsg);
        SpreadsheetApp.flush();
        errorCount++;
      }
    }

    var summary =
      'Hoàn tất' + (options.isTest ? ' gửi thử (tới ' + config.TEST_EMAIL + ')' : ' gửi email') + ':\n' +
      '- Đã gửi: ' + sentCount + '\n' +
      '- Bỏ qua: ' + skippedCount + '\n' +
      '- Lỗi: ' + errorCount;

    if (quotaShortage > 0) {
      summary += '\n\nCảnh báo: Không đủ quota gửi email (còn ' + remainingQuota + '), còn ' + quotaShortage + ' dòng chưa được gửi.';
    }

    ui.alert(summary);
  } catch (err) {
    ui.alert('Lỗi: ' + (err && err.message ? err.message : String(err)));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menu mục 2: Gửi thử tới TEST_EMAIL, tiêu đề có "[TEST] ", ghi Trạng thái = "Đã gửi thử".
 */
function menuSendTestEmail() {
  sendBatchEmails({
    isTest: true,
    successStatus: 'Đã gửi thử',
    recordTimestamp: false,
    confirmBeforeSend: false
  });
}

/**
 * Menu mục 3: Gửi thật tới email của từng dòng, xác nhận trước khi gửi,
 * ghi ngay "Đã gửi" và Thời gian gửi sau mỗi dòng.
 */
function menuSendRealEmail() {
  sendBatchEmails({
    isTest: false,
    successStatus: 'Đã gửi',
    recordTimestamp: true,
    confirmBeforeSend: true
  });
}
