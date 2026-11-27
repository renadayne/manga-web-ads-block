(() => {
  const host = u => { try { return new URL(u, location.href).host; } catch { return ''; } };
  const cut = e => e.outerHTML.slice(0, 200);
  const all = s => [...document.querySelectorAll(s)];
  const data = {
    url: location.href,
    scripts: [...document.scripts].map(s => s.src || 'inline: ' + s.textContent.trim().slice(0, 150)),
    iframes: all('iframe').map(cut),
    overlays: all('body *').filter(e => {
      const s = getComputedStyle(e);
      return s.position === 'fixed' || Number(s.zIndex) > 999;
    }).map(cut),
    adLinks: all('a[href]').filter(a => a.querySelector('img') && host(a.href) !== location.host).map(cut),
    hosts: [...new Set(performance.getEntriesByType('resource').map(r => host(r.name)))]
  };
  copy(JSON.stringify(data, null, 2));
  console.log('Đã copy kết quả vào clipboard');
})();
