const GEAR_NAMES = {
  triumph: ['Kiếm Khải Hoàn', 'Áo Khải Hoàn', 'Nhẫn Khải Hoàn', 'Dây chuyền Khải Hoàn'],
  fortress: ['Súng vàng Thành Lũy', 'Áo giáp vàng Thành Lũy', 'Nhẫn Thành Lũy', 'Dây chuyền Thành Lũy'],
  gentleman: ['Trượng Quý Ông', 'Lễ phục Quý Ông', 'Nhẫn Quý Ông', 'Dây chuyền Quý Ông'],
  ranger: ['Thương Du Hiệp', 'Áo Du Hiệp', 'Nhẫn Du Hiệp', 'Dây chuyền Du Hiệp'],
  candy: ['Trượng Kẹo', 'Áo Kẹo', 'Nhẫn Kẹo', 'Dây chuyền Kẹo'],
  wild: ['Đao Hoang Dã', 'Áo choàng Cuồng Dã', 'Vòng tay Cuồng Dã', 'Dây chuyền Cuồng Dã'],
};
const SPECIAL_GEAR = {
  gun: 'Súng Chiến Đấu', ruby: 'Nhẫn Hồng Phỉ Thúy', pearl: 'Dây chuyền Châu Hoa',
  crown: 'Vương miện vàng', rose: 'Dây chuyền Hoa Hồng', night: 'Đao Dạ Mạc', nightChain: 'Dây chuyền Dạ Mạc',
};
const GEAR_SETS = `
gun/gentleman/ruby/pearl fortress fortress triumph triumph wild gentleman triumph
candy/fortress/fortress/candy ranger candy fortress gentleman triumph gentleman ranger
triumph ranger triumph triumph gentleman fortress fortress triumph
triumph fortress candy gentleman triumph fortress triumph ranger
fortress ranger fortress triumph candy triumph triumph fortress
triumph candy gentleman triumph/triumph/triumph/rose triumph ranger fortress triumph
triumph triumph triumph gun/crown/ruby/pearl triumph gentleman gentleman night/triumph/triumph/nightChain
`.trim().split(/\s+/);
const SOULS = {
  b: 'Đỡ đòn', h: 'Sinh lực', t: 'Độ bền', a: 'Tấn công', s: 'Tốc độ', m: 'Chính xác',
  d: 'Phòng thủ', c: 'Chí mạng', x: 'Sát thương chí mạng', e: 'Né tránh',
  n: 'Nguyên tố', r: 'Kháng tính', p: 'Phá đỡ đòn',
};
const SOUL_ORDER = `
bhta bsmh stbh shmx snam samh sach exas
tdbs esca tdhs bsax smac seax sxca xmcs
sxah xcbs sanx sxap csah bsdh shdb sacm
esmh dbhs emhs sxma xeas sema sxah sacx
hdst bsda smhb sadx btms smea xads nhbs
sxea sxmc shac srac sxem sbca sedh sxna
sacr xeas saxp hedb saxc sach sbah sarc
`.trim().split(/\s+/);
const GEMS = {
  h:'Sinh lực', b:'Đỡ đòn', k:'Kháng chí mạng', a:'Tấn công', d:'Phòng thủ', m:'Chính xác',
  p:'Xuyên giáp', c:'Chí mạng', s:'Tốc độ', r:'Kháng tính', u:'Nhanh nhẹn', f:'Cường kiện',
  x:'Kháng sát thương chí mạng', y:'Sát thương chí mạng', z:'Sát thương thuộc tính',
  q:'Phá đỡ đòn', e:'Né tránh', g:'Hồi máu', v:'Định mệnh', w:'Báo thù', n:'Nộ khí', j:'Chính nghĩa', l:'Trị liệu',
};
const GEM_ROWS = `
hbkadm pcadsh sdbhrk ufxhs cyapsz cypdas sachyp cypazs
bapdqs cypeas kdhrgs xcypas cypasx xcypas cxypas cypazs
ufvwas cypams cypazs cqypns cyhams xdbsrh dhrkbg cypasq
paqmsh brkdsa sklgea cjpams cypaes pdbams pazcsy xcypas
lgbrks adsrmp dbksrh pdbasr dbrslk cypesa cyazqs rhsdek
cypeas lsgmcy shacmy cypazs pcysad xcypas adbkrs cypazs
xcypas cyzhas fusayw hebdrk cypasz sachym dbasrk cyxpzs
`.trim().split(/\s+/);
const COST_ROWS = `
2,5,5,0 5,5,5,0 2,2,0,0 2,2,2,0 5,5,5,0 2,5,3,0 2,3,3,0 3,5,5,0
5,5,5,0 5,5,5,0 5,2,2,0 10,10,10,0 5,5,5,0 5,5,7,0 5,5,3,0 8,5,7,0
4,3,-,0 10,10,10,0 5,3,5,0 5,3,5,0 5,2,3,0 2,5,3,0 5,5,5,0 2,2,2,0
5,5,10,0 5,2,2,0 4,4,4,0 5,5,3,0 5,5,4,0 5,3,3,0 5,5,5,0 5,5,10,0
5,5,10,0 1,3,7,0 10,5,5,0 3,7,4,0 3,4,3,0 5,5,3,0 4,6,6,0 3,5,3,0
5,5,5,0 3,5,5,0 3,5,5,0 5,5,3,0 3,5,5,0 8,8,8,0 5,5,-,0 5,4,5,0
3,3,3,- 5,5,5,0 10,10,-,0 3,5,-,0 3,5,5,0 3,5,8,0 2,5,5,0 5,3,5,0
`.trim().split(/\s+/);
window.guideDetails = { GEAR_NAMES, SPECIAL_GEAR, GEAR_SETS, SOULS, SOUL_ORDER, GEMS, GEM_ROWS, COST_ROWS };

