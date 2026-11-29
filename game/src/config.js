// Ember Clash — shared tuning: stage, fighters, moves and match rules.
// One job: every number the rest of the game reads lives here, so a balance
// change is one edit in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.55;
export const WALK_SPEED = 4.2;
export const JUMP_VELOCITY = -11.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// A move: frames of startup / active / recovery, reach, damage, pushback
// and how long the victim is stunned. Kick reaches further and hits harder
// but is slower; punch is quick and short. Both whiff against a jumping
// foe when the move is low (kick), punch still clips the air.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 8, range: 82, damage: 6, pushback: 3, hitstun: 12, low: false },
  kick: { startup: 8, active: 4, recovery: 14, range: 108, damage: 10, pushback: 7, hitstun: 18, low: true },
};

export const FIGHTERS = {
  kael: {
    name: 'KAEL',
    title: 'Ember Knight',
    color: '#ff5a2a',
    dark: '#a32e10',
    light: '#ffb347',
    trim: '#ffd23e',
    width: 78,
    height: 158,
    speed: 1.0,
    punchDamage: 7,
    kickDamage: 11,
    bulk: 1.15, // wider silhouette, heavier feel
  },
  mira: {
    name: 'MIRA',
    title: 'Frost Blade',
    color: '#2fb7ff',
    dark: '#0d5f9e',
    light: '#9be4ff',
    trim: '#e8f7ff',
    width: 66,
    height: 150,
    speed: 1.18,
    punchDamage: 6,
    kickDamage: 9,
    bulk: 0.9,
  },
};

// Keyboard map: player 1 on the left hand, player 2 on the arrows.
// P2 punch is '.' and kick is '/', right beside the arrow keys.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Period', kick: 'Slash' },
};

export const MODES = { MENU: 'menu', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd' };
