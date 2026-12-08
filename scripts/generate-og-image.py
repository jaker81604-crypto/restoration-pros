#!/usr/bin/env python3
"""Regenerate the share image and the tags that repeat the site config.

Reads SITE_NAME, SITE_DOMAIN, SITE_ORIGIN, SITE_DESCRIPTION, CONTACT_EMAIL,
and FEATURED_MONTHLY_PRICE from js/config.js, then writes:

  assets/og-image.png       1200x630 share image
  assets/favicon-32.png     small PNG favicon
  sitemap.xml
  robots.txt
  the <!-- site-meta --> block in each HTML page
  data-site-name / data-site-price text
  the FormSubmit action on the contractors form

Usage (from the repository root, or from anywhere):

  python3 scripts/generate-og-image.py

Requires Pillow (pip install pillow) and CairoSVG (pip install cairosvg).
The script looks for a sans font on Linux, macOS, and Windows for the domain line.
Change SITE_DOMAIN in js/config.js to change the domain line on the image.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("Pillow is required. Install it with: python3 -m pip install pillow")

try:
    import cairosvg
except ImportError:
    sys.exit("CairoSVG is required to draw the logo. Install it with: python3 -m pip install cairosvg")

from io import BytesIO

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "js" / "config.js"

SERIF_BOLD = [
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
    "/Library/Fonts/Georgia Bold.ttf",
    r"C:\Windows\Fonts\georgiab.ttf",
    r"C:\Windows\Fonts\timesbd.ttf",
]
SERIF_ITALIC = [
    "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf",
    "/usr/share/fonts/truetype/noto/NotoSerif-Italic.ttf",
    "/System/Library/Fonts/Supplemental/Georgia Italic.ttf",
    "/Library/Fonts/Georgia Italic.ttf",
    r"C:\Windows\Fonts\georgiai.ttf",
    r"C:\Windows\Fonts\timesi.ttf",
]
SANS = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    r"C:\Windows\Fonts\arial.ttf",
]

BG = "#0c0b0a"
INK = "#f6f1ea"
MUTED = "#c8bdb2"
BRICK = "#ff5c39"
BRASS = "#ffb199"
LINE = "#3a342e"

PAGES = {
    "home": {
        "file": "index.html",
        "path": "/",
        "title": "{name} — Historic home restoration contractors",
        "description": "{description}",
    },
    "contractors": {
        "file": "contractors.html",
        "path": "/contractors.html",
        "title": "For contractors — {name}",
        "description": (
            "Add a free listing, or become a Featured contractor for {price}. "
            "Featured listings are shown first in their city."
        ),
    },
    "thanks": {
        "file": "thanks.html",
        "path": "/thanks.html",
        "title": "Message received — {name}",
        "description": "Your message about a directory listing was received.",
        "robots": "noindex",
    },
}


def read_config() -> dict[str, str]:
    text = CONFIG_PATH.read_text(encoding="utf-8")
    found = dict(
        re.findall(
            r'^const\s+([A-Z0-9_]+)\s*=\s*"((?:[^"\\]|\\.)*)"\s*;',
            text,
            re.MULTILINE,
        )
    )
    required = [
        "SITE_NAME",
        "SITE_DOMAIN",
        "SITE_ORIGIN",
        "SITE_DESCRIPTION",
        "CONTACT_EMAIL",
        "FEATURED_MONTHLY_PRICE",
    ]
    missing = [name for name in required if not found.get(name)]
    if missing:
        sys.exit("Missing or empty in js/config.js: " + ", ".join(missing))
    found["SITE_ORIGIN"] = found["SITE_ORIGIN"].rstrip("/")
    domain = re.sub(r"^https?://", "", found["SITE_DOMAIN"]).strip().strip("/")
    found["SITE_DOMAIN"] = domain
    if re.search(r'[\s"<>]', found["CONTACT_EMAIL"]):
        sys.exit("CONTACT_EMAIL contains characters that cannot go in the form address.")
    return found


def first_font(paths: list[str]) -> str:
    for path in paths:
        if Path(path).is_file():
            return path
    sys.exit("No usable font found. Install Liberation Serif or Georgia and re-run.")


def escape(text: str, attribute: bool = False) -> str:
    text = (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    if attribute:
        text = text.replace('"', "&quot;")
    return text


def meta_block(title: str, description: str, url: str, image: str, name: str, robots: str | None) -> str:
    rows = [
        f"<title>{escape(title)}</title>",
        f'<meta name="description" content="{escape(description, True)}">',
    ]
    if robots:
        rows.append(f'<meta name="robots" content="{escape(robots, True)}">')
    rows.extend(
        [
            f'<link rel="canonical" href="{escape(url, True)}">',
            f'<meta property="og:site_name" content="{escape(name, True)}">',
            f'<meta property="og:title" content="{escape(title, True)}">',
            f'<meta property="og:description" content="{escape(description, True)}">',
            f'<meta property="og:image" content="{escape(image, True)}">',
            '<meta property="og:image:width" content="1200">',
            '<meta property="og:image:height" content="630">',
            f'<meta property="og:image:alt" content="{escape(name + ", historic home restoration contractors", True)}">',
            f'<meta property="og:url" content="{escape(url, True)}">',
            '<meta property="og:type" content="website">',
            '<meta property="og:locale" content="en_US">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{escape(title, True)}">',
            f'<meta name="twitter:description" content="{escape(description, True)}">',
            f'<meta name="twitter:image" content="{escape(image, True)}">',
        ]
    )
    body = "\n".join("  " + row for row in rows)
    return "<!-- site-meta -->\n" + body + "\n  <!-- /site-meta -->"


def rewrite_html(config: dict[str, str]) -> None:
    image = config["SITE_ORIGIN"] + "/assets/og-image.png"
    name = config["SITE_NAME"]
    price = config["FEATURED_MONTHLY_PRICE"]
    email = config["CONTACT_EMAIL"]
    pattern = re.compile(r"<!-- site-meta -->.*?<!-- /site-meta -->", re.DOTALL)

    for page_id, page in PAGES.items():
        path = ROOT / page["file"]
        text = path.read_text(encoding="utf-8")
        marker = re.search(r'<body[^>]*data-page="([^"]+)"', text)
        if not marker or marker.group(1) != page_id:
            sys.exit(f"{page['file']} is missing data-page=\"{page_id}\".")
        if not pattern.search(text):
            sys.exit(f"{page['file']} is missing <!-- site-meta --> markers.")

        title = page["title"].format(
            name=name,
            description=config["SITE_DESCRIPTION"],
            price=price,
        )
        description = page["description"].format(
            name=name,
            description=config["SITE_DESCRIPTION"],
            price=price,
        )
        url = config["SITE_ORIGIN"] + page["path"]
        block = meta_block(title, description, url, image, name, page.get("robots"))
        text = pattern.sub(block, text, count=1)
        text = re.sub(
            r"(<span\s+data-site-name\s*>)(.*?)(</span>)",
            lambda match: match.group(1) + escape(name) + match.group(3),
            text,
        )
        text = re.sub(
            r"(<span\s+data-site-price\s*>)(.*?)(</span>)",
            lambda match: match.group(1) + escape(price) + match.group(3),
            text,
        )
        text = re.sub(
            r'action="https://formsubmit\.co/[^"]*"',
            f'action="https://formsubmit.co/{email}"',
            text,
        )
        path.write_text(text, encoding="utf-8")
        print(f"updated {page['file']}")


# Shareable city views. Slugs match js/directory.js citySlug() for these markets.
CITY_SITEMAP_PATHS = [
    "/?city=boston",
    "/?city=philadelphia",
    "/?city=pittsburgh",
    "/?city=buffalo",
]


def write_sitemap(origin: str) -> None:
    urls = ["/", "/contractors.html", *CITY_SITEMAP_PATHS]
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for path in urls:
        loc = escape(origin + path)
        lines.append("  <url>")
        lines.append(f"    <loc>{loc}</loc>")
        lines.append("  </url>")
    lines.append("</urlset>")
    lines.append("")
    (ROOT / "sitemap.xml").write_text("\n".join(lines), encoding="utf-8")
    print("updated sitemap.xml")


def write_robots(origin: str) -> None:
    text = (
        "User-agent: *\n"
        "Allow: /\n"
        "\n"
        f"Sitemap: {origin}/sitemap.xml\n"
    )
    (ROOT / "robots.txt").write_text(text, encoding="utf-8")
    print("updated robots.txt")


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def fit_font(path: str, text: str, start: int, max_width: int) -> ImageFont.FreeTypeFont:
    size = start
    while size > 40:
        font = load_font(path, size)
        if font.getlength(text) <= max_width:
            return font
        size -= 2
    return load_font(path, 40)


def draw_tracked(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, font, fill: str, tracking: int) -> None:
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=font, fill=fill)
        x += int(font.getlength(char)) + tracking


def draw_house(draw: ImageDraw.ImageDraw, ox: int, oy: int, color: str) -> None:
    """Line drawing of a small gabled house. ox, oy is the top-left."""
    stroke = 5
    roof = [(ox + 18, oy + 118), (ox + 128, oy + 16), (ox + 238, oy + 118)]
    draw.line(roof, fill=color, width=stroke, joint="curve")
    draw.rectangle([ox + 86, oy + 22, ox + 112, oy + 72], outline=color, width=stroke)
    draw.line(
        [(ox + 40, oy + 108), (ox + 40, oy + 268), (ox + 216, oy + 268), (ox + 216, oy + 108)],
        fill=color,
        width=stroke,
        joint="curve",
    )
    draw.rectangle([ox + 108, oy + 176, ox + 148, oy + 268], outline=color, width=stroke)
    for win_x in (62, 162):
        draw.rectangle([ox + win_x, oy + 148, ox + win_x + 36, oy + 190], outline=color, width=4)
        mid_x = ox + win_x + 18
        mid_y = oy + 169
        draw.line([(mid_x, oy + 148), (mid_x, oy + 190)], fill=color, width=3)
        draw.line([(ox + win_x, mid_y), (ox + win_x + 36, mid_y)], fill=color, width=3)


def svg_png(path: Path, width: int | None = None, height: int | None = None) -> Image.Image:
    png = cairosvg.svg2png(url=str(path), output_width=width, output_height=height)
    return Image.open(BytesIO(png)).convert("RGBA")


def render_og(config: dict[str, str], serif_bold: str, serif_italic: str, sans: str) -> None:
    image = Image.new("RGB", (1200, 630), BG)
    draw = ImageDraw.Draw(image)
    logo = svg_png(ROOT / "assets" / "logo.svg", width=980)
    domain = config["SITE_DOMAIN"]
    domain_font = load_font(sans, 28)
    domain_w = domain_font.getlength(domain)
    domain_h = domain_font.getbbox(domain)[3] - domain_font.getbbox(domain)[1]
    gap = 36
    block_h = logo.height + gap + domain_h
    top = max(48, (630 - block_h) // 2)
    image.paste(logo, ((1200 - logo.width) // 2, top), logo)
    draw.text(
        ((1200 - domain_w) / 2, top + logo.height + gap),
        domain,
        font=domain_font,
        fill=BRICK,
    )
    draw.rectangle([1, 1, 1198, 628], outline=LINE)

    out = ROOT / "assets" / "og-image.png"
    image.save(out, "PNG", optimize=True)
    print(f"wrote {out.relative_to(ROOT)} ({image.size[0]}x{image.size[1]})")


def render_favicon() -> None:
    icon = svg_png(ROOT / "assets" / "favicon.svg", width=32, height=32)
    out = ROOT / "assets" / "favicon-32.png"
    icon.convert("RGB").save(out, "PNG", optimize=True)
    print(f"wrote {out.relative_to(ROOT)}")
    apple = svg_png(ROOT / "assets" / "favicon.svg", width=180, height=180)
    apple_out = ROOT / "assets" / "apple-touch-icon.png"
    apple.convert("RGB").save(apple_out, "PNG", optimize=True)
    print(f"wrote {apple_out.relative_to(ROOT)}")


def main() -> None:
    config = read_config()
    serif_bold = first_font(SERIF_BOLD)
    serif_italic = first_font(SERIF_ITALIC)
    sans = first_font(SANS)
    render_og(config, serif_bold, serif_italic, sans)
    render_favicon()
    write_sitemap(config["SITE_ORIGIN"])
    write_robots(config["SITE_ORIGIN"])
    rewrite_html(config)


if __name__ == "__main__":
    main()
