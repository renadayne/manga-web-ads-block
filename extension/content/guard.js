// Chạy trong ngữ cảnh của trang (world MAIN), trước mọi script của trang.
(() => {
  'use strict';

  // Giữ khớp với ALLOWED_NAVIGATION trong config.js.
  const SAFE_HOSTS = ['facebook.com', 'discord.gg', 'discord.com', 't.me', 'google.com',
    'challenges.cloudflare.com'];

  const parts = location.hostname.split('.');
  const keep = parts.length > 2 && parts.at(-1).length === 2 && /^(com|net|org)$/.test(parts.at(-2)) ? 3 : 2;
  const SITE = parts.slice(-keep).join('.');

  const under = (host, domain) => host === domain || host.endsWith('.' + domain);
  const parse = url => { try { return new URL(url, document.baseURI); } catch { return null; } };
  const isWeb = u => u.protocol === 'http:' || u.protocol === 'https:';
  const isSameSite = u => isWeb(u) && under(u.hostname, SITE);
  const isSafeExternal = u => isWeb(u) && SAFE_HOSTS.some(d => under(u.hostname, d));

  function isAllowed(url) {
    const u = parse(url);
    if (!u) return false;
    if (u.protocol === 'about:' || u.protocol === 'data:') return false;
    return !isWeb(u) || isSameSite(u) || isSafeExternal(u);
  }

  const log = (what, url) => console.debug(`[Truyện Sạch] đã chặn ${what}:`, String(url ?? ''));

  // 1. window.open
  const nativeOpen = window.open;
  function guardedOpen(url, ...rest) {
    const u = url ? parse(url) : null;
    if (u && isSafeExternal(u)) return nativeOpen.call(window, url, ...rest);
    // Kiểu "mở chap mới ở tab khác, đẩy tab cũ sang quảng cáo": đi tới chap ngay tại tab này.
    if (u && isSameSite(u) && u.href.split('#')[0] !== location.href.split('#')[0]) {
      location.assign(u.href);
    }
    log('window.open', url);
    return null;
  }
  Object.defineProperty(window, 'open', { value: guardedOpen, writable: false, configurable: false });

  // 2. Click vào link: nhớ link gốc để phục hồi nếu bị tráo href lúc nhấn chuột.
  let pressed = null;
  const linkOf = event => event.composedPath().find(
    n => n instanceof HTMLAnchorElement || n instanceof HTMLAreaElement);

  for (const type of ['pointerdown', 'mousedown', 'touchstart']) {
    window.addEventListener(type, event => {
      const a = linkOf(event);
      if (a && (!pressed || pressed.a !== a || type === 'pointerdown')) {
        pressed = { a, href: a.getAttribute('href'), target: a.getAttribute('target') };
      }
    }, true);
  }

  function onClick(event) {
    const a = linkOf(event);
    if (!a || !a.getAttribute('href') || isAllowed(a.href)) return;

    if (pressed?.a === a && pressed.href && isAllowed(pressed.href)) {
      log('tráo link', a.href);
      a.setAttribute('href', pressed.href);
      if (pressed.target === null) a.removeAttribute('target');
      else a.setAttribute('target', pressed.target);
      return;
    }
    log('link ngoài', a.href);
    event.preventDefault();
    event.stopImmediatePropagation();
    // Link trong suốt phủ gần kín màn hình: gỡ luôn.
    const r = a.getBoundingClientRect();
    if (r.width > innerWidth * 0.6 && r.height > innerHeight * 0.6) a.remove();
  }
  window.addEventListener('click', onClick, true);
  window.addEventListener('auxclick', onClick, true);

  // 3. Click giả lập bằng code, kể cả trên thẻ <a> không gắn vào trang.
  const nativeClick = HTMLElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.getAttribute('href') && !isAllowed(this.href)) return log('a.click()', this.href);
    return nativeClick.call(this);
  };
  const nativeDispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event) {
    if (this instanceof HTMLAnchorElement && event?.type === 'click'
        && this.getAttribute('href') && !isAllowed(this.href)) {
      log('dispatchEvent', this.href);
      return false;
    }
    return nativeDispatch.call(this, event);
  };

  // 4. Tự chuyển hướng cùng tab (location = ..., form submit...).
  window.navigation?.addEventListener('navigate', event => {
    if (event.cancelable && !isAllowed(event.destination.url)) {
      event.preventDefault();
      log('chuyển hướng', event.destination.url);
    }
  });

  // 5. Gỡ script quảng cáo nhúng thẳng trong HTML (dạng mã hoá đã thấy trên trang).
  const INLINE_LOADER = /^\s*!function\(\)\{"use strict";for\(var [\w$]+=decodeURI\(/;
  const strip = node => {
    if (node.nodeName === 'SCRIPT' && !node.src && INLINE_LOADER.test(node.textContent)) {
      node.type = 'javascript/blocked';
      node.remove();
      log('script nhúng', 'decodeURI loader');
    }
  };
  const observer = new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(strip);
  });
  observer.observe(document, { childList: true, subtree: true });
  addEventListener('load', () => observer.disconnect(), { once: true });
})();
