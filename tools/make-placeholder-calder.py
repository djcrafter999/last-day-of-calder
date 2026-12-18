"""Draws content/tilesets/calder-placeholder.png: Calder's extra placeholder tiles (M5 replaces them)."""
from PIL import Image, ImageDraw
import sys
tiles = [
    ('cobble', (150, 146, 136), (120, 116, 108)),
    ('flood water', (70, 90, 150), (110, 140, 200)),
    ('planks', (160, 120, 70), (120, 86, 48)),
    ('fence', (110, 80, 50), (70, 50, 30)),
    ('field', (120, 150, 70), (100, 130, 56)),
    ('river', (52, 96, 176), (80, 130, 210)),
]
im = Image.new('RGBA', (32 * 4, 32 * 2), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
for i, (_, base, line) in enumerate(tiles):
    x, y = (i % 4) * 32, (i // 4) * 32
    d.rectangle([x, y, x + 31, y + 31], fill=base)
    for k in range(4, 32, 8):
        d.line([x, y + k, x + 31, y + k], fill=line)
im.save(sys.argv[1])
