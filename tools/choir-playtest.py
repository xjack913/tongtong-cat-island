"""Smoke the isolated demo in a fresh browser context. Never navigate to the live island."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = 'https://tongtong-choir-lab-913.pages.dev/'
safari = '--webkit' in sys.argv
lang = 'en' if safari else 'zh'
count = 35 if safari else 100
with sync_playwright() as p:
    browser = p.webkit.launch() if safari else p.chromium.launch(
        channel='chrome', args=['--enable-gpu', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, has_touch=True)
    page.set_default_timeout(32000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append((r.method, r.url)))
    page.on('console', lambda msg: print(msg.type, msg.text[:200], flush=True) if msg.type in ['error', 'warning'] else None)
    page.add_init_script("""window.qaAudio = null;
        if (window.AudioContext) {
          const original = window.AudioContext;
          window.AudioContext = class extends original {
            constructor(...args) { super(...args); window.qaAudio = this; }
          };
        }""")
    page.goto(url+'?cats='+str(count))
    page.wait_for_selector('#birthday')
    assert page.input_value('#choir-count') == str(count)
    assert not any('/choir/' in r for _, r in requests)
    print('base', page.evaluate('performance.getEntriesByType("resource").reduce((a,e)=>a+e.encodedBodySize,0)'), flush=True)
    page.tap('#birthday')
    page.tap('#'+lang)
    page.wait_for_selector('#lyrics')
    page.wait_for_timeout(4300)
    assert ('Happy' if safari else '生日') in page.inner_text('#lyrics')
    page.tap('#choir-sound')
    assert page.get_attribute('#choir-sound', 'aria-pressed') == 'false'
    page.tap('#choir-sound')
    page.set_viewport_size({'width': 768, 'height': 1024})
    page.wait_for_timeout(500)
    page.screenshot(path='portrait-'+lang+'.jpg')
    if page.evaluate('!!window.qaAudio'):
        page.evaluate('qaAudio.suspend()')
        page.wait_for_selector('#choir-again')
        page.tap('#choir-again')
        page.wait_for_selector('#choir-again', state='hidden')
    page.set_viewport_size({'width': 1180, 'height': 820})
    page.wait_for_selector('#cake')
    page.tap('#cake')
    if not safari:
        page.wait_for_timeout(260)
        page.evaluate("""Object.defineProperty(document,'hidden',{value:true,configurable:true});
          document.dispatchEvent(new Event('visibilitychange')); delete document.hidden;""")
        page.tap('#choir-again')
    page.wait_for_selector('#portrait')
    page.wait_for_function("document.querySelector('#portrait').naturalWidth===2560")
    if not safari:
        with page.expect_download() as dl:
            page.tap('#download')
        assert dl.value.path().read_bytes().startswith(b'\x89PNG')
    page.tap('#switch')
    page.tap('#en' if not safari else '#zh')
    page.wait_for_selector('#lyrics')
    page.tap('#choir-exit')
    page.wait_for_selector('#birthday')
    assert page.evaluate('!document.querySelector("#app").inert && localStorage.length===0')
    print('choir',page.evaluate("""performance.getEntriesByType('resource').filter(e=>e.name.includes('/choir/')).map(e=>[e.name.split('/').pop(),e.encodedBodySize,e.transferSize])"""))
    assert not errors, errors
    external = [(m,r) for m,r in requests if not r.startswith((url,'data:','blob:')) or m!='GET']
    assert not external, external
    print('PASS', count, lang, len(requests))
    browser.close()
