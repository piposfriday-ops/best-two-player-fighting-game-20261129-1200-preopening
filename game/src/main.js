// Ember Clash — bootstrap. One job: own the canvas, the fixed-timestep
// loop, the mouse, and the wiring between input, match and render.
// ?shot= poses a deterministic scene for screenshots; without it the game
// opens on the title menu. Exposes a tiny debug handle for play-testing.

import { VIEW_H, VIEW_W } from './config.js';
import { installInput, consumePressed, menuKeys, readPlayers } from './input.js';
import { makeMatch, stepMatch } from './game.js';
import { applyShot } from './shots.js';
import { draw, fitCanvas, makeParticles, stepParticles } from './render.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
fitCanvas(canvas);
window.addEventListener('resize', () => fitCanvas(canvas));

const match = makeMatch();
const particles = makeParticles();
match.particles = particles;
const shotMode = applyShot(match, window.location.search);

// Mouse: canvas CSS pixels -> logical game pixels for menu clicks.
const mouse = { x: 0, y: 0, clicked: false };
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * VIEW_W;
  mouse.y = ((e.clientY - r.top) / r.height) * VIEW_H;
});
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * VIEW_W;
  mouse.y = ((e.clientY - r.top) / r.height) * VIEW_H;
  mouse.clicked = true;
});
window.addEventListener('keydown', () => unlockAudio(), { once: true });

installInput();

// Fixed timestep: the match steps at 60 Hz whatever the display does,
// so a fight plays the same on any monitor.
const STEP = 1000 / 60;
let last = performance.now();
let acc = 0;
let t = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(100, now - last);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    acc -= STEP;
    t++;
    const pressed = consumePressed();
    const players = readPlayers(pressed);
    const keys = menuKeys(pressed);
    stepMatch(match, players, keys, mouse);
    mouse.clicked = false;
    stepParticles(particles);
    // Ambient torch embers drift up through the arena.
    if (t % 12 === 0) {
      const side = Math.random() < 0.5 ? 96 : VIEW_W - 96;
      particles.push({ kind: 'spark', x: side + (Math.random() - 0.5) * 10, y: 500, vx: (Math.random() - 0.5) * 0.4, vy: -0.8 - Math.random() * 0.6, life: 40, max: 40, color: '#ff9a2a', size: 2 });
    }
  }
  draw(ctx, match, particles, t);
}

requestAnimationFrame(frame);

// Play-test handle: window.__ember exposes the live match so an automated
// check can read health, mode and timer without touching the game.
window.__ember = { match, shotMode };
