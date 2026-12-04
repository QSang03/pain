"""Extract one image per item, excluding the original text and UI labels."""
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT.parent / 'trangbi'
OUTPUT = ROOT / 'dist' / 'assets' / 'equipment'

# Key: image filename suffix, set ID, and two artwork bands in source pixels.
HERO = [
    ('rc22', 'phao-dai', (82, 272), (308, 490)),
    ('7i24', 'tan-nhan', (106, 286), (326, 507)),
    ('pg17', 'du-hiep', (98, 286), (325, 508)),
    ('tu19', 'keo-duong', (96, 282), (317, 505)),
    ('qi16', 'chi-huy', (100, 300), (337, 518)),
    ('ec18', 'do-doc', (91, 270), (303, 493)),
    ('sq20', 'dung-khi', (109, 291), (331, 511)),
    ('am21', 'khoi-hanh', (85, 282), (315, 499)),
    ('pm23', 'vu-dung', (97, 280), (309, 503)),
    ('0435', 'man-dem', (99, 284), (328, 510)),
]

LEVEL_60 = [
    ('wu25', 'cam-ve-hoang-gia', (85, 262), (291, 463)),
    ('l626', 'cuong-da', (94, 258), (304, 453)),
    ('wg27', 'thuong-nhan', (87, 264), (297, 462)),
    ('xa28', 'hoang-kim', (76, 243), (282, 447)),
    ('6829', 'cong-tuoc', (83, 260), (288, 457)),
    ('ro30', 'ba-gia', (86, 259), (292, 460)),
    ('im31', 'xich-viem', (85, 254), (287, 454)),
    ('e032', 'tho-san', (75, 246), (282, 450)),
]

SCORED = [
    ('tm15', 'chien-tranh', (43, 140), (268, 371), False),
    ('veq7', 'thong-soai', (36, 141), (261, 371), True),
    ('xcm5', 'khai-hoan', (49, 178), (325, 451), True),
    ('ihi8', 'cong-huan', (41, 143), (267, 374), True),
    ('fmm6', 'bao-tau', (42, 142), (266, 368), True),
    ('ikg9', 'dai-chu-giao', (38, 141), (266, 372), True),
    ('ck10', 'thi-huyet', (38, 142), (268, 373), True),
    ('do12', 'xu-hinh', (39, 162), (297, 422), True),
    ('r211', 'lanh-chua', (41, 139), (270, 373), True),
]


def source(suffix):
    match, = SOURCE.glob(f'*{suffix}.jpg')
    with Image.open(match) as original:
        return original.convert('RGB')


def write_set(image, slug, boxes):
    folder = OUTPUT / slug
    folder.mkdir(parents=True, exist_ok=True)
    for slot, (x1, y1, x2, y2) in zip(('weapon', 'armor', 'hand', 'neck'), boxes, strict=True):
        assert 0 <= x1 < x2 <= image.width and 0 <= y1 < y2 <= image.height, (slug, slot)
        item = image.crop((x1, y1, x2, y2))
        item.thumbnail((340, 270), Image.Resampling.LANCZOS)
        item.save(folder / f'{slot}.webp', quality=93)


def grid(columns, upper, lower):
    return [(x1, y1, x2, y2) for y1, y2 in (upper, lower) for x1, x2 in columns]


for suffix, slug, upper, lower in HERO + LEVEL_60:
    image = source(suffix)
    columns = [(round(image.width * start), round(image.width * end))
               for start, end in ((.161, .346), (.645, .833))]
    write_set(image, slug, grid(columns, upper, lower))

for suffix, slug, upper, lower, hand_first in SCORED:
    image = source(suffix)
    columns = [(round(image.width * start), round(image.width * end))
               for start, end in ((.153, .326), (.665, .825))]
    boxes = grid(columns, upper, lower)
    if not hand_first:
        boxes[2], boxes[3] = boxes[3], boxes[2]
    write_set(image, slug, boxes)

for suffix, slug, boxes in [
    ('rk33', 'ho-tro', [(76, 370, 341, 720), (85, 56, 365, 340), (410, 452, 696, 691), (431, 70, 740, 370)]),
    ('qi34', 'sat-thuong-toc-do', [(101, 31, 373, 332), (430, 81, 749, 318), (50, 424, 347, 653), (396, 399, 709, 700)]),
]:
    image = source(suffix)
    scale = image.width / 768
    write_set(image, slug, [tuple(round(value * scale) for value in box) for box in boxes])
