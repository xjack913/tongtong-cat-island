"""Run against a local --sound build only: python tools/sound-room-playtest.py <dist>."""
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(dist), **kwargs)

    def log_message(self, *args):
        pass


def check(page, n):
    page.add_init_script("""
        const clock = Date.now;
        window.advance = 0;
        Date.now = () => clock() + advance;
        window.storageCalls = [];
        for (const key of ['getItem', 'setItem', 'removeItem', 'clear']) {
          const orig = Storage.prototype[key];
          Storage.prototype[key] = function (...args) {
            storageCalls.push(key);
            return orig.apply(this, args);
          };
        }
    """)
    errors, calls = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: calls.append((r.url, r.method)))
    page.goto(base + '?cats=' + str(n))
    page.tap('#sound-room-open')
    assert page.locator('#choir-count, #sound-room select').count() == 0
    voices = page.locator('#sound-room [data-voice]')

    def ids():
        return voices.evaluate_all('els => els.map(e => Number(e.dataset.voice))')

    expected = [i * 37 % 100 for i in range(n)]
    assert ids() == expected
    if n == 0:
        assert page.locator('.room-empty').is_visible()
        page.tap('.room-empty button')
        page.locator('.adopt-btn').first.tap()
        expected = page.locator('.adopt-face').evaluate_all('els => els.map(e => Number(e.dataset.catIndex))')
        assert len(set(expected)) == 3
        page.tap('#sound-room-open')
        assert ids() == []
        page.tap('.room-close')
        page.tap('#adopt-done')
        page.tap('#sound-room-open')
    elif n == 12:
        page.tap('.room-close')
        page.tap('[data-island="adopt"]')
        target = int(page.locator('.adopt-face').first.get_attribute('data-cat-index'))
        assert target not in expected
        assert page.locator('button.adopt-face').count() == 0
        page.locator('.adopt-btn').first.tap()
        page.tap('#adopt-yes')
        page.tap('#sound-room-open')
        page.evaluate('window.advance = 19 * 3600000 + 59 * 60000')
        page.wait_for_timeout(1200)
        assert ids() == expected
        page.evaluate('window.advance = 20 * 3600000')
        page.wait_for_selector(f'[data-voice="{target}"]')
        expected.append(target)
    assert ids() == expected
    page.tap('.room-close')
    page.tap('#sound-room-open')
    assert ids() == expected
    # 到家時會自動播放新貓的叫聲，改選尚未載入的島民檢查靜音。
    index = expected[1] if n == 12 else expected[-1]
    button = page.locator(f'[data-voice="{index}"]')
    assert button.locator('img').get_attribute('src') == f'portraits/{index}.webp'
    url = base + f'audio/cats/{index}.mp3'
    page.tap('.room-power')
    button.tap()
    assert not any(u == url for u, _ in calls)
    page.tap('.room-power')
    with page.expect_response(url) as response:
        button.tap()
    assert response.value.ok
    assert not errors and not page.evaluate('storageCalls'), errors
    assert all(m == 'GET' and u.startswith((base, 'blob:' + base, 'data:')) for u, m in calls)
    print('PASS', n, '->', len(expected), 'voice', index)


if __name__ == '__main__':
    dist = Path(sys.argv[1]).resolve()
    app = (dist / 'app.js').read_text(encoding='utf8')
    if 'const SOUND_TEST = true;' not in app or 'localStorage' in app or 'tong-api.' in app:
        raise SystemExit('Expected isolated --sound output')
    ThreadingHTTPServer.request_queue_size = 128
    with ThreadingHTTPServer(('127.0.0.1', 0), Static) as server, sync_playwright() as p:
        base = f'http://127.0.0.1:{server.server_port}/'
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader'])
        for count in (0, 12, 100):
            page = browser.new_page(viewport={'width': 1024, 'height': 768}, has_touch=True)
            page.set_default_timeout(12000)
            check(page, count)
            page.close()
        browser.close()
        server.shutdown()
