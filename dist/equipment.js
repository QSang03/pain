const equipmentLevels = [60, 80, 100];
const equipmentSlots = [
  ['weapon', 'Vũ khí'], ['armor', 'Phòng cụ'],
  ['hand', 'Phụ kiện tay'], ['neck', 'Phụ kiện cổ'],
];
const formatEquipmentScore = new Intl.NumberFormat('vi-VN');
let equipmentQuery = '';

function equipmentCard(set) {
  const loadout = !set.two;
  const items = equipmentSlots.map(([slot, category], index) => {
    const item = set.items[index];
    const name = loadout ? `${item} tốc độ` : `${item} ${set.name}`;
    const upgrade = set.upgrades ? set.upgrades[index] : (set.scores ? 20 : null);
    const score = set.scores?.[index];
    return `<li class="equipment-item">
      <button class="equipment-image" type="button" data-zoom-item aria-label="Phóng to ${name}">
        <img src="assets/equipment/${set.id}/${slot}.webp" alt="${name}" loading="lazy">
      </button>
      <div class="equipment-item-caption">
        <span>${category}</span><strong>${name}${upgrade ? ` +${upgrade}` : ''}</strong>
        ${score ? `<small>Điểm trang bị: ${formatEquipmentScore.format(score)}</small>` : ''}
      </div>
    </li>`;
  }).join('');
  return `<article class="equipment-card" aria-labelledby="set-${set.id}">
    <header class="equipment-card-title">
      <div><p>${loadout ? 'Gợi ý phối đồ' : 'Bộ Anh Hùng'}</p><h2 id="set-${set.id}">${set.name}</h2></div>
      <span class="equipment-level-badge">Cấp ${set.level}</span>
    </header>
    <ul class="equipment-items">${items}</ul>
    ${loadout ? '' : `<dl class="equipment-bonuses" aria-label="Hiệu ứng khi mặc đủ bộ">
      <div><dt>Đủ 2 món</dt><dd>${set.two}</dd></div>
      <div><dt>Đủ 4 món</dt><dd>${set.four}</dd></div>
    </dl>`}
    ${set.note ? `<p class="equipment-note">${set.note}</p>` : ''}
  </article>`;
}

function renderEquipment(level) {
  document.title = `Trang bị cấp ${level} · Hải Trình Guide`;
  main.innerHTML = `<section class="equipment-page shell" aria-labelledby="equipment-title">
    <header class="equipment-intro">
      <div><p class="eyebrow">Burning Will</p><h1 id="equipment-title" tabindex="-1">Trang bị</h1>
      <p>Tra cứu từng món và hiệu ứng khi mặc đủ bộ.</p></div>
      <img src="assets/equipment/khai-hoan/weapon.webp" width="145" height="120" alt="">
    </header>
    <div class="equipment-toolbar">
      <nav class="equipment-levels" aria-label="Cấp trang bị">
        ${equipmentLevels.map(value => `<a href="#trang-bi/${value}"${value === level ? ' aria-current="page"' : ''}>Cấp ${value}</a>`).join('')}
      </nav>
      <label class="search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Tìm bộ trang bị" placeholder="Tìm bộ trang bị…"></label>
    </div>
    <p class="equipment-count" role="status"></p>
    <div class="equipment-list"></div>
  </section>`;

  const input = main.querySelector('input');
  const count = main.querySelector('.equipment-count');
  const list = main.querySelector('.equipment-list');
  input.value = equipmentQuery;
  const update = () => {
    equipmentQuery = input.value;
    const query = normalize(equipmentQuery).trim();
    const results = equipmentSets.filter(set => set.level === level &&
      normalize(`${set.name} ${set.items.join(' ')} ${set.two ?? ''} ${set.four ?? ''}`).includes(query));
    count.textContent = `${results.length} ${level === 80 ? 'bộ và gợi ý phối đồ' : 'bộ trang bị'}`;
    list.innerHTML = results.length ? results.map(equipmentCard).join('')
      : `<p class="equipment-empty">Không tìm thấy trang bị phù hợp ở cấp ${level}.</p>`;
  };
  input.addEventListener('input', update);
  update();
}
