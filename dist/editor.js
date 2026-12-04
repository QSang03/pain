const guideEditor = { admin: false, builds: {}, skills: {}, gems: [], setupNotice: '' };
const skillTypes = { active: 'Chủ động', finisher: 'Kết liễu', ultimate: 'Tuyệt kỹ' };
let guideDraft = null;
let pickedSkill = null;
let gemPosition = null;

async function editorRequest(url, method = 'GET', data) {
  const options = { method, cache: 'no-store' };
  if (method !== 'GET') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(data ?? {});
  }
  const response = await fetch(url, options);
  if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error('Chưa kết nối máy chủ guide.');
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Không thể kết nối máy chủ guide.');
  return result;
}

function currentGuide() {
  const id = Number(location.hash.match(/^#guide\/(\d+)$/)?.[1]);
  return guides.find(guide => guide.id === id);
}

function editorialBuild(guide) {
  return guideDraft?.id === guide.id ? guideDraft : guideEditor.builds[guide.id];
}

function skillLabel(skill) {
  return `${skillTypes[skill.type]} · Cấp ${skill.level} · Nhánh ${skill.column}`;
}

function skillThumbnail(guide, skill) {
  const x = (skill.x - skill.width / 2) * 100 / (100 - skill.width);
  const y = (skill.y - skill.height / 2) * 100 / (100 - skill.height);
  return `<span class="chosen-skill-icon" aria-hidden="true" style="background-image:url('${path(guide, 'tree-vi')}?v=5');background-size:${10000 / skill.width}% ${10000 / skill.height}%;background-position:${x}% ${y}%"></span>`;
}

function displayedSkillId(guide, slot, index) {
  return slot === 'default' ? defaultSkillSlots[guide.id]?.[index] : slot;
}

function markedTree(guide, slots, editing) {
  const carried = new Map();
  const skills = guideEditor.skills[guide.id] || [];
  const costs = detail.COST_ROWS[guide.id - 1].split(',');
  slots.forEach((slot, index) => {
    const id = displayedSkillId(guide, slot, index);
    if (id && (slot !== 'default' || costs[index] !== '-') && !carried.has(id)) carried.set(id, index + 1);
  });
  const markers = skills.filter(skill => editing || carried.has(skill.id)).map(skill => {
    const position = `left:${skill.x}%;top:${skill.y}%;width:${skill.width}%;height:${skill.height}%`;
    const number = carried.get(skill.id);
    const badge = number ? `<span class="skill-slot-badge">${number}</span>` : '';
    const label = `${skillLabel(skill)}${number ? ` · Đang mang ở ô ${number}` : ''}`;
    if (!editing) return `<span class="skill-equipped-marker" style="${position}" title="${label}" aria-label="${label}">${badge}</span>`;
    return `<button type="button" class="skill-hotspot${number ? ' skill-equipped-marker' : ''}" draggable="true"
      data-skill="${skill.id}" aria-pressed="false" title="${label}" aria-label="Chọn ${label}"
      style="${position}">${badge}</button>`;
  }).join('');
  const plot = `<span class="editable-tree" data-tree-plot><img src="${path(guide, 'tree-vi')}?v=5" alt="Cây kỹ năng ${guide.name}">${markers}</span>`;
  const missing = slots.some((slot, index) => slot === 'default' && costs[index] !== '-' && !skills.some(skill => skill.id === displayedSkillId(guide, slot, index)));
  return `${editing ? plot : `<button type="button" class="skill-source" data-zoom-skill aria-label="Phóng to cây kỹ năng">${plot}</button>`}
    ${editing ? '<p class="editor-hint">Kéo kỹ năng được viền vào ô đích. Trên điện thoại, chạm kỹ năng rồi chạm ô muốn đặt.</p>' : ''}
    ${carried.size ? '<p class="skill-tree-key">Số trên cây là ô đang mang theo.</p>' : ''}
    ${missing && skills.length ? '<p class="skill-tree-key">Một số ô gốc chưa đối chiếu chắc chắn nên không đánh dấu.</p>' : ''}`;
}

function configuredSlots(guide, slots, editing) {
  const available = guideEditor.skills[guide.id] || [];
  const costs = detail.COST_ROWS[guide.id - 1].split(',');
  return `<ol class="configured-slots">${slots.map((slot, index) => {
    const skill = available.find(item => item.id === displayedSkillId(guide, slot, index));
    const defaultFilled = slot === 'default' && costs[index] !== '-';
    const content = `${defaultFilled ? `<img src="${sectionIcon(guide.id, 'skill-slot', index + 1)}" alt="">` : skill ? skillThumbnail(guide, skill) : ''}
      <span><small>Ô kỹ năng ${index + 1}</small><strong>${skill ? skillLabel(skill) : defaultFilled ? `${costs[index]} hồn ngọc · ${slotTypes[guide.id]?.[index] || 'Bản gốc'}` : 'Ô trống'}</strong>${skill && defaultFilled ? `<small>${costs[index]} hồn ngọc · Bản gốc</small>` : ''}</span>`;
    return editing ? `<li class="configured-slot"><button type="button" data-slot="${index}" class="slot-target">${content}</button>
      ${slot !== null ? `<button type="button" class="editor-clear" data-clear-slot="${index}" aria-label="Bỏ kỹ năng ô ${index + 1}">×</button>` : ''}</li>`
      : `<li class="configured-slot">${content}</li>`;
  }).join('')}</ol>${editing ? '<p class="editor-hint">Ô 1–3: Chủ động hoặc Kết liễu. Ô 4: chỉ Tuyệt kỹ.</p>' : ''}`;
}

function equipmentGems(guide, selected, editing) {
  const length = editing ? 6 : selected.length;
  if (!length) return '<p>Chưa chọn ngọc.</p>';
  return `<ol class="build-items build-gems editable-gems">${Array.from({ length }, (_, index) => {
    const gem = guideEditor.gems.find(item => item.id === selected[index]);
    if (!gem && !editing) return '';
    const content = `${gem ? `<img src="${gem.image}" alt="" width="42" height="42">` : ''}
      <span><small>Ưu tiên ${index + 1}</small><strong>${gem?.name ?? 'Chọn ngọc'}</strong>${gem ? `<small class="gem-info">${gem.info}</small>` : ''}</span>`;
    return `<li>${editing ? `<button type="button" data-gem-index="${index}" class="gem-target">${content}</button>` : content}</li>`;
  }).join('')}</ol>`;
}

function editorToolbar(guide) {
  if (!guideEditor.admin) return '';
  return guideDraft?.id === guide.id
    ? '<div class="editor-toolbar"><strong>Đang sửa bản nháp</strong><button type="button" data-editor="save">Lưu guide</button><button type="button" data-editor="cancel">Hủy</button><p id="editor-message" role="status"></p></div>'
    : '<div class="editor-toolbar"><button type="button" data-editor="edit">Chỉnh sửa guide</button></div>';
}

function refreshEditorPanels(guide, kinds) {
  kinds.forEach(kind => {
    const content = main.querySelector(`#${kind} .panel-content`);
    if (content) content.innerHTML = buildPanel(guide, kind);
  });
}

function editorMessage(message) {
  const status = main.querySelector('#editor-message');
  if (status) status.textContent = message;
}

function chooseSlot(guide, index, skillId) {
  if (!guideEditor.admin || guideDraft?.id !== guide.id || !skillId) return;
  const skill = guideEditor.skills[guide.id]?.find(item => item.id === skillId);
  if (!skill || (index === 3 ? skill.type !== 'ultimate' : skill.type === 'ultimate')) {
    editorMessage(index === 3 ? 'Ô 4 chỉ nhận Tuyệt kỹ.' : 'Ô 1–3 chỉ nhận Chủ động hoặc Kết liễu.');
    return;
  }
  guideDraft.slots = guideDraft.slots.map((slot, slotIndex) => displayedSkillId(guide, slot, slotIndex) === skillId ? null : slot);
  guideDraft.slots[index] = skillId;
  pickedSkill = null;
  refreshEditorPanels(guide, ['tree', 'equipped']);
  main.querySelector(`[data-slot="${index}"]`)?.focus({ preventScroll: true });
  editorMessage(`Đã đặt kỹ năng vào ô ${index + 1}.`);
}

function openGemPicker(index) {
  gemPosition = index;
  const dialog = document.querySelector('#gem-picker');
  dialog.querySelector('h2').textContent = `Chọn ngọc · Ưu tiên ${index + 1}`;
  const search = dialog.querySelector('input');
  search.value = '';
  const render = () => {
    const query = normalize(search.value).trim();
    const list = guideEditor.gems.filter(item => normalize(`${item.name} ${item.info}`).includes(query));
    dialog.querySelector('.gem-library').innerHTML = list.map(gem => `<button type="button" data-gem="${gem.id}">
      <img src="${gem.image}" alt="" width="42" height="42"><span><strong>${gem.name}</strong><small>${gem.info}</small></span></button>`).join('') || '<p>Không tìm thấy ngọc.</p>';
  };
  search.oninput = render;
  dialog.querySelector('[data-remove-gem]').hidden = !guideDraft.gems[index];
  render();
  dialog.showModal();
}

function bindGuideEditor() {
  const authButton = document.querySelector('#guide-auth');
  const login = document.querySelector('#guide-login');
  const gemPicker = document.querySelector('#gem-picker');
  const updateAuth = () => { authButton.textContent = guideEditor.admin ? 'Đăng xuất' : 'Đăng nhập'; };
  authButton.addEventListener('click', async () => {
    if (guideEditor.admin) {
      try {
        await editorRequest('api/logout', 'POST');
        guideEditor.admin = false;
        guideDraft = null;
        pickedSkill = null;
        updateAuth();
        const guide = currentGuide();
        if (guide) renderGuide(guide);
      } catch (error) { alert(error.message); }
      return;
    }
    const status = login.querySelector('[role="status"]');
    status.textContent = guideEditor.setupNotice;
    login.querySelector('input[type="password"]').value = '';
    login.showModal();
  });
  login.querySelector('form[data-login]').addEventListener('submit', async event => {
    event.preventDefault();
    const status = login.querySelector('[role="status"]');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await editorRequest('api/login', 'POST', data);
      guideEditor.admin = true;
      guideEditor.setupNotice = '';
      updateAuth();
      login.close();
      const guide = currentGuide();
      if (guide) renderGuide(guide);
    } catch (error) { status.textContent = error.message; }
  });
  gemPicker.addEventListener('click', event => {
    const button = event.target.closest('button');
    const guide = currentGuide();
    if (!guideEditor.admin || !guide || guideDraft?.id !== guide.id) return;
    if (button?.dataset.gem) {
      const index = Math.min(gemPosition, guideDraft.gems.length);
      const existing = guideDraft.gems.indexOf(button.dataset.gem);
      if (existing !== -1 && existing !== index) {
        const previous = guideDraft.gems[index];
        if (previous) guideDraft.gems[existing] = previous;
        else guideDraft.gems.splice(existing, 1);
      }
      guideDraft.gems[Math.min(index, guideDraft.gems.length)] = button.dataset.gem;
    } else if (button?.hasAttribute('data-remove-gem')) guideDraft.gems.splice(gemPosition, 1);
    else return;
    gemPicker.close();
    refreshEditorPanels(guide, ['gems']);
  });
  main.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || !guideEditor.admin) return;
    const guide = currentGuide();
    if (!guide) return;
    switch (button.dataset.editor) {
      case 'edit': {
        const saved = guideEditor.builds[guide.id];
        guideDraft = { id: guide.id, slots: [...(saved?.slots || Array(4).fill('default'))],
          gems: [...(saved?.gems || detail.GEM_ROWS[guide.id - 1])] };
        pickedSkill = null;
        renderGuide(guide);
        return;
      }
      case 'cancel':
        guideDraft = null;
        pickedSkill = null;
        renderGuide(guide);
        return;
      case 'save': {
        if (guideDraft?.id !== guide.id) return;
        const { slots, gems } = guideDraft;
        button.disabled = true;
        try {
          guideEditor.builds[guide.id] = await editorRequest(`api/builds/${guide.id}`, 'PUT', { slots, gems });
          if (guideDraft?.id === guide.id) guideDraft = null;
          pickedSkill = null;
          if (currentGuide()?.id === guide.id) renderGuide(guide);
        } catch (error) { editorMessage(error.message); button.disabled = false; }
        return;
      }
    }
    if (guideDraft?.id !== guide.id) return;
    if (button.dataset.skill) {
      pickedSkill = button.dataset.skill;
      main.querySelectorAll('[data-skill]').forEach(node => node.setAttribute('aria-pressed', String(node === button)));
      editorMessage('Đã chọn kỹ năng. Chọn ô đích để đặt.');
    } else if (button.hasAttribute('data-slot')) {
      if (pickedSkill) chooseSlot(guide, Number(button.dataset.slot), pickedSkill);
      else editorMessage('Chọn một kỹ năng từ cây trước.');
    } else if (button.hasAttribute('data-clear-slot')) {
      guideDraft.slots[Number(button.dataset.clearSlot)] = null;
      refreshEditorPanels(guide, ['tree', 'equipped']);
    } else if (button.hasAttribute('data-gem-index')) openGemPicker(Number(button.dataset.gemIndex));
  });
  main.addEventListener('dragstart', event => {
    const skill = event.target.closest('[data-skill]');
    if (!skill || !guideEditor.admin || !guideDraft) return;
    event.dataTransfer.setData('text/plain', skill.dataset.skill);
    event.dataTransfer.effectAllowed = 'copy';
    pickedSkill = skill.dataset.skill;
  });
  main.addEventListener('dragover', event => {
    if (!guideEditor.admin || !guideDraft || !event.target.closest('[data-slot]')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  main.addEventListener('drop', event => {
    const slot = event.target.closest('[data-slot]');
    const guide = currentGuide();
    if (!slot || !guide || !guideEditor.admin || guideDraft?.id !== guide.id) return;
    event.preventDefault();
    chooseSlot(guide, Number(slot.dataset.slot), event.dataTransfer.getData('text/plain'));
  });
  Promise.allSettled([editorRequest('api/builds'), editorRequest('skill-catalog.json'), editorRequest('gem-catalog.json')])
    .then(([request, skills, gems]) => {
      if (skills.status === 'fulfilled') guideEditor.skills = skills.value;
      if (gems.status === 'fulfilled') guideEditor.gems = gems.value;
      if (request.status === 'rejected') guideEditor.setupNotice = request.reason.message;
      else {
      const state = request.value;
      const setupNotice = state.configured ? '' : state.setup === 'cloudflare'
        ? 'Chưa có mật khẩu quản trị. Đặt secret GUIDE_ADMIN_PASSWORD trong Cloudflare Pages và triển khai lại.'
        : 'Chưa có mật khẩu quản trị. Dùng lệnh node server.mjs --setup-admin.';
      Object.assign(guideEditor, { admin: state.isAdmin, builds: state.builds, setupNotice });
      }
      updateAuth();
      const guide = currentGuide();
      if (guide) renderGuide(guide);
    });
}
