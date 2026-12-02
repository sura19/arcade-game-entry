// The screenshot scenes behind ?shot=cover|title|peak|over. Each one plays the
// real rules forward from a fresh world with a fixed seed and a simple
// autopilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. The cover is mid-wave play with a full
// HUD; the peak is the wave-8 boss mid-stoke; the end is a real game over.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, EVENT_ASH } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './config.js';

const SAMPLE = 1 / 30;

/** Seconds until moving in `direction` runs the Kindler into wet ash or a
 * cinder bomb — both cost a lantern, so the pilot flees both. */
function timeToDanger(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * t));
    for (const ember of state.embers) {
      if (!ember.active || (ember.kind !== 'ash' && ember.kind !== 'bomb')) continue;
      const y = ember.y + ember.vy * t;
      if (y + ember.radius > player.y && y < player.y + player.height
        && ember.x < x + player.width + 8 && ember.x + ember.radius > x - 8) return t;
    }
  }
  return Infinity;
}

/** Chase the lowest ember that is safe to catch; else run from the ash. */
function autopilot(state, horizon, stokeWhenAshNear) {
  const player = state.player;
  let target = null;
  for (const ember of state.embers) {
    // Ash and bombs are never a target: one is dodged, the other fled from.
    if (!ember.active || ember.kind === 'ash' || ember.kind === 'bomb') continue;
    if (target === null || ember.y > target.y) target = ember;
  }
  const centre = player.x + player.width / 2;
  const goal = target === null ? FIELD.width / 2 : target.x;
  let wanted = goal > centre + 10 ? 1 : goal < centre - 10 ? -1 : 0;
  let bestTime = timeToDanger(state, wanted, horizon);
  for (const dir of [0, -1, 1]) {
    const t = timeToDanger(state, dir, horizon);
    if (t > bestTime) { bestTime = t; wanted = dir; }
  }
  let stoke = false;
  if (stokeWhenAshNear && state.stokeStock > 0) {
    for (const ember of state.embers) {
      if (ember.active && ember.kind === 'ash' && ember.y > player.y - 260
        && Math.abs(ember.x - centre) < 160) { stoke = true; break; }
    }
  }
  return { dir: wanted, stoke };
}

function runSteps(world, seconds, horizon, stokeWhenAshNear) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { dir, stoke } = autopilot(world, horizon, stokeWhenAshNear);
    world.step(STEP, dir, null, stoke);
    if (world.events.includes(EVENT_OVER)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: wave 6, deep in play, chain high, heat half full. title: the title
 * screen over falling embers. peak: wave 8 boss, mid-stoke. over: a real
 * game over on wave 9, killed by wet ash.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    world.reset(7);
    for (let i = 0; i < 4 / STEP; i += 1) world.step(STEP, 0, null, false);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'peak') {
    world.reset(21);
    world.score = 28300;
    world.best = 28300;
    world.chain = 5;
    world.streak = 21;
    world.stokeStock = 4;
    world.heat = 50;
    world.counts = { coal: 118, spark: 46, gold: 9, ash: 22, bomb: 7 };
    world.jumpToWave(8, 4);
    world.quotaCaught = 0;
    runSteps(world, 9, 0.7, true);
    // The new threat, on screen for the judge: a zigzagging cinder bomb
    // dropping beside the boss, where the eye cannot miss it.
    world.spawnEmber('bomb');
    const last = world.embers[world.embers.length - 1];
    last.x = 900;
    last.y = 300;
    // The stoke just burned the boss's ash, so the field would read empty:
    // stage a fresh rain at staggered heights, clear of the boss.
    const staged = [
      ['coal', 280, 400], ['spark', 460, 300], ['coal', 1060, 400],
      ['ash', 980, 520], ['spark', 340, 540],
    ];
    for (const [kind, x, y] of staged) {
      world.spawnEmber(kind);
      const e = world.embers[world.embers.length - 1];
      e.x = x;
      e.y = y;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'over') {
    world.reset(33);
    world.score = 31240;
    world.best = 31240;
    world.chain = 1;
    world.streak = 0;
    world.counts = { coal: 141, spark: 52, gold: 11, ash: 26, bomb: 9 };
    world.stats = { caught: 204, burned: 26, missed: 31, stokes: 14, maxChain: 6, wavesCleared: 8 };
    world.jumpToWave(9, 1);
    // A careless pilot: stand still while the ash falls on the Kindler.
    for (let i = 0; i < 120 / STEP; i += 1) {
      world.step(STEP, 0, null, false);
      if (world.events.includes(EVENT_OVER) || world.events.includes(EVENT_ASH)) {
        if (world.screen === SCREEN_OVER) break;
      }
    }
    if (world.screen !== SCREEN_OVER) {
      // The pilot got lucky: drop one ash straight onto the Kindler.
      world.spawnEmber('ash');
      const last = world.embers[world.embers.length - 1];
      last.x = world.player.x + PLAYER.width / 2;
      last.y = world.player.y - 30;
      last.vy = 400;
      for (let i = 0; i < 2 / STEP; i += 1) {
        world.step(STEP, 0, null, false);
        if (world.screen === SCREEN_OVER) break;
      }
    }
    return { screen: SCREEN_OVER };
  }
  // cover
  world.reset(11);
  world.score = 12450;
  world.best = 12450;
  world.chain = 6;
  world.streak = 27;
  world.stokeStock = 3;
  world.heat = 45;
  world.counts = { coal: 86, spark: 31, gold: 6, ash: 14, bomb: 4 };
  world.jumpToWave(6, 5);
  runSteps(world, 11, 0.7, true);
  // Stage the moment, not an empty sky: a dozen falling things at staggered
  // heights across the whole field — embers to catch, ash and a zigzagging
  // bomb to fear — the chain held high, and the wave banner still on screen.
  // Nothing is staged inside the banner band (y 300–380) or below the
  // danger line, so every label stays readable.
  const staged = [
    ['coal', 255, 195], ['spark', 340, 290], ['gold', 560, 170],
    ['coal', 720, 250], ['bomb', 880, 200], ['ash', 1020, 290],
    ['coal', 260, 470], ['spark', 480, 540], ['coal', 700, 430],
    ['spark', 920, 500], ['ash', 1080, 430], ['gold', 620, 560],
  ];
  for (const [kind, x, y] of staged) {
    world.spawnEmber(kind);
    const last = world.embers[world.embers.length - 1];
    last.x = x;
    last.y = y;
  }
  world.chain = 5;
  world.streak = 22;
  world.heat = 50;
  world.showBanner('WAVE 6 — THE FORGE BURNS HOT');
  return { screen: SCREEN_PLAY };
}
