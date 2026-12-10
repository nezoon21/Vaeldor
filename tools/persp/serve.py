# Wspólny pomocnik: Playwright z serwowaniem plików gry przez page.route (bez serwera HTTP)
import mimetypes, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HOST = 'http://vaeldor.test'
def attach(page):
    def handler(route):
        path = route.request.url[len(HOST):].split('?')[0] or '/'
        if path == '/': path = '/index.html'
        fp = os.path.join(ROOT, path.lstrip('/'))
        if os.path.isfile(fp):
            route.fulfill(path=fp, content_type=mimetypes.guess_type(fp)[0] or 'application/octet-stream')
        else:
            route.fulfill(status=404, body='')
    page.route(HOST + '/**', handler)
