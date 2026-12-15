import { Vector3 } from 'three';

// 只調整遠景的 CSS2D 名牌。所有位置仍從遊戲裡原本的島座標投影。
export function mapLabels(layer, islands, pile, owner) {
  // 靠上緣的兩島先找空位，名牌下面再放作業和島主標籤。
  const upper = (island) => island.id === 'learn' || island.id === 'stage';
  const labels = [...islands].sort((a, b) => Number(upper(b)) - Number(upper(a))).map((island) => island.nameplate);
  labels.push(pile, owner);
  const hud = [...(layer.closest('.app')?.querySelectorAll('.hud, .mini-board, .bottom') || [])];
  const sizes = new Map();
  const at = new Vector3();
  let overview = false;
  let bounds,
    panels = [];

  // 手機轉向、字型載入或解鎖時重算尺寸，鏡頭移動時不逐幀讀取 DOM。
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.offsetWidth) sizes.set(target, { w: target.offsetWidth, h: target.offsetHeight });
    }
    bounds = layer.getBoundingClientRect();
    panels = hud
      .map((el) => el.getBoundingClientRect())
      .filter((rect) => rect.width && rect.height)
      .map((rect) => ({
        x: rect.left - bounds.left + rect.width / 2,
        y: rect.top - bounds.top + rect.height / 2,
        w: rect.width,
        h: rect.height,
      }));
  });
  for (const element of [layer, ...hud, ...labels.map((label) => label.element)]) observer.observe(element);

  function place(camera, distance) {
    const far = distance > 54;
    if (overview !== far) {
      layer.classList.toggle('map-view', far);
      overview = far;
      if (!far) for (const label of labels) label.center.set(0.5, 0.5);
    }
    if (!far || !bounds) return;
    const taken = panels.slice();
    for (const label of labels) {
      const size = sizes.get(label.element);
      if (!size || !label.visible || label.element.hidden) continue;
      at.setFromMatrixPosition(label.matrixWorld).project(camera);
      const x = (at.x + 1) * bounds.width * 0.5;
      const y = (1 - at.y) * bounds.height * 0.5;
      const { w, h } = size;
      label.center.set(0.5, 0.5);
      if (x < 0 || x > bounds.width || y < 0 || y > bounds.height || Math.abs(at.z) > 1) continue;
      // 優先原位，碰到其他名牌才往四周找最近的空位。
      let best = Infinity,
        bx = x,
        by = y;
      for (const dy of [0, -0.55, 0.55, -1.1, 1.1, -1.65, 1.65, -2.2, 2.2]) {
        for (const dx of [0, -0.3, 0.3, -0.6, 0.6, -0.9, 0.9, -1.2, 1.2]) {
          const px = Math.min(bounds.width - w / 2 - 4, Math.max(w / 2 + 4, x + dx * w));
          const py = y + dy * (h + 6);
          const cost = (px - x) ** 2 + (py - y) ** 2;
          if (cost >= best || py < h / 2 || py > bounds.height - h / 2) continue;
          if (taken.some((r) => Math.abs(px - r.x) < (r.w + w) / 2 + 4 && Math.abs(py - r.y) < (r.h + h) / 2 + 5)) continue;
          best = cost;
          bx = px;
          by = py;
        }
        if (best === 0) break;
      }
      label.center.set(0.5 + (x - bx) / w, 0.5 + (y - by) / h);
      taken.push({ x: bx, y: by, w, h });
    }
  }
  return { place, dispose: () => observer.disconnect() };
}
