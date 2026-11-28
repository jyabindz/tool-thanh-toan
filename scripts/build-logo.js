const fs = require('node:fs');
const path = require('node:path');

const MAX_LOGO_BYTES = 50 * 1024;
const rootDir = path.join(__dirname, '..');
const logoPath = path.join(rootDir, 'assets', 'logo.png');
const outPath = path.join(rootDir, 'src', 'Logo.gs');

if (!fs.existsSync(logoPath)) {
  console.error('Lỗi: Không tìm thấy file logo tại ' + logoPath);
  console.error('Vui lòng đặt file logo vào assets/logo.png rồi chạy lại.');
  process.exit(1);
}

const buffer = fs.readFileSync(logoPath);
if (buffer.length > MAX_LOGO_BYTES) {
  console.error(
    'Lỗi: File assets/logo.png nặng ' +
    (buffer.length / 1024).toFixed(1) +
    ' KB (vượt quá giới hạn 50 KB). Vui lòng gửi bản nhẹ hơn.'
  );
  process.exit(1);
}

const base64 = buffer.toString('base64');
const content =
  '/**\n' +
  ' * Trả về chuỗi base64 của logo CLB (tạo tự động từ assets/logo.png).\n' +
  ' * @returns {string}\n' +
  ' */\n' +
  'function getLogoBase64() {\n' +
  "  return '" + base64 + "';\n" +
  '}\n';

fs.writeFileSync(outPath, content, 'utf8');
console.log('Đã tạo src/Logo.gs (' + buffer.length + ' bytes).');
