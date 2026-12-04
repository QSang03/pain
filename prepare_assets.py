from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw
from shutil import copyfile
import numpy as np
import json

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / 'dist' / 'assets'
CATALOG = """Magellan|麦哲伦
Big Mom|夏洛特玲玲(觉醒)|Thức tỉnh
Ulti|润媞
Hawkins|霍金斯
Nami|和之国奈美|Wano
Marco|马尔高
Usopp|新世界撒谎布|Tân Thế Giới
Cavendish|凯文迪修
Mihawk|新世界米霍克|Tân Thế Giới
Yamato|大和
Chopper|新世界乔巴|Tân Thế Giới
Akainu|新世界赤犬|Tân Thế Giới
Tashigi|新世界塔希米|Tân Thế Giới
Crocodile|沙鳄鱼(觉醒)|Thức tỉnh
Brook|新世界布鲁克|Tân Thế Giới
O-Tama|小玉
Luffy|新世界路飞(觉醒)|Tân Thế Giới · Thức tỉnh
Râu Trắng|年轻白胡子|Thời trẻ
Carrot|凯罗特
Kozuki Oden|光月御殿
Trafalgar Law|罗
Franky|和之国弗兰奇|Wano
Jack|杰克
Usopp|和之国撒谎布|Wano
Râu Đen|新世界黑胡子|Tân Thế Giới
Monkey D. Garp|英雄戈普|Anh hùng
Pudding|布玲
Fujitora|藤虎
Shiryu|希流
Uta|乌塔
Perona|新世界佩罗娜|Tân Thế Giới
Zoro|和之国佐罗|Wano
Sengoku|大将战国|Đại tướng
Robin|和之国罗宾|Wano
Jinbe|和之国甚平|Wano
X Drake|德雷克
Chopper|和之国乔巴|Wano
Boa Hancock|推进城汉库珂(觉醒)|Impel Down · Thức tỉnh
King|烬
Bartolomeo|巴尔托洛梅奥
Rob Lucci|新世界鲁兹(觉醒)|Tân Thế Giới · Thức tỉnh
Marco|新世界马尔高|Tân Thế Giới
Doflamingo|多弗拉门戈
Aokiji|新世界青雉|Tân Thế Giới
Katakuri|卡塔库栗(觉醒)|Thức tỉnh
Luffy|和之国路飞|Wano
Smoker|新世界烟鬼|Tân Thế Giới
Queen|昆因
Sanji|和之国山智|Wano
Rayleigh|青年雷利|Thời trẻ
Kaido|龙人凯多|Dạng người rồng
Râu Đen|黑胡子
Cavendish|凯文迪修
Rayleigh|雷利
Franky|新世界弗兰奇|Tân Thế Giới
Kizaru|黄猿(觉醒)|Thức tỉnh"""

def markers(im, left, right):
    arr = np.asarray(im).astype('int16')
    w = im.width
    r, g, b = arr[:, round(w*left):round(w*right)].transpose(2, 0, 1)
    counts = ((b-r>46) & (g-r>18) & (b>115)).sum(1)
    ys = np.flatnonzero(counts >= max(2, int(w*.003)))
    return [int(group[0]) / w for group in np.split(ys, np.where(np.diff(ys)>2)[0]+1)
            if len(group) > w*.014]

def crop(im, box, factor=1.45):
    part = im.crop(tuple(round(value * im.width) for value in box))
    return part.resize(tuple(round(n*factor) for n in part.size), Image.Resampling.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=1.35, percent=115, threshold=3))

files = sorted((ROOT.parent / 'img').glob('*.jpg'))
assert len(files) == len(CATALOG.splitlines()) == 56
guides = []
for i, (source, row) in enumerate(zip(files, CATALOG.splitlines())):
    name, chinese, *variant = row.split('|')
    im = Image.open(source).convert('RGB')
    left = markers(im, 0, .045)
    middle = markers(im, .35, .40)
    bottom = min((y for y in middle if 1.45 < y < 1.65), key=lambda y: abs(y-1.555))
    bottom = {18:1.562, 32:1.567, 42:1.578}.get(i, bottom)
    top = next((y for y in left if .17 < y < .28), {1:.235, 19:.202, 36:.230}.get(i))
    assert top is not None, i
    gem = min((y for y in middle if 1.68 < y < 1.9), key=lambda y: abs(y-bottom-.22))
    scale = (bottom-top)/1.309
    info = bottom + .434*scale
    portrait_x = {4:.108, 18:.087, 19:.139, 36:.130, 52:.096}.get(i, .113)
    portrait = crop(im, (portrait_x-.065*scale, top-.16*scale, portrait_x+.065*scale, top-.03*scale), 2.3)
    folder = ASSETS / str(i+1)
    folder.mkdir(parents=True, exist_ok=True)
    copyfile(source, folder/'source.jpg')
    portrait.save(folder/'portrait.webp', quality=94)
    # Leave a shared gutter rather than risk trimming badges or skill costs.
    boxes = {
        'tree': (0, top-.005*scale, .825, bottom-.005*scale),
        'equipped': (.785, top-.005*scale, 1, top+.640*scale),
        'books': (.799 if i!=4 else .815, top+.704*scale, 1, top+1.175*scale),
        'gear': (.013, bottom+.047*scale, .346, info-.025*scale),
        'souls': (.36, bottom+.042*scale, 1, gem-.020*scale),
        'gems': (.36, gem+.041*scale, 1, info-.019*scale),
    }
    for section, box in boxes.items():
        crop(im, box).save(folder/f'{section}.webp', quality=92, method=4)
    guides.append(dict(id=i+1, name=name, chinese=chinese, variant=variant[0] if variant else '',
                       level=100 if i in (0,3,6,16,42,51,53) else 120,
                       build={7:'Bản 1',52:'Bản 2'}.get(i,'')))
(ROOT/'dist'/'guides.js').write_text('window.guides = '+json.dumps(guides, ensure_ascii=False, indent=2)+';\n', encoding='utf-8')

