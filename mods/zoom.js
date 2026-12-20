mcMod.add('OptiZoom', ({ scene, onWin, onClean }) => {
  const cam = scene.activeCamera;
  if (!cam) return;
  const defaultFov = cam.fov;

  onWin('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'KeyC') cam.fov = 0.25;
  });

  onWin('keyup', (e) => {
    if (e.code === 'KeyC') cam.fov = defaultFov;
  });

  onClean(() => {
    cam.fov = defaultFov;
  });
});
