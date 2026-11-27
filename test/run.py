"""Test extension trong Chromium với trang mô phỏng (không phải trang thật).

Cấu trúc trang dựa trên dữ liệu khảo sát; hành vi script quảng cáo là mình tự giả lập.
"""
import base64, re, ssl, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

EXT = Path(__file__).resolve().parent.parent / 'extension'
PORT = 8443
HITS = []
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpEAAAAAElFTkSuQmCC')
SITE = 'https://truyenqqko.com'
CHAP = '/truyen-tranh/x-1-chap-'
BAD_HOST = 'bad-bet.casino'
AD_HOSTS = {'mplmncb.com', 'avalanchetremorunfilled.com', 'rotating-ad-xyz.net', 'www.googletagmanager.com'}

CONTROLS = f'''<div class="chapter_control" style="z-index:9999;position:fixed;top:0;left:0">
<a id="next" href="{CHAP}27">Chap sau</a></div>'''

ATTACKS = r'''
const BAD = 'https://bad-bet.casino/x?via=' + MODE;
const next = document.getElementById('next');
const once = (type, fn) => document.addEventListener(type, fn, { capture: true, once: true });
const mkA = () => Object.assign(document.createElement('a'), { href: BAD, target: '_blank' });
const frame = () => document.body.appendChild(document.createElement('iframe')).contentWindow;
({
  open:         () => once('click', () => window.open(BAD)),
  blank:        () => once('click', () => { const w = window.open(''); if (w) w.location = BAD; }),
  iframe_open:  () => once('click', () => frame().open(BAD)),
  anchor_click: () => once('click', () => mkA().click()),
  dispatch:     () => once('click', () => mkA().dispatchEvent(new MouseEvent('click'))),
  redirect:     () => once('click', () => { location.href = BAD; }),
  delayed:      () => once('click', () => setTimeout(() => location.assign(BAD), 60)),
  swap:         () => once('click', e => { e.preventDefault(); window.open(next.href); location.href = BAD; }),
  href_swap:    () => once('mousedown', () => { next.href = BAD; next.target = '_blank'; }),
  form:         () => once('click', () => { const f = document.createElement('form'); f.action = BAD;
                    f.target = '_blank'; document.body.appendChild(f); f.submit(); }),
  overlay:      () => { const a = mkA(); a.id = 'trap';
                    a.style.cssText = 'position:fixed;inset:0;z-index:2147483000'; document.body.appendChild(a); },
})[MODE]();
'''

def full_page():
    return f'''<!doctype html><meta charset="utf-8">
<script src="https://ajax.googleapis.com/jquery.js"></script>
<script src="https://st.truyenqqko.com/template/frontend/js/main.js"></script>
<script src="https://st.truyenqqko.com/template/frontend/js/widget/loader.js?v=1.9"></script>
<script src="https://st.truyenqqko.com/template/frontend/js/widget/popunder-core.js?v=1.2"></script>
<script src="https://mplmncb.com/popup/qqgopopunder-qqto.js"></script>
<script src="https://mplmncb.com/banners-web/cXFnbw==.js"></script>
<script src="https://avalanchetremorunfilled.com/bn.js"></script>
<script src="https://rotating-ad-xyz.net/x.js"></script>
<script src="https://www.googletagmanager.com/gtm.js?id=GTM-X"></script>
<script>!function(){{"use strict";for(var n=decodeURI("a"),i=0;i<1;i++){{}}window.__inlineAd=n}}();</script>
<script>window.__siteInline = true;</script>
<body>{CONTROLS}
<div id="wrap" style="filter:blur(4px)">
<img class="page" src="https://i178.truyenvua.com/1/26/0.jpg"><img class="page" src="https://i178.truyenvua.com/1/26/1.jpg">
</div>
<a id="back-to-top">top</a>
<script>
  setTimeout(() => {{
    for (const c of ['w-overlay w-overlay-catfish', 'w-overlay w-overlay-flying', 'w-backdrop', 'w-overlay w-overlay-popup']) {{
      const d = document.createElement('div'); d.className = c;
      d.style.cssText = 'position:fixed;inset:0;display:flex;z-index:2147483000'; document.body.appendChild(d);
    }}
    document.body.style.overflow = 'hidden';
  }}, 200);
</script>'''

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        host = self.headers.get('Host', '').split(':')[0]
        url = urlparse(self.path)
        q = parse_qs(url.query)
        HITS.append((host, url.path))
        ctype, body = 'text/html', '<!doctype html><p>ok</p>'
        if host == 'i178.truyenvua.com':
            ctype, body = 'image/png', PNG
        elif url.path.endswith('.js'):
            ctype = 'application/javascript'
            flag = {'ajax.googleapis.com': '__jqOk'}.get(host, '__mainOk' if url.path.endswith('/main.js') else '__adRan')
            body = f'window.{flag} = true;'
        elif host == 'truyenqqko.com' and url.path == CHAP + '26':
            if 'full' in q:
                body = full_page()
            else:
                mode = q.get('attack', [''])[0]
                script = f'<script>const MODE={mode!r};{ATTACKS}</script>' if mode else ''
                body = f'<!doctype html><body style="height:600px">{CONTROLS}{script}'
        elif host == 'truyenqqko.com' and url.path == CHAP + '27':
            time.sleep(0.4)  # chap kế tải chậm, để bắt chuyển hướng chen ngang
            body = '<!doctype html><h1>chap 27</h1>'
        elif host == 'unrelated.example':
            body = '<!doctype html><button onclick="window.open(\'https://bad-bet.casino/other\')">go</button>'
        data = body if isinstance(body, bytes) else body.encode()
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

def start_server(tmp):
    subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=test',
                    '-keyout', f'{tmp}/k.pem', '-out', f'{tmp}/c.pem'], check=True, capture_output=True)
    server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(f'{tmp}/c.pem', f'{tmp}/k.pem')
    server.socket = ctx.wrap_socket(server.socket, server_side=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()

def launch(p, tmp, with_ext):
    args = [f'--host-resolver-rules=MAP * 127.0.0.1:{PORT}', '--ignore-certificate-errors', '--no-proxy-server']
    if with_ext:
        args += [f'--disable-extensions-except={EXT}', f'--load-extension={EXT}']
    return p.chromium.launch_persistent_context(tempfile.mkdtemp(dir=tmp), channel='chromium', headless=True, args=args)

def run_attack(ctx, mode):
    for extra in ctx.pages[1:]:
        extra.close()
    page = ctx.pages[0]
    page.goto(f'{SITE}{CHAP}26?attack={mode}')
    HITS.clear()
    page.mouse.click(*_center(page, '#next'))
    page.wait_for_timeout(1500)
    if mode in ('overlay', 'href_swap') and page.url.endswith(f'26?attack={mode}'):
        page.mouse.click(*_center(page, '#next'))
        page.wait_for_timeout(1500)
    return {'bad_hit': any(h == BAD_HOST for h, _ in HITS), 'tabs': len(ctx.pages), 'url': page.url}

def _center(page, selector):
    box = page.locator(selector).bounding_box()
    return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2

MODES = ['open', 'blank', 'iframe_open', 'anchor_click', 'dispatch', 'redirect', 'delayed', 'swap', 'href_swap', 'form', 'overlay']
failures = []

def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {detail}'))
    if not ok:
        failures.append(name)

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    start_server(tmp)

    print('--- Đối chứng: KHÔNG có extension (đòn tấn công phải thành công) ---')
    ctx = launch(p, tmp, False)
    for mode in MODES:
        r = run_attack(ctx, mode)
        check(f'đối chứng {mode}', r['bad_hit'], r)
    ctx.close()

    print('--- CÓ extension ---')
    ctx = launch(p, tmp, True)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker')
    for _ in range(50):
        n = sw.evaluate('chrome.scripting.getRegisteredContentScripts().then(s => s.length)')
        if n == 2:
            break
        time.sleep(0.1)
    check('đăng ký content script', n == 2, n)

    for mode in MODES:
        r = run_attack(ctx, mode)
        ok = not r['bad_hit'] and r['tabs'] == 1 and r['url'] == f'{SITE}{CHAP}27'
        check(f'chặn {mode}, vẫn sang chap 27', ok, r)

    page = ctx.pages[0]
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    HITS.clear()
    page.goto(f'{SITE}{CHAP}26?full=1', wait_until='load')
    page.wait_for_timeout(800)
    hit_hosts = {h for h, _ in HITS}
    check('không request tới mạng quảng cáo/GTM', not (hit_hosts & AD_HOSTS), hit_hosts & AD_HOSTS)
    check('chặn thư mục widget', not any('/js/widget/' in path for _, path in HITS), HITS)
    flags = page.evaluate('({jq: !!window.__jqOk, main: !!window.__mainOk, inline: !!window.__siteInline, ad: !!window.__adRan, loader: window.__inlineAd !== undefined})')
    check('jQuery, main.js, script trang vẫn chạy', flags['jq'] and flags['main'] and flags['inline'], flags)
    check('script quảng cáo không chạy', not flags['ad'] and not flags['loader'], flags)
    state = page.evaluate('''({
      overlays: document.querySelectorAll('.w-overlay, .w-backdrop').length,
      blur: getComputedStyle(document.getElementById('wrap')).filter,
      overflow: getComputedStyle(document.body).overflow,
      control: getComputedStyle(document.querySelector('.chapter_control')).display,
      top: !!document.getElementById('back-to-top'),
      images: [...document.querySelectorAll('img.page')].map(i => i.naturalWidth)
    })''')
    check('gỡ lớp phủ', state['overlays'] == 0, state)
    check('gỡ làm mờ, mở cuộn', state['blur'] == 'none' and state['overflow'] == 'auto', state)
    check('giữ thanh chuyển chap và nút lên đầu', state['control'] != 'none' and state['top'], state)
    check('ảnh truyện tải đủ', state['images'] == [1, 1], state)
    check('không lỗi JS trên trang', not errors, errors)

    HITS.clear()
    page.goto(f'{SITE}{CHAP}26')
    page.evaluate("window.name = ''; const a = document.createElement('a'); a.href = 'https://facebook.com/page'; a.id = 'fb'; a.textContent = 'fb'; a.style.cssText = 'position:fixed;top:100px'; document.body.appendChild(a)")
    page.click('#fb')
    page.wait_for_timeout(800)
    check('link Facebook vẫn mở được', page.url == 'https://facebook.com/page', page.url)

    page.goto('https://unrelated.example/')
    HITS.clear()
    page.click('button')
    page.wait_for_timeout(1000)
    check('web khác không bị ảnh hưởng', any(h == BAD_HOST for h, _ in HITS), HITS)

    # Hàm dọn thủ công lấy nguyên từ popup.js
    src = (EXT / 'popup' / 'popup.js').read_text()
    fn = re.search(r'function removeOverlay\(\) \{.*?\n\}', src, re.S).group(0)
    page.set_content('<body style="overflow:hidden"><div id="content" style="filter:blur(3px);height:900px">truyện</div><div id="ad" style="position:fixed;inset:0"><b>qc</b></div>')
    removed = page.evaluate(f'({fn})()')
    check('nút dọn: gỡ lớp phủ, giữ nội dung', removed and page.locator('#ad').count() == 0 and page.locator('#content').count() == 1)
    removed = page.evaluate(f'({fn})()')
    check('nút dọn: bấm lần hai không xoá truyện', not removed and page.locator('#content').count() == 1)

    for extra in ctx.pages[1:]:
        extra.close()
    sw.evaluate("chrome.storage.local.set({ sites: { 'truyenqqko.com': false } })")
    time.sleep(1)
    r = run_attack(ctx, 'open')
    check('tắt công tắc thì ngừng chặn', r['bad_hit'], r)
    sw.evaluate("chrome.storage.local.set({ sites: { 'truyenqqko.com': true } })")
    time.sleep(1)
    r = run_attack(ctx, 'open')
    check('bật lại thì chặn tiếp', not r['bad_hit'] and r['tabs'] == 1, r)
    ctx.close()

print(f'\n{len(failures)} lỗi', failures)
sys.exit(1 if failures else 0)
