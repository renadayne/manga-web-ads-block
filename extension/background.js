import { DEFAULT_SITES, ALLOWED_NAVIGATION } from './config.js';

async function getSites() {
  const { sites } = await chrome.storage.local.get('sites');
  return sites ?? { ...DEFAULT_SITES };
}

const enabledDomains = sites => Object.keys(sites).filter(d => sites[d]);

const hostIn = (host, list) => list.some(d => host === d || host.endsWith('.' + d));

async function applySettings() {
  const domains = enabledDomains(await getSites());

  await chrome.scripting.unregisterContentScripts();
  if (!domains.length) return;
  const matches = domains.map(d => `*://*.${d}/*`);
  await chrome.scripting.registerContentScripts([
    { id: 'guard', matches, js: ['content/guard.js'], runAt: 'document_start', world: 'MAIN' },
    { id: 'clean', matches, js: ['content/clean.js'], css: ['content/clean.css'], runAt: 'document_start' }
  ]);
}

// Chạy tuần tự để hai sự kiện đến cùng lúc không đăng ký trùng.
let queue = Promise.resolve();
const sync = () => (queue = queue.then(applySettings).catch(e => console.error('sync', e)));

chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
chrome.storage.onChanged.addListener(changes => { if (changes.sites) sync(); });

// Đóng tab lạ do trang truyện mở ra (phòng khi quảng cáo lách được script chặn).
chrome.webNavigation.onCreatedNavigationTarget.addListener(async ({ sourceTabId, tabId, url }) => {
  const domains = enabledDomains(await getSites());
  const source = await chrome.tabs.get(sourceTabId).catch(() => null);
  if (!source?.url || !hostIn(new URL(source.url).hostname, domains)) return;

  let target;
  try { target = new URL(url); } catch { return; }
  const isWeb = target.protocol === 'http:' || target.protocol === 'https:';
  if (isWeb && hostIn(target.hostname, [...domains, ...ALLOWED_NAVIGATION])) return;
  if (!isWeb && url !== 'about:blank') return;
  chrome.tabs.remove(tabId).catch(() => {});
});
