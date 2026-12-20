mcMod.add('CoordsHUD', ({ noa, onNoa, onClean }) => {
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;top:8px;left:8px;background:rgba(0,0,0,0.55);color:#5f5;font-family:monospace;font-size:13px;padding:5px 9px;border:1px solid #444;pointer-events:none;z-index:9999';
  document.body.appendChild(hud);

  let frames = 0, fps = 0, lastTime = performance.now();

  onNoa(noa, 'tick', () => {
    frames++;
    const now = performance.now();
    if (now - lastTime >= 1000) {
      fps = frames;
      frames = 0;
      lastTime = now;
    }
    const pos = noa.getPlayerPosition();
    if (pos) {
      hud.textContent = `XYZ: ${pos[0].toFixed(1)} / ${pos[1].toFixed(1)} / ${pos[2].toFixed(1)} | FPS: ${fps}`;
    }
  });

  onClean(() => hud.remove());
});
