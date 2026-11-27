import {
  DEFAULT_SITES, AD_DOMAINS, AD_PATHS, ALLOWED_RESOURCES, ALLOWED_NAVIGATION
} from './config.js';

async function getSites() {
  const { sites } = await chrome.storage.local.get('sites');
  return sites ?? { ...DEFAULT_SITES };
}

const enabledDomains = sites => Object.keys(sites).filter(d => sites[d]);

const hostIn = (host, list) => list.some(d => host === d || host.endsWith('.' + d));

function buildRules(domains) {
  if (!domains.length) return [];
  const from = { initiatorDomains: domains };
  return [
    {
      id: 1, priority: 1, action: { type: 'block' },
      condition: {
        ...from,
        requestDomains: AD_DOMAINS,
        resourceTypes: ['main_frame', 'sub_frame', 'script', 'image', 'stylesheet',
          'xmlhttprequest', 'media', 'font', 'websocket', 'ping', 'other']
      }
    },
    ...AD_PATHS.map((path, i) => ({
      id: 10 + i, priority: 1, action: { type: 'block' },
      condition: { ...from, urlFilter: path, resourceTypes: ['script'] }
    })),
    {
      id: 2, priority: 1, action: { type: 'block' },
      condition: {
        ...from,
        excludedRequestDomains: [...domains, ...ALLOWED_RESOURCES],
        resourceTypes: ['script', 'sub_frame', 'xmlhttprequest', 'websocket', 'object', 'ping']
      }
    },
    {
      // Chốt chặn cuối: trang truyện không được tự chuyển bạn sang nơi lạ.
      id: 3, priority: 1, action: { type: 'block' },
      condition: {
        ...from,
        excludedRequestDomains: [...domains, ...ALLOWED_NAVIGATION],
        resourceTypes: ['main_frame']
      }
    }
  ];
}

async function applySettings() {
  const domains = enabledDomains(await getSites());

  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map(r => r.id),
    addRules: buildRules(domains)
  });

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

// Lưu tên miền mới ở đây vì popup có thể đóng khi Chrome hỏi quyền.
chrome.permissions.onAdded.addListener(async () => {
  const { pending } = await chrome.storage.local.get('pending');
  if (!pending) return;
  const granted = await chrome.permissions.contains({ origins: [`*://*.${pending}/*`] });
  if (!granted) return;
  const sites = await getSites();
  sites[pending] = true;
  await chrome.storage.local.set({ sites });
  await chrome.storage.local.remove('pending');
});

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
