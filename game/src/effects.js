// Visual effects: floating damage numbers, ember particles, hit shake,
// combo banners and the victory confetti flourish. Pure state + update;
// render-table.js draws whatever is alive here.

export function makeEffects() {
  return { floaters: [], particles: [], banner: null, shake: 0, flashes: [] };
}

export function spawnFloater(fx, x, y, text, color, big = false) {
  fx.floaters.push({ x, y, text, color, big, t: 0, life: 1.5 });
}

export function spawnBurst(fx, x, y, color, count = 22, speed = 190) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.37;
    const v = speed * (0.35 + ((i * 37) % 10) / 14);
    fx.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      r: 2 + (i % 4),
      color, t: 0, life: 0.55 + (i % 5) * 0.11,
    });
  }
}

// Ambient embers drifting up from the lanterns; seeded positions keep
// screenshot states identical between renders.
export function seedAmbientEmbers(fx, count = 46) {
  for (let i = 0; i < count; i++) {
    fx.particles.push({
      x: (i * 173) % 1280,
      y: 90 + ((i * 211) % 600),
      vx: ((i % 7) - 3) * 7,
      vy: -14 - (i % 5) * 6,
      r: 1.4 + (i % 3),
      color: i % 4 === 0 ? '#ffd98a' : '#ff9a4d',
      t: (i % 10) / 4,
      life: 6,
      ambient: true,
    });
  }
}

export function spawnConfetti(fx) {
  const colors = ['#ff8a3c', '#4db8ff', '#63e08a', '#c792ff', '#ffd98a'];
  for (let i = 0; i < 150; i++) {
    fx.particles.push({
      x: (i * 89) % 1280,
      y: -20 - ((i * 53) % 260),
      vx: ((i % 9) - 4) * 16,
      vy: 90 + (i % 7) * 26,
      r: 3 + (i % 4),
      color: colors[i % colors.length],
      t: 0, life: 4.5, confetti: true, spin: i * 0.7,
    });
  }
}

export function showBanner(fx, text, sub = '') {
  fx.banner = { text, sub, t: 0, life: 2.2 };
}

export function hitShake(fx, amount = 7) {
  fx.shake = Math.max(fx.shake, amount);
}

export function flashAt(fx, x, y, color) {
  fx.flashes.push({ x, y, color, t: 0, life: 0.32 });
}

export function updateEffects(fx, dt) {
  for (const f of fx.floaters) { f.t += dt; f.y -= 44 * dt; }
  fx.floaters = fx.floaters.filter((f) => f.t < f.life);
  for (const p of fx.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (!p.ambient && !p.confetti) p.vy += 260 * dt;
    if (p.ambient && p.y < 30) { p.y = 710; p.t = 0; }
    if (p.confetti && p.y > 740) { p.y = -16; }
  }
  fx.particles = fx.particles.filter((p) => p.ambient || p.confetti || p.t < p.life);
  if (fx.banner) {
    fx.banner.t += dt;
    if (fx.banner.t > fx.banner.life) fx.banner = null;
  }
  for (const fl of fx.flashes) fl.t += dt;
  fx.flashes = fx.flashes.filter((fl) => fl.t < fl.life);
  fx.shake = Math.max(0, fx.shake - dt * 26);
}
