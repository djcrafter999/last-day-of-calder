"""Builds the character sheets from the Universal LPC Spritesheet Character Generator.

Usage: python3 tools/make-characters.py [art-source/lpc-generator] [art-source/characters]

The generator repository (https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator)
is cloned into art-source/lpc-generator (git ignores art-source/):

    git clone --filter=blob:none --no-checkout --depth 1 <url> art-source/lpc-generator

Every layer is read from the generator's sheet_definitions, recoloured with its
palette_definitions, and stacked by zPos. A layer is used only if one of its
licenses is CC0, OGA-BY or CC-BY (no share-alike for characters:
docs/art-sources.md); the script stops on any other. It writes, per character,
<name>.png (walk: 4 rows of 9 64x64 frames, north, west, south, east; sitting
characters add the sit sheet's rows below) and credits.json with each layer's
authors and the license we use it under.
"""
import io
import json
import os
import subprocess
import sys

from PIL import Image

GEN = sys.argv[1] if len(sys.argv) > 1 else 'art-source/lpc-generator'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'art-source/characters'
OK = ('CC0', 'OGA-BY 3.0', 'OGA-BY 4.0', 'CC-BY 3.0', 'CC-BY 4.0')

# Each character: body type, skin, and layers as (definition, colour). The colour
# is a palette name of the layer's material, or a pre-coloured variant.
# docs/art-and-audio.md, Character style: one strong colour each.
CHARACTERS = {
    # The wakers: travel cloaks in muted colours (players).
    'character': ('male', 'light', [
        ('head/heads/human/heads_human_male', None), ('hair/short/hair_plain', 'chestnut'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'white'), ('torso/cape/cape_solid', 'bluegray'),
        ('headwear/neck/neck_capeclip', 'bluegray'),
        ('legs/pants/legs_pants', 'charcoal'), ('feet/boots/feet_boots_basic', 'brown'),
    ]),
    'tamsin': ('female', 'light', [
        ('head/heads/human/heads_human_female', None), ('hair/braids/hair_high_ponytail', 'redhead'),
        ('torso/shirts/torso_clothes_blouse_longsleeve', 'white'), ('legs/skirts/legs_skirts_plain', 'brown'),
        ('torso/aprons/torso_aprons_apron_full', 'red'), ('feet/shoes/feet_shoes_basic', 'brown'),
    ]),
    'elias': ('male', 'olive', [
        ('head/heads/human/heads_human_male_elderly', None), ('hair/bald/hair_balding', 'gray'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2_cardigan', 'forest'),
        ('legs/pants/legs_pants', 'brown'), ('feet/shoes/feet_shoes_basic', 'black'),
        ('headwear/accessories/glasses/facial_glasses_halfmoon', 'brass'),
    ]),
    'wren': ('female', 'light', [
        ('head/heads/human/heads_human_female', None), ('hair/long/hair_long_straight', 'dark_brown'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2_scoop', 'white'), ('legs/skirts/legs_skirts_plain', 'navy'),
        ('headwear/coverings/headbands/hat_headband_kerchief', 'yellow'), ('feet/shoes/feet_shoes_basic', 'brown'),
    ]),
    'hal': ('male', 'light', [
        ('head/heads/human/heads_human_male', None), ('hair/short/hair_plain', 'sandy'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'white'), ('torso/aprons/torso_aprons_apron', 'white'),
        ('legs/pants/legs_pants', 'tan'), ('feet/boots/feet_boots_basic', 'brown'),
    ]),
    'pryce': ('male', 'light', [
        ('head/heads/human/heads_human_male_gaunt', None), ('hair/short/hair_parted3', 'black'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2_buttoned', 'black'), ('headwear/neck/neck_cravat', 'white'),
        ('legs/pants/legs_pants', 'black'), ('feet/shoes/feet_shoes_basic', 'black'),
        ('headwear/hats/athwart/hat_bicorne_athwart_basic', 'black'),
    ]),
    'ned': ('teen', 'bronze', [
        ('head/heads/human/heads_human_male_small', None), ('hair/short/hair_cowlick', 'black'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'blue'), ('torso/waist/belt_sash', 'navy'),
        ('legs/pants/legs_pants', 'brown'), ('feet/boots/feet_boots_basic', 'brown'),
    ]),
    'osric': ('male', 'taupe', [
        ('head/heads/human/heads_human_male', None), ('hair/beards/beards_medium', 'dark_gray'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'yellow'), ('headwear/coverings/hoods/hat_hood_cloth', 'yellow'),
        ('legs/pants/legs_pants', 'charcoal'), ('feet/boots/feet_boots_basic', 'black'),
    ]),
    'maren': ('female', 'light', [
        ('head/heads/human/heads_human_female_elderly', None), ('hair/braids/hair_bangs_bun', 'white'),
        ('torso/shirts/torso_clothes_blouse_longsleeve', 'gray'), ('torso/cape/cape_solid', 'gray'),
        ('legs/skirts/legs_skirts_plain', 'charcoal'), ('feet/shoes/feet_shoes_basic', 'black'),
    ]),
    'ada': ('female', 'amber', [
        ('head/heads/human/heads_human_female', None), ('hair/curly/hair_curly_long', 'black'),
        ('torso/dresses/dress_bodice', 'purple'), ('legs/skirts/legs_skirt_belle', 'purple'), ('feet/shoes/feet_shoes_basic', 'black'),
    ]),
    'bess': ('child', 'light', [
        ('head/heads/human/heads_human_child', None), ('hair/long/hair_wavy_child', 'light_brown'),
        ('torso/shirts/torso_clothes_child_shirt', 'brown'), ('legs/skirts/legs_childskirts', 'maroon'),
    ]),
    'bram': ('child', 'light', [
        ('head/heads/human/heads_human_child', None), ('hair/long/hair_wavy_child', 'light_brown'),
        ('torso/shirts/torso_clothes_child_shirt', 'brown'), ('legs/pants/legs_childpants', 'brown'),
    ]),
    'pip': ('teen', 'light', [
        ('head/heads/human/heads_human_male_small', None), ('hair/spiky/hair_halfmessy', 'carrot'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2_cardigan', 'tan'), ('legs/pants/legs_pants', 'charcoal'),
        ('feet/boots/feet_boots_basic', 'black'),
    ]),
    'lettice': ('female', 'light', [
        ('head/heads/human/heads_human_female', None), ('hair/bob/hair_bob', 'blonde'),
        ('torso/shirts/torso_clothes_blouse_longsleeve', 'navy'), ('headwear/neck/neck_jabot', 'white'),
        ('legs/skirts/legs_skirts_plain', 'navy'), ('feet/shoes/feet_shoes_basic', 'black'),
    ]),
    'gideon': ('male', 'light', [
        ('head/heads/human/heads_human_male', None), ('hair/short/hair_curtains', 'red'), ('hair/beards/beards_winter', 'red'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'maroon'), ('torso/aprons/torso_aprons_apron', 'leather'),
        ('legs/pants/legs_pants', 'charcoal'), ('feet/boots/feet_boots_basic', 'black'),
    ]),
    'moll': ('female', 'light', [
        ('head/heads/human/heads_human_female', None), ('hair/long/hair_wavy', 'chestnut'),
        ('torso/shirts/torso_clothes_blouse_longsleeve', 'white'), ('torso/dresses/dress_bodice', 'green'), ('legs/skirts/legs_skirt_belle', 'forest'), ('feet/shoes/feet_shoes_basic', 'brown'),
    ]),
    'sedge': ('male', 'olive', [
        ('head/heads/human/heads_human_male_elderly', None), ('hair/long/hair_long_messy', 'gray'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'tan'), ('torso/aprons/torso_aprons_suspenders', 'brown'),
        ('legs/pants/legs_pants', 'walnut'), ('feet/boots/feet_boots_basic', 'brown'),
        ('headwear/hats/tricorne/hat_tricorne_stitched', 'brown'),
    ]),
    'crowd_market': ('female', 'bronze', [
        ('head/heads/human/heads_human_female', None), ('hair/braids/hair_bangs_bun', 'dark_brown'),
        ('torso/shirts/torso_clothes_tunic', 'tan'), ('legs/skirts/legs_skirts_plain', 'walnut'),
        ('torso/aprons/torso_aprons_apron_half', 'white'), ('feet/shoes/feet_shoes_basic', 'brown'),
    ]),
    'crowd_lowtown': ('male', 'taupe', [
        ('head/heads/human/heads_human_male', None), ('hair/bald/hair_buzzcut', 'dark_brown'),
        ('torso/shirts/longsleeve/torso_clothes_longsleeve2', 'bluegray'), ('legs/pants/legs_pants', 'gray'),
        ('feet/boots/feet_boots_basic', 'black'),
    ]),
}
# Elias and Wren on the hill bench the morning after: the same people, sitting.
SITTING = {'elias_mere': 'elias', 'wren_mere': 'wren'}


def git(*args, data=False):
    r = subprocess.run(['git', '-C', GEN, *args], capture_output=True, check=True)
    return r.stdout if data else r.stdout.decode()


FILES = set(git('ls-tree', '-r', '--name-only', 'HEAD', 'spritesheets', 'sheet_definitions', 'palette_definitions').split('\n'))
_cache = {}


def read(path, binary=False):
    if path not in _cache:
        _cache[path] = git('show', f'HEAD:{path}', data=True)
    return _cache[path] if binary else _cache[path].decode()


def definition(name):
    return json.loads(read(f'sheet_definitions/{name}.json'))


def palettes(material):
    meta = json.loads(read(f'palette_definitions/{material}/meta_{material}.json'))
    return json.loads(read(f'palette_definitions/{material}/{material}_ulpc.json')), meta['base']


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def recolor(im, material, colour):
    pals, base = palettes(material)
    if colour == base:
        return im
    src = [hexrgb(c) for c in pals[base]]
    dst = [hexrgb(c) for c in pals[colour]]
    table = dict(zip(src, dst))
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in table:
                px[x, y] = (*table[(r, g, b)], a)
    return im


def licence(defn, path):
    for c in defn.get('credits', []):
        if path.startswith('spritesheets/' + c['file'].rstrip('/')):
            for l in OK:
                if l in c['licenses']:
                    return c, l
            raise SystemExit(f'{path}: no CC0/OGA-BY/CC-BY license ({c["licenses"]})')
    raise SystemExit(f'{path}: no credits entry')


def layer_file(folder, anim, colour):
    """A layer's sheet for one animation: a pre-coloured variant, or the base to recolour."""
    for p in (f'spritesheets/{folder}{anim}/{colour}.png', f'spritesheets/{folder}{anim}.png'):
        if p in FILES:
            return p, p.endswith(f'/{colour}.png')
    return None, False


def compose(body, skin, layers, anim, credits):
    stack = []
    body_def = definition('body/body')
    stack.append((body_def['layer_1']['zPos'], body_def, body_def['layer_1'][body], 'body', skin))
    for name, colour in layers:
        d = definition(name)
        for key in sorted(k for k in d if k.startswith('layer_')):
            folder = d[key].get(body)
            if folder is None:
                raise SystemExit(f'{name}: no {body} layer')
            rec = d.get('recolors', {})
            material = rec.get('material') or rec.get('color_1', {}).get('material')
            stack.append((d[key]['zPos'], d, folder, material, skin if d.get('match_body_color') else colour))
    sheet = None
    for _, d, folder, material, colour in sorted(stack, key=lambda s: s[0]):
        path, coloured = layer_file(folder, anim, colour)
        if path is None:
            raise SystemExit(f'{folder}: no {anim} sheet')
        c, lic = licence(d, path)
        credits[c['file']] = {'authors': c['authors'], 'license': lic, 'urls': c.get('urls', [])}
        im = Image.open(io.BytesIO(read(path, True))).convert('RGBA')
        if not coloured and material is not None and colour is not None:
            im = recolor(im, material, colour)
        sheet = im if sheet is None else Image.alpha_composite(sheet, im.crop((0, 0, sheet.width, sheet.height)) if im.size != sheet.size else im)
    return sheet


def main():
    os.makedirs(OUT, exist_ok=True)
    credits = {}
    for name, (body, skin, layers) in CHARACTERS.items():
        walk = compose(body, skin, layers, 'walk', credits)
        walk.save(f'{OUT}/{name}.png')
        print(name, walk.size)
    for name, who in SITTING.items():
        body, skin, layers = CHARACTERS[who]
        sit = compose(body, skin, layers, 'sit', credits)
        sit.save(f'{OUT}/{name}.png')
        print(name, sit.size)
    # The Drowned Clockmaker: Elias, blue-white and translucent (art-and-audio.md).
    ghost = Image.open(f'{OUT}/elias.png').convert('RGBA')
    px = ghost.load()
    for y in range(ghost.height):
        for x in range(ghost.width):
            r, g, b, a = px[x, y]
            if a:
                v = (r * 3 + g * 6 + b) // 10
                px[x, y] = (min(255, 90 + v // 2), min(255, 150 + v // 2), 255, int(a * 0.7))
    ghost.save(f'{OUT}/drowned_clockmaker.png')
    with open(f'{OUT}/credits.json', 'w') as f:
        json.dump(credits, f, indent=1, sort_keys=True)


main()
