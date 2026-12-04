"""Re-cut the shared soul and gem icons at their centers in the guide artwork."""
from pathlib import Path

from PIL import Image

ASSETS = Path(__file__).resolve().parent / 'dist' / 'assets'

# Guide number and center in an 89 px tall reference preview.
ICONS = {
    'souls': {
        'b': (12, 32, 28), 'h': (1, 128, 28), 't': (1, 224, 28),
        'a': (24, 127, 28), 's': (24, 32, 28), 'm': (24, 317, 28),
        'd': (34, 220, 28), 'c': (24, 222, 28), 'x': (12, 316, 28),
        'e': (52, 124, 28), 'n': (5, 139, 28), 'r': (44, 132, 28),
        'p': (51, 316, 28),
    },
    'gems': {
        'h': (52, 29, 25), 'b': (52, 146, 25), 'k': (52, 325, 25),
        'a': (12, 265, 24), 'd': (52, 206, 25), 'm': (30, 268, 25),
        'p': (12, 206, 24), 'c': (12, 88, 24), 's': (12, 325, 24),
        'r': (52, 265, 25), 'u': (4, 28, 24), 'f': (4, 88, 24),
        'x': (12, 29, 24), 'y': (12, 147, 24), 'z': (53, 327, 24),
        'q': (24, 324, 24), 'e': (52, 88, 25), 'g': (23, 329, 24),
        'v': (17, 148, 24), 'w': (17, 207, 24), 'n': (20, 284, 24),
        'j': (28, 81, 24), 'l': (37, 269, 25),
    },
}

for kind, references in ICONS.items():
    folder = ASSETS / kind
    folder.mkdir(exist_ok=True)
    radius = 27 if kind == 'souls' else 22
    for code, (guide, x, y) in references.items():
        with Image.open(ASSETS / str(guide) / f'{kind}.webp') as original:
            rate = original.height / 89
            bounds = tuple(round(point * rate) for point in (x-radius, y-radius, x+radius, y+radius))
            if not (0 <= bounds[0] < bounds[2] <= original.width and 0 <= bounds[1] < bounds[3] <= original.height):
                raise ValueError(f'{kind}/{code}: {bounds} outside {original.size}')
            icon = original.crop(bounds).resize((112,112), Image.Resampling.LANCZOS)
            icon.save(folder / f'{code}.webp', quality=95)
