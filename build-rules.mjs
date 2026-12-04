export function validBuild(body, skills, gems) {
  if (!body || !Array.isArray(body.slots) || body.slots.length !== 4 ||
      !Array.isArray(body.gems) || body.gems.length > 6) return false;
  const seen = new Set();
  for (const [index, slot] of body.slots.entries()) {
    if (slot === 'default' || slot === null) continue;
    const skill = skills.find(item => item.id === slot);
    const allowed = index === 3 ? ['ultimate'] : ['active', 'finisher'];
    if (!skill || seen.has(slot) || !allowed.includes(skill.type)) return false;
    seen.add(slot);
  }
  return new Set(body.gems).size === body.gems.length && body.gems.every(id => gems.has(id));
}
