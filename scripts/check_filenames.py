#!/usr/bin/env python3
"""
CI gate: content and asset filenames must follow the file conventions
(https://developers.cloudflare.com/style-guide/documentation-content-strategy/file-conventions/#naming):

  - lowercase only
  - dashes between words (no spaces, no underscores)
  - no other special characters (only letters, digits and '-')
  - no consecutive dashes ('--')
  - at most one '.' per name (the one before a file's extension)

Filenames and directory names are both checked; each offending directory is
reported once, not once per file inside it. Scope is documentation content
(.mdx/.md) and assets (images, video, PDFs); code, config and tooling are out
of scope. Each violation comes with a suggested name.

There are deliberately no baseline exceptions: every violation fails the build.
"""

import os
import re
import subprocess
import sys

from ci_baseline import report

CHECKED_EXTENSIONS = {
    ".mdx", ".md",
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico", ".avif",
    ".mp4", ".webm", ".mov", ".pdf",
}

# Top-level directories that hold tooling or generated specs, not content.
EXCLUDED_TOP_DIRS = {"scripts", "node_modules", "openapi"}

# Well-known repo files whose names are dictated by GitHub/tooling.
EXCLUDED_FILENAMES = {"README.md", "SECURITY.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md",
                      "LICENSE.md", "CHANGELOG.md", "CLAUDE.md", "AGENTS.md"}


def tracked_files(root: str) -> list[str]:
    """Tracked files, as '/'-separated paths (ignores node_modules, build output)."""
    out = subprocess.run(
        ["git", "-C", root, "ls-files", "-z"], check=True, capture_output=True
    ).stdout.decode("utf-8")
    return [p for p in out.split("\0") if p]


def in_scope(parts: list[str]) -> bool:
    return (
        not any(p.startswith(".") for p in parts)
        and parts[0] not in EXCLUDED_TOP_DIRS
        and parts[-1] not in EXCLUDED_FILENAMES
        and os.path.splitext(parts[-1])[1].lower() in CHECKED_EXTENSIONS
    )


# lowercase words joined by single dashes, plus at most one ".ext".
VALID_NAME = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)?")


def suggest(name: str) -> str:
    """Best-effort lowercase-with-dashes rename (a hint, not authoritative)."""
    stem, ext = os.path.splitext(name)
    stem = re.sub(r"(?<=[a-z])(?=[A-Z])", "-", stem)  # camelCase -> camel-Case
    stem = re.sub(r"[\s_.]+(?:&[\s_.]+)?", "-", stem).lower()
    stem = re.sub(r"[^a-z0-9\-]", "", stem)  # drop remaining special characters
    return re.sub(r"-{2,}", "-", stem).strip("-") + ext.lower()


def main() -> int:
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    checked = 0
    errors: list[str] = []
    seen: set[str] = set()  # report each directory once, not once per file in it
    for rel in tracked_files(root):
        parts = rel.split("/")
        if not in_scope(parts):
            continue
        checked += 1
        for i, name in enumerate(parts):
            path = "/".join(parts[: i + 1])
            if path in seen:
                continue
            seen.add(path)
            if not VALID_NAME.fullmatch(name):
                kind = "filename" if i == len(parts) - 1 else "directory name"
                errors.append(
                    f"{path}: {kind} must use only lowercase letters, digits and '-' "
                    f"(dashes between words, no '--', no extra '.'), "
                    f"e.g. '{suggest(name)}'"
                )
    return report("filenames", "Filename check", errors, f"{checked} files checked")


if __name__ == "__main__":
    sys.exit(main())
