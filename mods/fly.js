mcMod.add('FlyMode', ({ noa, body, onWin, onNoa, onClean }) => {
  let flying = false;
  const keys = {};

  onWin('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    keys[e.code] = true;
    if (e.code === 'KeyV') {
      flying = !flying;
      body.gravityMultiplier = flying ? 0 : 1;
      body.velocity[1] = 0;
      console.log('FlyMode:', flying ? 'ON' : 'OFF');
    }
  });

  onWin('keyup', (e) => {
    keys[e.code] = false;
  });

  onNoa(noa, 'tick', () => {
    if (!flying) return;
    const speed = keys['ControlLeft'] ? 18 : 8;
    let vy = 0;
    if (keys['Space']) vy += speed;
    if (keys['ShiftLeft']) vy -= speed;
    body.velocity[1] = vy;
  });

  onClean(() => {
    body.gravityMultiplier = 1;
  });
});
