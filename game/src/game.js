// Ember Clash — the match: rounds, timer, KO, banners and hit feedback.
// One job: own the two fighters, the clock and the mode machine, and turn
// fighter events into score, particles, shake and sound.

import { GROUND_Y, MODES, ROUND_TIME, ROUNDS_TO_WIN, VIEW_W } from './config.js';
import { attackBox, bodyBox, faceEachOther, makeFighter, resolveHit, stepFighter } from './fighter.js';
import { makeAI, stepAI } from './ai.js';
import { sfx } from './audio.js';
import { spawnDust, spawnSparks } from './render.js';

const START_X_A = 420;
const START_X_B = 860;

export function makeMatch() {
  return {
    mode: MODES.MENU,
    menuSelected: '2p',
    vsCPU: false,
    a: makeFighter('kael', START_X_A),
    b: makeFighter('mira', START_X_B),
    round: 1,
    timer: ROUND_TIME,
    frame: 0,
    modeFrame: 0,
    banner: null,
    shake: 0,
    freeze: 0, // hitstop frames: the action halts, the particles fly
    winner: null,
    loser: null,
    ai: makeAI(),
    particles: [],
    ghostA: 100,
    ghostB: 100,
  };
}

function resetRound(m) {
  m.a = makeFighter('kael', START_X_A);
  m.b = makeFighter('mira', START_X_B);
  m.a.wins = m.aWinsKept ?? 0;
  m.b.wins = m.bWinsKept ?? 0;
  m.a.ghostHp = m.a.hp;
  m.b.ghostHp = m.b.hp;
  m.timer = ROUND_TIME;
  m.freeze = 0;
  m.shake = 0;
  m.particles.length = 0;
}

function startIntro(m) {
  m.mode = MODES.INTRO;
  m.modeFrame = 0;
  m.banner = { text: `ROUND ${m.round}`, sub: m.round === 1 ? 'First to two rounds' : '', scale: 1, color: '#fff' };
}

export function startMatch(m, vsCPU) {
  m.vsCPU = vsCPU;
  m.aWinsKept = 0;
  m.bWinsKept = 0;
  m.round = 1;
  resetRound(m);
  m.a.wins = 0;
  m.b.wins = 0;
  startIntro(m);
}

function endRound(m, winner, loser, reason) {
  winner.wins++;
  m.aWinsKept = m.a.wins;
  m.bWinsKept = m.b.wins;
  m.mode = MODES.ROUND_END;
  m.modeFrame = 0;
  m.winner = winner;
  m.loser = loser;
  if (reason === 'ko') {
    m.banner = { text: 'K.O.!', sub: `${winner.def.name} takes round ${m.round}`, scale: 1.15, color: '#ff5a2a' };
    sfx.ko();
  } else {
    m.banner = { text: 'TIME UP', sub: `${winner.def.name} leads on health`, scale: 1, color: '#ffd23e' };
    sfx.bell();
  }
}

function nextRoundOrEnd(m) {
  if (m.winner.wins >= ROUNDS_TO_WIN) {
    m.mode = MODES.MATCH_END;
    m.modeFrame = 0;
    m.banner = null;
    return;
  }
  m.round++;
  resetRound(m);
  startIntro(m);
}

// Feed fighter events into particles, shake, sound and score.
function handleEvents(m, events) {
  for (const e of events) {
    if (e.type === 'whiff') sfx.whiff();
    if (e.type === 'jump') sfx.jump();
    if (e.type === 'block') {
      const box = attackBox(e.attacker);
      const x = box ? box.x + (e.attacker.facing === 1 ? box.w : 0) : e.defender.x;
      spawnSparks(m.particles, x, GROUND_Y - 110, '#9be4ff', 8, 4);
      m.freeze = 2;
      sfx.block();
    }
    if (e.type === 'hit') {
      const box = attackBox(e.attacker);
      const x = box ? box.x + (e.attacker.facing === 1 ? box.w : 0) : e.defender.x;
      spawnSparks(m.particles, x, GROUND_Y - e.defender.y - 110, e.heavy ? '#ff5a2a' : '#ffd23e', e.heavy ? 20 : 12, e.heavy ? 8 : 6);
      m.freeze = e.heavy ? 4 : 3;
      m.shake = e.heavy ? 7 : 3;
      if (e.heavy) sfx.kick(); else sfx.punch();
    }
    if (e.type === 'ko') {
      spawnSparks(m.particles, e.loser.x, GROUND_Y - 80, '#ff5a2a', 26, 9);
      m.shake = 10;
    }
  }
}

// One fixed-timestep frame. players is { p1, p2 } input states, keys the
// menu keys pressed this frame, mouse a { x, y, clicked } in canvas pixels.
export function stepMatch(m, players, keys, mouse) {
  m.frame++;
  m.modeFrame++;
  if (m.shake > 0) m.shake *= 0.85;
  if (m.shake < 0.4) m.shake = 0;

  if (m.mode === MODES.MENU) {
    if (keys.one) { m.menuSelected = 'cpu'; sfx.select(); startMatch(m, true); return; }
    if (keys.two) { m.menuSelected = '2p'; sfx.select(); startMatch(m, false); return; }
    if (keys.enter) { sfx.select(); startMatch(m, m.menuSelected === 'cpu'); return; }
    if (mouse.clicked) {
      // The two mode cards sit at y 320..470; left card = CPU, right = 2P.
      const mx = mouse.x;
      const my = mouse.y;
      if (my >= 320 && my <= 470) {
        if (mx >= VIEW_W / 2 - 330 && mx <= VIEW_W / 2 - 30) { m.menuSelected = 'cpu'; sfx.select(); startMatch(m, true); return; }
        if (mx >= VIEW_W / 2 + 30 && mx <= VIEW_W / 2 + 330) { m.menuSelected = '2p'; sfx.select(); startMatch(m, false); return; }
      }
    }
    // Idle fighters pose behind the menu.
    m.a.x = START_X_A - 60;
    m.b.x = START_X_B + 60;
    return;
  }

  if (m.mode === MODES.MATCH_END) {
    if (keys.rematch) { sfx.select(); startMatch(m, m.vsCPU); return; }
    if (keys.escape) { m.mode = MODES.MENU; m.modeFrame = 0; m.banner = null; return; }
    return;
  }

  if (m.mode === MODES.INTRO) {
    if (m.modeFrame === 1) sfx.bell();
    if (m.modeFrame > 40) {
      m.banner = { text: 'FIGHT!', sub: '', scale: 1.1, color: '#ffd23e' };
      m.mode = MODES.FIGHT;
      m.modeFrame = 0;
    }
    return;
  }

  if (m.mode === MODES.ROUND_END) {
    if (m.modeFrame > 110) nextRoundOrEnd(m);
    return;
  }

  // FIGHT mode.
  if (m.banner && m.modeFrame > 30) m.banner = null;
  if (m.freeze > 0) { m.freeze--; return; }

  // Timer ticks once a second.
  if (m.frame % 60 === 0) m.timer = Math.max(0, m.timer - 1);
  if (m.timer <= 0) {
    const winner = m.a.hp === m.b.hp ? (m.a.x < m.b.x ? m.a : m.b) : (m.a.hp > m.b.hp ? m.a : m.b);
    const loser = winner === m.a ? m.b : m.a;
    endRound(m, winner, loser, 'time');
    return;
  }

  const events = [];
  const p2input = m.vsCPU ? stepAI(m.ai, m.b, m.a, m.frame) : players.p2;
  faceEachOther(m.a, m.b);
  stepFighter(m.a, players.p1, m.b, events);
  stepFighter(m.b, p2input, m.a, events);
  // Resolve hits both ways: an attack that connects this frame.
  if (m.a.move) resolveHit(m.a, m.b, events);
  if (m.b.move) resolveHit(m.b, m.a, events);
  handleEvents(m, events);

  // Landing dust.
  for (const f of [m.a, m.b]) {
    if (f.landed) { f.landed = false; spawnDust(m.particles, f.x, GROUND_Y, 6); sfx.land(); }
  }
  // Ghost health bars drain toward the real value.
  m.a.ghostHp = Math.max(m.a.hp, m.a.ghostHp - 0.35);
  m.b.ghostHp = Math.max(m.b.hp, m.b.ghostHp - 0.35);

  // KO check: a fighter at 0 hp ends the round (resolveHit already set
  // the down state; the round ends once the fall reads).
  for (const [winner, loser] of [[m.a, m.b], [m.b, m.a]]) {
    if (loser.hp <= 0 && loser.state === 'down' && m.mode === MODES.FIGHT) {
      endRound(m, winner, loser, 'ko');
      return;
    }
  }
}
