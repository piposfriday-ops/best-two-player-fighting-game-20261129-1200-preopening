// Ember Clash — keyboard input. One job: turn physical keys into two
// players' held/pressed states, and expose menu keys. Uses e.code so the
// layout is the same on any keyboard. Arrow keys and space never scroll
// the page while the game has focus.

import { KEYS } from './config.js';

const held = new Set();
const pressed = new Set();
const GAME_KEYS = new Set([
  ...Object.values(KEYS.p1),
  ...Object.values(KEYS.p2),
  'Enter', 'KeyR', 'Digit1', 'Digit2', 'Space', 'Escape',
]);

export function installInput() {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

// Read the keys pressed since the last frame, then clear them: a press is
// only ever seen once.
export function consumePressed() {
  const out = new Set(pressed);
  pressed.clear();
  return out;
}

function stateFor(map) {
  return {
    left: held.has(map.left),
    right: held.has(map.right),
    jump: held.has(map.jump),
    block: held.has(map.block),
    punch: held.has(map.punch),
    kick: held.has(map.kick),
  };
}

// pressedSet is the set consumePressed() returned this frame: a fresh press
// starts a move even if the key is already down from the last one.
export function readPlayers(pressedSet) {
  const p1 = stateFor(KEYS.p1);
  const p2 = stateFor(KEYS.p2);
  p1.punchPressed = pressedSet.has(KEYS.p1.punch);
  p1.kickPressed = pressedSet.has(KEYS.p1.kick);
  p1.jumpPressed = pressedSet.has(KEYS.p1.jump);
  p2.punchPressed = pressedSet.has(KEYS.p2.punch);
  p2.kickPressed = pressedSet.has(KEYS.p2.kick);
  p2.jumpPressed = pressedSet.has(KEYS.p2.jump);
  return { p1, p2 };
}

export function menuKeys(pressedSet) {
  return {
    enter: pressedSet.has('Enter') || pressedSet.has('Space'),
    one: pressedSet.has('Digit1'),
    two: pressedSet.has('Digit2'),
    rematch: pressedSet.has('KeyR'),
    escape: pressedSet.has('Escape'),
  };
}
