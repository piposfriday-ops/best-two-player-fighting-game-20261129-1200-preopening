// Ember Clash — one fighter: physics, move state machine and hitboxes.
// One job: given its inputs each frame, move the fighter and report what
// happened (a hit landed, a block, a whiff) so the match can score it.
// States: idle, walk, jump, attack, block, hitstun, down. Attack is one
// move with startup/active/recovery frames from config.js.

import { ARENA_LEFT, ARENA_RIGHT, FIGHTERS, GRAVITY, GROUND_Y, JUMP_VELOCITY, MOVES, WALK_SPEED } from './config.js';

export function makeFighter(id, x) {
  const def = FIGHTERS[id];
  return {
    id,
    def,
    x,
    y: 0, // height above the ground
    vx: 0,
    vy: 0,
    facing: id === 'kael' ? 1 : -1,
    hp: 100,
    ghostHp: 100, // the health bar's trailing ghost, drains toward hp
    state: 'idle',
    stateFrame: 0,
    move: null, // { kind, frame, hitDone }
    blocking: false,
    walkCycle: 0,
    wins: 0,
  };
}

// The body's box: used for being hit. Narrower while blocking (tucked in).
export function bodyBox(f) {
  const w = f.def.width * (f.blocking ? 0.82 : 1);
  const h = f.def.height * (f.state === 'down' ? 0.42 : 1);
  return { x: f.x - w / 2, y: GROUND_Y - f.y - h, w, h };
}

// The fist/foot box while an attack is in its active frames, else null.
export function attackBox(f) {
  if (!f.move) return null;
  const m = MOVES[f.move.kind];
  if (f.move.frame < m.startup || f.move.frame >= m.startup + m.active) return null;
  const reach = m.range;
  const yTop = GROUND_Y - f.y - (f.move.kind === 'kick' ? 70 : 105);
  return {
    x: f.facing === 1 ? f.x : f.x - reach,
    y: yTop,
    w: reach,
    h: 34,
    low: m.low,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Step one fighter one frame. Returns an event object when something
// notable happens: { type: 'whiff' } when a swing starts, or nothing.
// Damage is resolved by the match (it owns both fighters).
export function stepFighter(f, input, foe, events) {
  f.stateFrame++;
  const airborne = f.y > 0 || f.vy !== 0;

  // Hitstun and down freeze the fighter; the timer runs out on its own.
  if (f.state === 'hitstun' || f.state === 'down') {
    if (f.state === 'hitstun' && f.stateFrame >= f.stunFrames) {
      f.state = 'idle';
      f.stateFrame = 0;
    }
    applyPhysics(f);
    return;
  }

  // An attack plays out to its end whatever the player presses.
  if (f.move) {
    f.move.frame++;
    const m = MOVES[f.move.kind];
    if (f.move.frame >= m.startup + m.active + m.recovery) {
      f.move = null;
      f.state = 'idle';
      f.stateFrame = 0;
    }
    applyPhysics(f);
    return;
  }

  // Block: hold to tuck in. A block only works on the ground.
  f.blocking = !airborne && !!input.block;
  if (f.blocking) {
    f.state = 'block';
    f.vx = 0;
    applyPhysics(f);
    return;
  }

  // Fresh attack presses start a move. Kick is low: it cannot be started
  // in the air, and it whiffs a jumping foe (the match checks that).
  if (!airborne && input.punchPressed) {
    startMove(f, 'punch', events);
    applyPhysics(f);
    return;
  }
  if (!airborne && input.kickPressed) {
    startMove(f, 'kick', events);
    applyPhysics(f);
    return;
  }

  // Jump: only from the ground.
  if (!airborne && input.jumpPressed) {
    f.vy = JUMP_VELOCITY;
    f.state = 'jump';
    f.stateFrame = 0;
    events.push({ type: 'jump', fighter: f });
  }

  // Walk: toward/away, never past the arena walls or through the foe.
  let dir = 0;
  if (input.left) dir -= 1;
  if (input.right) dir += 1;
  // Walking toward the foe stops at arm's length so fighters never overlap.
  const gap = Math.abs(foe.x - f.x);
  const toward = (foe.x - f.x) * dir > 0;
  if (toward && gap < f.def.width * 0.75 + foe.def.width * 0.75) dir = 0;
  f.vx = dir * WALK_SPEED * f.def.speed;
  if (dir !== 0 && !airborne) {
    f.state = 'walk';
    f.walkCycle += 0.22;
  } else if (!airborne) {
    f.state = 'idle';
    f.vx = 0;
  }
  applyPhysics(f);
}

function startMove(f, kind, events) {
  f.move = { kind, frame: 0, hitDone: false };
  f.state = 'attack';
  f.stateFrame = 0;
  f.vx = 0;
  events.push({ type: 'whiff', fighter: f, kind });
}

function applyPhysics(f) {
  f.x += f.vx;
  if (f.vy !== 0 || f.y > 0) {
    f.y += -f.vy; // y is height above ground; vy negative means rising
    f.vy += GRAVITY;
    if (f.y <= 0) {
      f.y = 0;
      const wasAir = f.vy > 4;
      f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; }
      if (wasAir) f.landed = true;
    }
  }
  if (f.x < ARENA_LEFT) f.x = ARENA_LEFT;
  if (f.x > ARENA_RIGHT) f.x = ARENA_RIGHT;
}

// Called by the match when an attack box touches the foe. Returns the
// damage dealt (0 when blocked) and queues the right events.
export function resolveHit(attacker, defender, events) {
  const m = MOVES[attacker.move.kind];
  const box = attackBox(attacker);
  if (!box || attacker.move.hitDone) return 0;
  const body = bodyBox(defender);
  if (!boxesOverlap(box, body)) return 0;
  // A low kick passes under a jumping foe; a punch still clips them.
  if (box.low && defender.y > 30) return 0;
  attacker.move.hitDone = true;
  const base = attacker.move.kind === 'punch' ? attacker.def.punchDamage : attacker.def.kickDamage;
  const dmg = base;
  if (defender.blocking && defender.facing !== attacker.facing) {
    // Blocked: no damage, small pushback, brief blockstun.
    defender.x += attacker.facing * 8;
    defender.state = 'hitstun';
    defender.stunFrames = 8;
    defender.stateFrame = 0;
    defender.move = null;
    events.push({ type: 'block', attacker, defender });
    return 0;
  }
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.x += attacker.facing * m.pushback;
  defender.state = 'hitstun';
  defender.stunFrames = m.hitstun;
  defender.stateFrame = 0;
  defender.move = null;
  events.push({ type: 'hit', attacker, defender, damage: dmg, heavy: attacker.move.kind === 'kick' });
  if (defender.hp <= 0) {
    defender.state = 'down';
    defender.stateFrame = 0;
    events.push({ type: 'ko', loser: defender, winner: attacker });
  }
  return dmg;
}

// Face each other whenever neither is mid-attack.
export function faceEachOther(a, b) {
  if (!a.move && !b.move) {
    a.facing = a.x < b.x ? 1 : -1;
    b.facing = b.x < a.x ? 1 : -1;
  }
}
