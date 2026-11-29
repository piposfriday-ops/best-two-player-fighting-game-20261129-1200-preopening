// Ember Clash — deterministic scenes for screenshots. One job: read the
// ?shot= URL parameter and pose the match so a screenshot is the same
// render every time, using only the game's own state (no edits, no mocks).
//   ?shot=start  the title menu
//   ?shot=fight  mid-fight: Mira's punch about to land on Kael, sparks up
//   ?shot=ko     the KO moment: Mira down, Kael standing, K.O. banner
// Without ?shot the game starts normally on the menu.

import { GROUND_Y, MODES } from './config.js';
import { spawnSparks } from './render.js';

export function applyShot(m, search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'start') {
    m.mode = MODES.MENU;
    m.menuSelected = '2p';
    return true;
  }
  if (shot === 'fight') {
    m.mode = MODES.FIGHT;
    m.modeFrame = 20;
    m.vsCPU = false;
    m.round = 1;
    m.timer = 41;
    m.a.x = 590;
    m.b.x = 690;
    m.a.hp = 76;
    m.b.hp = 54;
    m.a.ghostHp = 76;
    m.b.ghostHp = 54;
    m.a.state = 'idle';
    m.b.state = 'attack';
    m.b.move = { kind: 'punch', frame: 5, hitDone: false };
    m.b.facing = -1;
    m.a.facing = 1;
    spawnSparks(m.particles, 640, GROUND_Y - 110, '#ffd23e', 12, 6);
    return true;
  }
  if (shot === 'ko') {
    m.mode = MODES.ROUND_END;
    m.modeFrame = 20;
    m.vsCPU = false;
    m.round = 1;
    m.timer = 23;
    m.a.x = 590;
    m.b.x = 760;
    m.a.hp = 63;
    m.b.hp = 0;
    m.a.ghostHp = 63;
    m.b.ghostHp = 0;
    m.a.wins = 1;
    m.b.wins = 0;
    m.a.state = 'idle';
    m.b.state = 'down';
    m.b.facing = 1;
    m.a.facing = 1;
    m.winner = m.a;
    m.loser = m.b;
    m.banner = { text: 'K.O.!', sub: 'KAEL takes round 1', scale: 1.15, color: '#ff5a2a' };
    spawnSparks(m.particles, 760, GROUND_Y - 80, '#ff5a2a', 18, 8);
    return true;
  }
  return false;
}
