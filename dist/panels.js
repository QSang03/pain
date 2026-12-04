const detail = window.guideDetails;
const gearSlots = ['Vũ khí', 'Áo / Giáp', 'Nhẫn / Vòng tay', 'Dây chuyền'];
const gearIcons = { triumph:24, fortress:12, gentleman:21, ranger:34, candy:37, wild:6 };
const sectionIcon = (id, kind, index) => `assets/${id}/${kind}-${index}.webp`;
const slotTypes = {
  1: ['Chủ động', 'Chủ động', 'Kết liễu', 'Tuyệt kỹ'],
  6: ['Chủ động', 'Chủ động', 'Chủ động', 'Tuyệt kỹ'],
};

function tiles(kind, items) {
  return `<ol class="build-items build-${kind}">${items.map(({label, meta, icon, rank}) =>
    `<li>${icon ? `<img src="${icon}" alt="" width="52" height="52">` : ''}<div>${meta ? `<small>${meta}</small>` : ''}
      <strong>${label}</strong></div>${rank ? `<span class="rank" aria-label="Ưu tiên ${rank}">${rank}</span>` : ''}</li>`).join('')}</ol>`;
}

function buildPanel(guide, kind) {
  const i = guide.id - 1;
  const editing = guideEditor.admin && guideDraft?.id === guide.id;
  const saved = editorialBuild(guide);
  if (kind === 'tree' && editing) return editableTree(guide);
  if (kind === 'equipped' && saved) return configuredSlots(guide, saved.slots, editing);
  if (kind === 'gems' && saved) return equipmentGems(guide, saved.gems, editing);
  if (kind === 'tree') return `<button type="button" class="skill-source" data-zoom-skill aria-label="Phóng to cây kỹ năng">
    <img src="${path(guide, 'tree-vi')}?v=5" alt="Cây kỹ năng của ${guide.name}, có nhãn tiếng Việt">
  </button>`;
  if (kind === 'gear') {
    const items = detail.GEAR_SETS[i].split('/');
    return tiles(kind, gearSlots.map((meta, index) => {
      const group = items.length === 1 ? items[0] : items[index];
      return {meta: `${meta} · Cấp ${guide.id === 6 ? 60 : 100}`, label: detail.GEAR_NAMES[group]?.[index] || detail.SPECIAL_GEAR[group],
        icon: sectionIcon(gearIcons[group] || guide.id, kind, index)};
    }));
  }
  if (kind === 'souls' || kind === 'gems') {
    const isGem = kind === 'gems';
    const codes = isGem ? detail.GEM_ROWS[i] : detail.SOUL_ORDER[i];
    const names = isGem ? detail.GEMS : detail.SOULS;
    return tiles(kind, [...codes].map((code, index) => ({
      label: names[code], rank: isGem ? index+1 : null,
      icon: `assets/${kind}/${code}.webp`,
    })));
  }
  if (kind === 'books') {
    const count = guide.id === 51 ? 120 : 105;
    return tiles(kind, ['Xanh lá', 'Xanh dương', 'Tím', 'Vàng'].map((color,index) => ({
      label:`${count} sách`, meta:color, icon:sectionIcon(1, kind, index),
    })));
  }
  return tiles(kind, detail.COST_ROWS[i].split(',').map((cost,index) => ({
    label: cost === '-' ? 'Ô trống' : `${cost} hồn ngọc`,
    meta:[`Ô kỹ năng ${index+1}`, slotTypes[guide.id]?.[index]].filter(Boolean).join(' · '),
    icon: cost === '-' ? null : sectionIcon(guide.id, 'skill-slot', index+1),
  })));
}
