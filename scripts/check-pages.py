from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote


ROOT = Path(__file__).resolve().parents[1]
PORTAL = ROOT / "site" / "index.html"
REPOSITORY_BLOB_PREFIX = (
    "https://github.com/kamn-sap/web-app-qe-poc/blob/main/"
)


class PortalParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.script_sources = []
        self.has_mermaid_code = False
        self.in_pre = False

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "a" and "href" in attributes:
            self.links.append(attributes["href"])
        if tag == "script" and "src" in attributes:
            self.script_sources.append(attributes["src"])
        if tag == "pre":
            self.in_pre = True
        if tag == "code" and self.in_pre:
            classes = attributes.get("class", "").split()
            if "language-mermaid" in classes:
                self.has_mermaid_code = True

    def handle_endtag(self, tag):
        if tag == "pre":
            self.in_pre = False


def main():
    html = PORTAL.read_text(encoding="utf-8")
    parser = PortalParser()
    parser.feed(html)

    missing = []
    for link in parser.links:
        if link.startswith("#"):
            continue
        if not link.startswith(REPOSITORY_BLOB_PREFIX):
            missing.append(f"Repository link must use GitHub blob/main: {link}")
            continue
        target = unquote(link[len(REPOSITORY_BLOB_PREFIX) :].split("#", 1)[0])
        target_path = (ROOT / target).resolve()
        if not target_path.is_relative_to(ROOT) or not target_path.is_file():
            missing.append(f"Repository link target does not exist: {link}")

    if missing:
        raise SystemExit("\n".join(missing))

    required_markers = (
        "v1.0.0",
        "Phase 4",
        "Phase 5",
        "operations-evaluation-v1.md",
        "mermaid.initialize",
        "mermaid.run",
    )
    absent_markers = [marker for marker in required_markers if marker not in html]
    if absent_markers:
        raise SystemExit(f"Missing portal content or Mermaid hook: {absent_markers}")
    if not parser.has_mermaid_code:
        raise SystemExit("No Mermaid code block found in the portal.")
    if not any(
        "mermaid@" in source and source.endswith("/dist/mermaid.min.js")
        for source in parser.script_sources
    ):
        raise SystemExit("Mermaid.js CDN script was not found.")

    print(
        f"OK: {len(parser.links)} portal links checked; "
        "GitHub blob/main targets exist and Mermaid rendering is configured."
    )


if __name__ == "__main__":
    main()
