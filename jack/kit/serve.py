"""Local web server for a composition: python3 serve.py PORT (current folder = composition/).

Like `python3 -m http.server`, but /film/... comes from the folder named in composition/film.path. The frames of the 3D
clips stay on the local disk: the project folder is a slow network mount without symlinks."""
import http.server
import sys
from functools import partial
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        rel = unquote(urlsplit(path).path)
        ref = Path(self.directory) / "film.path"
        if rel.startswith("/film/") and ref.exists():
            base = Path(ref.read_text().strip()).resolve()
            target = (base / rel[len("/film/"):]).resolve()
            return str(target if target.is_relative_to(base) else base / "not-found")
        return super().translate_path(path)

    def log_message(self, *args: object) -> None:
        pass


if __name__ == "__main__":
    http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), partial(Handler, directory=str(Path.cwd()))).serve_forever()
