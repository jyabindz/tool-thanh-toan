const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const codePath = path.join(rootDir, 'src', 'Code.gs');
const logoPath = path.join(rootDir, 'assets', 'logo.png');
const previewDir = path.join(rootDir, 'preview');
const outPath = path.join(previewDir, 'email_preview.html');

const code = fs.readFileSync(codePath, 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(code, context, { filename: 'src/Code.gs' });

const sampleRow = {
  'Họ tên': 'Trần Thị Bình',
  'Số khoá': '2'
};

const sampleProcessed = {
  status: 'Sẵn sàng',
  amount: 138000,
  transferContent: '20240002',
  qrLink: ''
};

const sampleConfig = {
  BANK_ID: '970415',
  BANK_NAME: 'VietinBank',
  ACCOUNT_NO: '0000000000',
  ACCOUNT_NAME: 'CLB SODITEC',
  PRICE: 69000,
  PREFIX: '',
  CLB_NAME: 'CLB SoDiTEC',
  CLB_HOTLINE: '0900 000 000'
};

const email = context.buildEmailContent(sampleRow, sampleProcessed, sampleConfig, false);

// 1x1 gray PNG base64 placeholder for QR preview
const GRAY_SQUARE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR42mP4+fMnAAU+An2nS0mTAAAAAElFTkSuQmCC';

let logoSrc = GRAY_SQUARE_PNG;
if (fs.existsSync(logoPath)) {
  const logoBuf = fs.readFileSync(logoPath);
  logoSrc = 'data:image/png;base64,' + logoBuf.toString('base64');
} else {
  console.warn('Cảnh báo: Chưa có assets/logo.png, tạm dùng ô giữ chỗ cho logo trong bản xem trước.');
}

const previewHtml =
  '<!DOCTYPE html>\n' +
  '<html lang="vi">\n' +
  '<head>\n' +
  '  <meta charset="UTF-8">\n' +
  '  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
  '  <title>' + context.escapeHtml(email.subject) + '</title>\n' +
  '</head>\n' +
  '<body style="margin:0;padding:0;background-color:#EEF6FD;">\n' +
  email.htmlBody
    .replace(/cid:logo/g, logoSrc)
    .replace(/cid:qr/g, GRAY_SQUARE_PNG) +
  '\n</body>\n' +
  '</html>\n';

fs.mkdirSync(previewDir, { recursive: true });
fs.writeFileSync(outPath, previewHtml, 'utf8');
console.log('Đã xuất bản xem trước: ' + outPath);
