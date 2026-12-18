"""Draws content/sprites/placeholder-objects.png: the Wakers' Board, gear bench, belfry bell, lamp, the Hollis cart and a memorial stone (M5 replaces them)."""
import sys
from PIL import Image, ImageDraw
im = Image.new('RGBA', (32 * 6, 32), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
# board: a slate on an easel
d.line([6, 31, 12, 4], fill=(110, 80, 50), width=2); d.line([26, 31, 20, 4], fill=(110, 80, 50), width=2)
d.rectangle([4, 6, 28, 22], fill=(40, 48, 52), outline=(150, 120, 70)); d.line([8, 11, 22, 11], fill=(220, 220, 210)); d.line([8, 16, 18, 16], fill=(220, 220, 210))
# gear bench
d.rectangle([34, 14, 62, 20], fill=(120, 86, 48)); d.line([36, 20, 36, 31], fill=(90, 60, 30), width=2); d.line([60, 20, 60, 31], fill=(90, 60, 30), width=2); d.ellipse([44, 6, 54, 16], outline=(200, 170, 80), width=2)
# bell
d.polygon([(76, 6), (84, 6), (90, 24), (70, 24)], fill=(190, 150, 60), outline=(120, 90, 30)); d.ellipse([77, 23, 83, 29], fill=(120, 90, 30))
# lamp
d.rectangle([108, 8, 116, 22], fill=(255, 220, 140), outline=(90, 70, 40)); d.line([112, 2, 112, 8], fill=(90, 70, 40)); d.line([112, 22, 112, 31], fill=(90, 70, 40))
# cart
d.rectangle([130, 10, 156, 22], fill=(140, 100, 60), outline=(80, 55, 30)); d.ellipse([132, 20, 142, 30], outline=(60, 40, 20), width=2); d.ellipse([146, 20, 156, 30], outline=(60, 40, 20), width=2)
# memorial stone
d.rounded_rectangle([166, 6, 182, 30], radius=6, fill=(150, 150, 155), outline=(90, 90, 100)); d.line([170, 14, 178, 14], fill=(90, 90, 100)); d.line([170, 18, 178, 18], fill=(90, 90, 100))
im.save(sys.argv[1])
