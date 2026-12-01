#!/usr/bin/env python3
"""Copy the art this app uses into src/assets and public/.

Source files stay out of git. Large illustrations are resized and saved as
WebP. Nine-slice UI, tiles, and small icons stay PNG so their slice insets
and marks stay crisp.
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = Path("/tmp/bibdle-art/assets")
ART = ROOT / "src" / "assets" / "art"
SPEC = ROOT / "src" / "assets" / "spec"
PUBLIC = ROOT / "public"

ART.mkdir(parents=True, exist_ok=True)
SPEC.mkdir(parents=True, exist_ok=True)
PUBLIC.mkdir(parents=True, exist_ok=True)


def save_webp(im: Image.Image, dest: Path, quality: int = 88) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=quality, method=6)


def copy_file(src: Path, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest)


def webp_from(src: Path, dest: Path, max_edge: int | None = None, quality: int = 88) -> None:
    im = Image.open(src)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA")
    if max_edge and max(im.size) > max_edge:
        im.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
    save_webp(im, dest, quality)


entries: list[tuple[str, str]] = []


def add(asset_id: str, filename: str) -> None:
    entries.append((asset_id, filename))


def take_png(asset_id: str, src_rel: str, filename: str) -> None:
    copy_file(SRC / src_rel, ART / filename)
    add(asset_id, filename)


def take_webp(
    asset_id: str,
    src_rel: str,
    filename: str,
    max_edge: int | None = None,
    quality: int = 88,
) -> None:
    webp_from(SRC / src_rel, ART / filename, max_edge, quality)
    add(asset_id, filename)


def take_spec(src_rel: str, filename: str) -> None:
    copy_file(SRC / src_rel, SPEC / filename)


# A. Brand
take_png("A1.small32", "A/A1/bibdle-a1-icon-small-32.png", "a1-small-32.png")
take_png("A1.small40", "A/A1/bibdle-a1-icon-small-40.png", "a1-small-40.png")
take_webp("A2.light", "A/A2/bibdle-a2-wordmark-light@1x.png", "a2-wordmark-light.webp", quality=90)
take_webp("A2.dark", "A/A2/bibdle-a2-wordmark-dark@1x.png", "a2-wordmark-dark.webp", quality=90)
take_png("A2b.footer", "A/A2b/bibdle-a2b-footer-mark-128.png", "a2b-footer-128.png")
take_webp("A5.splash.landscape", "A/A5/bibdle-a5-splash-landscape.webp", "a5-splash-landscape.webp", quality=86)
take_webp("A5.splash.portrait", "A/A5/bibdle-a5-splash-portrait.webp", "a5-splash-portrait.webp", quality=86)
take_spec("A/A5/bibdle-a5-splash-safe-zones.json", "a5-splash-safe-zones.json")
for pose in ("idle", "thinking", "cheer", "sympathy", "waving", "pointing", "sleeping"):
    take_webp(
        f"A6.{pose}",
        f"A/A6/bibdle-a6-guide-{pose}-1024.png",
        f"a6-guide-{pose}.webp",
        max_edge=640,
        quality=88,
    )

# B. Hub and games
for game in ("classic", "quote", "emoji", "verse", "scripture-or-shakespeare"):
    take_png(f"B1.{game}.128", f"B/bibdle-b1-{game}-128.png", f"b1-{game}-128.png")
    take_webp(f"B1.{game}.512", f"B/bibdle-b1-{game}-512.png", f"b1-{game}-512.webp", quality=90)
    for orient in ("landscape", "portrait"):
        take_webp(
            f"B2.station.{game}.{orient}",
            f"B/B2/stations/bibdle-b2-station-{game}-{orient}.png",
            f"b2-station-{game}-{orient}.webp",
            quality=90,
        )
        take_png(
            f"B2.highlight.{game}.{orient}",
            f"B/B2/stations/bibdle-b2-station-{game}-{orient}-highlight.png",
            f"b2-highlight-{game}-{orient}.png",
        )
        take_webp(
            f"B3.{game}.{orient}",
            f"B/B3/bibdle-b3-{game}-{orient}.webp",
            f"b3-{game}-{orient}.webp",
            quality=84,
        )

take_webp(
    "B2.background.landscape",
    "B/B2/bibdle-b2-hub-background-landscape.webp",
    "b2-background-landscape.webp",
    quality=84,
)
take_webp(
    "B2.background.portrait",
    "B/B2/bibdle-b2-hub-background-portrait.webp",
    "b2-background-portrait.webp",
    quality=84,
)
take_spec("B/B2/bibdle-b2-hub-landscape-layout.json", "b2-hub-landscape-layout.json")
take_spec("B/B2/bibdle-b2-hub-portrait-layout.json", "b2-hub-portrait-layout.json")

for mark in ("scripture", "shakespeare"):
    take_webp(f"B4.{mark}", f"B/B4/bibdle-b4-{mark}-256.png", f"b4-{mark}.webp", quality=90)

take_webp("B5.face", "B/B5/bibdle-b5-countdown-clock-clock-face-512.png", "b5-face.webp", quality=90)
take_png("B5.hour", "B/B5/bibdle-b5-countdown-clock-hand-hour-512.png", "b5-hour.png")
take_png("B5.minute", "B/B5/bibdle-b5-countdown-clock-hand-minute-512.png", "b5-minute.png")
take_png("B5.pin", "B/B5/bibdle-b5-countdown-clock-center-pin-512.png", "b5-pin.png")
take_spec("B/B5/bibdle-b5-countdown-clock-spec.json", "b5-countdown-clock-spec.json")

for state in ("closed", "open"):
    for kind in ("normal", "hover", "pressed"):
        take_webp(
            f"B6.{state}.{kind}",
            f"B/B6/bibdle-b6-satchel-{state}-{kind}-512.png",
            f"b6-satchel-{state}-{kind}.webp",
            max_edge=320,
            quality=90,
        )
take_png("B6.panel", "B/B6/bibdle-b6-satchel-panel-frame@2x.png", "b6-panel.png")
take_spec("B/B6/bibdle-b6-slices.json", "b6-slices.json")

# C. Boxes and tiles
for color in ("green", "yellow", "orange", "red", "gray-skipped"):
    key = "gray" if color == "gray-skipped" else color
    take_png(f"C1.{key}", f"C/C1/bibdle-c1-box-{color}-256.png", f"c1-box-{key}.png")
take_png("C2.inProgress", "C/C2/bibdle-c2-in-progress-256.png", "c2-in-progress.png")
for name, file in (
    ("match", "bibdle-c3-tile-match-256.png"),
    ("partial", "bibdle-c3-tile-partial-256.png"),
    ("miss", "bibdle-c3-tile-miss-256.png"),
    ("notStated", "bibdle-c3-tile-not-stated-256.png"),
    ("empty", "bibdle-c3-tile-empty-frame-256.png"),
    ("verseWhite", "bibdle-c3-tile-verse-white-outline-filled-256.png"),
):
    take_png(f"C3.{name}", f"C/C3/{file}", f"c3-{name}.png")
take_png("C3b.right", "C/C3b/bibdle-c3b-round-right-256.png", "c3b-right.png")
take_png("C3b.wrong", "C/C3b/bibdle-c3b-round-wrong-256.png", "c3b-wrong.png")
take_png("C4.earlier", "C/C4/bibdle-c4-arrow-answer-earlier-vertical-256.png", "c4-earlier.png")
take_png("C4.later", "C/C4/bibdle-c4-arrow-answer-later-vertical-256.png", "c4-later.png")
take_png("C6.frame", "C/C6/bibdle-c6-gold-trim-row-frame@2x.png", "c6-gold-trim.png")
take_spec("C/C6/bibdle-c6-row-frame-spec.json", "c6-row-frame-spec.json")

# D. Cards
for game in ("classic", "quote", "emoji", "verse", "scripture-or-shakespeare"):
    take_webp(f"D1.{game}", f"D/D1/bibdle-d1-card-{game}-1200.png", f"d1-{game}.webp", quality=90)
    take_spec(f"D/D1/bibdle-d1-card-{game}-zones.json", f"d1-{game}-zones.json")
    take_webp(
        f"D3.{game}",
        f"D/D3/bibdle-d3-card-practice-{game}-1200.png",
        f"d3-practice-{game}.webp",
        quality=90,
    )
    take_spec(
        f"D/D3/bibdle-d3-card-practice-{game}-zones.json",
        f"d3-practice-{game}-zones.json",
    )
take_webp("D2.day", "D/D2/bibdle-d2-card-day-1200.png", "d2-day.webp", quality=90)
take_spec("D/D2/bibdle-d2-card-day-zones.json", "d2-day-zones.json")
take_png("D4.flame", "D/D4/bibdle-d4-streak-flame-256.png", "d4-flame.png")

# E. UI kit
e1_names = [
    "button-primary-normal",
    "button-primary-hover",
    "button-primary-pressed",
    "button-primary-disabled",
    "button-secondary-normal",
    "button-secondary-hover",
    "button-secondary-pressed",
    "button-secondary-disabled",
    "panel",
    "modal",
    "input-field",
    "input-field-focus",
    "autocomplete-list",
    "autocomplete-row-highlight",
    "tooltip",
    "tooltip-tail",
    "toast",
    "tab-active",
    "tab-inactive",
]
for name in e1_names:
    take_png(f"E1.{name}", f"E/E1/bibdle-e1-{name}@2x.png", f"e1-{name}.png")
take_spec("E/E1/bibdle-e1-slices.json", "e1-slices.json")

for name in ("board-frame", "guess-row-frame", "guess-row-frame-active"):
    take_png(f"E2.{name}", f"E/E2/bibdle-e2-{name}@2x.png", f"e2-{name}.png")
take_spec("E/E2/bibdle-e2-slices.json", "e2-slices.json")

for hint in ("book", "chapter", "first-letter", "testament", "section", "chapter-count", "written-hint"):
    take_png(f"E3.{hint}", f"E/E3/bibdle-e3-hint-{hint}-512x320.png", f"e3-hint-{hint}.png")
take_spec("E/E3/bibdle-e3-hint-cards-spec.json", "e3-hint-cards-spec.json")

for icon in ("help", "share", "save", "copy", "next-puzzle", "back-to-hub", "close"):
    take_png(f"E4.{icon}", f"E/E4/bibdle-e4-icon-{icon}-128.png", f"e4-{icon}.png")

for spot, file in (
    ("noPuzzle", "bibdle-e5-no-puzzle-1200x800.webp"),
    ("review", "bibdle-e5-review-1200x800.webp"),
    ("error", "bibdle-e5-error-1200x800.webp"),
    ("empty", "bibdle-e5-empty-board-1200x800.webp"),
):
    take_webp(f"E5.{spot}", f"E/E5/{file}", f"e5-{spot}.webp", quality=86)

# Layered reveal frames. Resized from 1600 to 1200; they stack full-bleed.
layers = {
    "solve": ("burst", "burst-outline", "confetti", "guide-cheer"),
    "miss": ("muted-burst", "burst-outline", "drizzle", "guide-sympathy"),
    "all-five": ("burst", "burst-outline", "confetti", "five-game-marks", "guide-cheer"),
}
for frame, names in layers.items():
    for name in names:
        src_name = f"E/E6/layers/{frame}--{name}@2x.png"
        file_name = f"e6-{frame}-{name}.webp"
        take_webp(f"E6.{frame}.{name}", src_name, file_name, max_edge=1200, quality=88)
take_png("E6.portraitFrame", "E/E6/bibdle-e6-reveal-portrait-frame@2x.png", "e6-portrait-frame.png")
take_spec("E/E6/bibdle-e6-reveal-spec.json", "e6-reveal-spec.json")

take_webp("E7.light", "E/E7/bibdle-e7-page-texture-light-512.webp", "e7-texture-light.webp", quality=86)
take_webp("E7.dark", "E/E7/bibdle-e7-page-texture-dark-512.webp", "e7-texture-dark.webp", quality=86)

for tab, file in (
    ("basics", "bibdle-e8-help-basics-1200x400.webp"),
    ("classic", "bibdle-e8-help-classic-1200x400.webp"),
    ("quote", "bibdle-e8-help-quote-1200x400.webp"),
    ("emoji", "bibdle-e8-help-emoji-1200x400.webp"),
    ("verse", "bibdle-e8-help-verse-1200x400.webp"),
    ("scripture-or-shakespeare", "bibdle-e8-help-scripture-or-shakespeare-1200x400.webp"),
    ("boxes", "bibdle-e8-help-boxes-and-streaks-1200x400.webp"),
):
    take_webp(f"E8.{tab}", f"E/E8/{file}", f"e8-{tab}.webp", quality=86)
take_spec("E/E8/bibdle-e8-help-headers.json", "e8-help-headers.json")

# G. Web
take_webp("G3.landscape", "G/G3/bibdle-g3-practice-landscape-1920x1080.webp", "g3-practice-landscape.webp", quality=84)
take_webp("G3.portrait", "G/G3/bibdle-g3-practice-portrait-1080x1920.webp", "g3-practice-portrait.webp", quality=84)

# Public icons and social image
public_map = {
    "favicon.ico": "G/G1/bibdle-g1-favicon.ico",
    "favicon-16.png": "G/G1/bibdle-g1-favicon-16.png",
    "favicon-32.png": "G/G1/bibdle-g1-favicon-32.png",
    "apple-touch-icon.png": "G/G1/bibdle-g1-apple-touch-icon-180.png",
    "icon-192.png": "G/G1/bibdle-g1-pwa-192.png",
    "icon-512.png": "G/G1/bibdle-g1-pwa-512.png",
    "icon-maskable-512.png": "G/G1/bibdle-g1-pwa-maskable-512.png",
}
for dest, src_rel in public_map.items():
    copy_file(SRC / src_rel, PUBLIC / dest)

og = Image.open(SRC / "G/G2/bibdle-g2-og-1200x630-with-wordmark.png").convert("RGB")
og.save(PUBLIC / "og.jpg", "JPEG", quality=86, optimize=True)
take_spec("G/G1/bibdle-g1-icons.json", "g1-icons.json")

# manifest.ts
lines = [
    "// Generated by scripts/prepare-assets.py. Keys are asset ids.",
    "",
]
for asset_id, filename in entries:
    var = "art_" + asset_id.replace(".", "_").replace("-", "_")
    lines.append(f'import {var} from "./art/{filename}";')
lines.append("")
lines.append("export const art = {")
for asset_id, _filename in entries:
    var = "art_" + asset_id.replace(".", "_").replace("-", "_")
    lines.append(f'  "{asset_id}": {var},')
lines.append("} as const;")
lines.append("")
lines.append("export type ArtId = keyof typeof art;")
lines.append("")
(ROOT / "src" / "assets" / "manifest.ts").write_text("\n".join(lines))

index = {
    "assets": [{"id": asset_id, "file": f"src/assets/art/{filename}"} for asset_id, filename in entries],
    "public": list(public_map) + ["og.jpg", "manifest.webmanifest"],
    "note": "Exports only. Nine-slice PNG insets match the JSON specs. Large scenes are WebP.",
}
(ROOT / "src" / "assets" / "manifest.json").write_text(json.dumps(index, indent=2) + "\n")

total = 0
for path in list(ART.rglob("*")) + list(PUBLIC.iterdir()) + list(SPEC.rglob("*")):
    if path.is_file():
        total += path.stat().st_size
print(f"{len(entries)} art ids, {total / 1024 / 1024:.1f} MB")
