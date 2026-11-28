const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCodeGs() {
  const codePath = path.join(__dirname, '..', 'src', 'Code.gs');
  const code = fs.readFileSync(codePath, 'utf8');
  const context = {};
  vm.createContext(context);
  vm.runInContext(code, context, { filename: 'src/Code.gs' });
  return context;
}

function parseCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).map((line, index) => {
    const values = line.split(',');
    const row = { _rowNumber: index + 2 };
    headers.forEach((h, i) => {
      row[h] = values[i] !== undefined ? values[i] : '';
    });
    return row;
  });
}

const gas = loadCodeGs();

const TEST_CONFIG = {
  BANK_ID: '970415',
  ACCOUNT_NO: '0000000000',
  ACCOUNT_NAME: 'CLB TEST',
  PRICE: 69000,
  PREFIX: ''
};

test('sample_data/hoc_vien_gia.csv matches expected results in TASK.md section 8', () => {
  const csvPath = path.join(__dirname, '..', 'sample_data', 'hoc_vien_gia.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf8');
  const rows = parseCsv(csvContent);

  assert.equal(rows.length, 9);

  const expected = [
    { rowNumber: 2, name: 'Nguyễn Văn An', unchanged: false, status: 'Sẵn sàng', amount: 69000, transferContent: '20240001', errorNote: '' },
    { rowNumber: 3, name: 'Trần Thị Bình', unchanged: false, status: 'Sẵn sàng', amount: 138000, transferContent: '20240002', errorNote: '' },
    { rowNumber: 4, name: 'Lê Hoàng Cường', unchanged: false, status: 'Sẵn sàng', amount: 207000, transferContent: '20240003', errorNote: '' },
    { rowNumber: 5, name: 'Phạm Thu Dung', unchanged: false, status: 'Sẵn sàng', amount: 69000, transferContent: '0900000004', errorNote: '' },
    { rowNumber: 6, name: 'Hoàng Minh Em', unchanged: false, status: 'Bỏ qua - Bản cứng', amount: '', transferContent: '', errorNote: '' },
    { rowNumber: 7, name: 'Vũ Ngọc Giang', unchanged: false, status: 'Lỗi', amount: '', transferContent: '', errorNote: 'Thiếu MSSV và SĐT' },
    { rowNumber: 8, name: 'Đỗ Quang Huy', unchanged: false, status: 'Lỗi', amount: '', transferContent: '', errorNote: 'Email không hợp lệ' },
    { rowNumber: 9, name: 'Bùi Lan Hương', unchanged: false, status: 'Lỗi', amount: '', transferContent: '', errorNote: 'Số khoá không hợp lệ' },
    { rowNumber: 10, name: 'Ngô Đức Khang', unchanged: true, status: 'Đã gửi', amount: '', transferContent: '', errorNote: '' }
  ];

  rows.forEach((row, i) => {
    const exp = expected[i];
    assert.equal(row._rowNumber, exp.rowNumber);
    assert.equal(row['Họ tên'], exp.name);

    const result = gas.processRow(row, TEST_CONFIG);
    assert.equal(result.unchanged, exp.unchanged, `Row ${exp.rowNumber} unchanged`);
    assert.equal(result.status, exp.status, `Row ${exp.rowNumber} status`);
    assert.equal(result.amount, exp.amount, `Row ${exp.rowNumber} amount`);
    assert.equal(result.transferContent, exp.transferContent, `Row ${exp.rowNumber} transferContent`);
    assert.equal(result.errorNote, exp.errorNote, `Row ${exp.rowNumber} errorNote`);

    if (exp.status === 'Sẵn sàng') {
      assert.ok(result.qrLink.startsWith('https://img.vietqr.io/image/970415-0000000000-compact2.png?'));
    } else {
      assert.equal(result.qrLink, '');
    }
  });
});

test('PREFIX="CLB" produces transfer content "CLB 20240001"', () => {
  const row = {
    'Họ tên': 'Nguyễn Văn An',
    'MSSV': '20240001',
    'SĐT': '0900000001',
    'Email': 'an@example.com',
    'Hình thức': 'Bản mềm',
    'Số khoá': '1',
    'Trạng thái gửi': ''
  };
  const result = gas.processRow(row, { ...TEST_CONFIG, PREFIX: 'CLB' });
  assert.equal(result.status, 'Sẵn sàng');
  assert.equal(result.transferContent, 'CLB 20240001');
});

test('Vietnamese diacritics including đ/Đ are stripped from transfer content', () => {
  const content = gas.buildTransferContent('Đóng tiền', 'ĐH2024-001', '');
  assert.equal(content, 'Dong tien DH2024001');
  assert.equal(gas.removeVietnameseDiacritics('Đặng Thị Đào'), 'Dang Thi Dao');
});

test('Long transfer content is truncated to at most 25 characters', () => {
  const content = gas.buildTransferContent('CLB HOC THUAT', '2024000123456789', '');
  assert.ok(content.length <= 25);
  assert.equal(content, 'CLB HOC THUAT 20240001234');
});

test('9-digit phone number gets leading 0 added', () => {
  const row = {
    'Họ tên': 'Phạm Thu Dung',
    'MSSV': '',
    'SĐT': '900000004',
    'Email': 'dung@example.com',
    'Hình thức': 'Bản mềm',
    'Số khoá': '1',
    'Trạng thái gửi': ''
  };
  const result = gas.processRow(row, TEST_CONFIG);
  assert.equal(result.status, 'Sẵn sàng');
  assert.equal(result.transferContent, '0900000004');
});

test('Hình thức with extra spaces and uppercase is recognized', () => {
  const rowSoft = {
    'Họ tên': 'Test',
    'MSSV': '20240001',
    'SĐT': '',
    'Email': 'test@example.com',
    'Hình thức': '  BẢN   MỀM  ',
    'Số khoá': '1',
    'Trạng thái gửi': ''
  };
  assert.equal(gas.processRow(rowSoft, TEST_CONFIG).status, 'Sẵn sàng');

  const rowHard = {
    ...rowSoft,
    'Hình thức': '  BẢN   CỨNG '
  };
  assert.equal(gas.processRow(rowHard, TEST_CONFIG).status, 'Bỏ qua - Bản cứng');
});

test('addInfo and accountName in QR link are properly encoded with encodeURIComponent', () => {
  const link = gas.buildQrLink(
    { BANK_ID: '970415', ACCOUNT_NO: '0000000000', ACCOUNT_NAME: 'CLB TEST VN' },
    138000,
    'CLB 20240002'
  );
  assert.equal(
    link,
    'https://img.vietqr.io/image/970415-0000000000-compact2.png?amount=138000&addInfo=CLB%2020240002&accountName=CLB%20TEST%20VN'
  );
});

test('formatCurrency formats numbers like 138.000đ without toLocaleString', () => {
  assert.equal(gas.formatCurrency(69000), '69.000đ');
  assert.equal(gas.formatCurrency(138000), '138.000đ');
  assert.equal(gas.formatCurrency(1000000), '1.000.000đ');
  assert.equal(gas.formatCurrency(0), '0đ');
});

test('buildEmailContent builds valid subject, htmlBody and textBody without placeholders', () => {
  const row = { 'Họ tên': 'Trần Thị Bình', 'Số khoá': '2' };
  const processed = {
    status: 'Sẵn sàng',
    amount: 138000,
    transferContent: '20240002',
    qrLink: 'https://img.vietqr.io/image/970415-0000000000-compact2.png?amount=138000&addInfo=20240002&accountName=CLB%20TEST'
  };
  const config = {
    CLB_NAME: 'CLB SoDiTEC',
    BANK_NAME: 'VietinBank',
    ACCOUNT_NO: '0000000000',
    ACCOUNT_NAME: 'CLB TEST',
    PRICE: 69000,
    CLB_HOTLINE: '0900 000 000'
  };

  const realEmail = gas.buildEmailContent(row, processed, config, false);
  assert.equal(realEmail.subject, '[CLB SoDiTEC] Thông tin chuyển khoản Bản mềm - Trần Thị Bình');
  assert.ok(realEmail.htmlBody.includes('Trần Thị Bình'));
  assert.ok(realEmail.htmlBody.includes('138.000đ'));
  assert.ok(realEmail.htmlBody.includes('69.000đ × 2 khoá'));
  assert.ok(realEmail.htmlBody.includes('20240002'));
  assert.ok(realEmail.htmlBody.includes('cid:logo'));
  assert.ok(realEmail.htmlBody.includes('cid:qr'));
  assert.ok(realEmail.htmlBody.includes('Hotline: 0900 000 000'));
  assert.ok(realEmail.textBody.includes('Trần Thị Bình'));
  assert.ok(realEmail.textBody.includes('138.000đ'));
  assert.ok(realEmail.textBody.includes('20240002'));
  assert.ok(realEmail.textBody.includes('soditec.hust@gmail.com'));
  assert.ok(realEmail.textBody.includes('Hotline: 0900 000 000'));

  const combined = realEmail.subject + '\n' + realEmail.htmlBody + '\n' + realEmail.textBody;
  assert.equal(/\{[A-Za-z0-9_À-ỹ ]+\}/.test(combined), false);

  assert.equal(/<svg/i.test(realEmail.htmlBody), false);
  assert.equal(/display\s*:\s*flex/i.test(realEmail.htmlBody), false);
  assert.equal(/display\s*:\s*grid/i.test(realEmail.htmlBody), false);
  assert.equal(/<script/i.test(realEmail.htmlBody), false);
  assert.ok(Buffer.byteLength(realEmail.htmlBody, 'utf8') < 100 * 1024);

  const testEmail = gas.buildEmailContent(row, processed, config, true);
  assert.equal(testEmail.subject, '[TEST] [CLB SoDiTEC] Thông tin chuyển khoản Bản mềm - Trần Thị Bình');

  const xssEmail = gas.buildEmailContent({ 'Họ tên': '<script>alert(1)</script>', 'Số khoá': '1' }, { ...processed, amount: 69000 }, config, false);
  assert.ok(xssEmail.htmlBody.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.equal(/<script/i.test(xssEmail.htmlBody), false);

  const noHotlineEmail = gas.buildEmailContent(row, processed, { ...config, CLB_HOTLINE: '' }, false);
  assert.equal(noHotlineEmail.htmlBody.includes('Hotline:'), false);
  assert.equal(noHotlineEmail.textBody.includes('Hotline:'), false);
});
