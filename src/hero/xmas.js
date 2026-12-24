// Christmas mode for the cursor: small shaded 3D-looking things (gifts, baubles, stars, candy canes, bulbs, snowflakes) shed from the pointer as it
// moves over the hero, tumble, and fall away. It is drawn on the cursor trail's own canvas (no images, no second WebGL context), and only runs in the
// Christmas window (15 Dec to 5 Jan by the visitor's own clock). ?xmas=1 forces it on and ?xmas=0 forces it off, for testing.
export function xmasOn() {
  const q = new URLSearchParams(location.search).get('xmas');
  if (q === '1') return true;
  if (q === '0') return false;
  const d = new Date(), m = d.getMonth(), day = d.getDate();
  return (m === 11 && day >= 15) || (m === 0 && day <= 5);
}

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const mix = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;

const RED = [214, 28, 44], GOLD = [246, 196, 80], GREEN = [34, 140, 84], IVORY = [243, 239, 230], DEEP = [130, 14, 30];
const BLUE = [58, 128, 235], TEAL = [36, 196, 184], PINK = [255, 112, 164], PURPLE = [152, 98, 236], ORANGE = [255, 140, 56];
const GIFTS = [{ box: RED, rib: GOLD }, { box: IVORY, rib: RED }, { box: GREEN, rib: GOLD }, { box: GOLD, rib: RED }, { box: BLUE, rib: IVORY }, { box: PURPLE, rib: GOLD }, { box: PINK, rib: IVORY }, { box: TEAL, rib: RED }, { box: ORANGE, rib: GREEN }];
const BALLS = [RED, GOLD, GREEN, BLUE, PURPLE, PINK, TEAL, ORANGE, IVORY];
const BULBS = [[255, 200, 90], [255, 70, 80], [90, 220, 140], [90, 170, 255], [190, 120, 255], [255, 130, 190], [80, 230, 220]];
const LIGHTS = [...BULBS, [255, 240, 220]];
const KINDS = ['gift', 'gift', 'gift', 'ball', 'ball', 'ball', 'star', 'cane', 'bulb', 'bulb', 'flake'];

// light from the upper left, a little towards the viewer
const L = (() => { const x = -0.45, y = -0.7, z = 0.55, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();

// rotate a vector by yaw (y axis), pitch (x axis), roll (z axis)
function rot(v, a, b, c) {
  let [x, y, z] = v;
  let t = x * Math.cos(a) + z * Math.sin(a); z = -x * Math.sin(a) + z * Math.cos(a); x = t;
  t = y * Math.cos(b) - z * Math.sin(b); z = y * Math.sin(b) + z * Math.cos(b); y = t;
  t = x * Math.cos(c) - y * Math.sin(c); y = x * Math.sin(c) + y * Math.cos(c); x = t;
  return [x, y, z];
}

// a gift: a cube with a cross ribbon, projected with a touch of perspective and lit per face
const FACES = [
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
];
function drawGift(ctx, p) {
  const s = p.size, { box, rib } = p.col, vis = [];
  for (const f of FACES) {
    const n = rot(f.n, p.ry, p.rx, p.rz);
    if (n[2] <= 0.02) continue;
    const u = rot(f.u, p.ry, p.rx, p.rz), v = rot(f.v, p.ry, p.rx, p.rz);
    vis.push({ n, u, v, c: n.map((q, i) => q * 1) });
  }
  const P = (f, a, b) => {            // a point on the face at (a, b) in -1..1, projected
    const x = f.n[0] + f.u[0] * a + f.v[0] * b, y = f.n[1] + f.u[1] * a + f.v[1] * b, z = f.n[2] + f.u[2] * a + f.v[2] * b;
    const k = 1 / (1 - z * 0.09);
    return [x * s * k, y * s * k];
  };
  for (const f of vis) {
    const lit = 0.5 + 0.5 * Math.max(0, f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2]);
    ctx.fillStyle = mix(box, lit);
    ctx.beginPath(); let q = P(f, -1, -1); ctx.moveTo(q[0], q[1]);
    for (const [a, b] of [[1, -1], [1, 1], [-1, 1]]) { q = P(f, a, b); ctx.lineTo(q[0], q[1]); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = mix(rib, lit);
    for (const [a0, a1, b0, b1] of [[-0.2, 0.2, -1, 1], [-1, 1, -0.2, 0.2]]) {
      ctx.beginPath(); q = P(f, a0, b0); ctx.moveTo(q[0], q[1]);
      for (const [a, b] of [[a1, b0], [a1, b1], [a0, b1]]) { q = P(f, a, b); ctx.lineTo(q[0], q[1]); }
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawBall(ctx, p) {
  const r = p.size, c = p.col;
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, mix(c, 1.55)); g.addColorStop(0.55, mix(c, 1)); g.addColorStop(1, mix(c, 0.45));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  if (p.band) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = r * 0.22; ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.98, r * 0.34, 0, 0.1, Math.PI - 0.1); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.42, r * 0.2, r * 0.12, -0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(GOLD, 0.95); ctx.fillRect(-r * 0.28, -r * 1.22, r * 0.56, r * 0.3);                    // the cap
  ctx.strokeStyle = mix(GOLD, 0.8); ctx.lineWidth = Math.max(0.8, r * 0.1); ctx.beginPath(); ctx.arc(0, -r * 1.34, r * 0.2, 0, TAU); ctx.stroke();
}

function starPath(ctx, R, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r : R; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  ctx.closePath();
}
function drawStar(ctx, p) {
  const R = p.size, w = Math.cos(p.ry), side = w >= 0;              // spins about its vertical axis: thin edge-on, flipped on the far side
  ctx.scale(Math.max(0.12, Math.abs(w)), 1);
  starPath(ctx, R, R * 0.45);
  const g = ctx.createLinearGradient(-R, -R, R, R); g.addColorStop(0, mix(GOLD, side ? 1.25 : 0.9)); g.addColorStop(1, mix(GOLD, side ? 0.8 : 0.6));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.7; ctx.stroke();
}

function drawCane(ctx, p) {
  const h = p.size, w = h * 0.2;
  ctx.scale(Math.max(0.35, Math.abs(Math.cos(p.ry))), 1);
  ctx.lineCap = 'butt';
  const path = () => { ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(0, -h * 0.25); ctx.arc(h * 0.22, -h * 0.25, h * 0.22, Math.PI, 0); ctx.lineTo(h * 0.44, -h * 0.12); };
  ctx.lineWidth = w; ctx.strokeStyle = mix(IVORY, 1); path(); ctx.stroke();
  ctx.setLineDash([w * 0.85, w * 0.85]); ctx.strokeStyle = mix(RED, 1.05); path(); ctx.stroke(); ctx.setLineDash([]);
  ctx.lineWidth = w * 0.28; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(-w * 0.25, h * 0.45); ctx.lineTo(-w * 0.25, -h * 0.22); ctx.stroke();
}

function drawBulb(ctx, p) {
  const r = p.size, c = p.col;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.4); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${(0.5 * p.tw).toFixed(3)})`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 3.4, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#23201e'; ctx.fillRect(-r * 0.4, -r * 1.25, r * 0.8, r * 0.55);                                // socket
  const b = ctx.createRadialGradient(-r * 0.25, -r * 0.1, r * 0.1, 0, 0, r * 1.05); b.addColorStop(0, '#fff'); b.addColorStop(0.35, mix(c, 1.1)); b.addColorStop(1, mix(c, 0.7));
  ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r * 1.1, 0, 0, TAU); ctx.fill();
}

function drawFlake(ctx, p) {
  const r = p.size;
  ctx.strokeStyle = 'rgba(235,242,255,.92)'; ctx.lineWidth = Math.max(0.8, r * 0.16); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); }
  ctx.stroke();
}

// a four-point twinkle, drawn additively
function drawSpark(ctx, p) {
  const r = p.size * (0.55 + 0.45 * p.tw), c = p.col;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},.55)`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgb(${Math.min(255, c[0] + 70)},${Math.min(255, c[1] + 70)},${Math.min(255, c[2] + 70)})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, d = i % 2 ? r * 0.22 : r; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
function halo(ctx, c, r, a) {
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${a})`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
const mainColor = (p) => (p.kind === 'gift' ? p.col.box : p.kind === 'star' ? GOLD : p.kind === 'cane' ? RED : p.col);

export function createXmas() {
  const items = [];
  let hx = 0, hy = 0, lastFeed = -1e9;
  let acc = 0, lastSpawn = 0;
  const MAX = 34;
  function spawn(x, y, vx, vy, now) {
    if (items.length >= MAX + 22 || now - lastSpawn < 36) return;
    lastSpawn = now;
    if (Math.random() < 0.7) {                                                                        // a twinkle comes with most items
      items.push({ kind: 'spark', x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: rnd(-50, 50), vy: rnd(-40, 30), age: 0, life: rnd(550, 950), z: 1, size: rnd(4, 8), col: pick(LIGHTS), tw: 1, ph: rnd(0, TAU), ry: 0, rx: 0, rz: 0, sy: 0, sx: 0, sz: 0 });
    }
    if (items.filter((q) => q.kind !== 'spark').length >= MAX) return;
    const kind = pick(KINDS);
    const z = rnd(0.85, 1.3);                                                                         // depth: nearer ones are bigger and fall a little faster
    const p = { kind, x, y, vx: vx * 0.12 + rnd(-70, 70), vy: Math.min(0, vy * 0.08) + rnd(-80, 10), age: 0, z,
      ry: rnd(0, TAU), rx: rnd(0, TAU), rz: rnd(0, TAU), sy: rnd(-4, 4), sx: rnd(-3, 3), sz: rnd(-3, 3), tw: 1, ph: rnd(0, TAU) };
    if (kind === 'gift') { p.size = rnd(5.5, 8) * z; p.col = pick(GIFTS); }
    else if (kind === 'ball') { p.size = rnd(5.5, 8) * z; p.col = pick(BALLS); p.band = Math.random() < 0.4; }
    else if (kind === 'star') { p.size = rnd(7, 10) * z; p.sy = rnd(-6, 6); }
    else if (kind === 'cane') { p.size = rnd(20, 27) * z; p.sy = rnd(-3, 3); }
    else if (kind === 'bulb') { p.size = rnd(4.5, 6.5) * z; p.col = pick(BULBS); }
    else { p.size = rnd(4, 7) * z; p.flake = true; }
    items.push(p);
  }
  return {
    get count() { return items.length; },
    clear() { items.length = 0; },
    // called every frame with how far the pointer head moved; sheds one item per ~64 px of travel
    feed(dist, x, y, vx, vy, now) { hx = x; hy = y; lastFeed = now; acc += dist; while (acc > 46) { acc -= 46; spawn(x, y, vx, vy, now); } },
    draw(ctx, dt, W, H, now) {
      const s = dt / 1000;
      const glow = Math.max(0, 1 - (now - lastFeed) / 260);                                            // a soft multicolour light at the cursor that slowly changes colour
      if (glow > 0.02) {
        const t = now / 700, i = Math.floor(t) % LIGHTS.length, f = t - Math.floor(t), a = LIGHTS[i], b = LIGHTS[(i + 1) % LIGHTS.length];
        const c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f].map((q) => q | 0);
        ctx.save(); ctx.translate(hx, hy); halo(ctx, c, 46, (0.30 * glow).toFixed(3)); ctx.restore();
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i]; p.age += dt;
        if (p.kind === 'spark') {
          p.x += p.vx * s; p.y += p.vy * s; p.vy += 120 * s; p.tw = 0.5 + 0.5 * Math.sin(p.age * 0.03 + p.ph);
          const k = p.age / p.life; if (k >= 1) { items.splice(i, 1); continue; }
          ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = Math.min(1, k * 6) * (1 - k * k); drawSpark(ctx, p); ctx.restore(); continue;
        }
        const g = p.flake ? 160 : 1500 * p.z, term = p.flake ? 110 : 1000 * p.z;
        p.vy = Math.min(term, p.vy + g * s);
        p.vx *= Math.pow(p.flake ? 0.5 : 0.35, s);
        if (p.flake) p.vx += Math.sin(p.age * 0.004 + p.ph) * 60 * s * 6;
        p.x += p.vx * s; p.y += p.vy * s;
        p.ry += p.sy * s; p.rx += p.sx * s; p.rz += p.sz * s; p.tw = 0.75 + 0.25 * Math.sin(p.age * 0.012 + p.ph);
        if (p.y > H + 50 || p.x < -50 || p.x > W + 50) { items.splice(i, 1); continue; }
        const born = Math.min(1, p.age / 140), sc = 0.4 + 0.6 * (1 - Math.pow(1 - born, 3));            // pops in from small
        ctx.save();
        ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        ctx.globalAlpha = Math.min(1, born * 1.2);
        if (p.kind !== 'flake' && p.kind !== 'bulb') halo(ctx, mainColor(p), p.size * 2.8, (0.2 * p.z).toFixed(3));   // each piece carries a faint light of its own colour
        if (p.kind === 'gift') drawGift(ctx, p);
        else if (p.kind === 'ball') { ctx.rotate(Math.sin(p.age * 0.006 + p.ph) * 0.25); drawBall(ctx, p); }
        else if (p.kind === 'star') { ctx.rotate(Math.sin(p.rz) * 0.5); drawStar(ctx, p); }
        else if (p.kind === 'cane') { ctx.rotate(p.rz * 0.35 + Math.sin(p.age * 0.005) * 0.4); drawCane(ctx, p); }
        else if (p.kind === 'bulb') { ctx.rotate(Math.sin(p.age * 0.005 + p.ph) * 0.3); drawBulb(ctx, p); }
        else { ctx.rotate(p.rz); drawFlake(ctx, p); }
        ctx.restore();
      }
    },
  };
}
