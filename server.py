import html
import http.server
import json
import os
import re
import subprocess
from datetime import datetime

PORT = 8000
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
ALLOWED_ORIGINS = {f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"}
MAX_BODY_BYTES = 1_048_576  # 1 MB safety cap


def resolve_page_path(page_rel):
    rel = (page_rel or "index.html").strip().lstrip("/\\")
    if not rel:
        rel = "index.html"
    full_path = os.path.abspath(os.path.join(BASE_DIR, rel))
    # Ensure target file stays inside project directory and is an HTML file
    if os.path.commonpath([BASE_DIR, full_path]) != BASE_DIR:
        raise ValueError("Invalid page path")
    if not full_path.lower().endswith(".html") or not os.path.isfile(full_path):
        raise ValueError(f"Page not found: {rel}")
    return full_path


def apply_copy_updates(page_rel, updates):
    if not isinstance(updates, dict) or not updates:
        return
    target_path = resolve_page_path(page_rel)

    with open(target_path, "r", encoding="utf-8") as f:
        content = f.read()

    for key, text in updates.items():
        if not isinstance(key, str) or not isinstance(text, str):
            continue
        escaped_text = html.escape(text, quote=False)
        pattern = re.compile(
            r'(<(div|span)\s+class="editable-copy[^"]*"[^>]*\bdata-key="'
            + re.escape(key)
            + r'"[^>]*>)(.*?)(</\2>)',
            re.DOTALL,
        )
        content = pattern.sub(
            lambda m: m.group(1) + escaped_text + m.group(4),
            content,
        )

    with open(target_path, "w", encoding="utf-8") as f:
        f.write(content)


class SiteHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        # Prevent browser caching so edits always appear immediately on reload
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        super().end_headers()

    def _rewrite_clean_path(self):
        path_only, sep, query = self.path.partition("?")
        clean = path_only.rstrip("/")
        if clean and not clean.lower().endswith(".html"):
            rel = clean.lstrip("/")
            candidate = os.path.abspath(os.path.join(BASE_DIR, rel + ".html"))
            if os.path.commonpath([BASE_DIR, candidate]) == BASE_DIR and os.path.isfile(candidate):
                self.path = "/" + rel + ".html" + (sep + query if sep else "")

    def do_GET(self):
        self._rewrite_clean_path()
        super().do_GET()

    def do_HEAD(self):
        self._rewrite_clean_path()
        super().do_HEAD()

    def _send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _is_authorized_local_post(self):
        origin = (self.headers.get("Origin") or "").strip()
        if origin not in ALLOWED_ORIGINS:
            return False, "Forbidden origin"
        ctype = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if ctype != "application/json":
            return False, "Content-Type must be application/json"
        return True, ""

    def do_POST(self):
        if self.path not in ("/save", "/push-github"):
            self.send_error(404, "Not Found")
            return

        ok, reason = self._is_authorized_local_post()
        if not ok:
            self._send_json(403, {"ok": False, "error": reason})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 0 or length > MAX_BODY_BYTES:
                self._send_json(413, {"ok": False, "error": "Payload too large"})
                return

            raw_body = self.rfile.read(length).decode("utf-8")
            payload = json.loads(raw_body) if raw_body else {}

            if isinstance(payload, dict) and "updates" in payload:
                page_rel = payload.get("page", "index.html")
                updates = payload.get("updates", {})
            else:
                page_rel = "index.html"
                updates = payload

            apply_copy_updates(page_rel, updates)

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
                    ["git", "commit", "-m", f"Update website ({stamp})"],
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
