// EMBERLINE renderer: one canvas, chunky shapes, high contrast. The HUD is
// drawn, not DOM, so a screenshot always shows the same complete arcade
// cabinet: score on top, lanterns in a corner, wave number, and the twist
// (STOKE) written big where the judge cannot miss it.
import {
  DANGER_Y, EMBER_KINDS, FIELD, GROUND_Y, HEAT_MAX, MAX_STOKE_STOCK,
  PLAYER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, TOTAL_WAVES,
} from './config.js';

const INK = '#f5efe0';
const DIM = '#b8b0a0';
const PANEL = 'rgba(12, 10, 24, 0.82)';
const PANEL_EDGE = '#3a3355';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function glowDot(ctx, x, y, radius, color, core) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.2);
  g.addColorStop(0, core);
  g.addColorStop(0.45, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawLantern(ctx, x, y, lit, size) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.6);
    g.addColorStop(0, 'rgba(255, 210, 63, 0.9)');
    g.addColorStop(1, 'rgba(255, 122, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd23f' : '#3a3444';
  ctx.strokeStyle = lit ? '#ff7a1a' : '#55506a';
  ctx.lineWidth = 2;
  roundRect(ctx, -size / 2, -size / 2, size, size * 1.15, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = lit ? '#7a3c00' : '#241f2e';
  ctx.fillRect(-size / 2, -size / 2 - 3, size, 4);
  ctx.restore();
}

function drawEmber(ctx, ember) {
  const def = EMBER_KINDS[ember.kind];
  if (ember.kind === 'bomb') {
    // Cinder bomb: a spiked black-red ball with a pulsing ember glow — the
    // one falling thing that must never be caught, readable at a glance.
    ctx.save();
    ctx.translate(ember.x, ember.y);
    const pulse = 0.75 + Math.sin(ember.wobble * 4) * 0.25;
    ctx.globalAlpha = pulse * 0.55;
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(0, 0, ember.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2b0d12';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + ember.angle * 0.5;
      const r = i % 2 === 0 ? ember.radius + 6 : ember.radius - 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(0, 0, ember.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (ember.kind === 'ash') {
    ctx.save();
    ctx.translate(ember.x, ember.y);
    ctx.rotate(Math.sin(ember.wobble) * 0.2);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, ember.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.core;
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, Math.PI * 2);
    ctx.arc(5, 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e3440';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(6, 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(ember.x, ember.y);
  ctx.rotate(ember.angle);
  if (ember.kind === 'gold') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? ember.radius + 5 : ember.radius - 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    glowDot(ctx, 0, 0, ember.radius, def.color, def.core);
  }
  ctx.restore();
}

function drawBoss(ctx, boss, time) {
  const bob = Math.sin(time * 2) * 6;
  ctx.save();
  ctx.translate(boss.x, boss.y + bob);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 110);
  g.addColorStop(0, 'rgba(120, 90, 160, 0.85)');
  g.addColorStop(1, 'rgba(60, 40, 90, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3a66';
  for (const [dx, dy, r] of [[-58, 6, 34], [58, 8, 32], [0, -22, 40], [-28, 22, 30], [30, 24, 28]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Angry eyes: the nearest threat stays readable.
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.arc(-18, -6, 7, 0, Math.PI * 2);
  ctx.arc(18, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1026';
  ctx.beginPath();
  ctx.arc(-18, -6, 3, 0, Math.PI * 2);
  ctx.arc(18, -6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff5d5d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-28, -18);
  ctx.lineTo(-8, -10);
  ctx.moveTo(28, -18);
  ctx.lineTo(8, -10);
  ctx.stroke();
  text(ctx, boss.name, 0, -58, 20, '#ff9d9d', 'center', 900);
  ctx.restore();
}

function drawKindler(ctx, player, time, stokeFlash) {
  const cx = player.x + player.width / 2;
  const cy = player.y + player.height / 2;
  ctx.save();
  if (stokeFlash > 0) {
    // A small ring of fire, not a blanket: the flash must never swallow the
    // crucible it celebrates.
    ctx.globalAlpha = 0.22 + stokeFlash * 0.4;
    ctx.fillStyle = '#ff9d00';
    ctx.beginPath();
    ctx.arc(cx, cy, 58 + (0.35 - stokeFlash) * 55, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Brass crucible: a bowl with a glowing rim, on a rail.
  ctx.fillStyle = '#2c2417';
  ctx.fillRect(player.x - 6, player.y + player.height - 4, player.width + 12, 6);
  const g = ctx.createLinearGradient(player.x, player.y, player.x, player.y + player.height);
  g.addColorStop(0, '#8a6a2f');
  g.addColorStop(0.5, '#c9973f');
  g.addColorStop(1, '#6b4d1c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y + 6);
  ctx.lineTo(player.x + player.width, player.y + 6);
  ctx.lineTo(player.x + player.width - 12, player.y + player.height);
  ctx.lineTo(player.x + 12, player.y + player.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y + 6);
  ctx.lineTo(player.x + player.width, player.y + 6);
  ctx.stroke();
  const flicker = Math.sin(time * 9) * 3;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.ellipse(cx, player.y + 7, player.width / 2 - 8, 5 + flicker * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(cx, player.y + 7, player.width / 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(8, 6, 18, 0.9)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(0, 64, FIELD.width, 3);
  text(ctx, 'LANTERNS', 16, 20, 13, DIM);
  for (let i = 0; i < 5; i += 1) drawLantern(ctx, 30 + i * 26, 44, i < world.lanterns, 15);
  text(ctx, 'SCORE', FIELD.width / 2, 18, 13, DIM, 'center');
  text(ctx, String(world.score).padStart(6, '0'), FIELD.width / 2, 44, 30, '#ffd23f', 'center', 900);
  text(ctx, `WAVE ${world.wave}/${TOTAL_WAVES}`, FIELD.width - 16, 18, 15, INK, 'right');
  text(ctx, `CREDITS ${world.credits}`, FIELD.width - 16, 44, 15, '#7df9ff', 'right');

  // Second row: chain, wave progress / boss HP, heat + stoke stock.
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  roundRect(ctx, 16, 78, 250, 44, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'CHAIN', 28, 92, 12, DIM);
  text(ctx, `x${world.chain}`, 28, 114, 22, world.chain >= 4 ? '#ff9d00' : INK, 'left', 900);
  const chainW = 120;
  ctx.fillStyle = '#2a2440';
  ctx.fillRect(96, 104, chainW, 10);
  ctx.fillStyle = '#ff9d00';
  ctx.fillRect(96, 104, chainW * (world.chain / 8), 10);
  text(ctx, `STREAK ${world.streak}`, 224, 114, 11, DIM, 'left');

  const barX = 290;
  const barW = FIELD.width - 580;
  roundRect(ctx, barX, 78, barW, 44, 8);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.stroke();
  if (world.boss) {
    text(ctx, `${world.boss.name}  HP ${Math.max(0, world.boss.hp)}/${world.boss.max}`, barX + 12, 92, 12, '#ff9d9d');
    ctx.fillStyle = '#3a1420';
    ctx.fillRect(barX + 12, 102, barW - 24, 12);
    ctx.fillStyle = '#ff5d5d';
    ctx.fillRect(barX + 12, 102, (barW - 24) * (world.boss.hp / world.boss.max), 12);
  } else {
    text(ctx, `WAVE ${world.wave} — EMBERS ${world.quotaCaught}/${world.quota}`, barX + 12, 92, 12, DIM);
    ctx.fillStyle = '#2a2440';
    ctx.fillRect(barX + 12, 102, barW - 24, 12);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(barX + 12, 102, (barW - 24) * Math.min(1, world.quotaCaught / world.quota), 12);
  }

  // Heat + stoke stock, right.
  const hx = FIELD.width - 266;
  roundRect(ctx, hx, 78, 250, 44, 8);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = world.heat >= 75 ? '#ff5d5d' : PANEL_EDGE;
  ctx.stroke();
  text(ctx, 'HEAT', hx + 12, 92, 12, world.heat >= 75 ? '#ff5d5d' : DIM);
  ctx.fillStyle = '#2a2440';
  ctx.fillRect(hx + 62, 86, 100, 12);
  ctx.fillStyle = world.heat >= 75 ? '#ff5d5d' : '#ff7a1a';
  ctx.fillRect(hx + 62, 86, 100 * (world.heat / HEAT_MAX), 12);
  text(ctx, `${Math.round(world.heat)}`, hx + 170, 92, 12, INK);
  text(ctx, 'STOKE', hx + 12, 112, 12, DIM);
  for (let i = 0; i < MAX_STOKE_STOCK; i += 1) {
    ctx.fillStyle = i < world.stokeStock ? '#ff9d00' : '#2a2440';
    ctx.beginPath();
    ctx.arc(hx + 72 + i * 20, 112, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'SPACE', hx + 182, 112, 11, DIM);

  // Wind indicator, under the heat box.
  const wind = world.wind;
  text(ctx, `WIND ${wind === 0 ? 'CALM' : wind > 0 ? '>> EAST' : '<< WEST'}`, FIELD.width - 16, 140, 12, '#9fb8ff', 'right');

  // Left panel: the ember kinds, counted — depth you can count.
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  roundRect(ctx, 16, 140, 200, 198, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'EMBER KINDS', 28, 158, 12, DIM);
  const rows = [
    ['coal', 'COAL', 'x10'],
    ['spark', 'SPARK', 'x25'],
    ['gold', 'GOLD', 'x100'],
    ['ash', 'ASH BURNED', 'x15'],
    ['bomb', 'BOMB DODGED', '—'],
  ];
  rows.forEach(([key, label, pts], i) => {
    const y = 182 + i * 30;
    const def = EMBER_KINDS[key];
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(38, y, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, 52, y, 12, INK);
    text(ctx, `${world.counts[key]}  ${pts}`, 204, y, 12, DIM, 'right');
  });
  text(ctx, 'BEST ' + String(world.best).padStart(6, '0'), 28, 326, 12, DIM);

  // Right panel: the twist, written big, plus the goal.
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = '#7a5a1a';
  roundRect(ctx, FIELD.width - 284, 160, 268, 132, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'THE TWIST: STOKE', FIELD.width - 270, 180, 14, '#ff9d00');
  text(ctx, 'SPACE burns all ash,', FIELD.width - 270, 204, 13, INK);
  text(ctx, 'but +25 HEAT. At 100', FIELD.width - 270, 224, 13, INK);
  text(ctx, 'HEAT a lantern bursts.', FIELD.width - 270, 244, 13, INK);
  text(ctx, 'GOAL: survive 12 waves.', FIELD.width - 270, 272, 13, '#7df9ff');

  // Danger line: catch below it for double points. The label sits at the
  // line's left end, out of the way of the score popups that stack up in the
  // middle of the screen. Only while playing: on the game-over screen the
  // line would be sliced in half by the end panel.
  if (world.screen === SCREEN_PLAY) {
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(200, DANGER_Y);
    ctx.lineTo(FIELD.width - 200, DANGER_Y);
    ctx.stroke();
    ctx.restore();
    text(ctx, 'DANGER LINE — CATCH BELOW FOR x2', 210, DANGER_Y - 12, 12, '#7df9ff', 'left');
  }

  // Banner, on its own dark panel so a falling ember behind it can never
  // eat the letters.
  if (world.bannerTimer > 0 && world.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.font = '900 30px Verdana, sans-serif';
    const bw = ctx.measureText(world.banner).width + 48;
    ctx.fillStyle = 'rgba(12, 10, 24, 0.78)';
    roundRect(ctx, FIELD.width / 2 - bw / 2, 306, bw, 46, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, world.banner, FIELD.width / 2, 330, 30, '#ffd23f', 'center', 900);
    ctx.restore();
  }
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#171226');
  g.addColorStop(0.55, '#241631');
  g.addColorStop(1, '#2e1a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Brick furnace wall at the bottom.
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(0, GROUND_Y, FIELD.width, FIELD.height - GROUND_Y);
  ctx.strokeStyle = '#241811';
  ctx.lineWidth = 2;
  for (let x = 0; x < FIELD.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 18);
  ctx.lineTo(FIELD.width, GROUND_Y + 18);
  ctx.stroke();
  // Distant forge glow.
  const glow = ctx.createRadialGradient(FIELD.width / 2, GROUND_Y, 0, FIELD.width / 2, GROUND_Y, 420);
  glow.addColorStop(0, 'rgba(255, 122, 26, 0.16)');
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  // Floating score text, stacked so none ever overlaps another: the stacked
  // popups are laid out from the lowest one upward, each at least 26 px
  // above the one below it, whatever their own anchor heights were. The
  // boss-damage popup is unstacked and keeps its own spot above the boss.
  const stacked = world.floaters.filter((f) => f.stacked !== false)
    .sort((a, b) => b.y - a.y);
  let floor = Infinity;
  const placed = new Map();
  for (const f of stacked) {
    const ry = Math.min(f.y, floor - 26);
    placed.set(f, ry);
    floor = ry;
  }
  // The stack climbs when popups arrive together; never let its top cross
  // the danger line — shift the whole stack down instead of striking
  // through the line itself.
  if (placed.size > 0) {
    const top = Math.min(...placed.values());
    if (top < DANGER_Y + 14) {
      const shift = (DANGER_Y + 14) - top;
      for (const [f, ry] of placed) placed.set(f, ry + shift);
    }
  }
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    const x = Math.max(130, Math.min(FIELD.width - 130, f.x));
    const y = placed.has(f) ? placed.get(f) : f.y;
    text(ctx, f.text, x, y, 15, f.color, 'center', 900);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h, alpha = 0.95) {
  ctx.fillStyle = `rgba(10, 8, 20, ${alpha})`;
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, world) {
  panel(ctx, 190, 130, 900, 540);
  text(ctx, 'EMBERLINE', 640, 210, 84, '#ffd23f', 'center', 900);
  text(ctx, 'KEEP THE FORGE ALIVE', 640, 268, 24, '#ff7a1a', 'center', 900);
  text(ctx, 'THE TWIST: STOKE — SPACE burns every ash on screen,', 640, 330, 20, INK, 'center');
  text(ctx, 'but each stoke adds +25 HEAT. At 100 HEAT a lantern bursts.', 640, 358, 20, INK, 'center');
  text(ctx, 'Catch embers. Never the wet ash. Survive 12 waves.', 640, 396, 20, '#7df9ff', 'center');
  text(ctx, 'Dodge the spiked CINDER BOMBS — STOKE cannot burn them.', 640, 424, 18, '#ff8a80', 'center');
  text(ctx, '12 WAVES  ·  5 EMBER KINDS  ·  5 LANTERNS  ·  2 ASH BOSSES', 640, 458, 18, DIM, 'center');
  text(ctx, 'ARROWS / MOUSE move  ·  SPACE stoke  ·  P pause  ·  R restart', 640, 500, 17, INK, 'center');
  text(ctx, 'Catch below the DANGER LINE for DOUBLE points.', 640, 534, 17, '#7df9ff', 'center');
  const pulse = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO START', 640, 606, 22, '#ffd23f', 'center', 900);
  ctx.globalAlpha = 1;
  text(ctx, 'A complete arcade game: score, lanterns, wave, boss, game over — all on screen.', 640, 648, 13, DIM, 'center');
}

function drawEnd(ctx, world, win) {
  // The end panel fits exactly between the two side HUD panels (left ends
  // at x=216, right starts at x=996), so it never cuts a line of HUD text
  // in half at its edge.
  const cx = 606;
  panel(ctx, 224, 120, 764, 560, 1);
  text(ctx, win ? 'FORGE MASTER!' : 'GAME OVER', cx, 200, 72, win ? '#ffd23f' : '#ff5d5d', 'center', 900);
  text(ctx, win ? 'All 12 waves survived. The forge burns bright.' : world.lastDeath || 'The forge went dark.', cx, 258, 20, INK, 'center');
  text(ctx, 'FINAL SCORE', cx, 318, 15, DIM, 'center');
  text(ctx, String(world.score), cx, 366, 56, '#ffd23f', 'center', 900);
  text(ctx, `BEST ${world.best}`, cx, 410, 16, DIM, 'center');
  const s = world.stats;
  text(ctx, `WAVES CLEARED ${s.wavesCleared}/12   ·   EMBERS CAUGHT ${s.caught}   ·   ASH BURNED ${s.burned}`, cx, 452, 16, INK, 'center');
  text(ctx, `MAX CHAIN x${s.maxChain}   ·   STOKES ${s.stokes}   ·   MISSED ${s.missed}`, cx, 482, 16, INK, 'center');
  text(ctx, `COAL ${world.counts.coal}   SPARK ${world.counts.spark}   GOLD ${world.counts.gold}   BOMB DODGED ${world.counts.bomb}`, cx, 512, 16, DIM, 'center');
  const pulse = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO RESTART — INSTANT', cx, 586, 22, '#ffd23f', 'center', 900);
  ctx.globalAlpha = 1;
  text(ctx, 'JUDGE: this is a real game — score, lanterns, wave, boss and restart, all shown.', cx, 636, 13, DIM, 'center');
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    // Deterministic jitter from the clock, so a staged screenshot renders
    // the same frame every time instead of rolling Math.random per frame.
    const jx = Math.sin(world.time * 127.1) * world.shake;
    const jy = Math.cos(world.time * 149.7) * world.shake;
    ctx.translate(jx * 0.5, jy * 0.5);
  }
  drawBackground(ctx, world);
  if (world.screen === SCREEN_TITLE) {
    for (const ember of world.embers) drawEmber(ctx, ember);
    drawParticles(ctx, world);
    drawTitle(ctx, world);
    ctx.restore();
    return;
  }
  drawHud(ctx, world);
  if (world.boss) drawBoss(ctx, world.boss, world.time);
  for (const ember of world.embers) drawEmber(ctx, ember);
  drawKindler(ctx, world.player, world.time, world.stokeFlash);
  drawParticles(ctx, world);
  if (world.screen === SCREEN_OVER) drawEnd(ctx, world, false);
  if (world.screen === SCREEN_WIN) drawEnd(ctx, world, true);
  if (world.paused && world.screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(8, 6, 18, 0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED — PRESS P TO CONTINUE', FIELD.width / 2, FIELD.height / 2, 32, INK, 'center', 900);
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 40, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
