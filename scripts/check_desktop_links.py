#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Loop guard check for the mobile site (run locally or in CI).

Fails (exit 1) when:
  1. any link or URL to foodsci.thu.edu.tw in an .html/.json/.js file lacks desktop=true
  2. any page tries to navigate by itself (location.href=, location.replace(),
     location.assign(), meta refresh) -- the mobile site must never auto-redirect
  3. a top-level page with official links misses the DESKTOP-LINK-GUARD block

Usage: python scripts/check_desktop_links.py [repo_root]
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
SKIP_DIRS = {".git", "node_modules", "dist", ".vite", "coverage"}
URL_RE = re.compile(r"https?://(?:[a-z0-9-]+\.)*foodsci\.thu\.edu\.tw[^\s\"'<>)\\]*", re.I)
NAV_RE = re.compile(
    r"(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*=(?!=)|location\.(?:replace|assign)\s*\(|"
    r"http-equiv\s*=\s*[\"']?refresh", re.I)


def files():
    for p in ROOT.rglob("*"):
        if p.is_file() and p.suffix.lower() in {".html", ".htm", ".json", ".js", ".mjs", ".ts"}:
            if not SKIP_DIRS.intersection(p.relative_to(ROOT).parts):
                yield p


def main():
    problems = []
    for p in files():
        rel = p.relative_to(ROOT).as_posix()
        if rel.startswith("scripts/"):
            continue  # the scraper fetches the official site on purpose
        try:
            text = p.read_text(encoding="utf-8", errors="replace")
        except Exception as e:
            problems.append(f"{rel}: cannot read ({e})")
            continue
        has_official = False
        for i, line in enumerate(text.splitlines(), 1):
            for m in URL_RE.finditer(line):
                url = m.group(0).replace("&amp;", "&")
                has_official = True
                # bare host text in prose is fine only if it is not an http link; here every match is http(s)
                if "desktop=true" not in url and not line.strip().startswith(("//", "*", "#")):
                    # allow the guard / scraper constants that build the URL with desktop added at runtime
                    if "searchParams.set('desktop','true')" in text and ("new URL(" in line or "HOST" in line):
                        continue
                    problems.append(f"{rel}:{i}: official link without desktop=true -> {url}")
            if p.suffix.lower() in {".html", ".htm"} and NAV_RE.search(line):
                problems.append(f"{rel}:{i}: self-navigation found (mobile site must not auto-redirect): {line.strip()[:120]}")
        is_top_page = p.suffix.lower() in {".html", ".htm"} and "/" not in rel
        if is_top_page and has_official and "DESKTOP-LINK-GUARD" not in text:
            problems.append(f"{rel}: missing DESKTOP-LINK-GUARD block")
    if problems:
        print("LOOP GUARD CHECK FAILED")
        for x in problems:
            print("  - " + x)
        sys.exit(1)
    print("LOOP GUARD CHECK PASSED: all official links carry desktop=true, no self-redirect found")


if __name__ == "__main__":
    main()
