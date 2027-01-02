# Lokalny serwer strony N75 do generowania PDF: /nowa/, /stara/ i /en/ podają te same pliki co na Vercelu.
#   python3 tools/serwer.py [port]   (domyślnie 8768)
import http.server, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8768
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def translate_path(s, p):
        q = p.split('?')[0].split('#')[0]
        for pre in ('/nowa/', '/stara/', '/en/'):
            if q.startswith(pre):
                rest = q[len(pre):]
                q = '/' + (rest if rest and rest != 'index.html' else 'start.html')
        return super().translate_path(q)
    def log_message(s, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
