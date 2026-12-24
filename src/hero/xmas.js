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
const KINDS = ['gift', 'gift', 'gift', 'gift', 'ball', 'ball', 'ball', 'star', 'cane', 'bulb', 'bulb', 'tree', 'bell', 'sock', 'flake'];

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
  ctx.scale(p.aw || 1, p.ah || 1);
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
const mainColor = (p) => (p.kind === 'gift' ? p.col.box : p.kind === 'star' || p.kind === 'bell' ? GOLD : p.kind === 'cane' || p.kind === 'sock' ? RED : p.kind === 'tree' ? GREEN : p.col);

function drawTree(ctx, p) {
  const r = p.size * 1.1;
  const g = ctx.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, mix(GREEN, 1.35)); g.addColorStop(1, mix(GREEN, 0.5));
  ctx.fillStyle = mix([110, 70, 40], 1); ctx.fillRect(-r * 0.15, r * 0.7, r * 0.3, r * 0.34);
  ctx.fillStyle = g;
  for (const [a, b, w] of [[-1.25, -0.3, 0.6], [-0.75, 0.25, 0.85], [-0.25, 0.8, 1.05]]) { ctx.beginPath(); ctx.moveTo(0, a * r); ctx.lineTo(w * r, b * r); ctx.lineTo(-w * r, b * r); ctx.closePath(); ctx.fill(); }
  [[-0.35, -0.2], [0.4, 0.3], [-0.5, 0.55], [0.15, -0.55], [0.6, 0.68]].forEach(([x, y], i) => { ctx.fillStyle = `rgb(${LIGHTS[(i + ((p.ph * 3) | 0)) % LIGHTS.length].join(',')})`; ctx.beginPath(); ctx.arc(x * r, y * r, r * 0.09, 0, TAU); ctx.fill(); });
  ctx.save(); ctx.translate(0, -r * 1.3); starPath(ctx, r * 0.32, r * 0.14); ctx.fillStyle = mix(GOLD, 1.15); ctx.fill(); ctx.restore();
}
function drawBell(ctx, p) {
  const r = p.size;
  const g = ctx.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, mix(GOLD, 0.7)); g.addColorStop(0.35, mix(GOLD, 1.35)); g.addColorStop(1, mix(GOLD, 0.65));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.65); ctx.bezierCurveTo(-r * 0.85, -r * 0.1, -r * 0.55, -r * 0.9, 0, -r * 0.9);
  ctx.bezierCurveTo(r * 0.55, -r * 0.9, r * 0.85, -r * 0.1, r * 0.9, r * 0.65); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix(GOLD, 0.55); ctx.beginPath(); ctx.ellipse(0, r * 0.65, r * 0.9, r * 0.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(GOLD, 1.1); ctx.beginPath(); ctx.arc(0, r * 0.85, r * 0.22, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(RED, 1); ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 1.0, r * 0.3, r * 0.17, -0.4, 0, TAU); ctx.ellipse(r * 0.3, -r * 1.0, r * 0.3, r * 0.17, 0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.2, r * 0.1, r * 0.34, 0.1, 0, TAU); ctx.fill();
}
function drawSock(ctx, p) {
  const r = p.size;
  const g = ctx.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, mix(RED, 1.25)); g.addColorStop(1, mix(RED, 0.6));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r * 0.4, -r); ctx.lineTo(r * 0.4, -r); ctx.lineTo(r * 0.4, r * 0.2); ctx.quadraticCurveTo(r * 1.1, r * 0.2, r * 1.05, r * 0.7);
  ctx.quadraticCurveTo(r * 1.0, r * 1.0, r * 0.5, r * 1.0); ctx.lineTo(-r * 0.2, r * 1.0); ctx.quadraticCurveTo(-r * 0.5, r * 0.95, -r * 0.4, r * 0.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix(GOLD, 1); ctx.beginPath(); ctx.ellipse(r * 0.8, r * 0.82, r * 0.25, r * 0.17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(IVORY, 1); ctx.fillRect(-r * 0.52, -r * 1.1, r * 1.04, r * 0.4);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-r * 0.26, -r * 0.6, r * 0.1, r * 0.8);
}
const MISC = { tree: drawTree, bell: drawBell, sock: drawSock };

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
    items.push(build(pick(KINDS), rnd(0.85, 1.3), x, y, vx * 0.12 + rnd(-70, 70), Math.min(0, vy * 0.08) + rnd(-80, 10), 1));   // depth: nearer ones are bigger
  }
  function build(kind, z, x, y, vx, vy, spin) {
    const p = { kind, x, y, vx, vy, age: 0, z,
      ry: rnd(0, TAU), rx: rnd(0, TAU), rz: rnd(0, TAU), sy: rnd(-4, 4) * spin, sx: rnd(-3, 3) * spin, sz: rnd(-3, 3) * spin, tw: 1, ph: rnd(0, TAU) };
    if (kind === 'gift') { p.size = rnd(5.5, 8) * z; p.col = pick(GIFTS); p.aw = rnd(0.85, 1.3); p.ah = rnd(0.85, 1.3); }   // boxes come in different proportions
    else if (kind === 'ball') { p.size = rnd(5.5, 8) * z; p.col = pick(BALLS); p.band = Math.random() < 0.4; }
    else if (kind === 'star') { p.size = rnd(7, 10) * z; p.sy = rnd(-6, 6); }
    else if (kind === 'cane') { p.size = rnd(20, 27) * z; p.sy = rnd(-3, 3); }
    else if (kind === 'bulb') { p.size = rnd(4.5, 6.5) * z; p.col = pick(BULBS); }
    else if (kind === 'tree') p.size = rnd(7, 10) * z;
    else if (kind === 'bell') p.size = rnd(5.5, 7.5) * z;
    else if (kind === 'sock') p.size = rnd(6.5, 9) * z;
    else { p.size = rnd(4, 7) * z; p.flake = true; }
    return p;
  }
  return {
    get count() { return items.length; },
    // touch devices: one small piece now and then drifts down from the top of the screen, slowly, swaying a little
    ambient(W, now, maxLive) {
      if (items.length >= maxLive || now - lastSpawn < rnd(900, 1700)) return;
      lastSpawn = now;
      const kind = pick(KINDS), p = build(kind, rnd(0.8, 1.1), 0, -30, 0, rnd(80, 125), 0.3);
      p.amb = true; p.x0 = rnd(W * 0.06, W * 0.94); p.x = p.x0; p.sway = rnd(8, 20); p.sw = rnd(0.0008, 0.0015);
      if (kind === 'cane') p.size *= 0.85;
      items.push(p);
    },
    // a present dropped from the sleigh: falls gracefully, tumbling, with a little forward drift
    dropGift(x, y, vx) {
      const kind = Math.random() < 0.8 ? 'gift' : pick(['ball', 'bell', 'sock', 'star']);
      const p = build(kind, rnd(1.25, 1.6), x, y, vx, rnd(-10, 25), 1.1); p.drop = true; items.push(p);
    },
    fadeAll: 1,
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
        if (p.amb) {                                                                                   // ambient fall: steady slow speed, gentle sway, soft in and out
          p.y += p.vy * s; p.x = p.x0 + Math.sin(p.age * p.sw + p.ph) * p.sway;
          p.ry += p.sy * s; p.rx += p.sx * s; p.rz += p.sz * s; p.tw = 0.75 + 0.25 * Math.sin(p.age * 0.004 + p.ph);
          if (p.y > H + 40) { items.splice(i, 1); continue; }
          const a = Math.min(1, (p.y + 20) / 110, (H - p.y + 20) / 150) * this.fadeAll * 0.92;
          if (a <= 0.01) { if (this.fadeAll <= 0.01) items.splice(i, 1); continue; }
          ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = a;
          if (p.kind !== 'flake' && p.kind !== 'bulb') halo(ctx, mainColor(p), p.size * 2.8, (0.2 * p.z).toFixed(3));
          if (p.kind === 'gift') drawGift(ctx, p);
          else if (p.kind === 'ball') { ctx.rotate(Math.sin(p.age * 0.002 + p.ph) * 0.2); drawBall(ctx, p); }
          else if (p.kind === 'star') { ctx.rotate(Math.sin(p.rz) * 0.5); drawStar(ctx, p); }
          else if (p.kind === 'cane') { ctx.rotate(Math.sin(p.age * 0.0017 + p.ph) * 0.35); drawCane(ctx, p); }
          else if (p.kind === 'bulb') { ctx.rotate(Math.sin(p.age * 0.002 + p.ph) * 0.25); drawBulb(ctx, p); }
          else if (MISC[p.kind]) { ctx.rotate(Math.sin(p.age * 0.003 + p.ph) * 0.3); MISC[p.kind](ctx, p); }
        else { ctx.rotate(p.rz); drawFlake(ctx, p); }
          ctx.restore(); continue;
        }
        const g = p.flake ? 160 : p.drop ? 480 : 1500 * p.z, term = p.flake ? 110 : p.drop ? 300 : 1000 * p.z;
        p.vy = Math.min(term, p.vy + g * s);
        p.vx *= Math.pow(p.flake ? 0.5 : p.drop ? 0.55 : 0.35, s);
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
        else if (MISC[p.kind]) { ctx.rotate(Math.sin(p.age * 0.003 + p.ph) * 0.3); MISC[p.kind](ctx, p); }
        else { ctx.rotate(p.rz); drawFlake(ctx, p); }
        ctx.restore();
      }
    },
  };
}

// Touch / no-cursor devices (phones, tablets): the same pieces drift down from the top of the hero, slowly and sparsely, instead of following a pointer.
export function initXmasFall(hero) {
  const root = document.documentElement;
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:3500;pointer-events:none';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), x = createXmas();
  let W = 0, H = 0, raf = 0, last = 0, inView = true;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  const live = () => inView && !document.hidden && !root.classList.contains('is-work') && !root.classList.contains('is-case') && !root.classList.contains('is-loading') && !document.querySelector('.sr');
  const maxLive = () => (W >= 700 ? 14 : 9);
  function frame(now) {
    raf = 0;
    const dt = Math.min(48, now - last); last = now;
    const on = live();
    x.fadeAll += ((on ? 1 : 0) - x.fadeAll) * Math.min(1, dt / (on ? 600 : 220));              // leaving the hero fades the pieces out instead of cutting them
    if (on) x.ambient(W, now, maxLive());
    ctx.clearRect(0, 0, W, H);
    x.draw(ctx, dt, W, H, now);
    if (x.count || on) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && live()) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((e) => { inView = e[0].isIntersecting; wake(); }, { threshold: 0.15 }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['class'] });
  setInterval(wake, 1500);                                                                          // cheap safety net: restarts after the loader or a view change
  wake();
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Santa's sleigh: three reindeer pull it diagonally across the hero now and then, leaving a trail of small lights. Drawn in code on its own canvas.
const TAN = [186, 132, 88];
function drawDeer(ctx, t, ph, lead) {
  const sw = Math.sin(t + ph), sw2 = Math.sin(t + ph + Math.PI);
  ctx.save(); ctx.rotate(Math.sin(t + ph + 1.2) * 0.05);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const leg = (hx, a, b, shade) => {                                              // two-part leg that swings and folds as it gallops
    const kx = hx + a * 6, ky = 9 - Math.max(0, -a) * 3, fx = hx + a * 11 - 2, fy = 16 - Math.max(0, -a) * 7;
    ctx.strokeStyle = mix(TAN, shade); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(hx, 3); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = mix([70, 46, 34], 1); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(fx - 0.2, fy); ctx.lineTo(fx + 0.8, fy + 0.2); ctx.stroke();
  };
  leg(-9, sw2, 0, 0.55); leg(8, sw, 0, 0.55);                                      // far legs, a little darker
  const g = ctx.createLinearGradient(0, -7, 0, 8); g.addColorStop(0, mix(TAN, 1.2)); g.addColorStop(1, mix(TAN, 0.62));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 14, 6.6, 0, 0, TAU); ctx.fill();                                // body
  ctx.fillStyle = mix(IVORY, 0.92); ctx.beginPath(); ctx.ellipse(-14, -3, 2.6, 3.2, 0.5, 0, TAU); ctx.fill();            // tail
  ctx.strokeStyle = mix(TAN, 1.05); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(15, -11); ctx.stroke();   // neck
  ctx.fillStyle = mix(TAN, 1.1); ctx.beginPath(); ctx.ellipse(18, -13.5, 5.4, 3.1, 0.45, 0, TAU); ctx.fill();               // head
  ctx.fillStyle = mix(IVORY, 0.9); ctx.beginPath(); ctx.ellipse(21.5, -12.2, 2.2, 1.7, 0.45, 0, TAU); ctx.fill();            // muzzle
  ctx.fillStyle = '#1c1210'; ctx.beginPath(); ctx.arc(17.5, -14.6, 0.7, 0, TAU); ctx.fill();                                // eye
  ctx.strokeStyle = mix([214, 176, 132], 1); ctx.lineWidth = 1.1;                                                           // antlers
  for (const o of [0, 3]) {
    ctx.beginPath(); ctx.moveTo(15 + o * 0.5, -16.5); ctx.quadraticCurveTo(12 + o, -22, 9 + o * 1.2, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12.6 + o, -21.5); ctx.lineTo(16 + o, -25); ctx.moveTo(11 + o, -24.5); ctx.lineTo(7.5 + o, -25.5); ctx.stroke();
  }
  leg(-6, sw, 0, 0.95); leg(11, sw2, 0, 0.95);                                      // near legs
  ctx.fillStyle = mix(RED, 1); ctx.fillRect(7.5, -5.6, 2.6, 11);                    // harness strap
  if (lead) {                                                                        // the lead reindeer's red nose
    ctx.globalCompositeOperation = 'lighter';
    const n = ctx.createRadialGradient(23.5, -12, 0, 23.5, -12, 9); n.addColorStop(0, 'rgba(255,60,70,.9)'); n.addColorStop(1, 'rgba(255,40,60,0)');
    ctx.fillStyle = n; ctx.beginPath(); ctx.arc(23.5, -12, 9, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ff3b4a'; ctx.beginPath(); ctx.arc(23.5, -12, 1.8, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawSleigh(ctx) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // sack of gifts at the back
  const sk = ctx.createRadialGradient(-20, -11, 1, -18, -7, 10); sk.addColorStop(0, mix(RED, 1.3)); sk.addColorStop(1, mix(DEEP, 0.9));
  ctx.fillStyle = sk; ctx.beginPath(); ctx.ellipse(-17, -7, 8.5, 8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(GOLD, 1); ctx.fillRect(-20, -15.5, 6, 2.2);
  for (const [x, y, c] of [[-22, -17, BLUE], [-15, -19.5, GREEN], [-18.5, -21, PINK]]) { ctx.fillStyle = mix(c, 1); ctx.fillRect(x - 2.4, y - 2.4, 4.8, 4.8); ctx.fillStyle = mix(GOLD, 1); ctx.fillRect(x - 0.4, y - 2.4, 0.8, 4.8); }
  // runners and posts
  ctx.strokeStyle = mix(GOLD, 1.1); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-24, 17); ctx.lineTo(24, 17); ctx.quadraticCurveTo(35, 17, 33, 6); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(-10, 17); ctx.moveTo(15, 10); ctx.lineTo(15, 17); ctx.stroke();
  // body
  const b = ctx.createLinearGradient(0, -6, 0, 11); b.addColorStop(0, mix(RED, 1.25)); b.addColorStop(1, mix(DEEP, 1));
  ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(-24, -7); ctx.quadraticCurveTo(-25, 9, -15, 10.5); ctx.lineTo(21, 10.5); ctx.quadraticCurveTo(31, 9, 33, -3);
  ctx.quadraticCurveTo(23, -1, 17, -6); ctx.lineTo(-6, -6); ctx.quadraticCurveTo(-14, -6, -24, -7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = mix(GOLD, 1.05); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-24, -7); ctx.quadraticCurveTo(-14, -6, -6, -6); ctx.lineTo(17, -6); ctx.quadraticCurveTo(23, -1, 33, -3); ctx.stroke();
  // Santa
  ctx.fillStyle = mix(RED, 1.1); ctx.beginPath(); ctx.ellipse(-1, -10, 6.4, 6.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f3d3b8'; ctx.beginPath(); ctx.arc(0, -19, 3.7, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(IVORY, 1.05); ctx.beginPath(); ctx.ellipse(1, -16.4, 3.4, 3.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(RED, 1.15); ctx.beginPath(); ctx.moveTo(-4, -20.4); ctx.quadraticCurveTo(-1, -29, -9, -26); ctx.quadraticCurveTo(-6, -24.5, 4.4, -20.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix(IVORY, 1.05); ctx.fillRect(-4.2, -21.6, 8.8, 2.1); ctx.beginPath(); ctx.arc(-8.6, -26, 1.9, 0, TAU); ctx.fill();
  ctx.strokeStyle = mix(RED, 1.1); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(4, -11); ctx.lineTo(10, -6.5); ctx.stroke();       // arm holding the reins
}

export function initSleigh(hero) {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:3400;pointer-events:none';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), gifts = createXmas();
  let W = 0, H = 0, inView = true, flying = false, dir = -1, wait = 0;               // dir flips each pass: left to right, then right to left
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  const live = () => inView && !document.hidden && !root.classList.contains('is-work') && !root.classList.contains('is-case') && !root.classList.contains('is-loading') && !document.querySelector('.sr');
  new IntersectionObserver((e) => { inView = e[0].isIntersecting; }, { threshold: 0.3 }).observe(hero);

  function fly() {
    flying = true; dir = -dir;
    const sc = Math.max(0.66, Math.min(1.25, W / 900)), D = W < 700 ? 7600 : 9200;                 // slower and smaller on a phone's narrow screen
    const x0 = dir > 0 ? -330 * sc : W + 330 * sc, x1 = dir > 0 ? W + 60 * sc : -60 * sc, y0 = H * (dir > 0 ? 0.7 : 0.6), y1 = H * (dir > 0 ? 0.14 : 0.12), sparks = [];
    const t0 = performance.now(); let last = t0, emit = 0, nextDrop = 1400;
    const pos = (u) => ({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + Math.sin(u * Math.PI * 2) * H * 0.025 });
    (function f(now) {
      const dt = Math.min(48, now - last); last = now;
      const u = (now - t0) / D;
      ctx.clearRect(0, 0, W, H);
      if (u >= 1 && !sparks.length && !gifts.count) { flying = false; wait = Math.max(0, 5000 - (now - (t0 + D))); return; }     // next pass 5 s after the sleigh leaves the screen
      const uu = Math.min(1, u), a = pos(uu), b = pos(Math.min(1, uu + 0.01)), ang = Math.atan2(b.y - a.y, b.x - a.x), tilt = Math.atan2(b.y - a.y, Math.abs(b.x - a.x));
      const fade = Math.min(1, uu / 0.08, (1 - uu) / 0.1) * (live() ? 1 : 0.0);
      const gallop = now * 0.011;
      if (u < 1) {
        emit += dt; while (emit > 28) { emit -= 28; const back = -250 * sc;
          sparks.push({ x: a.x + Math.cos(ang) * back + rnd(-6, 6) * sc, y: a.y + Math.sin(ang) * back + rnd(-6, 8) * sc, vx: rnd(-14, 6), vy: rnd(4, 26), age: 0, life: rnd(900, 1700), size: rnd(3, 6.5) * sc, col: pick(LIGHTS), tw: 1, ph: rnd(0, TAU) }); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]; p.age += dt; const k = p.age / p.life;
        if (k >= 1) { sparks.splice(i, 1); continue; }
        p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.tw = 0.5 + 0.5 * Math.sin(p.age * 0.025 + p.ph);
        ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = Math.min(1, k * 8) * (1 - k) * (live() ? 1 : 0.4); drawSpark(ctx, p); ctx.restore();
      }
      if (u < 1 && fade > 0.5) {                                                                           // drop a present from the sack every second or so
        nextDrop -= dt;
        if (nextDrop <= 0) {
          nextDrop = rnd(700, 1200);
          const r = tilt * 0.8, lx = (-3 * 40 - 55) * sc, ly = 4 * sc, spd = ((x1 - x0) / D) * 1000;
          gifts.dropGift(a.x + dir * (lx * Math.cos(r) - ly * Math.sin(r)), a.y + lx * Math.sin(r) + ly * Math.cos(r), spd * 0.45);
        }
      }
      gifts.draw(ctx, dt, W, H, now);
      if (u < 1 && fade > 0.01) {
        ctx.save(); ctx.translate(a.x, a.y + Math.sin(now * 0.006) * 2.5 * sc); ctx.scale(dir, 1); ctx.rotate(tilt * 0.8); ctx.scale(sc, sc); ctx.globalAlpha = fade * 0.96;
        const L = 40;
        for (let i = 0; i < 3; i++) {                                                                        // reins first, then the animals
          ctx.strokeStyle = 'rgba(246,196,80,.55)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-i * L - 14, -1); ctx.lineTo(-(i + 1) * L + 14, -1); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(246,196,80,.55)'; ctx.beginPath(); ctx.moveTo(-3 * L + 14, -1); ctx.lineTo(-3 * L - 8, -2); ctx.stroke();
        for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-i * L, i % 2 ? 1.5 : -1.5); drawDeer(ctx, gallop, i * 0.9, i === 0); ctx.restore(); }
        ctx.save(); ctx.translate(-3 * L - 38, 0); ctx.rotate(Math.sin(now * 0.004) * 0.025); drawSleigh(ctx); ctx.restore();
        ctx.restore();
      }
      requestAnimationFrame(f);
    })(t0);
  }
  const first = q.get('sleigh') === 'now' ? 1200 : 7000;
  wait = first;
  setInterval(() => {                                                                                   // check once a second; fly when the hero is on screen
    if (flying) return;
    if (!live()) return;
    wait -= 1000;
    if (wait <= 0) fly();
  }, 1000);
}
