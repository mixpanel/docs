#!/usr/bin/env python3
"""
Audit: find image files that no tracked file references.

An image counts as referenced when its file name appears anywhere in a
git-tracked, non-image file (Markdown, JSX, docs.json, CSS, snippets, openapi
files). Matching is by file name, not full path, and also against the
URL-decoded text so `my%20image.png` matches `my image.png`. That errs toward
reporting fewer images as unused.

Prints the unreferenced images and always exits 0 (report only). Writes the
list to unused-images.txt in the current directory. Inside GitHub Actions it
also writes a summary to $GITHUB_STEP_SUMMARY and the outputs `count` and
`status` (clean|found) to $GITHUB_OUTPUT.
"""

import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

REPO_ROOT = Path(__file__).resolve().parent.parent
IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif", ".ico")


def main() -> int:
    out = subprocess.run(
        ["git", "ls-files", "-z"], cwd=REPO_ROOT, check=True, capture_output=True, text=True
    ).stdout
    files = [p for p in out.split("\0") if p]
    images = [f for f in files if f.lower().endswith(IMAGE_EXTS)]
    texts = [f for f in files if not f.lower().endswith(IMAGE_EXTS)]

    raw = "\n".join(
        (REPO_ROOT / rel).read_text(encoding="utf-8", errors="ignore")
        for rel in texts
        if (REPO_ROOT / rel).is_file()
    )
    corpus = raw + "\n" + unquote(raw)

    unused = sorted(p for p in images if Path(p).name not in corpus)

    print(f"Checked {len(images)} image files against {len(texts)} tracked files.")
    print(f"Unreferenced images: {len(unused)}")
    for p in unused:
        print(f"  {p}")
    Path("unused-images.txt").write_text("".join(f"{p}\n" for p in unused), encoding="utf-8")

    if out_path := os.environ.get("GITHUB_OUTPUT"):
        with open(out_path, "a", encoding="utf-8") as fh:
            fh.write(f"count={len(unused)}\nstatus={'found' if unused else 'clean'}\n")

    if summary_path := os.environ.get("GITHUB_STEP_SUMMARY"):
        lines = [
            "## Unused image audit",
            "",
            f"Checked {len(images)} image files. Unreferenced: **{len(unused)}**.",
            "",
        ]
        if unused:
            lines += ["<details><summary>Unreferenced images</summary>", ""]
            lines += [f"- `{p}`" for p in unused]
            lines += ["", "</details>"]
        with open(summary_path, "a", encoding="utf-8") as fh:
            fh.write("\n".join(lines) + "\n")

    return 0


if __name__ == "__main__":
    sys.exit(main())
