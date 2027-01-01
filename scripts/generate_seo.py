#!/usr/bin/env python3
"""
ST Games Automated SEO Generator (stgames.online)
-------------------------------------------------
Reads games.json and repository HTML files to:
  1. Update Homepage (index.html) SEO metadata, Organization + WebSite JSON-LD,
     and a <noscript> crawlable game directory without changing design/JS/CSS/ads.
  2. Generate unique SEO metadata (title, description, keywords, canonical,
     Open Graph, Twitter Card, VideoGame + BreadcrumbList JSON-LD, mobile viewport)
     and <noscript> internal links for every public game in games.json.
  3. Upgrade SEO metadata on core public pages (about, contact, guide, leaderboard,
     achievements, feedback, templates, privacy, terms).
  4. Protect admin/login/private/preview pages with noindex, nofollow.
  5. Rebuild sitemap.xml (canonical HTTPS URLs only, excluding private/noindex pages).
  6. Generate robots.txt pointing to https://stgames.online/sitemap.xml.

Zero external dependencies (Python 3 standard library only) so it runs fast in
GitHub Actions and on any local environment.
"""

from __future__ import annotations

import datetime
import html as html_lib
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from urllib.parse import quote

SITE_URL = "https://stgames.online"
BRAND_NAME = "ST Games"
TAGLINE = "Skill | Strategy | Victory"
DEVELOPER_NAME = "Satish Kommana"
DEFAULT_LOGO_REL = "logo/logo.jpg"
DEFAULT_LOGO_URL = f"{SITE_URL}/{DEFAULT_LOGO_REL}"
LAUNCHER_ICON_URL = f"{SITE_URL}/stgames-apk/launchericon-512x512.png"

HEAD_START = "<!-- ST-SEO-START -->"
HEAD_END = "<!-- ST-SEO-END -->"
LINKS_START = "<!-- ST-SEO-LINKS-START -->"
LINKS_END = "<!-- ST-SEO-LINKS-END -->"

CATEGORY_LABELS = {
    "racing": "Racing",
    "sports": "Sports",
    "classic": "Arcade & Puzzle",
    "1v1": "Multiplayer 1v1",
    "single": "Single Player",
    "popular": "Popular",
    "puzzle": "Puzzle",
    "action": "Action",
    "arcade": "Arcade",
    "strategy": "Strategy",
    "car": "Car",
    "board": "Board",
    "adventure": "Adventure",
    "shooting": "Action",
}

CATEGORY_KEYWORDS = {
    "racing": ["free racing games", "online car games", "browser racing game", "3D driving game"],
    "sports": ["free sports games", "online sports browser game", "mobile sports game"],
    "classic": ["HTML5 puzzle games", "classic browser games", "free arcade games", "casual games online"],
    "1v1": ["1v1 multiplayer browser games", "online multiplayer games", "play with friends online"],
    "single": ["single player browser games", "free offline-friendly HTML5 games"],
    "popular": ["popular free online games", "trending browser games"],
}

# Core public pages (relative path -> metadata config)
PUBLIC_PAGES = [
    {
        "rel_path": "about.html",
        "title": "About ST Games & Satish Kommana — Free HTML5 Browser Gaming Portal",
        "description": "Learn about ST Games (stgames.online), founded by developer Satish Kommana. Discover our mission to build fast, free HTML5 browser and mobile games with Skill, Strategy, and Victory.",
        "keywords": "About ST Games, Satish Kommana, ST Games developer, stgames.online, HTML5 browser gaming portal, indie game developer India",
        "changefreq": "monthly",
        "priority": "0.8",
        "breadcrumb": "About ST Games",
    },
    {
        "rel_path": "contact.html",
        "title": "Contact ST Games — Support, Feedback & Developer Inquiries",
        "description": "Get in touch with Satish Kommana and the ST Games team for game support, bug reports, collaboration, or feedback on stgames.online.",
        "keywords": "Contact ST Games, Satish Kommana contact, stgames.online support, browser game feedback",
        "changefreq": "monthly",
        "priority": "0.7",
        "breadcrumb": "Contact",
    },
    {
        "rel_path": "guide.html",
        "title": "Game Guides & How to Play — ST Games Strategy Tips",
        "description": "Read official ST Games gameplay guides, controls, and winning tips for free online HTML5 racing, carrom, cricket, puzzle, and arcade browser games.",
        "keywords": "ST Games guide, how to play browser games, HTML5 game tips, carrom strategy, arcade game controls, stgames.online",
        "changefreq": "weekly",
        "priority": "0.8",
        "breadcrumb": "Game Guide",
    },
    {
        "rel_path": "leaderboard.html",
        "title": "Live Player Leaderboard & Top Rankings — ST Games",
        "description": "Check the live ST Games leaderboard, top player levels, and XP rankings across free online HTML5 browser and mobile games on stgames.online.",
        "keywords": "ST Games leaderboard, browser game rankings, top players, online gaming scores, stgames.online",
        "changefreq": "daily",
        "priority": "0.7",
        "breadcrumb": "Leaderboard",
    },
    {
        "rel_path": "achievements.html",
        "title": "Achievements, Badges & Daily Missions — ST Games",
        "description": "Track your ST Games achievements, unlock player badges, and complete daily missions while playing free online HTML5 browser games.",
        "keywords": "ST Games achievements, gaming badges, daily missions, free online browser games, stgames.online",
        "changefreq": "weekly",
        "priority": "0.7",
        "breadcrumb": "Achievements",
    },
    {
        "rel_path": "feedback/index.html",
        "title": "Player Feedback & Reviews — ST Games",
        "description": "Share your feedback, suggest new browser games, and read player comments for ST Games on stgames.online.",
        "keywords": "ST Games feedback, player reviews, suggest browser games, stgames.online reviews",
        "changefreq": "weekly",
        "priority": "0.7",
        "breadcrumb": "Player Feedback",
    },
    {
        "rel_path": "template/index.html",
        "title": "ST Templates — Live UI Designs & Interactive Web Templates | ST Games",
        "description": "Explore live interactive UI designs, 3D web showcases, and responsive HTML5 website templates crafted by Satish Kommana on ST Games.",
        "keywords": "ST Templates, live UI designs, HTML5 web templates, 3D website templates, Satish Kommana, stgames.online",
        "changefreq": "weekly",
        "priority": "0.8",
        "breadcrumb": "ST Templates",
    },
    {
        "rel_path": "template/gaming-website/index.html",
        "title": "Interactive 3D Gaming Portal Template — ST Templates | ST Games",
        "description": "Preview the interactive 3D WebGL gaming portal website template by ST Games featuring smooth browser animations and instant game browsing.",
        "keywords": "gaming website template, 3D WebGL portal template, HTML5 gaming UI, ST Templates, stgames.online",
        "changefreq": "monthly",
        "priority": "0.6",
        "breadcrumb": "Gaming Website Template",
    },
    {
        "rel_path": "privacy.html",
        "title": "Privacy Policy — ST Games",
        "description": "Read the ST Games Privacy Policy detailing browser storage, Firebase leaderboards, analytics, advertising, and player data protection on stgames.online.",
        "keywords": "ST Games privacy policy, stgames.online privacy, browser games data policy",
        "changefreq": "yearly",
        "priority": "0.4",
        "breadcrumb": "Privacy Policy",
    },
    {
        "rel_path": "terms.html",
        "title": "Terms of Service — ST Games",
        "description": "Review the Terms of Service for playing free online HTML5 browser games and using services on ST Games (stgames.online).",
        "keywords": "ST Games terms of service, stgames.online terms, browser games rules",
        "changefreq": "yearly",
        "priority": "0.4",
        "breadcrumb": "Terms of Service",
    },
]

# Private / internal / preview HTML files that must be noindex and excluded from sitemap
PRIVATE_HTML_PATHS = [
    "admin.html",
    "login.html",
    "autodm.html",
    "pre.html",
    "stgames-apk/index.html",
    "stgames-apk/login.html",
    "feedback/admin.html",
    "game/carff/admin.html",
    "game/newworld/admin.html",
    "game/stworld/admin/index.html",
    "School/admin.html",
    "School/portal.html",
    "School/parent.html",
    "School/student.html",
    "School/teacher.html",
]

ROBOTS_DISALLOW_PATHS = [
    "/admin.html",
    "/login.html",
    "/autodm.html",
    "/pre.html",
    "/stgames-apk/",
    "/feedback/admin.html",
    "/feedback/code.html",
    "/game/carff/admin.html",
    "/game/newworld/admin.html",
    "/game/stworld/admin/",
    "/School/admin.html",
    "/School/portal.html",
    "/School/parent.html",
    "/School/student.html",
    "/School/teacher.html",
]


def atomic_write(path: Path, content: str) -> bool:
    """Write text atomically (also breaks hardlinks safely). Returns True if changed."""
    if path.exists():
        old = path.read_text(encoding="utf-8", errors="replace")
        if old == content:
            return False
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=str(path.parent), prefix=".tmp_seo_")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(content)
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise
    return True


def strip_emojis(text: str) -> str:
    """Remove emojis and decorative symbols while preserving normal punctuation and letters."""
    if not text:
        return ""
    # Remove common emoji unicode ranges and variation selectors
    emoji_pattern = re.compile(
        "["
        "\U0001F300-\U0001F9FF"
        "\U0001FA00-\U0001FAFF"
        "\U00002600-\U000027BF"
        "\U0000FE00-\U0000FE0F"
        "\U0000200D"
        "]+",
        flags=re.UNICODE,
    )
    cleaned = emoji_pattern.sub("", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def truncate_meta(text: str, max_len: int = 158) -> str:
    """Trim meta description cleanly at word boundary without cutting words."""
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= max_len:
        return text
    cut = text[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,;:-")
    if not cut.endswith((".", "!", "?")):
        cut += "."
    return cut


def escape_attr(text: str) -> str:
    return html_lib.escape(text, quote=True)


def escape_text(text: str) -> str:
    return html_lib.escape(text, quote=False)


def rel_path_to_canonical(rel_path: str) -> str:
    """Convert repo-relative HTML path to canonical HTTPS production URL."""
    norm = rel_path.replace("\\", "/").lstrip("/")
    if norm == "index.html":
        return f"{SITE_URL}/"
    if norm.endswith("/index.html"):
        folder = norm[: -len("index.html")]
        encoded = quote(folder, safe="/")
        return f"{SITE_URL}/{encoded}"
    encoded = quote(norm, safe="/")
    return f"{SITE_URL}/{encoded}"


def resolve_game_file(repo: Path, url_value: str) -> Path | None:
    """Safely resolve a games.json url field to a local HTML file inside repo."""
    if not url_value or not isinstance(url_value, str):
        return None
    u = url_value.strip()
    if u.startswith(("http://", "https://", "//", "mailto:", "javascript:")):
        return None
    clean = u.split("#")[0].split("?")[0].lstrip("./").lstrip("/")
    if not clean:
        return None
    candidate = (repo / clean).resolve()
    try:
        candidate.relative_to(repo.resolve())
    except ValueError:
        return None
    if candidate.is_file() and candidate.suffix.lower() == ".html":
        return candidate
    if candidate.is_dir():
        idx = candidate / "index.html"
        if idx.is_file():
            return idx
    return None


def resolve_logo_url(repo: Path, logo_value: str | None) -> str:
    """Resolve game logo to an absolute verified HTTPS URL, falling back to ST Games logo."""
    if logo_value and isinstance(logo_value, str):
        lv = logo_value.strip()
        if lv.startswith("https://"):
            return lv
        clean = lv.lstrip("./").lstrip("/")
        if clean and (repo / clean).is_file():
            return f"{SITE_URL}/{quote(clean, safe='/')}"
    return DEFAULT_LOGO_URL


def normalize_device(device_val: str | None) -> str:
    d = (device_val or "both").strip().lower()
    if d in ("mobile", "only mobile", "android", "phone"):
        return "mobile"
    if d in ("pc", "desktop", "only computer", "computer"):
        return "pc"
    return "both"


def device_phrase(device_norm: str) -> str:
    if device_norm == "mobile":
        return "mobile browsers and Android phones"
    if device_norm == "pc":
        return "desktop and PC browsers"
    return "mobile and desktop browsers"


def device_platforms(device_norm: str) -> tuple[list[str], str]:
    if device_norm == "mobile":
        return (["Web Browser", "Android", "iOS", "Mobile"], "Android, iOS, Mobile Web Browser")
    if device_norm == "pc":
        return (["Web Browser", "Desktop PC"], "Windows, macOS, Linux, Desktop Web Browser")
    return (["Web Browser", "Android", "iOS", "Desktop"], "Web Browser, Android, iOS, Windows, macOS")


def extract_game_description(game: dict, clean_title: str, genre_labels: list[str], dev_norm: str) -> str:
    """Build an accurate, unique meta description strictly from games.json fields."""
    raw = ""
    if isinstance(game.get("description"), str) and game["description"].strip():
        raw = game["description"].strip()
    elif isinstance(game.get("details"), dict):
        det = game["details"]
        parts = []
        if isinstance(det.get("description"), str) and det["description"].strip():
            parts.append(det["description"].strip())
        elif isinstance(det.get("objective"), str) and det["objective"].strip():
            parts.append(det["objective"].strip())
        raw = " ".join(parts)

    raw = strip_emojis(raw)
    # Remove redundant "Welcome to <Title> on ST Games!" boilerplate so description starts strong
    raw = re.sub(r"^Welcome to\s+[^!.]+(?:on ST Games)?[!.]\s*", "", raw, flags=re.I).strip()

    genre_text = ", ".join(genre_labels[:2]).lower() if genre_labels else "HTML5 browser"
    dev_text = device_phrase(dev_norm)

    if raw:
        desc = f"Play {clean_title} free online on ST Games. {raw}"
        if len(desc) < 120:
            desc = f"{desc.rstrip('.')} Instant HTML5 {genre_text} game for {dev_text} with no download."
    else:
        desc = (
            f"Play {clean_title} free online on ST Games — an instant HTML5 {genre_text} game "
            f"for {dev_text}. No download required."
        )
    return truncate_meta(desc, 158)


def build_game_keywords(clean_title: str, categories: list[str], dev_norm: str) -> str:
    kws = [
        clean_title,
        f"{clean_title} online",
        f"play {clean_title} free",
        "ST Games",
        "stgames.online",
        "free online games",
        "HTML5 browser games",
        "games without downloading",
    ]
    if dev_norm in ("both", "mobile"):
        kws.extend(["mobile games online", "free games for Android"])
    else:
        kws.append("PC browser games")

    for c in categories:
        c_low = c.strip().lower()
        for extra in CATEGORY_KEYWORDS.get(c_low, []):
            kws.append(extra)

    # Deduplicate preserving order
    seen = set()
    out = []
    for k in kws:
        kl = k.lower()
        if kl not in seen:
            seen.add(kl)
            out.append(k)
    return ", ".join(out[:14])


def strip_managed_and_conflicting_head_tags(head_html: str, is_homepage: bool = False) -> str:
    """
    Remove any previous ST-SEO block and duplicate SEO tags in <head>,
    while preserving charset, viewport, AdSense, Monetag, GA4, fonts, CSS, and JS.
    """
    # 1. Remove previous managed block if present
    head_html = re.sub(
        r"\s*" + re.escape(HEAD_START) + r".*?" + re.escape(HEAD_END) + r"\s*",
        "\n",
        head_html,
        flags=re.S,
    )

    # 2. Remove existing <title>...</title>
    head_html = re.sub(r"<title\b[^>]*>.*?</title>\s*", "", head_html, flags=re.I | re.S)

    # 3. Remove conflicting SEO <meta> tags (description, keywords, author, robots, og:*, twitter:*)
    seo_meta_names = {"description", "keywords", "author", "robots"}
    def _filter_meta(m: re.Match) -> str:
        tag = m.group(0)
        name_m = re.search(r'\bname\s*=\s*["\']([^"\']+)["\']', tag, flags=re.I)
        prop_m = re.search(r'\bproperty\s*=\s*["\']([^"\']+)["\']', tag, flags=re.I)
        if name_m:
            nm = name_m.group(1).strip().lower()
            if nm in seo_meta_names or nm.startswith("twitter:"):
                return ""
        if prop_m:
            pr = prop_m.group(1).strip().lower()
            if pr.startswith("og:"):
                return ""
        return tag

    head_html = re.sub(r"<meta\b[^>]*>\s*", _filter_meta, head_html, flags=re.I)

    # 4. Remove existing <link rel="canonical" ...>
    head_html = re.sub(
        r'<link\b[^>]*\brel\s*=\s*["\']canonical["\'][^>]*>\s*',
        "",
        head_html,
        flags=re.I,
    )

    # 5. Remove existing SEO JSON-LD blocks (VideoGame, BreadcrumbList, WebSite, FAQPage, Organization)
    #    Keep AboutPage / Person JSON-LD on about.html!
    def _filter_ld(m: re.Match) -> str:
        block = m.group(0)
        if is_homepage:
            return ""
        # On game pages, remove old VideoGame / BreadcrumbList JSON-LD so we don't duplicate
        if re.search(r'"@type"\s*:\s*"(VideoGame|BreadcrumbList|WebSite|FAQPage)"', block):
            return ""
        return block

    head_html = re.sub(
        r'<script\b[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>.*?</script>\s*',
        _filter_ld,
        head_html,
        flags=re.I | re.S,
    )

    # Clean up leftover SEO comment headers on homepage so there aren't orphaned comments
    if is_homepage:
        head_html = re.sub(r"<!--\s*Open Graph & Social SEO\s*-->\s*", "", head_html, flags=re.I)
        head_html = re.sub(r"<!--\s*Structured Data \(WebSite \+ FAQPage[^)]*\)\s*-->\s*", "", head_html, flags=re.I)

    # Collapse excessive blank lines
    head_html = re.sub(r"\n{3,}", "\n\n", head_html)
    return head_html


def inject_head_block(html_text: str, seo_block: str, ensure_viewport: bool = True, is_homepage: bool = False) -> str:
    """Inject seo_block cleanly right before </head> without touching <body> or scripts."""
    m = re.search(r"(<head\b[^>]*>)(.*?)(</head>)", html_text, flags=re.I | re.S)
    if not m:
        return html_text
    head_open, head_inner, head_close = m.group(1), m.group(2), m.group(3)
    cleaned_inner = strip_managed_and_conflicting_head_tags(head_inner, is_homepage=is_homepage)

    viewport_tag = ""
    if ensure_viewport and not re.search(r'<meta\b[^>]*\bname\s*=\s*["\']viewport["\']', cleaned_inner, flags=re.I):
        viewport_tag = '  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">\n'

    new_head = f"{head_open}{cleaned_inner.rstrip()}\n{viewport_tag}  {HEAD_START}\n{seo_block}\n  {HEAD_END}\n{head_close}"
    return html_text[: m.start()] + new_head + html_text[m.end() :]


def inject_noscript_links(html_text: str, noscript_block: str) -> str:
    """Inject or replace a managed <noscript> internal links block right before </body> (or </html>)."""
    # Remove any previous managed links block
    html_text = re.sub(
        r"\n?[ \t]*" + re.escape(LINKS_START) + r".*?" + re.escape(LINKS_END) + r"\n?",
        "",
        html_text,
        flags=re.S,
    )
    insertion = f"\n  {LINKS_START}\n{noscript_block}\n  {LINKS_END}\n"
    m = re.search(r"</body>", html_text, flags=re.I)
    if m:
        return html_text[: m.start()] + insertion + html_text[m.start() :]
    # Handle stray unclosed <body> right before </html> (e.g., typo at end of index.html)
    m2 = re.search(r"<body\s*>\s*(?=</html>)", html_text, flags=re.I)
    if m2:
        return html_text[: m2.start()] + insertion + "</body>\n" + html_text[m2.end() :]
    m3 = re.search(r"</html>", html_text, flags=re.I)
    if m3:
        return html_text[: m3.start()] + insertion + html_text[m3.start() :]
    return html_text + insertion


def ensure_noindex(html_text: str) -> str:
    """Ensure private/admin/login pages have <meta name="robots" content="noindex, nofollow">."""
    m = re.search(r"(<head\b[^>]*>)(.*?)(</head>)", html_text, flags=re.I | re.S)
    if not m:
        return html_text
    head_open, head_inner, head_close = m.group(1), m.group(2), m.group(3)
    if re.search(r'<meta\b[^>]*\bname\s*=\s*["\']robots["\'][^>]*noindex', head_inner, flags=re.I):
        return html_text
    # Replace existing robots meta if present, else insert right after <head>
    if re.search(r'<meta\b[^>]*\bname\s*=\s*["\']robots["\'][^>]*>', head_inner, flags=re.I):
        head_inner = re.sub(
            r'<meta\b[^>]*\bname\s*=\s*["\']robots["\'][^>]*>',
            '<meta name="robots" content="noindex, nofollow">',
            head_inner,
            flags=re.I,
        )
    else:
        head_inner = '\n  <meta name="robots" content="noindex, nofollow">' + head_inner
    return html_text[: m.start()] + head_open + head_inner + head_close + html_text[m.end() :]


def build_homepage_seo(games_meta: list[dict]) -> tuple[str, str]:
    """Generate Homepage <head> SEO block and <noscript> crawlable game directory."""
    title = "ST Games — Free Online HTML5 Browser & Mobile Games | Skill | Strategy | Victory"
    desc = (
        "Play free online HTML5 browser and mobile games on ST Games (stgames.online). "
        "Enjoy instant racing, car, puzzle, sports, and arcade games for Android and PC with no downloads."
    )
    keywords = (
        "ST Games, stgames.online, free online games, browser games, mobile games online, "
        "free racing games, online car games, HTML5 games, puzzle games, games without downloading, "
        "free games for Android, instant arcade games"
    )

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": f"{SITE_URL}/#organization",
                "name": BRAND_NAME,
                "alternateName": f"ST GAMES — {TAGLINE}",
                "url": f"{SITE_URL}/",
                "logo": {
                    "@type": "ImageObject",
                    "url": LAUNCHER_ICON_URL,
                    "width": 512,
                    "height": 512,
                },
                "image": DEFAULT_LOGO_URL,
                "founder": {
                    "@type": "Person",
                    "name": DEVELOPER_NAME,
                    "url": f"{SITE_URL}/about.html",
                },
                "contactPoint": {
                    "@type": "ContactPoint",
                    "contactType": "customer support",
                    "url": f"{SITE_URL}/contact.html",
                },
            },
            {
                "@type": "WebSite",
                "@id": f"{SITE_URL}/#website",
                "name": BRAND_NAME,
                "alternateName": f"ST GAMES — {TAGLINE}",
                "url": f"{SITE_URL}/",
                "description": desc,
                "inLanguage": "en",
                "publisher": {"@id": f"{SITE_URL}/#organization"},
            },
        ],
    }

    head_block = "\n".join([
        f"  <title>{escape_text(title)}</title>",
        f'  <meta name="description" content="{escape_attr(desc)}">',
        f'  <meta name="keywords" content="{escape_attr(keywords)}">',
        f'  <meta name="author" content="{escape_attr(DEVELOPER_NAME)} — {BRAND_NAME}">',
        '  <meta name="robots" content="index, follow, max-image-preview:large">',
        f'  <link rel="canonical" href="{SITE_URL}/">',
        '  <meta property="og:type" content="website">',
        f'  <meta property="og:site_name" content="{BRAND_NAME}">',
        '  <meta property="og:locale" content="en_US">',
        f'  <meta property="og:title" content="{escape_attr(title)}">',
        f'  <meta property="og:description" content="{escape_attr(desc)}">',
        f'  <meta property="og:url" content="{SITE_URL}/">',
        f'  <meta property="og:image" content="{DEFAULT_LOGO_URL}">',
        f'  <meta property="og:image:alt" content="{BRAND_NAME} — {TAGLINE}">',
        '  <meta name="twitter:card" content="summary_large_image">',
        f'  <meta name="twitter:title" content="{escape_attr(title)}">',
        f'  <meta name="twitter:description" content="{escape_attr(desc)}">',
        f'  <meta name="twitter:image" content="{DEFAULT_LOGO_URL}">',
        f'  <meta name="twitter:image:alt" content="{BRAND_NAME} — {TAGLINE}">',
        '  <script type="application/ld+json">',
        json.dumps(ld, indent=2, ensure_ascii=False),
        "  </script>",
    ])

    # Build crawlable <noscript> directory of all public games for non-JS discovery
    game_items = []
    for gm in games_meta:
        game_items.append(
            f'      <li><a href="{escape_attr(gm["canonical"])}">{escape_text(gm["clean_title"])}</a></li>'
        )
    noscript_block = "\n".join([
        '  <noscript>',
        '    <section aria-label="ST Games Complete Directory" style="padding:20px;max-width:960px;margin:0 auto;font-family:system-ui,sans-serif;">',
        f'      <h2>{BRAND_NAME} — Free Online HTML5 Browser &amp; Mobile Games</h2>',
        '      <p>Enable JavaScript to launch games instantly in your browser, or browse our direct game links below:</p>',
        '      <ul>',
        *game_items,
        '      </ul>',
        '      <p><a href="https://stgames.online/about.html">About ST Games</a> | '
        '<a href="https://stgames.online/guide.html">Game Guides</a> | '
        '<a href="https://stgames.online/leaderboard.html">Leaderboard</a> | '
        '<a href="https://stgames.online/template/">ST Templates</a> | '
        '<a href="https://stgames.online/contact.html">Contact</a></p>',
        '    </section>',
        '  </noscript>',
    ])
    return head_block, noscript_block


def build_game_seo(gm: dict, related_games: list[dict]) -> tuple[str, str]:
    """Generate <head> SEO block and <noscript> internal links block for a game page."""
    title_tag = gm["seo_title"]
    desc = gm["seo_desc"]
    keywords = gm["keywords"]
    canonical = gm["canonical"]
    logo_url = gm["logo_url"]
    clean_title = gm["clean_title"]
    genres = gm["genres"]
    platforms, os_str = device_platforms(gm["device"])
    play_mode = "MultiPlayer" if "1v1" in gm["raw_categories"] else "SinglePlayer"

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "VideoGame",
                "name": clean_title,
                "description": desc,
                "url": canonical,
                "image": logo_url,
                "genre": genres,
                "gamePlatform": platforms,
                "operatingSystem": os_str,
                "applicationCategory": "Game",
                "playMode": play_mode,
                "inLanguage": "en",
                "isAccessibleForFree": True,
                "offers": {
                    "@type": "Offer",
                    "price": "0",
                    "priceCurrency": "USD",
                    "availability": "https://schema.org/InStock",
                },
                "author": {
                    "@type": "Organization",
                    "name": BRAND_NAME,
                    "url": f"{SITE_URL}/",
                },
                "publisher": {
                    "@type": "Organization",
                    "name": BRAND_NAME,
                    "url": f"{SITE_URL}/",
                    "logo": {
                        "@type": "ImageObject",
                        "url": LAUNCHER_ICON_URL,
                    },
                },
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": 1,
                        "name": BRAND_NAME,
                        "item": f"{SITE_URL}/",
                    },
                    {
                        "@type": "ListItem",
                        "position": 2,
                        "name": clean_title,
                        "item": canonical,
                    },
                ],
            },
        ],
    }

    head_block = "\n".join([
        f"  <title>{escape_text(title_tag)}</title>",
        f'  <meta name="description" content="{escape_attr(desc)}">',
        f'  <meta name="keywords" content="{escape_attr(keywords)}">',
        f'  <meta name="author" content="{escape_attr(DEVELOPER_NAME)} — {BRAND_NAME}">',
        '  <meta name="robots" content="index, follow, max-image-preview:large">',
        f'  <link rel="canonical" href="{escape_attr(canonical)}">',
        '  <meta property="og:type" content="website">',
        f'  <meta property="og:site_name" content="{BRAND_NAME}">',
        f'  <meta property="og:title" content="{escape_attr(title_tag)}">',
        f'  <meta property="og:description" content="{escape_attr(desc)}">',
        f'  <meta property="og:url" content="{escape_attr(canonical)}">',
        f'  <meta property="og:image" content="{escape_attr(logo_url)}">',
        f'  <meta property="og:image:alt" content="{escape_attr(clean_title)} — {BRAND_NAME}">',
        '  <meta name="twitter:card" content="summary_large_image">',
        f'  <meta name="twitter:title" content="{escape_attr(title_tag)}">',
        f'  <meta name="twitter:description" content="{escape_attr(desc)}">',
        f'  <meta name="twitter:image" content="{escape_attr(logo_url)}">',
        f'  <meta name="twitter:image:alt" content="{escape_attr(clean_title)} — {BRAND_NAME}">',
        '  <script type="application/ld+json">',
        json.dumps(ld, indent=2, ensure_ascii=False),
        "  </script>",
    ])

    rel_links = []
    for rg in related_games:
        rel_links.append(
            f'        <li><a href="{escape_attr(rg["canonical"])}">{escape_text(rg["clean_title"])}</a></li>'
        )
    noscript_block = "\n".join([
        '  <noscript>',
        '    <nav aria-label="ST Games Navigation" style="padding:16px;font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;">',
        f'      <h1>{escape_text(clean_title)} — {BRAND_NAME}</h1>',
        f'      <p>{escape_text(desc)}</p>',
        '      <p>JavaScript is required to play this HTML5 browser game.</p>',
        '      <ul>',
        '        <li><a href="https://stgames.online/">All Free Online Games — ST Games</a></li>',
        '        <li><a href="https://stgames.online/guide.html">Gameplay Guides</a></li>',
        *rel_links,
        '      </ul>',
        '    </nav>',
        '  </noscript>',
    ])
    return head_block, noscript_block


def build_public_page_seo(cfg: dict) -> str:
    canonical = rel_path_to_canonical(cfg["rel_path"])
    title = cfg["title"]
    desc = cfg["description"]
    keywords = cfg["keywords"]

    ld = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": BRAND_NAME,
                "item": f"{SITE_URL}/",
            },
            {
                "@type": "ListItem",
                "position": 2,
                "name": cfg["breadcrumb"],
                "item": canonical,
            },
        ],
    }

    return "\n".join([
        f"  <title>{escape_text(title)}</title>",
        f'  <meta name="description" content="{escape_attr(desc)}">',
        f'  <meta name="keywords" content="{escape_attr(keywords)}">',
        f'  <meta name="author" content="{escape_attr(DEVELOPER_NAME)} — {BRAND_NAME}">',
        '  <meta name="robots" content="index, follow, max-image-preview:large">',
        f'  <link rel="canonical" href="{escape_attr(canonical)}">',
        '  <meta property="og:type" content="website">',
        f'  <meta property="og:site_name" content="{BRAND_NAME}">',
        f'  <meta property="og:title" content="{escape_attr(title)}">',
        f'  <meta property="og:description" content="{escape_attr(desc)}">',
        f'  <meta property="og:url" content="{escape_attr(canonical)}">',
        f'  <meta property="og:image" content="{DEFAULT_LOGO_URL}">',
        f'  <meta property="og:image:alt" content="{escape_attr(title)}">',
        '  <meta name="twitter:card" content="summary_large_image">',
        f'  <meta name="twitter:title" content="{escape_attr(title)}">',
        f'  <meta name="twitter:description" content="{escape_attr(desc)}">',
        f'  <meta name="twitter:image" content="{DEFAULT_LOGO_URL}">',
        f'  <meta name="twitter:image:alt" content="{escape_attr(title)}">',
        '  <script type="application/ld+json">',
        json.dumps(ld, indent=2, ensure_ascii=False),
        "  </script>",
    ])


def file_lastmod(path: Path) -> str:
    try:
        ts = path.stat().st_mtime
        return datetime.datetime.fromtimestamp(ts, tz=datetime.timezone.utc).strftime("%Y-%m-%d")
    except Exception:
        return datetime.datetime.now(tz=datetime.timezone.utc).strftime("%Y-%m-%d")


def build_sitemap(repo: Path, games_meta: list[dict]) -> str:
    entries: list[tuple[str, str, str, str]] = []
    seen_urls: set[str] = set()

    def add_entry(url: str, lastmod: str, changefreq: str, priority: str) -> None:
        if url in seen_urls:
            return
        seen_urls.add(url)
        entries.append((url, lastmod, changefreq, priority))

    # 1. Homepage
    idx = repo / "index.html"
    if idx.is_file():
        add_entry(f"{SITE_URL}/", file_lastmod(idx), "daily", "1.0")

    # 2. Core public pages (skip if explicitly marked noindex)
    for cfg in PUBLIC_PAGES:
        p = repo / cfg["rel_path"]
        if not p.is_file():
            continue
        txt = p.read_text(encoding="utf-8", errors="replace")
        if re.search(r'<meta\b[^>]*\bname\s*=\s*["\']robots["\'][^>]*noindex', txt, flags=re.I):
            continue
        add_entry(rel_path_to_canonical(cfg["rel_path"]), file_lastmod(p), cfg["changefreq"], cfg["priority"])

    # 3. Public game pages from games.json
    for gm in games_meta:
        p = gm["file_path"]
        txt = p.read_text(encoding="utf-8", errors="replace")
        if re.search(r'<meta\b[^>]*\bname\s*=\s*["\']robots["\'][^>]*noindex', txt, flags=re.I):
            continue
        add_entry(gm["canonical"], file_lastmod(p), "weekly", "0.8")

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url, lastmod, changefreq, priority in entries:
        loc_escaped = html_lib.escape(url, quote=False)
        lines.append(
            f"  <url>\n"
            f"    <loc>{loc_escaped}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>{changefreq}</changefreq>\n"
            f"    <priority>{priority}</priority>\n"
            f"  </url>"
        )
    lines.append("</urlset>\n")
    return "\n".join(lines)


def build_robots_txt() -> str:
    lines = [
        "# ST Games (https://stgames.online) — Search Engine Crawl Rules",
        "# Note: robots.txt controls crawler access only; it is not authentication.",
        "User-agent: *",
        "Allow: /",
        "",
        "# Exclude admin, login, and internal preview areas from crawling",
    ]
    for path in ROBOTS_DISALLOW_PATHS:
        lines.append(f"Disallow: {path}")
    lines.extend([
        "",
        f"Sitemap: {SITE_URL}/sitemap.xml",
        "",
    ])
    return "\n".join(lines)


def main() -> int:
    repo = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
    games_json_path = repo / "games.json"
    if not games_json_path.is_file():
        print(f"ERROR: games.json not found at {games_json_path}", file=sys.stderr)
        return 1

    raw_data = json.loads(games_json_path.read_text(encoding="utf-8"))
    games_list = raw_data.get("games", []) if isinstance(raw_data, dict) else raw_data
    if not isinstance(games_list, list):
        print("ERROR: games.json must contain a JSON array of games.", file=sys.stderr)
        return 1

    games_meta: list[dict] = []
    seen_files: set[Path] = set()
    used_titles: set[str] = set()
    used_descs: set[str] = set()
    skipped: list[str] = []

    for g in games_list:
        if not isinstance(g, dict):
            continue
        raw_title = str(g.get("title") or g.get("name") or "").strip()
        raw_url = str(g.get("url") or "").strip()
        file_path = resolve_game_file(repo, raw_url)
        if not file_path or not raw_title:
            skipped.append(f"{raw_title or '(untitled)'} ({raw_url})")
            continue
        if file_path in seen_files:
            skipped.append(f"DUPLICATE_FILE: {raw_title} ({raw_url})")
            continue
        seen_files.add(file_path)

        rel_path = file_path.relative_to(repo).as_posix()
        canonical = rel_path_to_canonical(rel_path)
        clean_title = strip_emojis(raw_title) or raw_title
        dev_norm = normalize_device(g.get("device"))
        raw_cats = [str(c).strip().lower() for c in (g.get("categories") or []) if str(c).strip()]
        genres = []
        for c in raw_cats:
            lbl = CATEGORY_LABELS.get(c, c.title())
            if lbl not in genres and lbl != "Popular":
                genres.append(lbl)
        if not genres:
            genres = ["HTML5 Browser Game"]

        # Unique SEO title
        base_seo_title = f"{clean_title} — Play Free Online on {BRAND_NAME}"
        if dev_norm == "mobile" and "mobile" not in clean_title.lower():
            base_seo_title = f"{clean_title} — Free Mobile Browser Game | {BRAND_NAME}"
        elif dev_norm == "pc" and "pc" not in clean_title.lower():
            base_seo_title = f"{clean_title} — Free PC Browser Game | {BRAND_NAME}"

        seo_title = base_seo_title
        suffix_idx = 2
        while seo_title.lower() in used_titles:
            seo_title = f"{clean_title} ({genres[0]} #{suffix_idx}) — {BRAND_NAME}"
            suffix_idx += 1
        used_titles.add(seo_title.lower())

        # Unique SEO description
        seo_desc = extract_game_description(g, clean_title, genres, dev_norm)
        if seo_desc.lower() in used_descs:
            seo_desc = truncate_meta(f"{clean_title} ({rel_path}): {seo_desc}", 158)
        used_descs.add(seo_desc.lower())

        games_meta.append({
            "id": g.get("id", ""),
            "clean_title": clean_title,
            "file_path": file_path,
            "rel_path": rel_path,
            "canonical": canonical,
            "logo_url": resolve_logo_url(repo, g.get("logo")),
            "device": dev_norm,
            "raw_categories": raw_cats,
            "genres": genres,
            "seo_title": seo_title,
            "seo_desc": seo_desc,
            "keywords": build_game_keywords(clean_title, raw_cats, dev_norm),
        })

    updated_files: list[str] = []

    # 1. Update Homepage (index.html)
    idx_path = repo / "index.html"
    if idx_path.is_file():
        orig = idx_path.read_text(encoding="utf-8", errors="replace")
        hp_head, hp_noscript = build_homepage_seo(games_meta)
        mod = inject_head_block(orig, hp_head, ensure_viewport=True, is_homepage=True)
        mod = inject_noscript_links(mod, hp_noscript)
        if atomic_write(idx_path, mod):
            updated_files.append("index.html")

    # 2. Update every public game HTML file
    for i, gm in enumerate(games_meta):
        # Pick up to 4 related games sharing a primary category
        primary_cats = [c for c in gm["raw_categories"] if c != "popular"] or gm["raw_categories"]
        related = [
            other for other in games_meta
            if other["rel_path"] != gm["rel_path"]
            and any(c in other["raw_categories"] for c in primary_cats)
        ][:4]
        if len(related) < 4:
            for other in games_meta:
                if other["rel_path"] != gm["rel_path"] and other not in related:
                    related.append(other)
                if len(related) == 4:
                    break

        orig = gm["file_path"].read_text(encoding="utf-8", errors="replace")
        g_head, g_noscript = build_game_seo(gm, related)
        mod = inject_head_block(orig, g_head, ensure_viewport=True, is_homepage=False)
        mod = inject_noscript_links(mod, g_noscript)
        if atomic_write(gm["file_path"], mod):
            updated_files.append(gm["rel_path"])

    # 3. Update core public pages
    for cfg in PUBLIC_PAGES:
        p = repo / cfg["rel_path"]
        if not p.is_file():
            continue
        orig = p.read_text(encoding="utf-8", errors="replace")
        p_head = build_public_page_seo(cfg)
        mod = inject_head_block(orig, p_head, ensure_viewport=True, is_homepage=False)
        if atomic_write(p, mod):
            updated_files.append(cfg["rel_path"])

    # 4. Protect private / admin / login / preview pages with noindex
    for rel in PRIVATE_HTML_PATHS:
        p = repo / rel
        if not p.is_file():
            continue
        orig = p.read_text(encoding="utf-8", errors="replace")
        mod = ensure_noindex(orig)
        if atomic_write(p, mod):
            updated_files.append(rel)

    # 5. Rebuild sitemap.xml
    sm_content = build_sitemap(repo, games_meta)
    if atomic_write(repo / "sitemap.xml", sm_content):
        updated_files.append("sitemap.xml")

    # 6. Write robots.txt
    rb_content = build_robots_txt()
    if atomic_write(repo / "robots.txt", rb_content):
        updated_files.append("robots.txt")

    print(f"ST Games SEO generation complete.")
    print(f"  Games processed : {len(games_meta)}")
    print(f"  Games skipped   : {len(skipped)}")
    if skipped:
        for s in skipped:
            print(f"    - {s}")
    print(f"  Files updated   : {len(updated_files)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
