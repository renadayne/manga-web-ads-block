// Chỉnh danh sách ở đây khi trang đổi mạng quảng cáo, rồi bấm Reload extension.

export const DEFAULT_SITES = { 'truyenqqko.com': true };

// Tên miền quảng cáo đã thấy trên truyenqqko.com: chặn mọi loại request.
export const AD_DOMAINS = [
  'mplmncb.com',
  'avalanchetremorunfilled.com',
  'yougetwhatyoupayfor.net'
];

// Hệ thống widget quảng cáo đặt ngay trên host tĩnh của trang (loader, popunder-core...).
export const AD_PATHS = ['/template/frontend/js/widget/'];

// Script/iframe/XHR bên thứ ba được phép. Còn lại bị chặn,
// nên mạng quảng cáo có đổi tên miền thì vẫn không tải được.
export const ALLOWED_RESOURCES = [
  'truyenvua.com',
  'ajax.googleapis.com',
  'www.gstatic.com',
  'www.google.com',
  'accounts.google.com',
  'apis.google.com',
  'challenges.cloudflare.com',
  'connect.facebook.net'
];

// Nơi trang được phép mở/chuyển tới ngoài chính nó.
// Sửa cả SAFE_HOSTS trong content/guard.js cho khớp.
export const ALLOWED_NAVIGATION = [
  'facebook.com',
  'discord.gg',
  'discord.com',
  't.me',
  'google.com',
  'challenges.cloudflare.com'
];
