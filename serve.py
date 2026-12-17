"""Optional localhost fallback for browsers that disallow camera use on file URLs."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
page=Path(__file__).with_name('手势魔法师.html').read_bytes()
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path!='/':
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(page)))
        self.end_headers()
        self.wfile.write(page)
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',8765), Handler) as server:
        url='http://127.0.0.1:8765/'
        print(url,'  Ctrl+C to stop')
        webbrowser.open(url)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
