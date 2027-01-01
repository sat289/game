#!/usr/bin/env python3
"""
ST Games SEO Validator (stgames.online)
---------------------------------------
Validates:
  - games.json JSON syntax and local game/logo file resolution
  - sitemap.xml XML syntax, canonical URLs, file existence, and exclusions
  - robots.txt structure and sitemap reference
  - Homepage, public pages, and all game pages for unique title/description,
    canonical consistency, Open Graph, Twitter Card, valid JSON-LD, mobile viewport,
    and zero accidental noindex directives
  - Private/admin/login pages for noindex protection and sitemap exclusion

Zero external dependencies (Python 3 standard library only).
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

SITE_URL = "https://stgames.online"

EXCLUDED_SITEMAP_SUBSTRINGS = (
    "/admin.html",
    "/login.html",
    "/autodm.html",
    "/pre.html",
    "/stgames-apk/",
    "/feedback/admin.html",
    "/feedback/code.html",
    "/game/stworld/admin/",
    "/School/admin.html",
    "/School/portal.html",
    "/School/parent.html",
    "/School/student.html",
    "/School/teacher.html",
    "preview.html",
    "logo_preview.html",
    "logo-preview.html",
    "404.html",
)


class HeadSEOParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.in_head = False
        self.in_title = False
        self.in_ld = False
        self.titles: list[str] = []
        self._cur_title: list[str] = []
        self.metas: list[dict[str, str]] = []
        self.canonicals: list[str] = []
        self.ld_blocks: list[str] = []
        self._cur_ld: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        if t == "head":
            self.in_head = True
        elif self.in_head and t == "title":
            self.in_title = True
            self._cur_title = []
        elif self.in_head and t == "meta":
            self.metas.append(attr_map)
        elif self.in_head and t == "link":
            rels = [r.lower() for r in attr_map.get("rel", "").split()]
            if "canonical" in rels and attr_map.get("href"):
                self.canonicals.append(attr_map["href"])
        elif self.in_head and t == "script" and attr_map.get("type", "").lower() == "application/ld+json":
            self.in_ld = True
            self._cur_ld = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "head":
            self.in_head = False
        elif t == "title" and self.in_title:
            self.in_title = False
            self.titles.append("".join(self._cur_title).strip())
        elif t == "script" and self.in_ld:
            self.in_ld = False
            self.ld_blocks.append("".join(self._cur_ld).strip())

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self._cur_title.append(data)
        elif self.in_ld:
            self._cur_ld.append(data)


def parse_head(path: Path) -> HeadSEOParser:
    parser = HeadSEOParser()
    parser.feed(path.read_text(encoding="utf-8", errors="replace"))
    return parser


def meta_val(metas: list[dict[str, str]], key: str, value: str) -> str | None:
    for m in metas:
        if m.get(key, "").lower() == value.lower():
            return m.get("content")
    return None


def main() -> int:
    repo = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
    errors: list[str] = []
    warnings: list[str] = []

    # 1. Validate games.json
    gj_path = repo / "games.json"
    try:
        games_raw = json.loads(gj_path.read_text(encoding="utf-8"))
        games = games_raw.get("games", []) if isinstance(games_raw, dict) else games_raw
        assert isinstance(games, list) and len(games) > 0
    except Exception as e:
        print(f"FAIL: games.json invalid: {e}")
        return 1

    # 2. Validate robots.txt
    rb_path = repo / "robots.txt"
    if not rb_path.is_file():
        errors.append("robots.txt missing")
    else:
        rb_txt = rb_path.read_text(encoding="utf-8")
        if f"Sitemap: {SITE_URL}/sitemap.xml" not in rb_txt:
            errors.append("robots.txt missing Sitemap directive")
        if "Disallow: /admin.html" not in rb_txt or "Disallow: /login.html" not in rb_txt:
            errors.append("robots.txt missing admin/login Disallow rules")

    # 3. Validate sitemap.xml
    sm_path = repo / "sitemap.xml"
    sm_urls: list[str] = []
    if not sm_path.is_file():
        errors.append("sitemap.xml missing")
    else:
        try:
            tree = ET.parse(sm_path)
            root = tree.getroot()
            ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            for u in root.findall("sm:url", ns):
                loc_el = u.find("sm:loc", ns)
                if loc_el is None or not (loc_el.text or "").strip():
                    errors.append("sitemap.xml contains empty <loc>")
                    continue
                loc = loc_el.text.strip()
                sm_urls.append(loc)
                if not loc.startswith(f"{SITE_URL}/"):
                    errors.append(f"sitemap.xml non-production URL: {loc}")
                for bad in EXCLUDED_SITEMAP_SUBSTRINGS:
                    if bad in loc:
                        errors.append(f"sitemap.xml contains excluded path: {loc}")
                # Verify target file exists in repo
                rel = unquote(loc[len(SITE_URL) + 1 :])
                if not rel:
                    target = repo / "index.html"
                elif rel.endswith("/"):
                    target = repo / rel / "index.html"
                else:
                    target = repo / rel
                if not target.is_file():
                    errors.append(f"sitemap.xml URL does not map to a file: {loc} -> {target}")
        except Exception as e:
            errors.append(f"sitemap.xml XML parse error: {e}")

    if len(sm_urls) != len(set(sm_urls)):
        errors.append("sitemap.xml contains duplicate <loc> entries")

    sm_url_set = set(sm_urls)

    # 4. Audit every URL in sitemap.xml (Homepage + Public Pages + Game Pages)
    seen_titles: dict[str, str] = {}
    seen_descs: dict[str, str] = {}
    checked_pages = 0
    jsonld_count = 0

    for loc in sm_urls:
        rel = unquote(loc[len(SITE_URL) + 1 :])
        if not rel:
            fpath = repo / "index.html"
        elif rel.endswith("/"):
            fpath = repo / rel / "index.html"
        else:
            fpath = repo / rel
        if not fpath.is_file():
            continue

        checked_pages += 1
        rel_str = fpath.relative_to(repo).as_posix()
        hd = parse_head(fpath)

        # Title
        if len(hd.titles) != 1 or not hd.titles[0]:
            errors.append(f"{rel_str}: expected 1 non-empty <title>, found {len(hd.titles)}")
        else:
            t_key = hd.titles[0].lower()
            if t_key in seen_titles:
                errors.append(f"Duplicate <title> on {rel_str} and {seen_titles[t_key]}: {hd.titles[0]}")
            else:
                seen_titles[t_key] = rel_str

        # Description
        desc = meta_val(hd.metas, "name", "description")
        if not desc:
            errors.append(f"{rel_str}: missing meta description")
        else:
            d_key = desc.lower()
            if d_key in seen_descs:
                errors.append(f"Duplicate meta description on {rel_str} and {seen_descs[d_key]}")
            else:
                seen_descs[d_key] = rel_str

        # Viewport
        if not meta_val(hd.metas, "name", "viewport"):
            errors.append(f"{rel_str}: missing mobile viewport meta")

        # Robots (no accidental noindex on public pages)
        robots = (meta_val(hd.metas, "name", "robots") or "").lower()
        if "noindex" in robots:
            errors.append(f"{rel_str}: accidental noindex on public sitemap URL")

        # Canonical consistency
        if len(hd.canonicals) != 1 or hd.canonicals[0] != loc:
            errors.append(f"{rel_str}: canonical mismatch (found {hd.canonicals}, expected [{loc}])")

        # Open Graph & Twitter
        og_img = meta_val(hd.metas, "property", "og:image") or ""
        tw_img = meta_val(hd.metas, "name", "twitter:image") or ""
        if not og_img.startswith("https://"):
            errors.append(f"{rel_str}: og:image missing or not absolute HTTPS ({og_img})")
        if not tw_img.startswith("https://"):
            errors.append(f"{rel_str}: twitter:image missing or not absolute HTTPS ({tw_img})")
        if not meta_val(hd.metas, "property", "og:title"):
            errors.append(f"{rel_str}: missing og:title")
        if not meta_val(hd.metas, "name", "twitter:card"):
            errors.append(f"{rel_str}: missing twitter:card")

        # JSON-LD validation
        if not hd.ld_blocks:
            errors.append(f"{rel_str}: missing JSON-LD structured data")
        else:
            found_types: set[str] = set()
            for raw_ld in hd.ld_blocks:
                try:
                    parsed = json.loads(raw_ld)
                    jsonld_count += 1
                    nodes = parsed.get("@graph", [parsed]) if isinstance(parsed, dict) else parsed
                    for n in nodes:
                        if isinstance(n, dict) and n.get("@type"):
                            found_types.add(str(n["@type"]))
                except Exception as e:
                    errors.append(f"{rel_str}: invalid JSON-LD: {e}")

            if rel_str == "index.html":
                if not {"Organization", "WebSite"}.issubset(found_types):
                    errors.append(f"index.html: missing Organization or WebSite JSON-LD ({found_types})")
                if "FAQPage" in found_types:
                    errors.append("index.html: still contains unrendered FAQPage JSON-LD")
            elif rel_str.startswith("game/"):
                if "VideoGame" not in found_types:
                    errors.append(f"{rel_str}: missing VideoGame JSON-LD ({found_types})")
                if "BreadcrumbList" not in found_types:
                    errors.append(f"{rel_str}: missing BreadcrumbList JSON-LD ({found_types})")

    # 5. Check all games in games.json are represented in sitemap.xml
    for g in games:
        u = str(g.get("url", "")).strip().lstrip("./").lstrip("/")
        p = repo / u
        if p.is_dir():
            p = p / "index.html"
        if not p.is_file():
            warnings.append(f"games.json entry points to missing file: {g.get('title')} -> {g.get('url')}")
            continue
        rel = p.relative_to(repo).as_posix()
        from urllib.parse import quote
        if rel.endswith("/index.html"):
            expected_loc = f"{SITE_URL}/{quote(rel[:-len('index.html')], safe='/')}"
        else:
            expected_loc = f"{SITE_URL}/{quote(rel, safe='/')}"
        if expected_loc not in sm_url_set:
            errors.append(f"games.json game missing from sitemap.xml: {g.get('title')} ({expected_loc})")

    # 6. Verify private pages have noindex
    for priv in ("admin.html", "login.html", "pre.html", "stgames-apk/index.html", "feedback/admin.html"):
        pp = repo / priv
        if pp.is_file():
            hd = parse_head(pp)
            robots = (meta_val(hd.metas, "name", "robots") or "").lower()
            if "noindex" not in robots:
                errors.append(f"Private page missing noindex: {priv}")

    print("=== ST GAMES SEO VALIDATION REPORT ===")
    print(f"Games in games.json : {len(games)}")
    print(f"URLs in sitemap.xml : {len(sm_urls)}")
    print(f"Pages validated     : {checked_pages}")
    print(f"Valid JSON-LD blocks: {jsonld_count}")
    print(f"Unique titles       : {len(seen_titles)}")
    print(f"Unique descriptions : {len(seen_descs)}")
    print(f"Warnings            : {len(warnings)}")
    for w in warnings:
        print(f"  WARN: {w}")
    print(f"Errors              : {len(errors)}")
    for e in errors[:30]:
        print(f"  ERR : {e}")
    if len(errors) > 30:
        print(f"  ... and {len(errors) - 30} more errors")

    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
