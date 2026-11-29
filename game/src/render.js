// Ember Clash — everything the eye sees, drawn on one canvas. One job:
// stage, fighters, particles, health bars and menus. Fighters are vector
// characters (no image files): Kael is broad with a crested helm, Mira is
// slim with a ponytail and scarf, so the two read apart at a glance.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

export function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

// ---------- particles ----------

export function makeParticles() {
  return [];
}

export function spawnSparks(list, x, y, color, n = 14, speed = 6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    list.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 14 + Math.random() * 10, max: 24, color, size: 2 + Math.random() * 2.5 });
  }
}

export function spawnDust(list, x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    list.push({ kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 2, vy: -0.4 - Math.random() * 0.8, life: 20 + Math.random() * 12, max: 32, color: '#b8a88f', size: 4 + Math.random() * 5 });
  }
}

export function stepParticles(list) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.kind === 'spark' ? 0.25 : -0.02;
    p.vx *= 0.96;
    p.life--;
    if (p.life <= 0) list.splice(i, 1);
  }
}

// ---------- stage ----------

function drawStage(ctx, t, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#57244a');
  sky.addColorStop(0.75, '#c65a2e');
  sky.addColorStop(1, '#2a160f');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  // Low sun.
  const sunX = VIEW_W / 2;
  const sunY = 330;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
  glow.addColorStop(0.4, 'rgba(255, 120, 50, 0.35)');
  glow.addColorStop(1, 'rgba(255, 120, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffcf7d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  // Mountain silhouettes, two layers.
  ctx.fillStyle = '#2c1840';
  ridge(ctx, 0, 430, 90, 26);
  ctx.fillStyle = '#1d102e';
  ridge(ctx, 0, 480, 120, 34);
  // Torches at both ends.
  drawTorch(ctx, 96, GROUND_Y, t);
  drawTorch(ctx, VIEW_W - 96, GROUND_Y, t);
  // Stone floor.
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(-20, GROUND_Y, VIEW_W + 40, VIEW_H - GROUND_Y + 20);
  ctx.fillStyle = '#4a3a2c';
  ctx.fillRect(-20, GROUND_Y, VIEW_W + 40, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_W; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 6);
    ctx.lineTo(x - 18, VIEW_H);
    ctx.stroke();
  }
  ctx.restore();
}

function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function ridge(ctx, x0, baseY, step, amp) {
  // Deterministic peaks: the same ridge every frame (a random one would
  // shimmer). Peaks alternate with low saddles, heights from a hash.
  ctx.beginPath();
  ctx.moveTo(-20, baseY + 120);
  ctx.lineTo(-20, baseY);
  let i = 0;
  for (let x = x0; x <= VIEW_W + 40; x += step, i++) {
    const peak = i % 2 === 0;
    const h = peak ? amp * (0.5 + hash01(x * 0.37 + baseY) * 0.7) : 6 + hash01(x * 0.91 + baseY) * 10;
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(VIEW_W + 20, baseY + 120);
  ctx.closePath();
  ctx.fill();
}

function drawTorch(ctx, x, y, t) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(x - 4, y - 84, 8, 84);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(x - 9, y - 92, 18, 10);
  const flick = Math.sin(t * 0.35 + x) * 3 + Math.sin(t * 0.9) * 2;
  const flame = ctx.createRadialGradient(x, y - 108, 2, x, y - 108, 26);
  flame.addColorStop(0, '#fff3b0');
  flame.addColorStop(0.5, '#ff9a2a');
  flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x + flick * 0.4, y - 108, 13, 22 + flick, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- fighters ----------

function drawFighter(ctx, f, t) {
  const def = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.12 + f.x) * 2 : 0;
  const groundY = GROUND_Y - f.y;
  ctx.save();
  ctx.translate(f.x, groundY + bob);
  ctx.scale(f.facing, 1);
  if (f.state === 'down') {
    drawDown(ctx, def);
    ctx.restore();
    return;
  }
  const lean = f.state === 'hitstun' ? -0.28 : f.state === 'block' ? 0.08 : 0.05;
  ctx.rotate(lean);
  const h = def.height;
  const w = def.width;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4 - bob, w * 0.55, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  const swing = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 0;
  const crouch = f.state === 'block' ? 8 : 0;
  leg(ctx, -w * 0.2, -h * 0.52 + crouch, swing, def.dark, h);
  leg(ctx, w * 0.2, -h * 0.52 + crouch, -swing, def.dark, h);
  // Torso.
  ctx.fillStyle = def.color;
  roundRect(ctx, -w * 0.32, -h * 0.94 + crouch, w * 0.64, h * 0.46, 10);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-w * 0.32, -h * 0.62 + crouch, w * 0.64, 5);
  // Belt.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.32, -h * 0.52 + crouch, w * 0.64, 7);
  // Head.
  const headY = -h * 0.94 + crouch - 16;
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(2, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (f.id === 'kael') {
    // Crested helm: broad, with a flame crest.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(2, headY - 3, 15.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 14);
    ctx.quadraticCurveTo(2, headY - 34, 12, headY - 14);
    ctx.closePath();
    ctx.fill();
  } else {
    // Headband + ponytail.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(0, headY - 4, 14.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.strokeStyle = def.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 8);
    ctx.quadraticCurveTo(-26, headY - 2, -24, headY + 16 + Math.sin(t * 0.2) * 4);
    ctx.stroke();
  }
  // Arms: pose by state.
  drawArms(ctx, f, def, h, w, crouch);
  ctx.restore();
}

function leg(ctx, x, y, swing, color, h) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + swing, -6);
  ctx.stroke();
  // Boot.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(x + swing - 8, -10, 18, 8);
}

function drawArms(ctx, f, def, h, w, crouch) {
  const shoulderY = -h * 0.86 + crouch;
  ctx.lineCap = 'round';
  if (f.move) {
    const m = f.move.kind;
    if (m === 'punch') {
      // Front arm extended, rear arm guarding the chin.
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(w * 0.1, shoulderY);
      ctx.lineTo(w * 0.1 + 52, shoulderY + 4);
      ctx.stroke();
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath();
      ctx.arc(w * 0.1 + 56, shoulderY + 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = def.dark;
      ctx.beginPath();
      ctx.moveTo(-w * 0.1, shoulderY);
      ctx.lineTo(-w * 0.05, shoulderY + 18);
      ctx.stroke();
      return;
    }
    // Kick: arms swing back for balance.
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, shoulderY);
    ctx.lineTo(-w * 0.25, shoulderY + 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, shoulderY);
    ctx.lineTo(-w * 0.3, shoulderY - 6);
    ctx.stroke();
    // Extended leg.
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, -h * 0.5 + crouch);
    ctx.lineTo(w * 0.15 + 62, -h * 0.5 + crouch - 26);
    ctx.stroke();
    ctx.fillStyle = '#241a12';
    ctx.fillRect(w * 0.15 + 58, -h * 0.5 + crouch - 34, 16, 9);
    return;
  }
  if (f.state === 'block') {
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, shoulderY);
    ctx.lineTo(w * 0.3, shoulderY - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.05, shoulderY);
    ctx.lineTo(w * 0.22, shoulderY + 2);
    ctx.stroke();
    return;
  }
  if (f.state === 'hitstun') {
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, shoulderY);
    ctx.lineTo(-w * 0.25, shoulderY - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, shoulderY);
    ctx.lineTo(-w * 0.35, shoulderY - 4);
    ctx.stroke();
    return;
  }
  // Idle / walk guard.
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, shoulderY);
  ctx.lineTo(w * 0.34, shoulderY + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w * 0.08, shoulderY);
  ctx.lineTo(w * 0.05, shoulderY + 20);
  ctx.stroke();
}

function drawDown(ctx, def) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, def.width * 0.8, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.color;
  roundRect(ctx, -def.width * 0.7, -26, def.width * 1.4, 26, 10);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(def.width * 0.75, -14, 13, 0, Math.PI * 2);
  ctx.fill();
  // Dizzy stars.
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    ctx.beginPath();
    ctx.arc(def.width * 0.75 + Math.cos(a) * 24, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// ---------- HUD ----------

function drawHealthBar(ctx, x, y, w, hp, ghostHp, flip, color, name, pips, pipsWon) {
  ctx.save();
  if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.translate(-x, -y); }
  // Frame.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - 14, y);
  ctx.lineTo(x + w, y + 14);
  ctx.lineTo(x + w, y + 26);
  ctx.lineTo(x + 14, y + 26);
  ctx.lineTo(x, y + 12);
  ctx.closePath();
  ctx.fill();
  // Ghost (recently lost health, drains slowly) then live bar.
  const innerX = x + 6;
  const innerW = w - 20;
  ctx.fillStyle = '#c22';
  ctx.fillRect(innerX, y + 6, innerW * Math.max(0, ghostHp) / 100, 14);
  const grad = ctx.createLinearGradient(innerX, 0, innerX + innerW, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe08a');
  ctx.fillStyle = grad;
  ctx.fillRect(innerX, y + 6, innerW * Math.max(0, hp) / 100, 14);
  ctx.restore();
  // Name + round pips.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(name, flip ? x + w : x, y + 52);
  for (let i = 0; i < pips; i++) {
    ctx.beginPath();
    ctx.arc((flip ? x + w : x) + (flip ? -1 : 1) * (i * 22 + 8), y + 66, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < pipsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHUD(ctx, match) {
  const { a, b, timer, round } = match;
  drawHealthBar(ctx, 40, 28, 480, a.hp, a.ghostHp, false, a.def.color, a.def.name, 2, a.wins);
  drawHealthBar(ctx, VIEW_W - 520, 28, 480, b.hp, b.ghostHp, true, b.def.color, b.def.name, 2, b.wins);
  // Timer disc.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 54, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ff5a2a' : '#fff';
  ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(timer)), VIEW_W / 2, 55);
  ctx.textBaseline = 'alphabetic';
  // Round label.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText(`ROUND ${round}`, VIEW_W / 2, 108);
}

export function drawBanner(ctx, text, sub, scale, color = '#ffd23e') {
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1b1035';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

// ---------- menu / end screens ----------

export function drawMenu(ctx, t, selected) {
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#ff5a2a';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('— TWIN-FLAME DUEL —', VIEW_W / 2, 240);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#e8e0ff';
  ctx.fillText('Two fighters. One arena. Best of three rounds.', VIEW_W / 2, 278);

  const cards = [
    { x: VIEW_W / 2 - 330, mode: 'cpu', title: '1  VS CPU', desc: 'Fight Mira, the Frost Blade,', desc2: 'driven by the arena AI.', key: 'Press 1' },
    { x: VIEW_W / 2 + 30, mode: '2p', title: '2  PLAYERS', desc: 'A friend takes Mira on the', desc2: 'same keyboard. No mercy.', key: 'Press 2' },
  ];
  for (const c of cards) {
    const hot = selected === c.mode;
    ctx.fillStyle = hot ? 'rgba(255,210,62,0.22)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, c.x, 320, 300, 150, 14);
    ctx.fill();
    ctx.strokeStyle = hot ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = hot ? 3 : 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
    ctx.fillText(c.title, c.x + 150, 372);
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = '#d8d0ff';
    ctx.fillText(c.desc, c.x + 150, 408);
    ctx.fillText(c.desc2, c.x + 150, 432);
    ctx.fillStyle = hot ? '#ffd23e' : '#9a90c0';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText(c.key + '  or click', c.x + 150, 458);
  }

  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#b8b0d8';
  ctx.fillText('P1 — Kael:  A / D move · W jump · S block · F punch · G kick', VIEW_W / 2, 530);
  ctx.fillText('P2 — Mira:  ← / → move · ↑ jump · ↓ block · . punch · / kick', VIEW_W / 2, 556);
  ctx.fillStyle = '#8a80b0';
  ctx.fillText('Punch is quick, kick reaches further and hits harder. Block stops both. Jump clears the kick.', VIEW_W / 2, 592);
  ctx.fillStyle = `rgba(255,210,62,${0.5 + 0.5 * Math.sin(t * 0.15)})`;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('Choose a mode to begin', VIEW_W / 2, 650);
}

export function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(10,6,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = match.winner;
  drawBanner(ctx, `${winner.def.name} WINS`, `${winner.def.title} takes the duel  ${winner.wins} — ${match.loser.wins}`, 1, winner.def.color);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('Press R — Rematch   ·   Esc — Menu', VIEW_W / 2, 430);
}

export function drawControlsHint(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick      P2: ←/→ · ↑ · ↓ · . punch · / kick', VIEW_W / 2, VIEW_H - 14);
}

// ---------- main draw ----------

export function draw(ctx, match, particles, t) {
  const shake = match.shake || 0;
  const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  drawStage(ctx, t, shakeX, shakeY);
  // Fighters, back-to-front by x so the nearer reads on top: draw the one
  // further left first.
  const order = match.a.x <= match.b.x ? [match.a, match.b] : [match.b, match.a];
  for (const f of order) drawFighter(ctx, f, t);
  // Particles.
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    if (p.kind === 'spark') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  drawHUD(ctx, match);
  if (match.mode === 'fight' || match.mode === 'intro' || match.mode === 'roundEnd') drawControlsHint(ctx);
  if (match.banner) drawBanner(ctx, match.banner.text, match.banner.sub, match.banner.scale, match.banner.color);
  if (match.mode === 'menu') drawMenu(ctx, t, match.menuSelected);
  if (match.mode === 'matchEnd') drawMatchEnd(ctx, match);
}
