// Render a separate, tightly framed postcard from the same scene. The DOM is never captured.
export async function photograph(renderer, world, camera, frame, lang) {
  const canvas = document.createElement('canvas');
  const w = (canvas.width = 2560),
    h = (canvas.height = 1600);
  const c = canvas.getContext('2d');
  const ratio = renderer.getPixelRatio(),
    size = renderer.getSize({
      set(x, y) {
        return [x, y];
      },
    });
  try {
    frame(camera, w / h, 1, true);
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.render(world, camera);
    c.drawImage(renderer.domElement, 0, 0);
  } finally {
    renderer.setPixelRatio(ratio);
    renderer.setSize(...size, false);
  }
  c.fillStyle = '#ffefce';
  c.fillRect(0, h - 121, w, 121);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#a42a4e';
  c.font = 'bold 66px "Arial Rounded MT Bold", "Huninn", "Microsoft JhengHei", sans-serif';
  c.fillText(
    lang === 'zh' ? '★  生日快樂，天天都有貓貓陪你！  ★' : '★  Happy Birthday, our purr-fect friend!  ★',
    w / 2,
    h - 56,
  );
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  canvas.width = canvas.height = 1;
  if (!blob) throw Error('photo');
  return new File([blob], 'cat-island-' + lang + '.png', { type: 'image/png' });
}

export async function savePhoto(file, url, nav = navigator, doc = document) {
  // Desktop Chrome may also expose the OS share sheet. Keep a direct download there.
  const appleTouch =
    /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  if (appleTouch && nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const a = doc.createElement('a');
  a.href = url;
  a.download = file.name;
  doc.body.append(a);
  a.click();
  a.remove();
}
