mcMod.add('AreaBreaker', ({ noa, onWin }) => {
  let active = false;

  const breakCube = (cx, cy, cz, radius = 1) => {
    for (let x = -radius; x <= radius; x++) {
      for (let y = -radius; y <= radius; y++) {
        for (let z = -radius; z <= radius; z++) {
          noa.setBlock(0, cx + x, cy + y, cz + z);
        }
      }
    }
  };

  onWin('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'KeyN') {
      active = !active;
      console.log('Nuker 3x3:', active ? 'ON' : 'OFF');
    }
    if (e.code === 'KeyX') {
      const hit = noa.pick(null, null, 60);
      if (hit) {
        const [x, y, z] = hit.position.map(Math.floor);
        breakCube(x, y, z, 1);
      }
    }
  });

  onWin('mousedown', (e) => {
    if (!active || e.button !== 0) return;
    const hit = noa.pick(null, null, 10);
    if (hit) {
      const [x, y, z] = hit.position.map(Math.floor);
      breakCube(x, y, z, 1);
    }
  });
});
