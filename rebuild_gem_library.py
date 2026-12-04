"""Build the gem picker inventory from the provided Vietnamese gem chart."""
from pathlib import Path
import json
from PIL import Image

root = Path(__file__).resolve().parent
dist = root/'dist'
folder = dist/'assets'/'gem-library'
folder.mkdir(parents=True, exist_ok=True)
reference, = (root.parent/'ngoc').glob('*.jpg')
image = Image.open(reference).convert('RGB')
columns = [
    [('rage-kill','Hồi nộ','Hạ địch hồi 9 điểm nộ.'),
     ('y','Sát thương chí mạng','Tăng 4,3% sát thương chí mạng.'),
     ('j','Chính nghĩa','Tăng 3,5% sát thương lên Hải Tặc.'),
     ('p','Xuyên thấu','Giảm 52 điểm phòng thủ của mục tiêu.'),
     ('m','Chính xác','Tăng 35 điểm chính xác.'),
     ('r','Kháng tính','Tăng 9% kháng mọi thuộc tính.'),
     ('x','Kháng sát thương chí mạng','Tăng 4,3% kháng sát thương chí mạng.'),
     ('z','Sát thương thuộc tính','Tăng 4% sát thương thuộc tính.')],
    [('d','Phòng ngự','Tăng 80 điểm phòng ngự.'),
     ('q','Phá kích','Tăng 36 điểm phá kích.'),
     ('g','Hồi máu','Hồi 630 máu sau khi hạ địch.'),
     ('c','Chí mạng','Tăng 26 điểm chí mạng.'),
     ('b','Chặn đòn','Tăng 36 điểm chặn đòn.'),
     ('e','Né đòn','Tăng 35 điểm né.'),
     ('k','Kháng chí mạng','Tăng 26 điểm kháng chí mạng.'),
     ('h','Sinh mệnh','Tăng 970 máu.')],
    [('a','Công kích','Tăng 80 điểm tấn công.'),
     ('n','Nộ khí','Tăng 4,5 điểm nộ ban đầu.'),
     ('victory','Thắng lợi','Khi chiến thắng, hồi 525 máu.'),
     ('leech','Hấp huyết','Chuyển 1,4% sát thương gây ra thành máu bản thân.'),
     ('l','Trị thương','Tăng 9% lượng hồi máu.'),
     ('recovery','Hồi phục','Hồi 210 máu mỗi lượt.'),
     ('s','Tốc độ','Ảnh nguồn không ghi mức tăng tốc độ.'),
     ('navy','Khô lâu','Tăng 3,5% sát thương lên Hải Quân.')],
]
rows = [(0,68),(76,143),(148,212),(220,285),(293,354),(359,423),(432,496),(501,571)]
data = []
for (left,right), entries in zip([(0,79),(433,513),(754,834)], columns, strict=True):
    for (top,bottom), (key,name,info) in zip(rows, entries, strict=True):
        points = (left*image.width/1080,top*image.height/571,right*image.width/1080,bottom*image.height/571)
        image.crop(tuple(round(point) for point in points)).save(folder/f'{key}.webp',quality=94)
        data.append(dict(id=key,name=name,info=info,image=f'assets/gem-library/{key}.webp'))
for key,name in [('u','Nhanh nhẹn'),('f','Cường kiện'),('v','Định mệnh'),('w','Báo thù')]:
    data.append(dict(id=key,name=name,info='Ngọc đã có trong các guide gốc.',image=f'assets/gems/{key}.webp'))
(dist/'gem-catalog.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
