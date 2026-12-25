#!/usr/bin/env python3
"""Write simple institutional PNG posters and OG cards for curriculum modules."""

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAPER = (250, 249, 246)
INK = (17, 24, 39)
NAVY = (30, 58, 95)
TEAL = (31, 110, 108)
HAIR = (214, 211, 205)
SAND = (239, 236, 230)


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path, width, height, pixel):
    rows = []
    for y in range(height):
        row = bytearray()
        for x in range(width):
            row.extend(pixel(x, y))
        rows.append(b"\x00" + bytes(row))
    raw = b"".join(rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def fill_rect(buf, w, x0, y0, x1, y1, color):
    for y in range(max(0, y0), min(len(buf) // (w * 3), y1)):
        for x in range(max(0, x0), min(w, x1)):
            i = (y * w + x) * 3
            buf[i : i + 3] = bytes(color)


def make_canvas(width, height, painter):
    buf = bytearray(PAPER * (width * height))
    painter(buf, width, height)
    return lambda x, y: tuple(buf[(y * width + x) * 3 : (y * width + x) * 3 + 3])


def poster(path, chapter, module):
    def paint(buf, w, h):
        fill_rect(buf, w, 0, 0, w, 18, NAVY)
        fill_rect(buf, w, 48, 80, w - 48, 82, HAIR)
        fill_rect(buf, w, 48, 140, 280, 148, TEAL)
        fill_rect(buf, w, 48, 200, w - 48, h - 80, SAND)
        fill_rect(buf, w, 48, h - 48, 220, h - 40, INK)

    write_png(path, 1280, 720, make_canvas(1280, 720, paint))


def og_m01(path):
    def paint(buf, w, h):
        fill_rect(buf, w, 0, 0, w, 16, NAVY)
        fill_rect(buf, w, 60, 180, 340, 360, NAVY)
        fill_rect(buf, w, 460, 180, 740, 360, TEAL)
        fill_rect(buf, w, 860, 180, 1140, 360, NAVY)
        fill_rect(buf, w, 60, 430, 340, 540, SAND)
        fill_rect(buf, w, 0, h - 16, w, h, TEAL)

    write_png(path, 1200, 630, make_canvas(1200, 630, paint))


def og_m04(path):
    def paint(buf, w, h):
        fill_rect(buf, w, 0, 0, w, 16, NAVY)
        fill_rect(buf, w, 80, 160, 1120, 280, NAVY)
        fill_rect(buf, w, 80, 340, 520, 520, TEAL)
        fill_rect(buf, w, 680, 340, 1120, 520, (139, 38, 53))
        fill_rect(buf, w, 0, h - 16, w, h, TEAL)

    write_png(path, 1200, 630, make_canvas(1200, 630, paint))


def main():
    img = ROOT / "src" / "assets" / "img"
    video = ROOT / "src" / "assets" / "video"
    m04 = ROOT / "src" / "assets" / "curriculum" / "module-04" / "video"
    og = ROOT / "src" / "assets" / "og"
    video.mkdir(parents=True, exist_ok=True)
    m04.mkdir(parents=True, exist_ok=True)
    for i in range(1, 5):
        poster(img / f"m01-ch0{i}-poster.png", i, 1)
        poster(m04 / f"module-04-ch0{i}-poster.png", i, 4)
        vtt = m04 / f"module-04-ch0{i}.vtt"
        if not vtt.exists():
            vtt.write_text("WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nCaptions will be added with the rendered chapter video.\n", encoding="utf-8")
    og_m01(og / "module-01-apollo-athene.png")
    og_m04(og / "module-04-unitranche.png")
    readme = video / "README.md"
    readme.write_text(
        "Drop module-01-ch01.mp4 through module-01-ch04.mp4 here. Poster frames already exist under /assets/img/.\n",
        encoding="utf-8",
    )
    (m04 / "README.md").write_text(
        "Drop module-04-ch01.mp4 through module-04-ch04.mp4 here. Poster frames and placeholder VTT files are already in this folder.\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
