#!/usr/bin/env python3
"""Builds trial-server.sh (one file to paste into the VPS "User data") from the head, setup_page.py and the tail."""
from pathlib import Path
here = Path(__file__).resolve().parent
page = (here / "setup_page.py").read_text(encoding="utf-8")
assert "DD_SETUP_PAGE_END" not in page
out = (here / "trial-server.head.sh").read_text(encoding="utf-8") + page + (here / "trial-server.tail.sh").read_text(encoding="utf-8")
assert len(out.encode()) < 60000, "User data must stay under 64 KB"
(here / "trial-server.sh").write_text(out, encoding="utf-8", newline="\n")
print("trial-server.sh", len(out.encode()), "bytes")
