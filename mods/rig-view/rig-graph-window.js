const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const defaultWidth = 208;

export function graphWindowKey(connection, rig) {
  return [connection, rig].map(encodeURIComponent).join("/");
}

export function normalizeGraphWindow(value) {
  if (value?.v !== 1) return null;
  const state = { v: 1 };
  if (Number.isFinite(value.colW)) {
    const width = clamp(Math.round(value.colW), 188, 320);
    if (width !== defaultWidth) state.colW = width;
  }
  if (Number.isFinite(value.zoom)) {
    const zoom = value.zoom < 50 ? clamp(Math.round(value.zoom), 30, 50)
      : clamp(Math.round(value.zoom / 10) * 10, 50, 200);
    if (zoom !== 100) state.zoom = zoom;
  }
  if (Number.isFinite(value.areaH)) state.areaH = Math.max(200, Math.round(value.areaH));
  const ids = list => Array.isArray(list) ? [...new Set(list.filter(id => typeof id === "string" && id))] : [];
  const pods = ids(value.pods);
  if (pods.length) state.pods = pods;
  if (value.seats && typeof value.seats === "object" && !Array.isArray(value.seats)) {
    const seats = Object.entries(value.seats).map(([pod,list]) => [pod,ids(list)]).filter(([,list]) => list.length);
    if (seats.length) state.seats = Object.fromEntries(seats);
  }
  return Object.keys(state).length > 1 ? state : null;
}

export function fitGraphZoom(viewport, content) {
  const fit = Math.min(viewport.width / content.width, viewport.height / content.height) * 100;
  return fit < 50 ? clamp(Math.floor(fit), 30, 49) : clamp(Math.floor(fit / 10) * 10, 50, 200);
}

export function stepGraphZoom(zoom, direction) {
  return zoom < 50 ? direction>0 ? 50 : zoom : clamp(zoom + direction * 10, 50, 200);
}

export function graphWindowGeometry(viewport, content, zoom, pan) {
  const scale = zoom / 100;
  const dx = content.width * scale - viewport.width;
  const dy = content.height * scale - viewport.height;
  const geometry = {
    scale, max: { x: Math.max(0, dx), y: Math.max(0, dy) },
    inset: { x: Math.max(0, -dx / 2), y: Math.max(0, -dy / 2) },
    pan: { x: 0, y: 0 },
  };
  return panGraphWindow(geometry, pan);
}

export function panGraphWindow(geometry, delta) {
  return { ...geometry, pan: {
    x: clamp(geometry.pan.x + delta.x, 0, geometry.max.x),
    y: clamp(geometry.pan.y + delta.y, 0, geometry.max.y),
  }};
}

export function zoomGraphWindow(viewport, content, previous, zoom, pointer) {
  const next = graphWindowGeometry(viewport, content, zoom, { x: 0, y: 0 });
  const ratio = next.scale / previous.scale;
  return panGraphWindow(next, {
    x: (pointer.x + previous.pan.x - previous.inset.x) * ratio - pointer.x + next.inset.x,
    y: (pointer.y + previous.pan.y - previous.inset.y) * ratio - pointer.y + next.inset.y,
  });
}

export function scaleGraphWindow(layout, scale) {
  if (scale === 1) return layout;
  const box = ({ x, y, w, h, headerHeight, leftPad, rightPad, ...rest }) => ({
    ...rest, x: x * scale, y: y * scale, w: w * scale, h: h * scale,
    ...(rightPad == null ? {} : { rightPad: rightPad * scale }),
    ...(leftPad == null ? {} : { leftPad: leftPad * scale }),
    ...(headerHeight == null ? {} : { headerHeight: headerHeight * scale }),
  });
  const pods = layout.pods.map(box);
  const podById = new Map(pods.map(pod => [pod.id, pod]));
  const ent = Object.fromEntries(Object.entries(layout.ent).map(([id, entity]) =>
    [id, { ...box(entity), pod: podById.get(entity.pod?.id) }]));
  const points = path => path.map(([x, y]) => [x * scale, y * scale]);
  return {
    ...layout, pods, ent, width: layout.width * scale, height: layout.height * scale,
    brackets: layout.brackets.map(b => ({
      ...b, x: b.x * scale, end: b.end * scale, y: b.y * scale, titleHeight: b.titleHeight * scale,
    })),
    plans: layout.plans.map(({ink,...plan}) => ({
      ...plan, s: ent[plan.e.from], t: ent[plan.e.to], pts: points(plan.pts), routePoints: points(plan.routePoints),
    })),
  };
}
