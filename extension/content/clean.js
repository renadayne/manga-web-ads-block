// Dọn lớp phủ chèn muộn, gỡ làm mờ và mở lại cuộn trang.
(() => {
  const AD = '.w-overlay, .w-backdrop';

  function sweep() {
    const ads = document.querySelectorAll(AD);
    const roots = [document.documentElement, document.body].filter(Boolean);
    if (ads.length) {
      ads.forEach(node => node.remove());
      roots.forEach(el => el.style.setProperty('overflow', 'auto', 'important'));
    }
    for (const el of [...roots, ...(document.body?.children ?? [])]) {
      if (getComputedStyle(el).filter.includes('blur')) {
        el.style.setProperty('filter', 'none', 'important');
      }
    }
  }

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; sweep(); }, 100);
  };
  new MutationObserver(schedule).observe(document, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class']
  });
  addEventListener('DOMContentLoaded', schedule);
  addEventListener('load', schedule);
})();
