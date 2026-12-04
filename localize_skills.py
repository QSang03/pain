from pathlib import Path
import json
import numpy as np
import cv2 as cv
from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parent / 'dist' / 'assets'
FONT = Path('C:/Windows/Fonts/segoeuib.ttf')
LEVELS = [1, 5, 10, 20, 30, 40, 50, 60, 80, 100]
TYPES = ['Ch\u1ee7 \u0111\u1ed9ng', 'B\u1ecb \u0111\u1ed9ng', 'Tr\u1ea1ng th\u00e1i',
         'Thi\u00ean ph\u00fa', 'Tuy\u1ec7t k\u1ef9', 'K\u1ebft li\u1ec5u']

def asset(guide, kind, width):
    im = Image.open(ASSETS / str(guide) / f'{kind}.webp').convert('RGB')
    return im.resize((width, round(im.height*width/im.width)), Image.Resampling.LANCZOS)

def circles(im, low, high, spacing, threshold):
    gray = cv.cvtColor(np.asarray(im), cv.COLOR_RGB2GRAY)
    found = cv.HoughCircles(cv.medianBlur(gray, 5), cv.HOUGH_GRADIENT, 1, spacing,
                           param1=85, param2=threshold, minRadius=low, maxRadius=high)
    return [] if found is None else sorted(map(tuple, found[0]), key=lambda pos:pos[1])

def fit(values, start, step, rows, shift, drift):
    best, score = (start,step), -1
    coords = np.array(values)
    for a in range(start-shift,start+shift+1):
        for d in range(step-drift,step+drift+1):
            r = np.min(abs(coords[:,None]-(a+d*np.arange(rows))),axis=1)
            quality = np.exp(-(r/5)**2).sum() - .012*abs(d-step)
            if quality > score:
                best, score = (a,d),quality
    return best

def chart(guide):
    im = asset(guide, 'tree', 800)
    candidates = [(x,y,r) for x,y,r in circles(im,25,47,64,27) if 147<x<750]
    x0, dx = fit([x for x,y,r in candidates],183,122,5,36,9)
    y0, dy = fit([y for x,y,r in candidates],95,round(im.height/10.62),10,18,9)
    return im, x0,dx,y0,dy

def badge(arr, x,y, spacing):
    # The badge overlaps the bottom of the circular artwork.
    half = round(spacing*.203)
    y1, y2 = round(y+spacing*.165), round(y+spacing*.352)
    return arr[y1:y2,x-half:x+half], (x-half,y1,x+half,y2)

def descriptor(patch):
    patch = cv.resize(patch,(45,20),interpolation=cv.INTER_AREA)
    gray = cv.cvtColor(patch, cv.COLOR_RGB2GRAY)
    # Compare the bright strokes, not the surrounding artwork.
    gray = gray.astype('float32')
    strokes = gray - cv.GaussianBlur(gray,(0,0),1.5)
    middle = strokes[4:16,8:37]
    return middle / (np.linalg.norm(middle)+1e-5)

def tone(patch):
    r,g,b = patch.astype(np.int16).transpose(2,0,1)
    coverage = {
        'blue': ((g-r>10)&(b-r>6)).mean(),
        'red': ((r-g>45)&(g-b<19)&(r<193)&(g<105)).mean(),
        'orange': ((r-g>26)&(g-b>15)&(r<195)).mean(),
    }
    group = max(coverage, key=coverage.get)
    if coverage['red'] > .22:
        group = 'red'
    return group if coverage[group] > .13 else None

# Reference badges transcribed from the source, across several resolutions.
REFERENCES = {
    1: [[(0,0)],[(0,2)],[(1,0)],[(3,1)],[(3,2)],[(3,4)]],
    45: [[(0,1),(0,3),(1,0),(1,4),(6,2)],[(0,4),(1,2),(3,2),(6,4),(7,1),(8,3),(9,1)],
         [(1,1),(1,3),(2,4),(3,0),(3,1),(3,3),(5,0),(5,1),(5,3)],
         [(2,2),(3,4),(4,2),(5,4),(6,0),(7,3),(8,0),(9,4)],[(4,1),(4,3)],[(2,1),(2,3)]],
    51: [[(0,3),(0,4),(3,2),(3,3),(3,4),(6,1),(6,2),(6,3)],
         [(0,1),(2,0),(2,2),(5,0),(7,0),(8,4),(9,2)],
         [(1,3),(1,4),(4,2),(4,3),(7,2),(7,3),(7,4)],
         [(1,1),(3,0),(4,4),(5,3),(6,0),(8,0),(8,1),(9,4)],[(2,4),(3,1),(6,4)],[]],
}
templates = [[] for _ in TYPES]
for guide, groups in REFERENCES.items():
    ref,x0,dx,y0,dy = chart(guide)
    pixels = np.asarray(ref)
    for kind, positions in enumerate(groups):
        for row,col in positions:
            for yshift in (-2,0,2):
                tile,_ = badge(pixels,x0+dx*col,y0+dy*row+yshift,dy)
                templates[kind].append(descriptor(tile))

colors = dict(blue='#285866',red='#7b292f',orange='#844817')
catalog = {}
for guide in range(1,57):
    im,x0,dx,y0,dy = chart(guide)
    pixels = np.array(im)
    end_x = min(im.width, round(x0+4*dx+.59*dx))
    skills = []
    draw = ImageDraw.Draw(im)
    beige = '#f2e6c7'
    cover_x = round(x0-.51*dx)
    draw.rectangle((0,0,cover_x,im.height),fill=beige)
    draw.rectangle((0,0,im.width,round(y0-.51*dy)),fill=beige)
    lvl_font = ImageFont.truetype(str(FONT),round(dy*.185))
    badge_font = ImageFont.truetype(str(FONT),max(10,round(dy*.106)))
    for row, level in enumerate(LEVELS):
        y = y0+dy*row
        draw.text((cover_x//2,y),f'C\u1ea5p {level}',font=lvl_font,fill='#382a20',anchor='mm')
        for col in range(5):
            x = x0+dx*col
            patch, box = badge(pixels,x,y,dy)
            group = tone(patch)
            if group is None:
                continue
            options = {'blue':[1,2],'red':[3],'orange':[0,4,5]}[group]
            target = descriptor(patch)
            checked = REFERENCES.get(guide, [])
            known = next((k for k, positions in enumerate(checked) if (row,col) in positions), None)
            kind = known if known is not None else max(
                options, key=lambda k: max(np.sum(target*sample) for sample in templates[k])
            )
            if kind in (0, 4, 5):
                skills.append({
                    'id': f'{row + 1}-{col + 1}', 'type': {0: 'active', 4: 'ultimate', 5: 'finisher'}[kind],
                    'level': level, 'column': col + 1, 'x': round(100*x/end_x, 3),
                    'y': round(100*y/im.height, 3),
                    'width': round(100*dx*.72/end_x, 3), 'height': round(100*dy*.82/im.height, 3),
                })
            left, top, right, lower = box
            padding = round(dy*.067)
            draw.rounded_rectangle((left-padding,top-3,right+padding,lower+3),
                                   radius=4,fill=colors[group])
            draw.text(((box[0]+box[2])/2,(box[1]+box[3])/2),TYPES[kind],font=badge_font,fill='#fff6dc',anchor='mm')
    catalog[str(guide)] = skills
    im.crop((0,0,end_x,im.height)).save(ASSETS/str(guide)/'tree-vi.webp',quality=94)

    im = asset(guide,'equipped',160)
    found = [(x,y,r) for x,y,r in circles(im,27,45,60,20) if 31<x<100]
    expected_y = [im.height*(.168+.18*i) for i in range(4)]
    for i,expected in enumerate(expected_y):
        nearby = [(x,y,r) for x,y,r in found if abs(y-expected)<im.height*.08]
        if nearby:
            x,y,r = min(nearby,key=lambda pos:abs(pos[1]-expected))
        else:
            x,y,r = (np.median([p[0] for p in found]) if found else 55),expected,38
        radius = 46
        crop = Image.new('RGB', (2*radius, 2*radius), '#f2e6c7')
        crop.paste(im, (radius-round(x), radius-round(y)))
        if guide in (1,6):
            # Preserve the icon; replace the label attached to its lower edge.
            hand = ImageDraw.Draw(crop)
            hand.rounded_rectangle((radius*.34,radius*1.51,radius*1.66,radius*2),
                                   radius=4,fill='#844817')
        crop.resize((108,108),Image.Resampling.LANCZOS).save(ASSETS/str(guide)/f'skill-slot-{i+1}.webp',quality=94)
(ASSETS.parent/'skill-catalog.json').write_text(json.dumps(catalog, separators=(',', ':'))+'\n', encoding='utf-8')
print('Localized 56 skill trees and generated skill catalog and 224 slot images.')
