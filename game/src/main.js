// EMBERLINE bootstrap: canvas sizing, the fixed-step loop, screen changes,
// and the ?shot= scene mode the screenshots are taken from. In shot mode the
// world is staged once and one frame is drawn — the frame a real game shows.
import { FIELD, STEP, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './config.js';
import { World, EVENT_ASH, EVENT_BOSS, EVENT_CATCH, EVENT_OVER, EVENT_STOKE, EVENT_WAVE, EVENT_WIN } from './world.js';
import { drawWorld } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const world = new World();
const input = new Input(canvas);
const sounds = new SoundBank();
const status = document.getElementById('status');
window.__emberline = { world, version: 'emberline-2' };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce() {
  if (!status) return;
  status.textContent = `Emberline: score ${world.score}, wave ${world.wave}, lanterns ${world.lanterns}, screen ${world.screen}.`;
}

function playEventSounds(events) {
  for (const event of events) {
    if (event === EVENT_CATCH) sounds.catch();
    else if (event === EVENT_ASH) sounds.ash();
    else if (event === EVENT_STOKE) sounds.stoke();
    else if (event === EVENT_WAVE) sounds.wave();
    else if (event === EVENT_BOSS) sounds.boss();
    else if (event === EVENT_OVER) sounds.over();
    else if (event === EVENT_WIN) sounds.win();
  }
}

function handleScreens() {
  const screen = world.screen;
  if (screen === SCREEN_TITLE) {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.takeClick()) {
      sounds.ensure();
      world.startGame();
      announce();
    }
    return;
  }
  if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.takeClick()) {
      world.startGame();
      announce();
    }
    return;
  }
  if (screen === SCREEN_PLAY) {
    if (input.wasPressed('KeyP')) world.paused = !world.paused;
    if (input.wasPressed('KeyM')) sounds.muted = !sounds.muted;
    if (input.wasPressed('KeyR')) world.startGame();
  }
}

// Screenshot mode: ?shot=cover|title|peak|over&seed=<n>
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') || '1');
  world.reset(seed);
  const staged = stageShot(shotName, world);
  world.screen = staged.screen;
  drawWorld(ctx, world);
  announce();
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    handleScreens();
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const stoke = input.wasPressed('Space');
      world.step(STEP, input.moveDirection(), input.mouseX, stoke);
      playEventSounds(world.events);
    }
    drawWorld(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setInterval(announce, 2000);
}
