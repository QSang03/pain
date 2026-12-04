const main = document.querySelector('#main');
const zoom = document.querySelector('#zoom');
const guides = window.guides;
const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const sorted = [...guides].sort((a, b) => a.name.localeCompare(b.name, 'vi') || a.id - b.id);
const state = { query: '', variant: 'all', sort: 'name' };
const path = (guide, kind) => `assets/${guide.id}/${kind}.webp`;
const showOriginalPortraits = new URLSearchParams(location.search).get('avatar') === 'original';
const portraitPath = guide => showOriginalPortraits
  ? path(guide, 'portrait')
  : `assets/${guide.id}/portrait-restored.jpg`;
const sourcePath = guide => `assets/${guide.id}/source.jpg`;
const subtitle = guide => [guide.variant, guide.build].filter(Boolean).join(' · ');
const displayName = guide => [guide.name, subtitle(guide)].filter(Boolean).join(' — ');

function card(guide) {
  return `<a class="character" href="#guide/${guide.id}" aria-label="${displayName(guide)}">
    <div class="character-art"><img src="${portraitPath(guide)}" alt="" loading="lazy" width="104" height="104"><small>${guide.level}</small></div>
    <div class="character-body"><strong>${guide.name}</strong><span>${subtitle(guide) || 'Bản thường'}</span></div></a>`;
}

function renderIndex() {
  document.title = 'Hải Trình Guide · Cẩm nang tướng Burning Will';
  const featured = [guides[45], guides[30], guides[24]];
  main.innerHTML = `
    <section class="hero">
      <div class="shell hero-inner">
        <div class="hero-copy"><p class="eyebrow"><span></span> BURNING WILL</p><h1>Cẩm nang<br><em>Hải Trình.</em></h1><p>Tra cứu cách cộng kỹ năng, chọn ngọc và lên trang bị cho từng phiên bản tướng.</p><a class="primary" href="#tuong">Khám phá tướng</a></div>
        <div class="hero-art" aria-hidden="true"><div class="orbit"></div><span class="compass">✦</span>${featured.map(guide => `<img src="${portraitPath(guide)}" alt="" width="160" height="160">`).join('')}</div>
      </div>
    </section>
    <section class="shell directory" id="tuong" aria-labelledby="directory-title">
      <div class="directory-title"><div><p class="eyebrow">TRA CỨU</p><h2 id="directory-title">Danh sách tướng</h2></div><p id="count" aria-live="polite"></p></div>
      <div class="toolbar"><label class="search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Tìm tên tướng…" aria-label="Tìm tên tướng"></label><select aria-label="Sắp xếp"><option value="name">Tên A–Z</option><option value="reverse">Tên Z–A</option><option value="level">Cấp cao trước</option></select></div>
      <div class="filters" aria-label="Lọc phiên bản">${[['all','Tất cả'],['Wano','Wano'],['Tân Thế Giới','Tân Thế Giới'],['Thức tỉnh','Thức tỉnh'],['other','Phiên bản khác']].map(([value,label]) => `<button type="button" data-filter="${value}">${label}</button>`).join('')}</div>
      <div class="grid" id="cards"></div>
    </section>`;
  const search = main.querySelector('input');
  const sort = main.querySelector('select');
  search.value = state.query;
  sort.value = state.sort;
  search.addEventListener('input', () => { state.query = search.value; renderCards(); });
  sort.addEventListener('change', () => { state.sort = sort.value; renderCards(); });
  main.querySelector('.filters').addEventListener('click', event => {
    if (event.target.dataset.filter) {
      state.variant = event.target.dataset.filter;
      renderCards();
    }
  });
  renderCards();
}

function renderCards() {
  const query = normalize(state.query).trim();
  const results = sorted.filter(guide => {
    const searchable = normalize(`${guide.name} ${guide.chinese} ${subtitle(guide)}`);
    const match = state.variant === 'all' || (state.variant === 'other'
      ? !/Wano|Tân Thế Giới|Thức tỉnh/.test(guide.variant)
      : guide.variant.includes(state.variant));
    return match && query.split(/\s+/).every(word => searchable.includes(word));
  });
  if (state.sort === 'reverse') results.reverse();
  if (state.sort === 'level') results.sort((a,b) => b.level - a.level);
  main.querySelector('#count').textContent = `${results.length} / ${guides.length} guide`;
  main.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', state.variant === button.dataset.filter));
  main.querySelector('#cards').innerHTML = results.length ? results.map(card).join('') : '<p class="empty">Không tìm thấy tướng phù hợp. Thử tên hoặc phiên bản khác.</p>';
}

const sections = [
  ['tree', 'Cây kỹ năng', 'Điểm cộng và liên kết kỹ năng theo từng mốc cấp.'],
  ['equipped', 'Kỹ năng mang theo', 'Bốn ô kỹ năng được dùng cho phương án này.'],
  ['books', 'Sách kỹ năng', 'Số sách cần phân bổ theo từng loại.'],
  ['gear', 'Trang bị đề xuất', 'Bộ trang bị dùng trong phương án.'],
  ['souls', 'Phụ hồn đề xuất', 'Các ô phụ hồn nên lắp.'],
  ['gems', 'Ngọc đề xuất', 'Thứ tự ưu tiên từ trái sang phải.'],
];

function panel(guide, [kind, label, description]) {
  return `<section class="panel panel-${kind}" id="${kind}"><h2>${label}</h2><p>${description}</p>
    <div class="panel-content">${buildPanel(guide, kind)}</div></section>`;
}

function renderGuide(guide) {
  document.title = `${displayName(guide)} · Hải Trình Guide`;
  const related = guides.filter(item => item.name === guide.name && item !== guide);
  main.innerHTML = `<div class="shell detail">
    <a class="back" href="#tuong">‹ Danh sách tướng</a>
    <div class="profile"><img src="${portraitPath(guide)}" alt="" width="120" height="120"><div>
      <p class="eyebrow">${subtitle(guide) || 'GUIDE TƯỚNG'}</p><h1 id="guide-title" tabindex="-1">${guide.name}</h1><p class="profile-meta">Cấp ${guide.level}</p></div></div>
    ${related.length ? `<nav class="related" aria-label="Guide khác của tướng">Guide khác: ${related.map(item => `<a href="#guide/${item.id}">${subtitle(item) || 'Bản thường'}</a>`).join('')}</nav>` : ''}
    <nav class="jump" aria-label="Các mục trong guide"><button data-jump="tree">Kỹ năng</button><button data-jump="gear">Trang bị</button><button data-jump="souls">Phụ hồn</button><button data-jump="gems">Ngọc</button><a class="source-link" href="${sourcePath(guide)}" target="_blank" rel="noopener">Mở ảnh gốc đầy đủ</a></nav>
    ${editorToolbar(guide)}
    <div class="guide-layout">${panel(guide, sections[0])}<div class="guide-side">${sections.slice(1).map(section => panel(guide, section)).join('')}</div></div>
    <p class="source-note">Ảnh gốc giữ nguyên mọi chi tiết, gồm các nhánh kỹ năng và ghi chú của tác giả. Tên kỹ năng không được ghi trong ảnh gốc.</p>
  </div>`;
}

function renderRoute() {
  if (guideDraft && currentGuide()?.id !== guideDraft.id) {
    guideDraft = null;
    pickedSkill = null;
  }
  const equipment = location.hash.match(/^#trang-bi(?:\/(60|80|100))?$/);
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === (equipment ? 'equipment' : 'guides')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (equipment) {
    renderEquipment(Number(equipment[1] || 100));
    window.scrollTo(0, 0);
    main.querySelector('h1').focus({ preventScroll: true });
    return;
  }
  const id = location.hash.match(/^#guide\/(\d+)$/)?.[1];
  const guide = guides.find(item => item.id === Number(id));
  if (guide) {
    renderGuide(guide);
    window.scrollTo(0, 0);
    main.querySelector('h1').focus({ preventScroll: true });
  } else {
    if (!main.querySelector('#tuong')) renderIndex();
    if (location.hash === '#tuong') document.querySelector('#tuong').scrollIntoView();
    else window.scrollTo(0, 0);
  }
}
main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.matches('[data-zoom-skill], [data-zoom-item]')) {
    zoom.querySelector('.zoom-content').replaceChildren(button.querySelector('[data-tree-plot], img').cloneNode(true));
    zoom.showModal();
  }
    if (button?.dataset.jump) document.getElementById(button.dataset.jump).scrollIntoView({behavior:'smooth'});
});
zoom.addEventListener('click', event => { if (event.target === zoom) zoom.close(); });
zoom.addEventListener('keydown', event => { if (event.key === 'Escape') zoom.close(); });
window.addEventListener('hashchange', renderRoute);
renderRoute();
bindGuideEditor();


