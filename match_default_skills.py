from pathlib import Path
import cv2 as cv
import numpy as np
import json

ROOT = Path(__file__).resolve().parent / 'dist'
ASSETS = ROOT / 'assets'
MIN_SCORE = .76
MIN_MARGIN = .055
REVIEWED_SLOTS = {
    '13': {2: '4-4'}, '20': {1: '1-1'}, '24': {3: '2-1'},
    '31': {3: '6-2'}, '36': {1: '3-1', 3: '1-5', 4: '4-2'},
    '37': {3: '4-5'}, '50': {1: '1-1'}, '55': {2: '2-3', 3: '1-5'},
}

def load(path):
    image = cv.imread(str(path))
    if image is None:
        raise ValueError(f'Missing skill image: {path}')
    return image

def score(tree, skill, slot):
    h, w = tree.shape[:2]
    x, y = skill['x']*w/100, skill['y']*h/100
    radius = skill['width']*w*0.47/100
    region = cv.getRectSubPix(tree, (round(radius*2.16),) * 2, (x, y))
    image = cv.resize(region, (96, 96), interpolation=cv.INTER_AREA)
    results = [
        cv.matchTemplate(image, cv.resize(slot[26:79,26:79], (size,size)), cv.TM_CCOEFF_NORMED).max()
        for size in (49, 53, 57, 61)
    ]
    return float(max(results))

def match():
    catalog = json.loads((ROOT/'skill-catalog.json').read_text(encoding='utf-8'))
    mappings = {}
    counts = [0,0]
    for guide, skills in catalog.items():
        folder = ASSETS/guide
        tree = load(folder/'tree-vi.webp')
        matches = []
        for index in range(1,5):
            reviewed = REVIEWED_SLOTS.get(guide, {}).get(index)
            if reviewed:
                matches.append(reviewed)
                counts[1] += 1
                continue
            slot = load(folder/f'skill-slot-{index}.webp')
            allowed = ('ultimate',) if index == 4 else ('active','finisher')
            ranking = sorted(((score(tree, item, slot),item['id'],item['type']) for item in skills), reverse=True)
            eligible = [entry for entry in ranking if entry[2] in allowed]
            best, second = (eligible + [(0,None,None),(0,None,None)])[:2]
            margin = best[0]-second[0]
            consistent = ranking and ranking[0][0]-best[0] < .06 and best[1] not in matches
            accepted = bool(consistent and (best[0] >= MIN_SCORE and margin >= MIN_MARGIN or
                                            best[0] >= .62 and margin >= .18))
            matches.append(best[1] if accepted else None)
            counts[accepted] += 1
        mappings[guide] = matches
    print(f'{counts[1]} confidently matched slots; {counts[0]} empty or ambiguous slots left unmarked.')
    (ROOT/'default-skill-slots.js').write_text(
        'const defaultSkillSlots = '+json.dumps(mappings,separators=(',', ':'))+';\n',encoding='utf-8')

if __name__ == '__main__':
    match()
