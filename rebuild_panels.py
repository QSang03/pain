from pathlib import Path
import json
import cv2 as cv
import numpy as np
from PIL import Image, ImageFilter

DIST = Path(__file__).resolve().parent / 'dist'
ASSETS = DIST / 'assets'

def load(guide, name):
    return Image.open(ASSETS / str(guide) / f'{name}.webp').convert('RGB')

def tile(im, box):
    return im.crop(tuple(round(value) for value in box)).resize((96, 96), Image.Resampling.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=.75, percent=80, threshold=4))

def slots(guide, kind, centers, size, source=None):
    im = load(source or guide, kind)
    for i, (x, y) in enumerate(centers):
        scaled = size * im.width
        tile(im, (x*im.width-scaled/2, y*im.height-scaled/2,
                  x*im.width+scaled/2, y*im.height+scaled/2)).save(
            ASSETS / str(guide) / f'{kind}-{i}.webp', quality=94)

def grid_axis(coords, start, step, count, start_slack=16):
    candidates = [(a, d) for a in range(start-start_slack, start+start_slack+1)
                  for d in range(step-5, step+6)]
    def score(pair):
        start, delta = pair
        residual = np.min(abs(np.asarray(coords)[:, None] - (start+delta*np.arange(count))), axis=1)
        return np.sum(np.exp(-(residual/4)**2)) - .015*abs(delta-step)
    start, delta = max(candidates, key=score)
    return [start + delta*i for i in range(count)]

# Cross-checked grids where low contrast obscures empty cells and fine links.
VERIFIED_ROWS = {
    39: ['13','034','123','024','024','13','13','024','23','1'],
    41: ['024','0134','13','01234','024','13','13','0134','13','0134'],
    51: ['134','134','024','01234','234','03','01234','234','014','24'],
    56: ['13','024','134','0123','0234','1234','0124','134','124','03'],
}

def tree(guide):
    base = load(guide, 'tree')
    im = base.resize((500, round(base.height*500/base.width)), Image.Resampling.LANCZOS)
    a = np.asarray(im)
    gray = cv.cvtColor(a, cv.COLOR_RGB2GRAY)
    circles = cv.HoughCircles(cv.medianBlur(gray, 5), cv.HOUGH_GRADIENT, 1, 35,
                              param1=86, param2=23, minRadius=13, maxRadius=25)
    hits = [] if circles is None else [(float(x), float(y)) for x,y,_ in circles[0] if 83 < x < 477]
    xs = grid_axis([x for x,_ in hits], 117, 81, 5, start_slack=27) if hits else [116,197,278,359,440]
    ys = grid_axis([y for _,y in hits], 35, round(im.height/9.97), 10) if hits else [36+80*r for r in range(10)]
    dims = {}
    for row, y in enumerate(ys):
        for col, x in enumerate(xs):
            checked = VERIFIED_ROWS.get(guide)
            region = a[y-18:y+13, x-13:x+13].astype(int)
            dark = (region[:,:,0]<176) | (region[:,:,1]<157) | (region[:,:,2]-region[:,:,0]>18)
            if checked:
                if str(col) not in checked[row]:
                    continue
            elif dark.mean() < .29:
                continue
            dims[row,col] = (x,y)
    edges = []
    for (row,col),(x,y) in dims.items():
        for horizontal in (True,False):
            forward = sorted((r,c) for r,c in dims
                             if (horizontal and r==row and c>col) or (not horizontal and c==col and r>row))
            if not forward:
                continue
            x2,y2 = dims[forward[0]]
            band = gray[y-6:y+7,x+31:x2-27].min(axis=0) if horizontal else gray[y+31:y2-28,x-6:x+7].min(axis=1)
            if len(band) and np.mean(band < 115) >= .70:
                edges.append([row,col,*forward[0]])

    atlas = Image.new('RGB',(5*100,10*100),'#1a292d')
    points = Image.new('RGB',(5*52,10*52),'#1a292d')
    for (r,c),(x,y) in dims.items():
        factor = base.width/500
        atlas.paste(tile(base, ((x-19)*factor,(y-23)*factor,(x+19)*factor,(y+14)*factor)).resize((100,100)),
                    (100*c,100*r))
        points.paste(tile(base, ((x+14)*factor,(y-36)*factor,(x+39)*factor,(y-11)*factor)).resize((52,52)),
                     (52*c,52*r))
    folder = ASSETS / str(guide)
    atlas.save(folder/'tree-icons.webp',quality=93)
    points.save(folder/'tree-points.webp',quality=92)
    return dict(nodes=list(dims), edges=edges)

trees = []
for guide in range(1,57):
    slots(guide, 'gear', [(.237,.181),(.714,.181),(.237,.667),(.714,.667)], .32)
    slots(guide, 'souls', [(.078+i*.263,.26) for i in range(4)], .125)
    slots(guide, 'gems', [(.080+i*.164,.25) for i in range(6)], .115)
    slots(guide, 'equipped', [(.23,.087+i*.217) for i in range(4)], .40)
    trees.append(tree(guide))
slots(1, 'books', [(.25,.11+i*.249) for i in range(4)], .42)
(DIST / 'trees.js').write_text('window.guideTrees = '+json.dumps(trees,separators=(',',':'))+';\n',encoding='utf-8')
print('guide counts:', [(len(t['nodes']),len(t['edges'])) for t in trees])
