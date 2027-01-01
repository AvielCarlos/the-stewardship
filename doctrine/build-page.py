#!/usr/bin/env python3
"""Render doctrine/doctrine-v1.md into site/doctrine.html (lightweight markdown).

Not run on deploy: the doctrine is an internal draft until Avi approves it for publication."""
from __future__ import annotations

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "doctrine" / "doctrine-v1.md"
DST = ROOT / "site" / "doctrine.html"


def inline(text: str) -> str:
    """Escape, then turn **bold** into <strong>."""
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", html.escape(text))


def md_to_html(md: str) -> str:
    out: list[str] = []
    in_list: str | None = None
    ol_re = re.compile(r"^\s*\d+\.\s*")
    for line in md.splitlines():
        if line.startswith("# "):
            if in_list:
                out.append(f"</{in_list}>")
                in_list = None
            out.append(f"<h1>{inline(line[2:])}</h1>")
        elif line.startswith("## "):
            if in_list:
                out.append(f"</{in_list}>")
                in_list = None
            out.append(f"<h2>{inline(line[3:])}</h2>")
        elif line.startswith("### "):
            if in_list:
                out.append(f"</{in_list}>")
                in_list = None
            out.append(f"<h3>{inline(line[4:])}</h3>")
        elif re.match(r"^\s*[-*] ", line):
            if in_list != "ul":
                if in_list:
                    out.append(f"</{in_list}>")
                out.append("<ul>")
                in_list = "ul"
            out.append(f"<li>{inline(line.strip()[2:])}</li>")
        elif ol_re.match(line):
            if in_list != "ol":
                if in_list:
                    out.append(f"</{in_list}>")
                out.append("<ol>")
                in_list = "ol"
            stripped = ol_re.sub("", line)
            out.append(f"<li>{inline(stripped)}</li>")
        elif line.strip() == "---":
            if in_list:
                out.append(f"</{in_list}>")
                in_list = None
            out.append("<hr/>")
        elif line.strip() == "":
            if in_list:
                out.append(f"</{in_list}>")
                in_list = None
            out.append("")
        else:
            if in_list:
                out.append(f"</{in_list}>")
                in_list = None
            out.append(f"<p>{inline(line)}</p>")
    if in_list:
        out.append(f"</{in_list}>")
    return "\n".join(out)


def main() -> None:
    body = md_to_html(SRC.read_text())
    page = (Path(__file__).with_name("doctrine-shell.html")).read_text().replace("%BODY%", body)
    DST.write_text(page)
    print(f"Wrote {DST}")


if __name__ == "__main__":
    main()
