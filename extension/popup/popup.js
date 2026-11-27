import { DEFAULT_SITES } from '../config.js';

const status = document.getElementById('status');
const toggle = document.getElementById('toggle');
const clean = document.getElementById('clean');

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
let url = null;
try { url = new URL(tab.url); } catch { /* trang không đọc được */ }

const stored = await chrome.storage.local.get('sites');
const sites = stored.sites ?? { ...DEFAULT_SITES };

if (!url || !/^https?:$/.test(url.protocol)) {
  status.textContent = 'Trang này không áp dụng được.';
  clean.hidden = true;
} else {
  const host = url.hostname.replace(/^www\./, '');
  const known = Object.keys(sites).find(d => host === d || host.endsWith('.' + d));
  const domain = known ?? host;
  const on = Boolean(known && sites[known]);

  status.textContent = `${domain}: ${on ? 'đang chặn quảng cáo' : 'chưa bật'}`;
  toggle.textContent = on ? 'Tắt cho trang này' : 'Bật cho trang này';
  toggle.hidden = false;

  toggle.addEventListener('click', async () => {
    if (known) {
      sites[known] = !on;
      await chrome.storage.local.set({ sites });
    } else {
      // Không await trước permissions.request, nếu không Chrome coi như mất thao tác bấm.
      chrome.storage.local.set({ pending: domain });
      const granted = await chrome.permissions.request({ origins: [`*://*.${domain}/*`] });
      if (!granted) return;
    }
    status.textContent = 'Đã lưu. Đang tải lại trang...';
    setTimeout(() => { chrome.tabs.reload(tab.id); window.close(); }, 600);
  });
}

// Dự phòng khi có quảng cáo kiểu mới: gỡ lớp phủ đang che giữa màn hình.
function removeOverlay() {
  const root = [document.documentElement, document.body];
  let target = null;
  for (let n = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
       n && !root.includes(n); n = n.parentElement) {
    if (getComputedStyle(n).position === 'fixed') target = n;
  }
  target?.remove();
  root.forEach(el => el.style.setProperty('overflow', 'auto', 'important'));
  document.querySelectorAll('*').forEach(el => {
    if (getComputedStyle(el).filter.includes('blur')) el.style.setProperty('filter', 'none', 'important');
  });
  return Boolean(target);
}

clean.addEventListener('click', async () => {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id }, func: removeOverlay
  });
  status.textContent = result ? 'Đã gỡ lớp phủ.' : 'Không thấy lớp phủ, đã gỡ làm mờ nếu có.';
});
