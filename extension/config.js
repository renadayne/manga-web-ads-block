// Chỉnh danh sách ở đây khi trang đổi mạng quảng cáo, rồi bấm Reload extension.

export const DEFAULT_SITES = { 'truyenqqko.com': true };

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
