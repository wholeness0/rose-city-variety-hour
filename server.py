import html
import http.server
import json
import os
import re
import subprocess
from datetime import datetime

PORT = 8000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_PATH = os.path.join(BASE_DIR, "index.html")


def apply_copy_updates(updates):
    if not isinstance(updates, dict):
        return
    with open(INDEX_PATH, "r", encoding="utf-8") as f:
        content = f.read()

    for key, text in updates.items():
        if not isinstance(key, str) or not isinstance(text, str):
            continue
        escaped_text = html.escape(text, quote=False)
        pattern = re.compile(
            r'(<div\s+class="editable-copy"[^>]*\bdata-key="'
            + re.escape(key)
            + r'"[^>]*>)(.*?)(</div>)',
            re.DOTALL,
        )
        content = pattern.sub(
            lambda m: m.group(1) + escaped_text + m.group(3),
            content,
        )

    with open(INDEX_PATH, "w", encoding="utf-8") as f:
        f.write(content)


class SiteHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        # Prevent browser caching so edits always appear immediately on reload
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        super().end_headers()

    def _send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path not in ("/save", "/push-github"):
            self.send_error(404, "Not Found")
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw_body = self.rfile.read(length).decode("utf-8")
            updates = json.loads(raw_body) if raw_body else {}
            apply_copy_updates(updates)

            if self.path == "/save":
                self._send_json(200, {"ok": True})
                return

            # /push-github: stage, commit (if changes exist), and push to origin main
            subprocess.run(["git", "add", "-A"], cwd=BASE_DIR, check=True, capture_output=True, text=True)
            status_proc = subprocess.run(
                ["git", "status", "--porcelain"], cwd=BASE_DIR, check=True, capture_output=True, text=True
            )

            if status_proc.stdout.strip():
                stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
                subprocess.run(
                    ["git", "commit", "-m", f"Update website copy ({stamp})"],
                    cwd=BASE_DIR,
                    check=True,
                    capture_output=True,
                    text=True,
                )

            push_proc = subprocess.run(
                ["git", "push", "origin", "main"], cwd=BASE_DIR, capture_output=True, text=True
            )
            if push_proc.returncode != 0:
                err_msg = (push_proc.stderr or push_proc.stdout or "Push failed").strip().splitlines()[-1]
                self._send_json(500, {"ok": False, "error": err_msg})
                return

            self._send_json(200, {"ok": True, "message": "Saved to GitHub"})
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": str(exc)})


class ThreadedHTTPServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    with ThreadedHTTPServer(("127.0.0.1", PORT), SiteHandler) as httpd:
        print(f"Serving Rose City Variety Hour at http://127.0.0.1:{PORT} (and http://localhost:{PORT})")
        httpd.serve_forever()
