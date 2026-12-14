# 本地演示服务：静态文件 + 接收页面画面截图（POST /save?name=xx.png，正文为 dataURL）
import http.server, base64, os, sys, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(ROOT, 'exports'), exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        name = os.path.basename(q.get('name', ['shot.png'])[0]); sub = os.path.basename(q.get('dir', [''])[0])
        body = self.rfile.read(int(self.headers['Content-Length'])).decode()
        try:
            data = base64.b64decode(body.split(',', 1)[1])
            os.makedirs(os.path.join(ROOT, 'exports', sub), exist_ok=True)
            with open(os.path.join(ROOT, 'exports', sub, name), 'wb') as f: f.write(data)
            self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
        except Exception as e:
            self.send_response(500); self.end_headers(); self.wfile.write(str(e).encode())
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()
