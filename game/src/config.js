// EMBERLINE tuning: every number that shapes a wave lives here, so a balance
// change is one edit in one file and nothing else has to move.
export const FIELD = { width: 1280, height: 800 };
export const GROUND_Y = 762;
export const DANGER_Y = 636;
export const TOTAL_WAVES = 12;
export const BOSS_WAVES = [4, 8, 12];
export const START_LANTERNS = 5;
export const MAX_STOKE_STOCK = 5;
export const STOKE_HEAT = 25;
export const HEAT_MAX = 100;
export const HEAT_COOL_PER_SECOND = 3;
export const STOKE_BOSS_DAMAGE = 5;
export const ASH_BURN_POINTS = 15;
export const CHAIN_PER_STREAK = 5;
export const CHAIN_MAX = 8;

export const PLAYER = {
  y: 712,
  width: 116,
  height: 30,
  speed: 560,
  rim: 10,
};

// One falling thing: an ember the Kindler wants, wet ash it must not touch,
// or a spiked cinder bomb it must dodge — the bomb zigzags, bursts a lantern
// when caught, and STOKE cannot burn it. value is the base score; fall is a
// speed multiplier; weight is the spawn share.
export const EMBER_KINDS = {
  coal: { label: 'COAL', value: 10, color: '#ff7a1a', core: '#ffd9a0', radius: 10, fall: 1.0, weight: 55 },
  spark: { label: 'SPARK', value: 25, color: '#ffd23f', core: '#fffbe0', radius: 8, fall: 1.35, weight: 25 },
  gold: { label: 'GOLD', value: 100, color: '#ffb400', core: '#fff3c4', radius: 9, fall: 1.55, weight: 6 },
  ash: { label: 'ASH', value: 0, color: '#5b6472', core: '#9aa5b5', radius: 14, fall: 0.9, weight: 14 },
  bomb: { label: 'BOMB', value: 0, color: '#e63946', core: '#ff8a80', radius: 13, fall: 1.1, weight: 8 },
};

export const WAVE = {
  quota: (wave) => 8 + wave * 2,
  fallSpeed: (wave) => 150 + wave * 14,
  spawnEvery: (wave) => Math.max(0.42, 0.98 - wave * 0.06),
  ashChance: (wave) => Math.min(0.34, 0.08 + wave * 0.02),
  bombChance: (wave) => (wave < 2 ? 0 : Math.min(0.12, 0.04 + wave * 0.008)),
  windMax: (wave) => 26 + wave * 5,
  bossHp: (wave) => (wave / 4) * 20 + 10,
};

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';
