// EMBERLINE world: the forge, its falling embers, its wet ash, its waves and
// its two ash bosses. One rule learned in ten seconds: move under the embers
// and catch them, never the ash. One twist mastered over a hundred rounds:
// STOKE — Space burns every ash on screen for one caught ember and 25 HEAT,
// and HEAT at 100 costs a lantern.
import {
  ASH_BURN_POINTS, BOSS_WAVES, CHAIN_MAX, CHAIN_PER_STREAK, DANGER_Y,
  EMBER_KINDS, FIELD, GROUND_Y, HEAT_COOL_PER_SECOND, HEAT_MAX, MAX_STOKE_STOCK,
  PLAYER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, START_LANTERNS,
  STOKE_BOSS_DAMAGE, STOKE_HEAT, TOTAL_WAVES, WAVE,
} from './config.js';
import { makeRng, pickWeighted, range } from './random.js';

export const EVENT_CATCH = 'catch';
export const EVENT_MISS = 'miss';
export const EVENT_ASH = 'ash';
export const EVENT_STOKE = 'stoke';
export const EVENT_WAVE = 'wave';
export const EVENT_BOSS = 'boss';
export const EVENT_OVER = 'over';
export const EVENT_WIN = 'win';

const KIND_KEYS = ['coal', 'spark', 'gold'];

function freshStats() {
  return { caught: 0, burned: 0, missed: 0, stokes: 0, maxChain: 1, wavesCleared: 0, bombsCaught: 0 };
}

function freshCounts() {
  return { coal: 0, spark: 0, gold: 0, ash: 0, bomb: 0 };
}

export class World {
  constructor() {
    this.rng = makeRng(1);
    this.reset(1);
  }

  reset(seed) {
    this.rng = makeRng(seed);
    this.screen = SCREEN_TITLE;
    this.time = 0;
    this.score = 0;
    this.best = 0;
    this.chain = 1;
    this.streak = 0;
    this.lanterns = START_LANTERNS;
    this.credits = 0;
    this.wave = 1;
    this.quota = WAVE.quota(1);
    this.quotaCaught = 0;
    this.heat = 0;
    this.stokeStock = 0;
    this.wind = 0;
    this.windTimer = 4;
    this.spawnTimer = 0.6;
    this.bossTimer = 0;
    this.player = { x: FIELD.width / 2 - PLAYER.width / 2, y: PLAYER.y, width: PLAYER.width, height: PLAYER.height };
    this.embers = [];
    this.particles = [];
    this.floaters = [];
    this.boss = null;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.paused = false;
    this.lastDeath = '';
    this.events = [];
    this.stats = freshStats();
    this.counts = freshCounts();
    this.stokeFlash = 0;
  }

  startGame() {
    const best = this.best;
    this.reset((Math.random() * 0xffffffff) >>> 0);
    this.best = best;
    this.screen = SCREEN_PLAY;
    this.showBanner('WAVE 1 — CATCH THE EMBERS');
  }

  showBanner(text) {
    this.banner = text;
    this.bannerTimer = 2.4;
  }

  chainMultiplier() {
    return this.chain;
  }

  // Points for one catch, before the danger-zone doubling.
  catchPoints(kind) {
    return EMBER_KINDS[kind].value * this.chainMultiplier();
  }

  spawnEmber(forceKind) {
    const wave = this.wave;
    let kind = forceKind;
    if (!kind) {
      const roll = this.rng();
      if (roll < WAVE.ashChance(wave)) kind = 'ash';
      else if (roll < WAVE.ashChance(wave) + WAVE.bombChance(wave)) kind = 'bomb';
      else {
        const table = KIND_KEYS.map((key) => ({ key, weight: EMBER_KINDS[key].weight }));
        kind = pickWeighted(this.rng, table).key;
      }
    }
    const def = EMBER_KINDS[kind];
    const speed = WAVE.fallSpeed(wave) * def.fall * range(this.rng, 0.9, 1.15);
    this.embers.push({
      kind,
      x: range(this.rng, 24, FIELD.width - 24),
      y: -24,
      vy: speed,
      vx: 0,
      radius: def.radius,
      spin: range(this.rng, -1.6, 1.6),
      angle: range(this.rng, 0, Math.PI * 2),
      wobble: range(this.rng, 0, Math.PI * 2),
      active: true,
    });
  }

  spawnBoss() {
    const hp = WAVE.bossHp(this.wave);
    this.boss = {
      hp, max: hp, x: FIELD.width / 2, y: 225, dir: 1,
      name: this.wave === 12 ? 'ASH TYRANT' : 'ASH GIANT',
      rainTimer: 1.2, sweep: 0,
    };
    this.events.push(EVENT_BOSS);
    this.showBanner(`BOSS — ${this.boss.name} · STOKE HURTS IT`);
  }

  nextWave() {
    this.wave += 1;
    this.stats.wavesCleared += 1;
    this.quota = WAVE.quota(this.wave);
    this.quotaCaught = 0;
    this.embers = [];
    this.windTimer = 3;
    if (BOSS_WAVES.includes(this.wave)) {
      this.spawnBoss();
    } else {
      this.showBanner(`WAVE ${this.wave} — FASTER · MORE ASH`);
      this.events.push(EVENT_WAVE);
    }
  }

  // Screenshot scenes only: put the world straight into a wave, as if the
  // player had fought there honestly.
  jumpToWave(wave, lanterns) {
    this.screen = SCREEN_PLAY;
    this.wave = wave;
    this.quota = WAVE.quota(wave);
    this.quotaCaught = Math.floor(this.quota * 0.6);
    this.lanterns = lanterns;
    this.embers = [];
    if (BOSS_WAVES.includes(wave)) this.spawnBoss();
    else this.showBanner(`WAVE ${wave}`);
  }

  // Floating score text. `stacked` ones are laid out by the renderer in a
  // vertical stack with a guaranteed gap, so two popups can never overlap;
  // the boss-damage popup keeps its own spot above the boss instead.
  addFloater(x, y, text, color, stacked = true) {
    this.floaters.push({ x, y, text, color, life: 1.1, stacked });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const v = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 40,
        life: range(this.rng, 0.4, 0.9), maxLife: 0.9, color,
        size: range(this.rng, 2, 5),
      });
    }
  }

  catchEmber(ember) {
    ember.active = false;
    const danger = ember.y > DANGER_Y;
    const points = this.catchPoints(ember.kind) * (danger ? 2 : 1);
    this.score += points;
    this.streak += 1;
    this.chain = Math.min(CHAIN_MAX, 1 + Math.floor(this.streak / CHAIN_PER_STREAK));
    this.stats.maxChain = Math.max(this.stats.maxChain, this.chain);
    this.stats.caught += 1;
    this.counts[ember.kind] += 1;
    if (this.stokeStock < MAX_STOKE_STOCK) this.stokeStock += 1;
    this.quotaCaught += 1;
    this.burst(ember.x, ember.y, EMBER_KINDS[ember.kind].color, 10, 160);
    this.addFloater(ember.x, ember.y - 14, `+${points}${danger ? ' LAST-SECOND x2' : ''}`, danger ? '#7df9ff' : '#ffd23f');
    this.events.push(EVENT_CATCH);
  }

  hitAsh(ember) {
    ember.active = false;
    this.lanterns -= 1;
    this.streak = 0;
    this.chain = 1;
    this.shake = 14;
    this.flash = 0.5;
    this.lastDeath = 'Caught wet ash — a lantern went out';
    this.burst(ember.x, ember.y, '#8b95a5', 18, 220);
    this.addFloater(ember.x, ember.y - 14, 'ASH! LANTERN LOST', '#ff5d5d');
    this.events.push(EVENT_ASH);
    if (this.lanterns <= 0) this.gameOver();
  }

  // A cinder bomb is worse than ash: it zigzags to dodge the eye, STOKE
  // cannot burn it, and catching it bursts a lantern outright.
  hitBomb(ember) {
    ember.active = false;
    this.lanterns -= 1;
    this.streak = 0;
    this.chain = 1;
    this.stats.bombsCaught += 1;
    this.shake = 18;
    this.flash = 0.6;
    this.lastDeath = 'Caught a cinder bomb — a lantern burst';
    this.burst(ember.x, ember.y, '#e63946', 26, 280);
    this.addFloater(ember.x, ember.y - 14, 'BOMB! LANTERN LOST', '#ff5d5d');
    this.events.push(EVENT_ASH);
    if (this.lanterns <= 0) this.gameOver();
  }

  missEmber(ember) {
    ember.active = false;
    if (ember.kind === 'bomb') {
      // A bomb that hits the ground is a dodge, not a miss: the chain holds
      // and the dodge is counted for the HUD.
      this.counts.bomb += 1;
      return;
    }
    this.streak = 0;
    this.chain = 1;
    this.stats.missed += 1;
    this.addFloater(ember.x, GROUND_Y - 18, 'MISS — CHAIN LOST', '#9aa5b5');
    this.events.push(EVENT_MISS);
  }

  // STOKE: spend one caught ember, burn every ash on screen, hurt the boss,
  // and pay 25 HEAT. HEAT at 100 costs a lantern instead of a life right away.
  doStoke() {
    if (this.screen !== SCREEN_PLAY || this.stokeStock <= 0) return false;
    this.stokeStock -= 1;
    this.stats.stokes += 1;
    this.heat += STOKE_HEAT;
    this.stokeFlash = 0.35;
    this.shake = Math.max(this.shake, 6);
    let burned = 0;
    for (const ember of this.embers) {
      // Only wet ash burns. Cinder bombs are too hot already — STOKE cannot
      // clear them, so a bomb in the air still has to be dodged.
      if (ember.active && ember.kind === 'ash') {
        ember.active = false;
        burned += 1;
        this.burst(ember.x, ember.y, '#ffb400', 8, 180);
      }
    }
    if (burned > 0) {
      const points = burned * ASH_BURN_POINTS * this.chain;
      this.score += points;
      this.stats.burned += burned;
      this.counts.ash += burned;
      this.addFloater(this.player.x + PLAYER.width / 2, this.player.y - 40, `STOKE! +${points} · ${burned} ASH BURNED`, '#ff9d00');
    } else {
      this.addFloater(this.player.x + PLAYER.width / 2, this.player.y - 40, 'STOKE! (no ash in the air)', '#ff9d00');
    }
    if (this.boss) {
      this.boss.hp -= STOKE_BOSS_DAMAGE;
      // The boss popup keeps its own spot above the boss, outside the stack.
      this.addFloater(this.boss.x, this.boss.y + 52, `-${STOKE_BOSS_DAMAGE} BOSS`, '#ff5d5d', false);
      if (this.boss.hp <= 0) this.defeatBoss();
    }
    this.events.push(EVENT_STOKE);
    if (this.heat >= HEAT_MAX) {
      this.heat = 40;
      this.lanterns -= 1;
      this.shake = 16;
      this.flash = 0.6;
      this.lastDeath = 'The forge overheated — a lantern burst';
      this.addFloater(this.player.x + PLAYER.width / 2, this.player.y - 70, 'OVERHEAT! LANTERN LOST', '#ff5d5d');
      if (this.lanterns <= 0) this.gameOver();
    }
    return true;
  }

  defeatBoss() {
    const bonus = 500 + this.wave * 50;
    this.score += bonus;
    this.boss = null;
    this.embers = [];
    this.burst(FIELD.width / 2, 120, '#ffd23f', 60, 320);
    this.showBanner(`${this.wave === TOTAL_WAVES ? 'FINAL BOSS DOWN' : 'BOSS DOWN'} — +${bonus}`);
    if (this.wave >= TOTAL_WAVES) {
      this.winGame();
    } else {
      this.nextWave();
    }
  }

  gameOver() {
    this.lanterns = 0;
    this.screen = SCREEN_OVER;
    this.best = Math.max(this.best, this.score);
    this.floaters = [];
    this.events.push(EVENT_OVER);
  }

  winGame() {
    this.screen = SCREEN_WIN;
    this.best = Math.max(this.best, this.score);
    this.floaters = [];
    this.events.push(EVENT_WIN);
  }

  updateWind(dt) {
    this.windTimer -= dt;
    if (this.windTimer <= 0) {
      this.windTimer = range(this.rng, 4, 7);
      const max = WAVE.windMax(this.wave);
      this.wind = range(this.rng, -max, max);
    }
  }

  updateBoss(dt) {
    if (!this.boss) return;
    const boss = this.boss;
    boss.x += boss.dir * (60 + this.wave * 6) * dt;
    if (boss.x < 140) { boss.x = 140; boss.dir = 1; }
    if (boss.x > FIELD.width - 140) { boss.x = FIELD.width - 140; boss.dir = -1; }
    boss.rainTimer -= dt;
    if (boss.rainTimer <= 0) {
      boss.rainTimer = range(this.rng, 0.9, 1.5);
      const count = 3 + Math.floor(this.wave / 4);
      for (let i = 0; i < count; i += 1) {
        // From wave 8 the boss mixes spiked bombs into its rain.
        const kind = (this.wave >= 8 && this.rng() < 0.15) ? 'bomb'
          : this.rng() < 0.55 ? 'ash' : (this.rng() < 0.5 ? 'coal' : 'spark');
        this.spawnEmber(kind);
        const last = this.embers[this.embers.length - 1];
        last.x = boss.x + range(this.rng, -110, 110);
        last.y = boss.y + 40;
      }
    }
  }

  updateEmbers(dt) {
    const player = this.player;
    const px0 = player.x;
    const px1 = player.x + player.width;
    const py0 = player.y;
    const py1 = player.y + player.height;
    for (const ember of this.embers) {
      if (!ember.active) continue;
      ember.vy += 6 * dt;
      ember.y += ember.vy * dt;
      ember.x += (this.wind * 0.55 + ember.vx) * dt;
      ember.angle += ember.spin * dt;
      ember.wobble += dt * 3;
      ember.x += Math.sin(ember.wobble) * 6 * dt;
      // Bombs zigzag hard, so the eye can tell them from embers at a glance.
      if (ember.kind === 'bomb') ember.x += Math.sin(ember.wobble * 2.2) * 55 * dt;
      if (ember.x < 10) ember.x = 10;
      if (ember.x > FIELD.width - 10) ember.x = FIELD.width - 10;
      const inCrucible = ember.y + ember.radius > py0 + 4 && ember.y - ember.radius < py1
        && ember.x > px0 - 4 && ember.x < px1 + 4;
      if (inCrucible) {
        if (ember.kind === 'ash') this.hitAsh(ember);
        else if (ember.kind === 'bomb') this.hitBomb(ember);
        else this.catchEmber(ember);
        if (this.screen !== SCREEN_PLAY) return;
        continue;
      }
      if (ember.y - ember.radius > GROUND_Y) {
        if (ember.kind !== 'ash') this.missEmber(ember);
        else ember.active = false;
      }
    }
    this.embers = this.embers.filter((ember) => ember.active);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 34 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // One fixed step. moveDir is -1, 0 or 1 from keys; mouseX steers the
  // Kindler toward the pointer when the keys are quiet. Returns nothing; the
  // caller reads world.events after the step.
  step(dt, moveDir, mouseX, stoke) {
    this.events = [];
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    if (this.stokeFlash > 0) this.stokeFlash = Math.max(0, this.stokeFlash - dt * 2);
    if (this.screen === SCREEN_TITLE) {
      this.updateEmbers(dt);
      this.updateParticles(dt);
      if (this.spawnTimer > 0) { this.spawnTimer -= dt; }
      else { this.spawnTimer = 0.5; this.spawnEmber(this.rng() < 0.8 ? 'coal' : 'spark'); }
      return;
    }
    if (this.screen !== SCREEN_PLAY) {
      this.updateParticles(dt);
      return;
    }
    if (this.paused) return;
    if (stoke) this.doStoke();
    if (this.screen !== SCREEN_PLAY) return;
    const speed = PLAYER.speed;
    if (moveDir !== 0) {
      this.player.x += moveDir * speed * dt;
    } else if (mouseX !== null && mouseX !== undefined) {
      const target = mouseX - PLAYER.width / 2;
      const diff = target - this.player.x;
      const maxMove = speed * dt;
      this.player.x += Math.max(-maxMove, Math.min(maxMove, diff));
    }
    this.player.x = Math.max(0, Math.min(FIELD.width - PLAYER.width, this.player.x));
    this.heat = Math.max(0, this.heat - HEAT_COOL_PER_SECOND * dt);
    this.updateWind(dt);
    this.updateBoss(dt);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && !this.boss) {
      this.spawnTimer = WAVE.spawnEvery(this.wave) * range(this.rng, 0.8, 1.2);
      this.spawnEmber();
      // Denser skies from mid-game on: sometimes two fall at once, so the
      // screen stays full of threats instead of one ember at a time.
      if (this.rng() < this.wave * 0.035) this.spawnEmber();
    }
    this.updateEmbers(dt);
    this.updateParticles(dt);
    if (this.screen === SCREEN_PLAY && !this.boss && this.quotaCaught >= this.quota) {
      if (this.wave >= TOTAL_WAVES) this.winGame();
      else this.nextWave();
    }
  }
}
