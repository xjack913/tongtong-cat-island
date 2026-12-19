import { Vector3 } from 'three';

// 只調整遠景的 CSS2D 名牌。所有位置仍從遊戲裡原本的島座標投影。
export function mapLabels(layer, islands, pile, owner, scores, platforms) {
  // 靠上緣的兩島先找空位，名牌下面再放作業和島主標籤。
  const upper = (island) => island.id === 'learn' || island.id === 'stage';
  const labels = [...islands].sort((a, b) => Number(upper(b)) - Number(upper(a))).map((island) => island.nameplate);
  labels.push(pile, owner);
  const hud = [
    ...(layer.closest('.app')?.querySelectorAll('.hud, .mini-board, .bottom, .jump-results, #dock, #toast, #stick') || []),
  ];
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
  for (const element of [layer, ...hud, ...labels.concat(scores).map((label) => label.element)]) observer.observe(element);

  // Use the actual ruler transform, including its perspective and zoom.
  // The wood and minor marks remain in 3D. Numbers use CSS pixels.
  const graduations = [],
    liveScores = [];
  const scalePoint = new Vector3();
  let marks = 0,
    upright = null;
  function clearScale() {
    for (let i = 0; i < marks; ++i) graduations[i].el.hidden = true;
    marks = 0;
    upright = null;
    liveScores.length = 0;
  }
  function scaleTick(slot) {
    if (graduations[slot]) return graduations[slot];
    const el = document.createElement('span');
    el.className = 'height-step';
    el.setAttribute('aria-hidden', 'true');
    layer.appendChild(el);
    return (graduations[slot] = { el, cm: -1, tx: 0, ty: 0, x: 0, y: 0, w: 36, h: 18 });
  }
  function readScale(camera, taken) {
    const p = platforms.find((p) => p.user);
    if (!p || !bounds) {
      clearScale();
      return;
    }
    liveScores.length = 0;
    for (const area of taken) if (area.score) liveScores.push(area);
    const ruler = p.marker.parent.matrixWorld,
      hw = bounds.width / 2,
      hh = bounds.height / 2;
    const point = (cm) =>
      scalePoint
        .set(0, cm / 100, 0.036)
        .applyMatrix4(ruler)
        .project(camera);
    const foot = point(0).y,
      first = point(100).y;
    const pitch = (first - foot) * hh;
    if (pitch < 9 || Math.abs(scalePoint.z) > 1) {
      clearScale();
      return;
    }
    const step = pitch >= 43 || (p.id === 'low' && pitch >= 28) ? 50 : pitch >= 16 ? 100 : 200;
    const tight = (step * pitch) / 100 < 19;
    const ceiling = Math.round(p.maxM * 100);
    let n = 0;
    // Leave the jumping lane open. Bring the figures in toward the ruler
    // on narrow screens, but never move them over the controls.
    let edge = bounds.width - 5;
    for (const panel of panels) {
      if (panel.x > hw && panel.h > bounds.height * 0.51 && panel.x - panel.w / 2 > hw)
        edge = Math.min(edge, panel.x - panel.w / 2 - 6);
    }
    for (let cm = step; cm <= ceiling; cm += step) {
      const t = point(cm);
      const x0 = (1 + t.x) * hw,
        y = Math.round((1 - t.y) * hh);
      const x = Math.round(Math.min(edge - 18, x0 + Math.max(pitch * 1.25 + 70, pitch * 2.72 + 25)));
      if (x0 < 0 || x < x0 + 22 || y < 12 || y > bounds.height - 12 || Math.abs(t.z) > 1) continue;
      // A live result gets priority over the mark nearest to it.
      if (taken.some((r) => !r.roomAbove && Math.abs(x - r.x) < r.w / 2 + 20 && Math.abs(y - r.y) < r.h / 2 + (tight ? 7 : 9)))
        continue;
      const item = scaleTick(n++),
        el = item.el;
      if (el.hidden) el.hidden = false;
      if (item.cm !== cm) {
        el.textContent = String(cm);
        item.cm = cm;
      }
      if (item.tight !== tight) {
        el.classList.toggle('height-step--tight', tight);
        item.tight = tight;
        item.h = tight ? 14 : 18;
      }
      const tx = x - 18,
        ty = y - item.h / 2;
      if (item.tx !== tx || item.ty !== ty) {
        el.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
        item.tx = tx;
        item.ty = ty;
      }
      const length = Math.max(0, Math.round(x - x0 - 27 - pitch * 0.31));
      if (item.length !== length) {
        item.length = length;
        el.style.setProperty('--leader', length + 'px');
      }
      item.x = x;
      item.y = y;
      taken.push(item);
    }
    for (let i = n; i < marks; i++) graduations[i].el.hidden = true;
    marks = n;
    // Reserve the wooden ruler as well as its numeric labels, including
    // the moment before takeoff when the island buttons are visible.
    const base = point(0),
      bottom = (1 - base.y) * hh,
      bx = (1 + base.x) * hw;
    const top = point(p.rulerH * 100),
      ty = (1 - top.y) * hh,
      tx = (1 + top.x) * hw;
    upright = { x: (tx + bx) / 2, y: (bottom + ty) / 2, w: Math.abs(tx - bx) + pitch * 0.55 + 4, h: bottom - ty + 8 };
    taken.push(upright);
  }
  function inUse(x, y, hw, hh) {
    if (upright && Math.abs(x - upright.x) < upright.w / 2 + hw && Math.abs(y - upright.y) < upright.h / 2 + hh) return true;
    // A newly inserted result animates upward from the bottom tray before
    // the observer reports its full height. Reserve that space right away.
    if (
      upright &&
      bounds.height > 530 &&
      Math.abs(x - bounds.width / 2) < Math.min(208, bounds.width / 2) + hw &&
      y > bounds.height - 350 &&
      y > upright.y + upright.h / 2 + 15
    )
      return true;
    for (const r of liveScores) if (Math.abs(x - r.x) < hw + r.w / 2 + 5 && Math.abs(y - r.y) < hh + r.h / 2 + 5) return true;
    for (const r of panels) if (Math.abs(x - r.x) < r.w / 2 + hw + 4 && Math.abs(y - r.y) < r.h / 2 + hh + 6) return true;
    for (let i = 0; i < marks; i++) {
      const r = graduations[i];
      if (Math.abs(x - r.x) < hw + 20 && Math.abs(y - r.y) < hh + 11) return true;
    }
    return false;
  }

  let detail = false;
  function place(camera, distance, atJump) {
    const far = distance > 54;
    if (overview !== far) {
      layer.classList.toggle('map-view', far);
      overview = far;
      if (!far) for (const label of labels) label.center.set(0.5, 0.5);
    }
    if (detail && !far && !atJump) for (const label of labels) label.center.set(0.5, 0.5);
    detail = !far && atJump;
    if (!atJump) clearScale();
    if ((!far && !atJump) || !bounds) return;
    const taken = panels.slice();
    // Project the 3D topper, even before either score is visible.
    if (atJump)
      for (const p of platforms) {
        at.set(0, p.rulerH + 0.21, 0).applyMatrix4(p.marker.parent.matrixWorld);
        const radius = Math.max(
          14,
          (0.42 * bounds.height * 0.5 * camera.projectionMatrix.elements[5]) / Math.max(1, at.distanceTo(camera.position)),
        );
        at.project(camera);
        if (Math.abs(at.z) <= 1)
          taken.push({ x: (1 + at.x) * bounds.width * 0.5, y: (1 - at.y) * bounds.height * 0.5, w: radius * 2, h: radius * 2 });
      }
    if (!far || (bounds.width >= 390 && bounds.height > 360))
      for (const label of scores) {
        const size = sizes.get(label.element) || (atJump ? { w: label.center.x === 1 ? 88 : 44, h: 30 } : null);
        if (!size || !label.parent.visible || !label.visible) continue;
        at.setFromMatrixPosition(label.matrixWorld).project(camera);
        if (Math.abs(at.z) > 1) continue;
        const sx = (at.x + 1) * bounds.width * 0.5 + (0.5 - label.center.x) * size.w,
          sy = (1 - at.y) * bounds.height * 0.5;
        taken.push({ ...size, x: sx, y: sy, score: true });
        if (!far) taken.push({ x: sx, y: sy - 31, w: size.w + 56, h: 50, roomAbove: true });
      }
    if (atJump) readScale(camera, taken);
    for (const label of labels) {
      const size = sizes.get(label.element);
      if (!size || !label.visible || label.element.hidden) continue;
      at.setFromMatrixPosition(label.matrixWorld).project(camera);
      const x = (at.x + 1) * bounds.width * 0.5;
      const y = (1 - at.y) * bounds.height * 0.5;
      const { w, h } = size;
      label.center.set(0.5, 0.5);
      if (x < 0 || x > bounds.width || y < 0 || y > bounds.height || Math.abs(at.z) > 1) {
        if (!far && label !== owner && label !== pile) label.center.set(0.5, 2 + (bounds.height * 2) / h);
        continue;
      }
      if (!far) {
        if (label === owner || label === pile) {
          if (taken.some((r) => Math.abs(x - r.x) < (r.w + w) / 2 + 3 && Math.abs(y - r.y) < (r.h + h) / 2 + 4))
            label.center.set(0.5, 2 + (bounds.height * 2) / h);
          continue;
        }
        if (!taken.some((r) => Math.abs(x - r.x) < (r.w + w) / 2 + 4 && Math.abs(y - r.y) < (r.h + h) / 2 + 5)) {
          taken.push({ x, y, w, h });
          continue;
        }
      }
      // 優先原位，碰到其他名牌才往四周找最近的空位。
      let best = Infinity,
        bx = x,
        by = y;
      for (const dy of [0, -0.55, 0.55, -1.1, 1.1, -1.65, 1.65, -2.2, 2.2, -2.75, 2.75, -3.3, 3.3, -3.85, 3.85, -4.4, 4.4]) {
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
      // In a tight view try the edges of occupied areas, not just a regular grid.
      if (!Number.isFinite(best)) {
        const xs = [x, w / 2 + 5, bounds.width - w / 2 - 5],
          ys = [y, h / 2 + 4, bounds.height - h / 2 - 4];
        for (const r of taken) {
          const wide = (r.w + w) / 2 + 5,
            tall = (r.h + h) / 2 + 6;
          xs.push(r.x - wide, r.x + wide);
          ys.push(r.y - tall, r.y + tall);
        }
        for (const px of xs) {
          if (px < w / 2 + 3 || px > bounds.width - w / 2 - 3) continue;
          for (const py of ys) {
            const cost = (px - x) ** 2 + (py - y) ** 2;
            if (cost >= best || py < h / 2 + 2 || py > bounds.height - h / 2 - 2) continue;
            if (taken.some((r) => Math.abs(px - r.x) < (r.w + w) / 2 + 4 && Math.abs(py - r.y) < (r.h + h) / 2 + 5)) continue;
            best = cost;
            bx = px;
            by = py;
          }
        }
      }
      // In the close-up the bottom controls still list every island.
      // Recompute from the actual projection on the next frame.
      if ((!far && best > 165 * 165) || !Number.isFinite(best)) {
        label.center.set(0.5, 2 + (bounds.height * 2) / h);
        continue;
      }
      label.center.set(0.5 + (x - bx) / w, 0.5 + (y - by) / h);
      taken.push({ x: bx, y: by, w, h });
    }
  }
  return { place, inUse, dispose: () => observer.disconnect() };
}
