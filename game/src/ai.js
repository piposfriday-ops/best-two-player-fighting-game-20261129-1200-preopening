// Ember Clash — the CPU opponent. One job: given the two fighters, pick
// the CPU's inputs each frame. A simple readable brain: walk in when far,
// strike when close, block when the player winds up, jump sometimes, and
// back off after taking a hit. A small reaction delay keeps it fair.

import { MOVES } from './config.js';

export function makeAI() {
  return { decideAt: 0, plan: { left: false, right: false, jump: false, block: false, punch: false, kick: false }, aggression: 0.5 + Math.random() * 0.3 };
}

// plan is a fresh input object every frame; punch/kick/jump are pressed
// only on the frame the plan starts them.
export function stepAI(ai, cpu, foe, frame) {
  const out = { left: false, right: false, jump: false, block: false, punch: false, kick: false, punchPressed: false, kickPressed: false, jumpPressed: false };
  if (cpu.state === 'hitstun' || cpu.state === 'down' || cpu.move) return out;
  const dist = Math.abs(foe.x - cpu.x);
  const toward = foe.x > cpu.x ? 'right' : 'left';
  const away = foe.x > cpu.x ? 'left' : 'right';

  if (frame >= ai.decideAt) {
    ai.decideAt = frame + 10 + Math.floor(Math.random() * 14); // reaction time
    const r = Math.random();
    const plan = { left: false, right: false, jump: false, block: false, punch: false, kick: false };
    const foeAttacking = foe.move && foe.move.frame < MOVES[foe.move.kind].startup + MOVES[foe.move.kind].active;
    if (foeAttacking && dist < 150 && r < 0.45) {
      plan.block = true; // read the wind-up and guard
    } else if (dist > MOVES.kick.range + 10) {
      plan[toward] = true; // close the gap
      if (r < 0.12) plan.jump = true; // hop in sometimes
    } else if (dist <= MOVES.punch.range) {
      if (r < 0.55 * ai.aggression + 0.2) plan.punch = true;
      else if (r < 0.7) plan.kick = true;
      else if (r < 0.8) plan.block = true;
      else plan[away] = true; // give space, then come back
    } else {
      if (r < 0.5) plan.kick = true; // kick's longer reach
      else if (r < 0.65) plan[toward] = true;
      else plan.block = true;
    }
    ai.plan = plan;
  }

  const p = ai.plan;
  out.left = !!p.left;
  out.right = !!p.right;
  out.block = !!p.block;
  // Attacks fire once, on the first frame of the plan.
  if (p.punch && !ai.firedPunch) { out.punchPressed = true; ai.firedPunch = true; }
  if (p.kick && !ai.firedKick) { out.kickPressed = true; ai.firedKick = true; }
  if (p.jump && !ai.firedJump) { out.jumpPressed = true; ai.firedJump = true; }
  if (!p.punch) ai.firedPunch = false;
  if (!p.kick) ai.firedKick = false;
  if (!p.jump) ai.firedJump = false;
  return out;
}
