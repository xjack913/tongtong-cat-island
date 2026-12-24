import sys
import threading

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf8")
dist = Path(sys.argv[1]).resolve()
assert "const SOUND_TEST = true;" in (dist / "app.js").read_text(encoding="utf8")


class Static(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(dist), **kwargs)

    def do_GET(self):
        if self.path != "/audio/carols.mp3":
            return super().do_GET()
        data = (dist / "audio/carols.mp3").read_bytes()
        bounds = self.headers.get("Range")
        if bounds:
            left, right = bounds[6:].split("-")
            start, end = int(left), int(right or len(data) - 1)
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{end}/{len(data)}")
            data = data[start : end + 1]
        else:
            self.send_response(200)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


ThreadingHTTPServer.request_queue_size = 100
with ThreadingHTTPServer(("127.0.0.1", 0), Static) as s, sync_playwright() as pw:
    threading.Thread(target=s.serve_forever, daemon=True).start()
    browser = (
        pw.webkit.launch()
        if "wk" in sys.argv
        else pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    )
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: print(e.text[:180], flush=True) if e.type == "error" else None)
    page.set_default_timeout(18000)
    page.add_init_script("""window.audios=[];
    const original=window.Audio;
    window.Audio=function(...args){const node=new original(...args);audios.push(node);return node};
    window.track=()=>audios.find(a=>a.src.endsWith('/carols.mp3'));
    """)

    def until(expr, *args, **kw):
        for _ in range(100):
            if page.evaluate(expr, *args, **kw):
                return
            page.wait_for_timeout(100)
        raise AssertionError(expr)

    try:
        page.goto(f"http://127.0.0.1:{s.server_port}/?cats=12")
        page.tap('[data-island="stage"]')
        page.wait_for_timeout(1200)
        assert not page.evaluate("!!track()")
        for w, h in [(320, 568), (390, 844), (844, 390), (1024, 768)]:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(550)
            box = page.locator("#carols").bounding_box()
            assert box and 0 <= box["x"] <= w - box["width"] and 0 <= box["y"] <= h - box["height"]
        page.tap("#carols")
        page.wait_for_selector("#choir.carol-show")
        assert "12 隻" in page.inner_text("#carol-count")
        assert not page.locator("#cake, #languages, #postcard").count()
        assert page.evaluate("document.getElementById('app').inert")
        until("track() && track().currentTime > .5")
        print("duration", page.evaluate("track().duration"), flush=True)
        page.wait_for_timeout(1500)
        for at, name in [(0, "鈴兒響叮噹"), (86, "裝飾大廳"), (201, "平安夜")]:
            if at:
                page.evaluate("n=>track().currentTime=n", at)
            until('s=>document.getElementById("carol-title").textContent.includes(s)', arg=name)
            print("song", name, flush=True)
        page.evaluate("track().currentTime=track().duration-1.2")
        until("track().currentTime>track().duration-1.5")
        until("track().currentTime>.08 && track().currentTime<4")
        print("loop ok", flush=True)
        page.wait_for_selector("#choir.unobstructed")
        page.touchscreen.tap(512, 400)
        page.wait_for_timeout(550)
        page.tap("#choir-sound")
        assert page.evaluate("track().muted && !track().paused")
        page.tap("#choir-sound")
        assert page.evaluate("!track().muted")
        page.tap("#choir-mini")
        assert not page.locator("#choir").count() and not page.evaluate("track().paused")
        page.tap("#carols")
        page.wait_for_selector("#choir.carol-show")
        assert page.evaluate('audios.filter(a=>a.src.endsWith("carols.mp3")).length===1')
        page.tap("#choir-mini")
        page.tap("#birthday")
        page.wait_for_selector("#zh")
        assert page.evaluate("track().paused")
        page.tap("#choir-exit")
        until("!track().paused")
        page.tap('[data-island="overview"]')
        assert page.evaluate('!track().paused && audios.filter(a=>a.src.endsWith("carols.mp3")).length===1')
        page.tap("#sound-toggle")
        assert page.evaluate("track().paused")
        page.tap("#sound-toggle")
        until("!track().paused")
        page.tap("#sound-room-open")
        page.tap("#room-carols-stop")
        assert page.evaluate("!track()")
        page.tap(".room-close")
        page.tap('[data-island="stage"]')
        page.tap("#carols")
        page.wait_for_selector("#choir.carol-show")
        page.tap("#choir-exit")
        assert not page.evaluate("track() || document.getElementById('app').inert")
        assert not page.locator("#choir").count()
        assert not errors, errors
        print("PASS", flush=True)
    finally:
        if errors:
            print(errors)
        browser.close()
        s.shutdown()
