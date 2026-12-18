"""Draws art-source/objects.png: the game's own object sprites (ours; see CREDITS.md).

Usage: python3 tools/make-objects.py   (after node tools/make-icons.mjs)

Frames are 64 x 64, anchored at the bottom centre, one row:
 0 board      the Wakers' Board: a chalk slate on an easel
 1 bench      the gear bench (and the hill bench)
 2 bell       the Tide Bell, still (a 2 x 2 object)
 3 bell_swing the Tide Bell, swinging
 4 lamp       Maren's window lamp
 5 cart       the Hollis cart
 6 stone      a plain memorial stone
 7-13         the memorial stones carved with the seven signs:
              wheel, letter, lamp, hands, weir, bell, clock
Import: npx flagstone art sprite art-source/objects.png --name objects ...
(the command is in docs/art-sources.md).
"""
from PIL import Image, ImageDraw, ImageFilter

F = 64
SIGNS = ['wheel', 'letter', 'lamp', 'hands', 'weir', 'bell', 'clock']
OUTLINE = (43, 36, 30, 255)


def frame():
    return Image.new('RGBA', (F, F), (0, 0, 0, 0))


def shadow(im, box):
    """A soft ground shadow under an object."""
    s = Image.new('RGBA', (F, F), (0, 0, 0, 0))
    ImageDraw.Draw(s).ellipse(box, fill=(20, 16, 24, 90))
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(1.2)))


def board():
    im = frame()
    shadow(im, (14, 56, 50, 63))
    d = ImageDraw.Draw(im)
    wood, dark = (138, 98, 58, 255), (92, 62, 36, 255)
    for x0, x1 in ((18, 12), (46, 52)):
        d.line([(x0, 18), (x1, 61)], fill=dark, width=4)
        d.line([(x0, 18), (x1, 61)], fill=wood, width=2)
    d.line([(32, 10), (32, 60)], fill=dark, width=3)
    d.rectangle([8, 14, 56, 46], fill=dark)
    d.rectangle([10, 16, 54, 44], fill=(48, 58, 60, 255))
    d.rectangle([10, 16, 54, 18], fill=(62, 74, 76, 255))
    chalk = (226, 224, 214, 255)
    for y, w in ((23, 30), (28, 22), (33, 34), (38, 16)):
        d.line([(15, y), (15 + w, y)], fill=chalk)
    d.ellipse([40, 20, 50, 30], outline=chalk)  # a pinned note
    d.rectangle([22, 46, 42, 49], fill=wood, outline=dark)  # the chalk ledge
    d.rectangle([26, 45, 30, 46], fill=chalk)
    return im


def bench():
    im = frame()
    shadow(im, (6, 52, 58, 62))
    d = ImageDraw.Draw(im)
    wood, mid, dark = (164, 120, 72, 255), (132, 92, 54, 255), (86, 58, 34, 255)
    for x in (10, 50):
        d.rectangle([x, 40, x + 4, 58], fill=dark)
    d.rectangle([6, 32, 58, 42], fill=dark)
    d.rectangle([7, 33, 57, 36], fill=wood)
    d.rectangle([7, 37, 57, 41], fill=mid)
    # a few brass gears and a lens on the top
    for cx, cy, r in ((20, 30, 5), (33, 29, 4), (44, 31, 3)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(196, 160, 72, 255), outline=(120, 90, 36, 255))
        d.ellipse([cx - 1, cy - 1, cx + 1, cy + 1], fill=(120, 90, 36, 255))
    return im


def bell(angle=0):
    big = Image.new('RGBA', (F * 4, F * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    # the headstock and yoke
    d.rectangle([40, 20, 216, 40], fill=(92, 62, 36, 255), outline=OUTLINE, width=3)
    body = Image.new('RGBA', (F * 4, F * 4), (0, 0, 0, 0))
    b = ImageDraw.Draw(body)
    b.rectangle([112, 36, 144, 60], fill=(120, 88, 40, 255))
    b.polygon([(128 - 46, 64), (128 + 46, 64), (128 + 66, 200), (128 + 86, 226), (128 - 86, 226), (128 - 66, 200)],
              fill=(176, 132, 58, 255), outline=OUTLINE)
    b.chord([128 - 46, 44, 128 + 46, 90], 180, 360, fill=(176, 132, 58, 255), outline=OUTLINE)
    b.polygon([(128 - 30, 70), (128 - 12, 70), (128 - 30, 210), (128 - 52, 210)], fill=(214, 176, 96, 255))  # highlight
    b.polygon([(128 + 40, 80), (128 + 52, 80), (128 + 72, 214), (128 + 58, 214)], fill=(134, 96, 40, 255))  # shade
    b.rectangle([128 - 86, 214, 128 + 86, 226], fill=(150, 110, 46, 255), outline=OUTLINE)
    b.ellipse([116, 220, 140, 244], fill=(80, 60, 30, 255), outline=OUTLINE)  # clapper
    body = body.rotate(angle, center=(128, 40), resample=Image.BICUBIC)
    big.alpha_composite(body)
    return big.resize((F, F), Image.LANCZOS)


def lamp():
    im = frame()
    glow = Image.new('RGBA', (F, F), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([14, 12, 50, 48], fill=(255, 210, 120, 70))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(5)))
    d = ImageDraw.Draw(im)
    brass, dark = (180, 140, 60, 255), (96, 70, 30, 255)
    d.line([(32, 6), (32, 14)], fill=dark, width=2)
    d.polygon([(24, 16), (40, 16), (36, 12), (28, 12)], fill=brass, outline=dark)
    d.rectangle([24, 16, 40, 40], outline=dark, width=2)
    d.rectangle([26, 18, 38, 38], fill=(255, 224, 150, 255))
    d.ellipse([29, 24, 35, 34], fill=(255, 246, 210, 255))
    d.rectangle([22, 40, 42, 44], fill=brass, outline=dark)
    d.rectangle([20, 44, 44, 48], fill=(120, 86, 52, 255), outline=dark)  # the sill
    return im


def cart():
    im = frame()
    shadow(im, (4, 54, 60, 63))
    d = ImageDraw.Draw(im)
    wood, mid, dark = (170, 124, 74, 255), (136, 96, 56, 255), (82, 56, 32, 255)
    d.line([(52, 40), (63, 50)], fill=dark, width=3)  # shaft
    d.rectangle([6, 22, 54, 44], fill=dark)
    for y in (24, 31, 38):
        d.rectangle([8, y, 52, y + 5], fill=wood if y != 31 else mid)
    # sacks of flour
    for x in (12, 26, 38):
        d.ellipse([x, 12, x + 12, 26], fill=(232, 224, 204, 255), outline=(150, 140, 120, 255))
    for cx in (16, 44):
        d.ellipse([cx - 10, 38, cx + 10, 58], fill=dark)
        d.ellipse([cx - 7, 41, cx + 7, 55], outline=wood, width=2)
        d.line([(cx - 6, 48), (cx + 6, 48)], fill=wood)
        d.line([(cx, 42), (cx, 54)], fill=wood)
    return im


def stone(sign=None):
    im = frame()
    shadow(im, (12, 54, 52, 63))
    big = Image.new('RGBA', (F * 4, F * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    face, light, dark = (150, 152, 148, 255), (178, 180, 172, 255), (104, 106, 104, 255)
    d.rounded_rectangle([60, 28, 196, 236], radius=56, fill=OUTLINE)
    d.rounded_rectangle([66, 34, 190, 230], radius=52, fill=face)
    d.rounded_rectangle([66, 34, 92, 230], radius=20, fill=light)
    d.rounded_rectangle([168, 34, 190, 230], radius=20, fill=dark)
    d.rectangle([52, 226, 204, 244], fill=dark, outline=OUTLINE, width=4)  # plinth
    # moss at the foot
    for x, y in ((72, 214), (90, 220), (150, 218), (176, 212)):
        d.ellipse([x, y, x + 18, y + 12], fill=(98, 128, 70, 255))
    if sign is not None:
        icon = Image.open(f'art-source/icons/{sign}.png').convert('RGBA').resize((96, 96), Image.LANCZOS)
        a = icon.getchannel('A')
        cut = Image.new('RGBA', icon.size, (70, 72, 74, 255))
        cut.putalpha(a)
        hi = Image.new('RGBA', icon.size, (200, 200, 192, 255))
        hi.putalpha(a)
        big.alpha_composite(hi, (82, 86))  # the lit lower edge of the cut
        big.alpha_composite(cut, (80, 82))
    im.alpha_composite(big.resize((F, F), Image.LANCZOS))
    return im


frames = [board(), bench(), bell(0), bell(14), lamp(), cart(), stone()] + [stone(s) for s in SIGNS]
sheet = Image.new('RGBA', (F * len(frames), F), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.alpha_composite(f, (i * F, 0))
sheet.save('art-source/objects.png')
print(len(frames), 'frames')
