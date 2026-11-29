const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function dragStarted(start, pointer) {
  return distance(start, pointer) >= 4;
}

export function landingSlot(slots, pointer, current) {
  const old = slots[current];
  if (!old) return current;
  const bound = distance(old, pointer) - 24;
  let best = current;
  let nearest = bound;
  for (const [index, slot] of slots.entries()) {
    const length = distance(slot, pointer);
    if (index !== current && length <= bound && (best === current || length < nearest)) {
      best = index;
      nearest = length;
    }
  }
  return best;
}

export function moveGraphBlock(blocks, member, target) {
  const from = blocks.findIndex(block => block.includes(member));
  if (from < 0 || target < 0 || target >= blocks.length || target === from) return blocks.flat();
  const moved = [...blocks];
  const [block] = moved.splice(from, 1);
  moved.splice(target, 0, block);
  return moved.flat();
}

export function reconcileGraphOrder(authored, custom) {
  if (!Array.isArray(custom)) return [...authored];
  const allowed = new Set(authored);
  const result = [...new Set(custom.filter(id => allowed.has(id)))];
  if (!result.length) return [...authored];
  const present = new Set(result);
  for (const [index, id] of authored.entries()) {
    if (present.has(id)) continue;
    const before = authored[index - 1];
    const after = authored.slice(index + 1).find(peer => present.has(peer));
    const at = present.has(before) ? result.indexOf(before) + 1
      : after === undefined ? result.length : result.indexOf(after);
    result.splice(at, 0, id);
    present.add(id);
  }
  return result;
}

export function graphSeatBlocks(pod, links) {
  const ids = pod.seats.map(seat => seat.lid);
  const members = new Set(ids);
  const outgoing = new Map(), incoming = new Map();
  for (const { from, to } of links) {
    if (!members.has(from) || !members.has(to) || from === to) continue;
    if (!outgoing.has(from)) outgoing.set(from, new Set());
    if (!incoming.has(to)) incoming.set(to, new Set());
    outgoing.get(from).add(to);
    incoming.get(to).add(from);
  }
  const next = id => {
    const successors = outgoing.get(id);
    if (successors?.size !== 1) return null;
    const [target] = successors;
    return incoming.get(target)?.size === 1 ? target : null;
  };
  const previous = id => {
    const predecessors = incoming.get(id);
    if (predecessors?.size !== 1) return null;
    const [source] = predecessors;
    return next(source) === id ? source : null;
  };
  const blocks = [], assigned = new Set();
  for (const id of ids) {
    if (assigned.has(id)) continue;
    let root = id;
    const seen = new Set([root]);
    while (previous(root) && !seen.has(previous(root))) {
      root = previous(root);
      seen.add(root);
    }
    const block = [];
    for (let member = root; member && !assigned.has(member); member = next(member)) {
      block.push(member);
      assigned.add(member);
    }
    blocks.push(block);
  }
  return blocks;
}
