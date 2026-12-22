// Sunset Harbor Kart — a complete kart racer in plain canvas 2D.
// Pseudo-3D segmented road around a sunset harbor: 8 karts on the grid,
// item boxes, coins, boost pads, drift turbos, three laps, a real finish.

import { KartAudio } from './audio.js';
import {
  drawKart, drawItemBox, drawCoin, drawBanana, drawPalm, drawSign,
  drawBuilding, drawLighthouse, drawFerris, drawArch,
} from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new KartAudio();

let W = 1280;
let H = 720;
function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------------------------ track
const SEG_LEN = 200;
const ROAD_W = 2100;
const CAM_H = 1150;
const CAM_DEPTH = 0.84;
const PLAYER_Z = CAM_H * CAM_DEPTH;
const DRAW_DIST = 115;
const MAX_SPEED = 11800;
const START_SEG = 12;

const segments = [];
let trackLength = 0;

function lastY() {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    items: [],
    coins: [],
    boostPad: false,
    color: Math.floor(n / 3) % 2,
  });
}

function addRoad(enter, hold, leave, curve, hill) {
  const startY = lastY();
  const endY = startY + hill * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(curve * (n / enter), startY + (endY - startY) * easeInOut(n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(curve, startY + (endY - startY) * easeInOut((enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(curve * (1 - n / leave), startY + (endY - startY) * easeInOut((enter + hold + n) / total));
  }
}
function easeInOut(t) { return t * t * (3 - 2 * t); }

function buildTrack() {
  segments.length = 0;
  // harbor straight, lighthouse bend, market esses, bridge climb,
  // ferris sweeper, dockyard hairpin, sunset chute home
  addRoad(25, 25, 25, 0, 0);
  addRoad(30, 30, 30, 2.2, 6);
  addRoad(25, 25, 25, -1.6, -4);
  addRoad(20, 20, 20, 3.4, 10);
  addRoad(25, 25, 25, -3.0, -8);
  addRoad(30, 30, 30, 1.4, 14);
  addRoad(25, 25, 25, -2.4, -12);
  addRoad(20, 20, 20, 4.6, 4);
  addRoad(25, 25, 25, -4.2, -6);
  addRoad(30, 30, 30, 2.8, 16);
  addRoad(30, 30, 30, -1.8, -18);
  addRoad(25, 25, 25, 0, 2);
  // flatten the seam back to the start height
  const seamY = segments[segments.length - 1].p2.world.y;
  const fix = 24;
  for (let n = 0; n < fix; n++) {
    addSegment(0, seamY * (1 - easeInOut((n + 1) / fix)));
  }
  trackLength = segments.length * SEG_LEN;

  const signs = [
    [40, 'HARBOR GP', '#e63950'], [150, 'LIGHTHOUSE', '#1d6fb8'],
    [270, 'MARKET', '#e07b00'], [390, 'FERRIS', '#7a3fd1'],
    [520, 'DOCKYARD', '#0d8a6a'], [640, 'SUNSET', '#d1478c'],
  ];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (i % 6 === 0) seg.sprites.push({ type: 'palm', offset: -1.75 - (i % 18) * 0.03, seed: i });
    if (i % 6 === 3) seg.sprites.push({ type: 'palm', offset: 1.8 + (i % 12) * 0.03, seed: i + 1 });
    if (i % 47 === 20) seg.sprites.push({ type: 'building', offset: -4.1, seed: i, color: pick(['#3b4a7a', '#5a3d6e', '#274b63', '#6e3d4a'], i) });
    if (i % 53 === 30) seg.sprites.push({ type: 'building', offset: 4.3, seed: i + 7, color: pick(['#274b63', '#6e4a3d', '#3d5a6e', '#4a3d6e'], i + 3) });
    if (i % 90 === 45) seg.sprites.push({ type: 'lamp', offset: -1.28, seed: i });
    if (i % 90 === 0 && i > 0) seg.sprites.push({ type: 'lamp', offset: 1.28, seed: i });
  }
  segments[118].sprites.push({ type: 'lighthouse', offset: -3.1, seed: 5 });
  segments[430].sprites.push({ type: 'ferris', offset: 4.4, seed: 9 });
  for (const [idx, text, bg] of signs) {
    if (segments[idx]) segments[idx].sprites.push({ type: 'sign', offset: 2.45, text, bg, seed: idx });
  }
  // item box rows: three across the road, again and again around the lap
  for (let base = 70; base < segments.length - 30; base += 105) {
    for (const off of [-0.62, 0, 0.62]) {
      segments[base].items.push({ offset: off, takenLap: -1 });
    }
  }
  // coin arcs on the racing line
  for (let base = 45; base < segments.length - 40; base += 150) {
    for (let k = 0; k < 6; k++) {
      segments[base + k * 3].coins.push({ offset: Math.sin(k * 0.9) * 0.55, takenLap: -1 });
    }
  }
  for (const idx of [210, 470, 690]) {
    for (let k = 0; k < 3; k++) if (segments[idx + k]) segments[idx + k].boostPad = true;
  }
}
function pick(arr, i) { return arr[Math.abs(i) % arr.length]; }

function findSegment(z) {
  const zz = ((z % trackLength) + trackLength) % trackLength;
  return segments[Math.floor(zz / SEG_LEN) % segments.length];
}

// minimap outline: a stylised circuit loop; dots sit by lap fraction.
// Control points trace the harbor layout: lighthouse bend top-left,
// market esses, ferris sweeper right, dockyard hairpin bottom.
let mapPoints = [];
function buildMap() {
  const ctrl = [
    [0.42, 0.96], [0.30, 0.82], [0.34, 0.62], [0.18, 0.48], [0.24, 0.28],
    [0.46, 0.16], [0.66, 0.24], [0.60, 0.42], [0.80, 0.52], [0.86, 0.72],
    [0.70, 0.88], [0.56, 0.80], [0.50, 0.92],
  ];
  mapPoints = [];
  const steps = 26;
  for (let i = 0; i < ctrl.length; i++) {
    const p0 = ctrl[(i - 1 + ctrl.length) % ctrl.length];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % ctrl.length];
    const p3 = ctrl[(i + 2) % ctrl.length];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const catmull = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t +
        (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      mapPoints.push({ x: catmull(p0[0], p1[0], p2[0], p3[0]), y: catmull(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
}
function mapPointAt(progress) {
  const frac = (((progress - START_SEG * SEG_LEN) % trackLength) + trackLength) % trackLength / trackLength;
  return mapPoints[Math.floor(frac * mapPoints.length) % mapPoints.length];
}

// ------------------------------------------------------------------ racers
const RIVAL_DEFS = [
  { name: 'MIRA', body: '#3fd0c9', helmet: '#0d7a8a' },
  { name: 'JUN', body: '#7a5cff', helmet: '#3d2a8a' },
  { name: 'PIP', body: '#4cc96f', helmet: '#1d6e3a' },
  { name: 'SOLA', body: '#ff8c42', helmet: '#a34a00' },
  { name: 'NOVA', body: '#ff5d8f', helmet: '#a31d4f' },
  { name: 'REX', body: '#ffd23f', helmet: '#8a6a00' },
  { name: 'IVY', body: '#4a90ff', helmet: '#1d3a8a' },
];
const PLAYER = { name: 'YOU', body: '#e63950', helmet: '#ffd23f' };
const ITEMS = ['turbo', 'shield', 'banana', 'rocket'];
const ITEM_LABEL = { turbo: 'TURBO', shield: 'SHIELD', banana: 'BANANA', rocket: 'ROCKET' };

const game = {
  state: 'menu', // menu | countdown | race | results
  paused: false,
  mode: 'gp',
  lapsTotal: 3,
  time: 0,
  raceTime: 0,
  countdown: 0,
  lastCount: 4,
  message: '',
  messageT: 0,
  skyOffset: 0,
  hillOffset: 0,
  shake: 0,
  finishPlace: 0,
  results: [],
  bestLap: null,
};

const player = {
  progress: 0, x: 0, speed: 0, lap: 1, lapStart: 0, lastLap: null,
  item: null, roulette: 0, boost: 0, shield: 0, spin: 0, drift: 0,
  drifting: false, coins: 0, finished: false, finishTime: 0, bumpCd: 0,
};
let rivals = [];
let bananas = [];
let rockets = [];
let particles = [];

function resetRace(mode) {
  game.mode = mode;
  game.lapsTotal = mode === 'sprint' ? 1 : 3;
  game.raceTime = 0;
  game.countdown = 3.6;
  game.lastCount = 4;
  game.message = '';
  game.messageT = 0;
  game.finishPlace = 0;
  game.results = [];
  game.paused = false;
  const startZ = START_SEG * SEG_LEN;
  Object.assign(player, {
    progress: startZ - 3400, x: 0.45, speed: 0, lap: 1, lapStart: 0,
    lastLap: null, item: null, roulette: 0, boost: 0, shield: 0, spin: 0,
    drift: 0, drifting: false, coins: 0, finished: false, finishTime: 0, bumpCd: 0,
  });
  rivals = RIVAL_DEFS.map((def, i) => {
    const row = Math.floor(i / 2);
    return {
      ...def,
      number: i + 2,
      progress: startZ - 3400 + (7 - i) * 380,
      x: (i % 2 === 0 ? -0.52 : 0.52) + (row % 2 === 0 ? -0.10 : 0.10),
      speed: 0,
      skill: 0.93 + (i % 4) * 0.02,
      wander: Math.random() * Math.PI * 2,
      slow: 0, spin: 0, finished: false, finishTime: 0,
    };
  });
  if (mode === 'trial') rivals = [];
  bananas = [];
  rockets = [];
  particles = [];
  for (const seg of segments) {
    for (const it of seg.items) it.takenLap = -1;
    for (const c of seg.coins) c.takenLap = -1;
  }
  game.state = 'countdown';
  audio.ensure();
  audio.startEngine();
  announce(`${mode === 'gp' ? 'Grand Prix' : mode === 'sprint' ? 'Sprint' : 'Time Trial'} — ${game.lapsTotal} lap${game.lapsTotal > 1 ? 's' : ''}. Get ready.`);
}

function announce(text) { statusEl.textContent = text; }
function showMessage(text, dur = 2.2) { game.message = text; game.messageT = dur; }

function playerRank() {
  let rank = 1;
  for (const r of rivals) if (r.progress > player.progress) rank++;
  return rank;
}
function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 >= 11 && n % 100 <= 13) ? 0 : n % 10]); }

// ------------------------------------------------------------------ input
const keys = {};
let mouse = { x: 0, y: 0, clicked: false };
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  audio.ensure();
  if (e.code === 'KeyM') { showMessage(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2); return; }
  if (game.state === 'menu') {
    if (e.code === 'Digit1' || e.code === 'Enter') resetRace('gp');
    else if (e.code === 'Digit2') resetRace('sprint');
    else if (e.code === 'Digit3') resetRace('trial');
  } else if (game.state === 'results') {
    if (e.code === 'Enter' || e.code === 'KeyR') resetRace(game.mode);
    else if (e.code === 'Escape') toMenu();
  } else {
    if (e.code === 'KeyP' || e.code === 'Escape') game.paused = !game.paused;
    if (e.code === 'KeyR') resetRace(game.mode);
    if (e.code === 'Space') useItem();
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.clicked = true;
  audio.ensure();
});
function toMenu() {
  game.state = 'menu';
  game.paused = false;
  audio.stopEngine();
}
const left = () => keys.ArrowLeft || keys.KeyA;
const right = () => keys.ArrowRight || keys.KeyD;
const up = () => keys.ArrowUp || keys.KeyW;
const down = () => keys.ArrowDown || keys.KeyS;
const driftKey = () => keys.ShiftLeft || keys.ShiftRight || keys.KeyK;

// ------------------------------------------------------------------ items
function giveItem() {
  const rank = playerRank();
  const pool = rank <= 2
    ? ['banana', 'shield', 'turbo', 'banana']
    : rank >= 6
      ? ['turbo', 'rocket', 'turbo', 'shield']
      : ITEMS;
  player.item = pool[Math.floor(Math.random() * pool.length)];
  audio.pickup();
  showMessage(ITEM_LABEL[player.item] + '!', 1.1);
}

function useItem() {
  if (game.state !== 'race' || game.paused || !player.item || player.spin > 0) return;
  const item = player.item;
  player.item = null;
  if (item === 'turbo') {
    player.boost = Math.max(player.boost, 2.4);
    audio.boost();
    burst(26, '#ffb03a');
  } else if (item === 'shield') {
    player.shield = 9;
    audio.shieldUp();
  } else if (item === 'banana') {
    bananas.push({ progress: player.progress - 650, x: player.x, armed: 1.2, owner: 'you' });
    audio.click();
  } else if (item === 'rocket') {
    rockets.push({ progress: player.progress + 500, x: player.x, life: 4 });
    audio.rocket();
  }
}

function burst(n, color) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x: W / 2 + (Math.random() - 0.5) * 160,
      y: H * 0.86 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 320,
      vy: -Math.random() * 260 - 40,
      life: 0.5 + Math.random() * 0.5,
      size: 3 + Math.random() * 6,
      color,
    });
  }
}

// ------------------------------------------------------------------ update
function update(dt) {
  game.time += dt;
  if (game.messageT > 0) game.messageT -= dt;
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  particles = particles.filter((p) => p.life > 0);
  if (game.paused) return;

  if (game.state === 'countdown') {
    game.countdown -= dt;
    const count = Math.ceil(game.countdown - 0.6);
    if (count !== game.lastCount && count >= 0) {
      game.lastCount = count;
      audio.countBeep(count === 0);
    }
    if (up()) player.speed = Math.min(player.speed + 900 * dt, 1400); // revving
    else player.speed = Math.max(0, player.speed - 1600 * dt);
    if (game.countdown <= 0.6) {
      game.state = 'race';
      player.lapStart = 0;
      showMessage('GO!', 1.4);
      announce('Go! Race started.');
    }
    audio.setEngine(player.speed / MAX_SPEED, false);
    return;
  }
  if (game.state !== 'race') return;

  game.raceTime += dt;
  const seg = findSegment(player.progress + PLAYER_Z);
  const speedPct = player.speed / MAX_SPEED;
  const startZ = START_SEG * SEG_LEN;
  const finishProgress = startZ + game.lapsTotal * trackLength;

  // --- player driving
  const steering = (left() ? -1 : 0) + (right() ? 1 : 0);
  const wantDrift = driftKey() && steering !== 0 && speedPct > 0.45 && player.spin <= 0;
  if (wantDrift) {
    player.drifting = true;
    player.drift = Math.min(1.6, player.drift + dt);
    if (Math.random() < 0.75) {
      particles.push({
        x: W / 2 + steering * -70 + (Math.random() - 0.5) * 90,
        y: H * 0.90, vx: -steering * (120 + Math.random() * 220),
        vy: -40 - Math.random() * 130, life: 0.35, size: 3 + Math.random() * 4,
        color: player.drift > 0.9 ? '#ffb03a' : '#7df9ff',
      });
    }
  } else if (player.drifting) {
    player.drifting = false;
    if (player.drift > 0.55) {
      player.boost = Math.max(player.boost, 0.7 + player.drift * 0.8);
      audio.boost();
      showMessage('DRIFT TURBO!', 1.0);
    }
    player.drift = 0;
  }

  const offroad = Math.abs(player.x) > 1.02;
  let topSpeed = MAX_SPEED * (1 + Math.min(0.08, player.coins * 0.004));
  if (player.boost > 0) topSpeed *= 1.38;
  if (offroad) topSpeed *= 0.38;
  if (player.spin > 0) topSpeed *= 0.25;

  if (player.spin > 0) player.spin -= dt;
  if (player.boost > 0) player.boost -= dt;
  if (player.shield > 0) player.shield -= dt;
  if (player.bumpCd > 0) player.bumpCd -= dt;

  if (up() && player.spin <= 0) {
    player.speed += (player.boost > 0 ? 9800 : 6400) * dt;
  } else if (down()) {
    player.speed -= 9000 * dt;
  } else {
    player.speed -= 1500 * dt;
  }
  if (offroad && speedPct > 0.3) {
    game.shake = Math.max(game.shake, 3);
    if (Math.random() < 0.5) {
      particles.push({
        x: W / 2 + (Math.random() - 0.5) * 200, y: H * 0.92,
        vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120,
        life: 0.45, size: 5 + Math.random() * 7, color: 'rgba(216,178,120,0.8)',
      });
    }
  }
  player.speed = Math.max(0, Math.min(player.speed, topSpeed));
  if (player.speed > topSpeed) player.speed = Math.max(topSpeed, player.speed - 5000 * dt);

  const dx = dt * 2.15 * (0.35 + speedPct * 0.85) * (player.drifting ? 1.45 : 1);
  if (player.spin <= 0) player.x += steering * dx;
  player.x -= dx * speedPct * seg.curve * 0.31; // centrifugal push
  if (player.x < -2.35) { player.x = -2.35; player.speed *= 0.985; }
  if (player.x > 2.35) { player.x = 2.35; player.speed *= 0.985; }

  const prevProgress = player.progress;
  player.progress += player.speed * dt;
  game.skyOffset += seg.curve * speedPct * dt * 0.55;
  game.hillOffset += seg.curve * speedPct * dt * 1.15;

  // --- lap counting
  const lapLine = startZ + (player.lap) * trackLength;
  if (!player.finished && prevProgress < lapLine && player.progress >= lapLine) {
    const lapTime = game.raceTime - player.lapStart;
    player.lastLap = lapTime;
    if (!game.bestLap || lapTime < game.bestLap) game.bestLap = lapTime;
    player.lapStart = game.raceTime;
    player.lap += 1;
    if (player.progress >= finishProgress) {
      finishRace();
    } else {
      audio.lap();
      showMessage(player.lap === game.lapsTotal ? 'FINAL LAP!' : `LAP ${player.lap}`, 2.0);
      announce(`Lap ${player.lap} of ${game.lapsTotal}. Position ${playerRank()}.`);
    }
  }

  // --- pickups on the player's segment
  const here = findSegment(player.progress);
  if (player.roulette > 0) {
    player.roulette -= dt;
    if (player.roulette <= 0) giveItem();
  }
  for (const it of here.items) {
    if (it.takenLap !== player.lap && Math.abs(player.x - it.offset) < 0.42 && !player.item && player.roulette <= 0) {
      it.takenLap = player.lap;
      player.roulette = 0.9;
      burst(14, '#7df9ff');
    }
  }
  for (const c of here.coins) {
    if (c.takenLap !== player.lap && Math.abs(player.x - c.offset) < 0.38) {
      c.takenLap = player.lap;
      player.coins += 1;
      audio.coin();
    }
  }
  if (here.boostPad && Math.abs(player.x) < 0.85 && player.boost < 0.9) {
    player.boost = 1.15;
    audio.boost();
  }

  // --- rivals
  for (const r of rivals) {
    const rSeg = findSegment(r.progress + PLAYER_Z);
    let target = MAX_SPEED * r.skill;
    target *= 1 - Math.min(0.34, Math.abs(rSeg.curve) * 0.055);
    const gap = r.progress - player.progress;
    if (gap > 9000) target *= 0.94;       // leaders ease off a touch
    if (gap < -9000) target *= 1.05;      // trailers fight back
    if (r.slow > 0) { r.slow -= dt; target *= 0.35; }
    if (r.spin > 0) { r.spin -= dt; target *= 0.2; }
    r.speed += Math.max(-9000 * dt, Math.min(5200 * dt, (target - r.speed) * dt * 1.6));
    r.progress += r.speed * dt;
    r.wander += dt * (0.5 + r.skill * 0.4);
    const lineX = Math.max(-0.75, Math.min(0.75, -rSeg.curve * 0.13 + Math.sin(r.wander) * 0.38));
    r.x += Math.max(-dt * 0.9, Math.min(dt * 0.9, (lineX - r.x) * dt * 1.4));
    if (!r.finished && r.progress >= finishProgress) {
      r.finished = true;
      r.finishTime = game.raceTime;
    }
    // bump with the player
    if (player.bumpCd <= 0 && Math.abs(r.progress - player.progress) < 520 &&
        Math.abs(r.x - player.x) < 0.34 && player.spin <= 0) {
      player.bumpCd = 0.7;
      player.speed *= 0.80;
      player.x += player.x < r.x ? -0.22 : 0.22;
      r.speed *= 1.04;
      game.shake = Math.max(game.shake, 5);
      audio.hit();
      showMessage('BUMP!', 0.8);
    }
  }

  // --- bananas & rockets
  for (const b of bananas) {
    if (b.armed > 0) b.armed -= dt;
    if (b.armed <= 0 && b.owner !== 'you' && Math.abs(b.progress - player.progress) < 420 &&
        Math.abs(b.x - player.x) < 0.34 && player.spin <= 0) {
      b.dead = true;
      if (player.shield > 0) { player.shield = 0; showMessage('SHIELD SAVED YOU!', 1.4); audio.shieldUp(); }
      else { player.spin = 1.25; player.speed *= 0.3; audio.slip(); showMessage('SLIPPED!', 1.4); }
    }
    for (const r of rivals) {
      if (b.armed <= 0 && Math.abs(b.progress - r.progress) < 420 &&
          Math.abs(b.x - r.x) < 0.34 && r.spin <= 0) {
        b.dead = true;
        r.spin = 1.4;
        r.speed *= 0.3;
        if (Math.abs(r.progress - player.progress) < 9000) showMessage(`${r.name} SLIPPED!`, 1.4);
      }
    }
  }
  bananas = bananas.filter((b) => !b.dead && player.progress - b.progress < trackLength * 0.6);

  for (const rocket of rockets) {
    rocket.life -= dt;
    rocket.progress += MAX_SPEED * 1.85 * dt;
    let target = null;
    for (const r of rivals) {
      if (r.progress > rocket.progress - 300 && (!target || r.progress < target.progress)) target = r;
    }
    if (target) rocket.x += Math.max(-dt * 2.4, Math.min(dt * 2.4, (target.x - rocket.x) * dt * 3));
    if (target && Math.abs(target.progress - rocket.progress) < 480 && Math.abs(target.x - rocket.x) < 0.5) {
      target.spin = 1.5;
      target.speed *= 0.28;
      rocket.life = 0;
      audio.hit();
      showMessage(`ROCKET HIT ${target.name}!`, 1.6);
      burst(18, '#ff8c42');
    }
  }
  rockets = rockets.filter((r) => r.life > 0);

  // rival banana drops keep the player honest
  if (rivals.length && Math.random() < dt * 0.05) {
    const ahead = rivals.filter((r) => r.progress > player.progress + 1500 && r.progress < player.progress + 14000);
    if (ahead.length) {
      const r = ahead[Math.floor(Math.random() * ahead.length)];
      bananas.push({ progress: r.progress - 650, x: r.x, armed: 1.0, owner: r.name });
    }
  }

  audio.setEngine(speedPct, player.boost > 0);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 14);
}

function finishRace() {
  player.finished = true;
  player.finishTime = game.raceTime;
  game.finishPlace = playerRank();
  const startZ = START_SEG * SEG_LEN;
  const finishProgress = startZ + game.lapsTotal * trackLength;
  const rows = [{ name: 'YOU', time: player.finishTime, you: true, body: PLAYER.body }];
  for (const r of rivals) {
    const remaining = Math.max(0, finishProgress - r.progress);
    const est = r.finished ? r.finishTime : game.raceTime + remaining / (MAX_SPEED * r.skill * 0.82);
    rows.push({ name: r.name, time: est, you: false, body: r.body });
  }
  rows.sort((a, b) => a.time - b.time);
  game.results = rows;
  game.state = 'results';
  audio.fanfare();
  audio.stopEngine();
  for (let i = 0; i < 90; i++) {
    particles.push({
      x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
      vx: (Math.random() - 0.5) * 90, vy: 90 + Math.random() * 160,
      life: 2.4 + Math.random(), size: 4 + Math.random() * 6,
      color: pick(['#ffd23f', '#ff5d8f', '#3fd0c9', '#7a5cff', '#ff8c42'], i),
    });
  }
  announce(`Finished ${ordinal(game.finishPlace)} of ${rivals.length + 1}.`);
}

// ------------------------------------------------------------------ render
function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * W) / 2);
}

function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function drawSky() {
  const horizon = H * 0.52;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  sky.addColorStop(0, '#2b1b5e');
  sky.addColorStop(0.38, '#7a2a7a');
  sky.addColorStop(0.68, '#e0507a');
  sky.addColorStop(0.9, '#ff9a3d');
  sky.addColorStop(1, '#ffd23f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stars up top
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 173.3 - game.skyOffset * 12) % W + W) % W;
    const sy = (i * 97.7) % (H * 0.30);
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 14;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // sun with harbor stripes
  const sunX = W * 0.5 - (game.skyOffset * 30 % (W * 0.4));
  const sunY = horizon - H * 0.16;
  const sunR = H * 0.17;
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sunGrad.addColorStop(0, '#ffe9a3');
  sunGrad.addColorStop(0.6, '#ffb03a');
  sunGrad.addColorStop(1, '#ff5d5d');
  ctx.fillStyle = sunGrad;
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(122,42,122,0.55)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(sunX - sunR, sunY + sunR * (0.18 + i * 0.2), sunR * 2, 3 + i * 2.4);
  }

  // clouds
  ctx.fillStyle = 'rgba(255,180,200,0.5)';
  for (let i = 0; i < 9; i++) {
    const cx = (((i * 331 - game.skyOffset * 46) % (W + 360)) + W + 360) % (W + 360) - 180;
    const cy = H * (0.08 + (i % 4) * 0.07);
    const cw = 90 + (i % 3) * 60;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, cw * 0.20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.4, cy + 6, cw * 0.6, cw * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // far mountains + harbor skyline silhouettes
  drawRidge(horizon, H * 0.16, '#4a2a6e', game.hillOffset * 22, 0.9);
  drawRidge(horizon, H * 0.09, '#33194f', game.hillOffset * 55, 2.1);
  ctx.fillStyle = '#241239';
  const base = horizon + 2;
  for (let i = 0; i < 26; i++) {
    const bw = 46 + ((i * 53) % 60);
    const bx = (((i * 137 - game.hillOffset * 90) % (W + 220)) + W + 220) % (W + 220) - 110;
    const bh = 26 + ((i * 71) % 74);
    ctx.fillRect(bx, base - bh, bw, bh);
    if (i % 6 === 2) { // harbor crane
      ctx.fillRect(bx + bw / 2 - 3, base - bh - 52, 6, 52);
      ctx.fillRect(bx + bw / 2 - 3, base - bh - 52, 58, 5);
      ctx.fillRect(bx + bw / 2 + 48, base - bh - 52, 3, 26);
    }
  }
  // sea glints at the horizon edges
  ctx.fillStyle = 'rgba(255,170,90,0.35)';
  for (let i = 0; i < 40; i++) {
    const gx = ((i * 211 - game.hillOffset * 130) % W + W) % W;
    ctx.fillRect(gx, horizon + 4 + (i % 5) * 5, 26 + (i % 4) * 12, 2);
  }
}

function drawRidge(horizon, amp, color, offset, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 24) {
    const y = horizon - amp * (0.45 + 0.55 * Math.abs(Math.sin((x + offset) * 0.004 + seed) *
      Math.cos((x + offset) * 0.0016 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, horizon);
  ctx.closePath(); ctx.fill();
}

const COLORS = {
  road: ['#4b4258', '#524861'],
  ground: ['#1d7a5e', '#1a7057'],
  sand: ['#e8c98a', '#dfbd7c'],
  rumble: ['#e63950', '#f5f0e6'],
  lane: '#ffe9a3',
  fog: 'rgba(255,140,110,',
};

function renderRoad() {
  // progress grows past one lap; the road itself is a loop
  const position = ((player.progress % trackLength) + trackLength) % trackLength;
  const baseSeg = findSegment(position);
  const basePct = ((position % SEG_LEN) / SEG_LEN);
  const playerSeg = findSegment(position + PLAYER_Z);
  const playerPct = (((position + PLAYER_Z) % SEG_LEN) / SEG_LEN);
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  const maxY = H;

  let x = 0;
  let dx = -(baseSeg.curve * basePct);
  const drawn = [];

  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segments[(baseSeg.index + n) % segments.length];
    const looped = seg.index < baseSeg.index;
    const fog = Math.pow(n / DRAW_DIST, 2.1);
    const clip = drawn.length ? drawn[drawn.length - 1].clipY : maxY;

    const camZ = position - PLAYER_Z - (looped ? trackLength : 0);
    project(seg.p1, player.x * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, player.x * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx;
    dx += seg.curve;
    seg.clipY = clip;
    seg.fog = fog;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= clip) {
      continue;
    }
    drawn.push(seg);
    const c = seg.color;
    const x1 = seg.p1.screen.x; const y1 = seg.p1.screen.y; const w1 = seg.p1.screen.w;
    const x2 = seg.p2.screen.x; const y2 = seg.p2.screen.y; const w2 = seg.p2.screen.w;

    // ground: harbor green with a sand shoulder
    ctx.fillStyle = COLORS.ground[c];
    ctx.fillRect(0, y2, W, y1 - y2);
    polygon(x1 - w1 * 1.32, y1, x1 - w1 * 1.10, y1, x2 - w2 * 1.10, y2, x2 - w2 * 1.32, y2, COLORS.sand[c]);
    polygon(x1 + w1 * 1.10, y1, x1 + w1 * 1.32, y1, x2 + w2 * 1.32, y2, x2 + w2 * 1.10, y2, COLORS.sand[c]);
    // rumble strips
    polygon(x1 - w1 * 1.10, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 * 1.10, y2, COLORS.rumble[c]);
    polygon(x1 + w1, y1, x1 + w1 * 1.10, y1, x2 + w2 * 1.10, y2, x2 + w2, y2, COLORS.rumble[c]);
    // asphalt
    polygon(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, COLORS.road[c]);
    // start/finish checker band
    if (seg.index === START_SEG) {
      const cols = 10;
      for (let i = 0; i < cols; i++) {
        const fx1 = x1 - w1 + (2 * w1 * i) / cols;
        const fx2 = x1 - w1 + (2 * w1 * (i + 1)) / cols;
        const gx1 = x2 - w2 + (2 * w2 * i) / cols;
        const gx2 = x2 - w2 + (2 * w2 * (i + 1)) / cols;
        polygon(fx1, y1, fx2, y1, gx2, y2, gx1, y2, (i + c) % 2 ? '#141824' : '#ffffff');
      }
    }
    // boost pad chevrons
    if (seg.boostPad) {
      ctx.fillStyle = c ? '#ffb03a' : '#ff8c1a';
      polygon(x1 - w1 * 0.5, y1, x1, y1 - (y1 - y2) * 0.0, x2, y2, x2 - w2 * 0.5, y2, ctx.fillStyle);
      polygon(x1, y1, x1 + w1 * 0.5, y1, x2 + w2 * 0.5, y2, x2, y2, c ? '#ff8c1a' : '#ffb03a');
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const my = (y1 + y2) / 2;
      const mw = (w1 + w2) / 2;
      ctx.beginPath();
      ctx.moveTo((x1 + x2) / 2 - mw * 0.28, my + (y1 - y2) * 0.22);
      ctx.lineTo((x1 + x2) / 2, my - (y1 - y2) * 0.30);
      ctx.lineTo((x1 + x2) / 2 + mw * 0.28, my + (y1 - y2) * 0.22);
      ctx.lineTo((x1 + x2) / 2, my + (y1 - y2) * 0.02);
      ctx.closePath(); ctx.fill();
    }
    // lane lines
    if (c === 0) {
      for (const laneX of [-0.34, 0.34]) {
        const lw1 = Math.max(1, w1 * 0.018);
        const lw2 = Math.max(1, w2 * 0.018);
        polygon(x1 + w1 * laneX - lw1, y1, x1 + w1 * laneX + lw1, y1,
          x2 + w2 * laneX + lw2, y2, x2 + w2 * laneX - lw2, y2, COLORS.lane);
      }
    }
    if (fog > 0.02) {
      ctx.fillStyle = COLORS.fog + (fog * 0.75).toFixed(3) + ')';
      ctx.fillRect(0, y2, W, y1 - y2);
    }
  }

  // sprites, items, rivals — far to near
  const rivalBySeg = new Map();
  for (const r of rivals) {
    const idx = findSegment(r.progress).index;
    if (!rivalBySeg.has(idx)) rivalBySeg.set(idx, []);
    rivalBySeg.get(idx).push(r);
  }
  const bananaBySeg = new Map();
  for (const b of bananas) {
    const idx = findSegment(b.progress).index;
    if (!bananaBySeg.has(idx)) bananaBySeg.set(idx, []);
    bananaBySeg.get(idx).push(b);
  }
  const rocketBySeg = new Map();
  for (const r of rockets) {
    const idx = findSegment(r.progress).index;
    if (!rocketBySeg.has(idx)) rocketBySeg.set(idx, []);
    rocketBySeg.get(idx).push(r);
  }

  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    const sx = seg.p1.screen.x;
    const sy = seg.p1.screen.y;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, seg.clipY);
    ctx.clip();

    for (const spr of seg.sprites) {
      const destX = sx + (scale * spr.offset * ROAD_W * W) / 2;
      if (spr.type === 'palm') {
        drawPalm(ctx, destX, sy, scale * 3000 * H / 2, spr.offset < 0 ? 0.22 : -0.22, spr.seed % 2);
      } else if (spr.type === 'building') {
        const bw = scale * 1750 * W / 2;
        drawBuilding(ctx, destX, sy, bw, scale * 2700 * H / 2, spr.color, spr.seed);
      } else if (spr.type === 'lighthouse') {
        drawLighthouse(ctx, destX, sy, scale * 5200 * H / 2);
      } else if (spr.type === 'ferris') {
        drawFerris(ctx, destX, sy, scale * 3600 * H / 2, game.time);
      } else if (spr.type === 'sign') {
        drawSign(ctx, destX, sy, scale * 1080 * W / 2, spr.text, spr.bg);
      } else if (spr.type === 'lamp') {
        const lh = scale * 1500 * H / 2;
        ctx.strokeStyle = '#26304d';
        ctx.lineWidth = Math.max(1.5, scale * 60 * W / 2);
        ctx.beginPath();
        ctx.moveTo(destX, sy);
        ctx.lineTo(destX, sy - lh);
        ctx.lineTo(destX + (spr.offset < 0 ? 1 : -1) * lh * 0.32, sy - lh);
        ctx.stroke();
        ctx.fillStyle = '#ffe9a3';
        ctx.beginPath();
        ctx.arc(destX + (spr.offset < 0 ? 1 : -1) * lh * 0.32, sy - lh, Math.max(2, lh * 0.05), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (seg.index === START_SEG && n >= 5) {
      drawArch(ctx, sx, sy, seg.p1.screen.w * 2.35, scale * 2100 * H / 2, 'SUNSET HARBOR GP');
    }
    for (const it of seg.items) {
      if (it.takenLap === player.lap) continue;
      const destX = sx + (scale * it.offset * ROAD_W * W) / 2;
      drawItemBox(ctx, destX, sy - scale * 620 * H / 2, Math.max(8, scale * 560 * W / 2), game.time);
    }
    for (const c of seg.coins) {
      if (c.takenLap === player.lap) continue;
      const destX = sx + (scale * c.offset * ROAD_W * W) / 2;
      drawCoin(ctx, destX, sy - scale * 480 * H / 2, Math.max(4, scale * 230 * W / 2), game.time);
    }
    for (const b of bananaBySeg.get(seg.index) || []) {
      const destX = sx + (scale * b.x * ROAD_W * W) / 2;
      drawBanana(ctx, destX, sy, Math.max(6, scale * 420 * W / 2));
    }
    for (const rocket of rocketBySeg.get(seg.index) || []) {
      const destX = sx + (scale * rocket.x * ROAD_W * W) / 2;
      const ry = sy - scale * 700 * H / 2;
      const rs = Math.max(10, scale * 620 * W / 2);
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath(); ctx.ellipse(destX, ry, rs * 0.28, rs * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e63950';
      ctx.beginPath();
      ctx.moveTo(destX - rs * 0.28, ry - rs * 0.2);
      ctx.lineTo(destX, ry - rs * 0.85);
      ctx.lineTo(destX + rs * 0.28, ry - rs * 0.2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb03a';
      ctx.beginPath();
      ctx.moveTo(destX - rs * 0.2, ry + rs * 0.5);
      ctx.lineTo(destX, ry + rs * (0.95 + Math.random() * 0.3));
      ctx.lineTo(destX + rs * 0.2, ry + rs * 0.5);
      ctx.closePath(); ctx.fill();
    }
    for (const r of rivalBySeg.get(seg.index) || []) {
      const destX = sx + (scale * r.x * ROAD_W * W) / 2;
      const kw = Math.max(10, scale * 700 * W / 2);
      const spinLean = r.spin > 0 ? Math.sin(game.time * 22) * 2.4 : 0;
      drawKart(ctx, destX, sy, kw, r.body, r.helmet, spinLean, { number: r.number, wingText: r.name });
      if (kw > 46) {
        ctx.font = `800 ${Math.min(15, kw * 0.16)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(20,12,40,0.55)';
        const label = r.name;
        const tw = ctx.measureText(label).width + 12;
        ctx.beginPath();
        ctx.roundRect(destX - tw / 2, sy - kw * 0.98, tw, 19, 9);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, destX, sy - kw * 0.98 + 14);
      }
    }
    ctx.restore();
  }
  return playerSeg;
}

function drawPlayerKart() {
  const speedPct = player.speed / MAX_SPEED;
  const bounce = Math.sin(game.time * 26) * speedPct * 2.2;
  const steerLean = ((left() ? -1 : 0) + (right() ? 1 : 0)) * (player.drifting ? 1.7 : 1);
  const spinLean = player.spin > 0 ? Math.sin(game.time * 24) * 3 : 0;
  const kw = Math.min(300, W * 0.21);
  const groundY = H * 0.965 + bounce;
  const cx = W / 2 + steerLean * 8;

  if (player.boost > 0) {
    for (const side of [-1, 1]) {
      const fx = cx + side * kw * 0.20;
      const fy = groundY - kw * 0.06;
      const flame = kw * (0.34 + Math.random() * 0.22);
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + flame);
      grad.addColorStop(0, 'rgba(125,249,255,0.95)');
      grad.addColorStop(0.45, 'rgba(255,176,58,0.9)');
      grad.addColorStop(1, 'rgba(255,93,93,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - kw * 0.055, fy);
      ctx.lineTo(fx, fy + flame);
      ctx.lineTo(fx + kw * 0.055, fy);
      ctx.closePath(); ctx.fill();
    }
  }
  drawKart(ctx, cx, groundY, kw, PLAYER.body, PLAYER.helmet, steerLean + spinLean,
    { number: 1, wingText: 'SUNSET' });
  if (player.shield > 0) {
    ctx.strokeStyle = `rgba(125,249,255,${0.55 + Math.sin(game.time * 6) * 0.2})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, groundY - kw * 0.36, kw * 0.62, kw * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(125,249,255,0.10)';
    ctx.fill();
  }
  if (player.boost > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + game.time * 2;
      const r0 = Math.min(W, H) * 0.34;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 0.7);
      ctx.lineTo(W / 2 + Math.cos(a) * (r0 + 70), H / 2 + Math.sin(a) * (r0 + 70) * 0.7);
      ctx.stroke();
    }
  }
}

// ------------------------------------------------------------------ HUD
function fmtTime(t) {
  if (t === null || t === undefined) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function panel(x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(18,12,44,0.62)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}

function drawItemIcon(cx, cy, size, item, t) {
  ctx.save();
  ctx.translate(cx, cy);
  if (item === 'turbo') {
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.moveTo(-size * 0.32, size * 0.34);
    ctx.quadraticCurveTo(-size * 0.05, -size * 0.05, size * 0.10, -size * 0.42);
    ctx.quadraticCurveTo(size * 0.14, -size * 0.10, size * 0.36, size * 0.02);
    ctx.quadraticCurveTo(size * 0.12, size * 0.16, size * 0.18, size * 0.36);
    ctx.quadraticCurveTo(-size * 0.10, size * 0.22, -size * 0.32, size * 0.34);
    ctx.fill();
  } else if (item === 'shield') {
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = size * 0.09;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(125,249,255,0.25)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${size * 0.42}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, size * 0.03);
  } else if (item === 'banana') {
    drawBanana(ctx, 0, size * 0.30, size * 0.62);
  } else if (item === 'rocket') {
    ctx.fillStyle = '#f5f0e6';
    ctx.beginPath(); ctx.ellipse(0, 0, size * 0.20, size * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63950';
    ctx.beginPath();
    ctx.moveTo(-size * 0.20, -size * 0.14);
    ctx.lineTo(0, -size * 0.58);
    ctx.lineTo(size * 0.20, -size * 0.14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.moveTo(-size * 0.14, size * 0.34);
    ctx.lineTo(0, size * (0.58 + Math.sin(t * 18) * 0.07));
    ctx.lineTo(size * 0.14, size * 0.34);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawHUD() {
  // item slot, top-left
  panel(22, 20, 104, 104, 16);
  if (player.roulette > 0) {
    const spinItem = ITEMS[Math.floor(game.time * 14) % ITEMS.length];
    drawItemIcon(74, 66, 76, spinItem, game.time);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('···', 74, 114);
  } else if (player.item) {
    drawItemIcon(74, 62, 80, player.item, game.time);
    ctx.fillStyle = '#ffd23f';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ITEM_LABEL[player.item], 74, 112);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('SPACE', 74, 140);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 74, 72);
    ctx.textBaseline = 'alphabetic';
  }

  // coins under the item slot
  panel(22, 136, 104, 40, 12);
  drawCoin(ctx, 48, 156, 13, game.time);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(player.coins), 70, 164);

  // time + lap, top-right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = 'rgba(20,12,40,0.8)';
  ctx.lineWidth = 5;
  ctx.font = '900 34px system-ui, sans-serif';
  const timeText = `TIME ${fmtTime(game.raceTime)}`;
  ctx.strokeText(timeText, W - 26, 52);
  ctx.fillText(timeText, W - 26, 52);
  ctx.font = '900 44px system-ui, sans-serif';
  const lapText = `LAP ${Math.min(player.lap, game.lapsTotal)}/${game.lapsTotal}`;
  ctx.strokeText(lapText, W - 26, 102);
  ctx.fillText(lapText, W - 26, 102);
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(`LAST ${fmtTime(player.lastLap)}   BEST ${fmtTime(game.bestLap)}`, W - 26, 128);

  // position, huge bottom-left
  const rank = playerRank();
  ctx.textAlign = 'left';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,12,40,0.85)';
  const rankText = ordinal(rank);
  ctx.strokeText(rankText, 26, H - 34);
  const rankGrad = ctx.createLinearGradient(0, H - 130, 0, H - 30);
  rankGrad.addColorStop(0, '#fff3b0');
  rankGrad.addColorStop(1, '#ffb03a');
  ctx.fillStyle = rankGrad;
  ctx.fillText(rankText, 26, H - 34);
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(`of ${rivals.length + 1} karts`, 30, H - 12);

  // speed, bottom-right
  const kmh = Math.round((player.speed / MAX_SPEED) * 132);
  ctx.textAlign = 'right';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20,12,40,0.85)';
  ctx.strokeText(String(kmh), W - 104, H - 34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(kmh), W - 104, H - 34);
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('km/h', W - 26, H - 34);
  // boost / drift bar
  const barW = 210;
  panel(W - 26 - barW, H - 24, barW, 12, 6);
  const fill = player.boost > 0 ? Math.min(1, player.boost / 2.4)
    : Math.min(1, player.drift / 1.2);
  if (fill > 0) {
    ctx.fillStyle = player.boost > 0 ? '#ffb03a' : '#7df9ff';
    ctx.beginPath();
    ctx.roundRect(W - 24 - barW, H - 22, (barW - 4) * fill, 8, 4);
    ctx.fill();
  }

  drawMinimap();

  if (game.messageT > 0 && game.message) {
    const scaleIn = Math.min(1, (2.2 - game.messageT) * 6);
    ctx.save();
    ctx.translate(W / 2, H * 0.30);
    ctx.scale(0.7 + scaleIn * 0.3, 0.7 + scaleIn * 0.3);
    ctx.textAlign = 'center';
    ctx.font = '900 58px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,12,40,0.85)';
    ctx.strokeText(game.message, 0, 0);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(game.message, 0, 0);
    ctx.restore();
  }
}

function drawMinimap() {
  const mw = 118;
  const mh = 196;
  const mx = W - mw - 30;
  const my = H * 0.30;
  panel(mx - 10, my - 10, mw + 20, mh + 20, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  mapPoints.forEach((p, i) => {
    const px = mx + p.x * mw;
    const py = my + p.y * mh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(38,48,77,0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  const dot = (progress, color, r) => {
    const p = mapPointAt(progress);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx + p.x * mw, my + p.y * mh, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };
  for (const r of rivals) dot(r.progress, r.body, 5);
  dot(player.progress, '#e63950', 7.5);
}

// ------------------------------------------------------------------ screens
function drawMenu() {
  // title block
  ctx.textAlign = 'center';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#7df9ff';
  ctx.fillText('★  H A R B O R   G R A N D   P R I X  ★', W / 2, H * 0.13);
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(20,12,40,0.9)';
  ctx.strokeText('SUNSET HARBOR', W / 2, H * 0.13 + 78);
  const titleGrad = ctx.createLinearGradient(0, H * 0.13, 0, H * 0.13 + 84);
  titleGrad.addColorStop(0, '#fff3b0');
  titleGrad.addColorStop(0.55, '#ffb03a');
  titleGrad.addColorStop(1, '#ff5d8f');
  ctx.fillStyle = titleGrad;
  ctx.fillText('SUNSET HARBOR', W / 2, H * 0.13 + 78);
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeText('K A R T', W / 2, H * 0.13 + 136);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('K A R T', W / 2, H * 0.13 + 136);

  const cards = [
    { mode: 'gp', title: 'GRAND PRIX', sub: '3 laps · 8 karts · items', key: '1', color: '#e63950' },
    { mode: 'sprint', title: 'SPRINT', sub: '1 lap · 8 karts · items', key: '2', color: '#1d6fb8' },
    { mode: 'trial', title: 'TIME TRIAL', sub: '3 laps · just you & the clock', key: '3', color: '#0d8a6a' },
  ];
  const cardW = Math.min(300, W * 0.27);
  const cardH = 148;
  const gap = 26;
  const totalW = cardW * 3 + gap * 2;
  const startX = (W - totalW) / 2;
  const cardY = H * 0.52;
  cards.forEach((card, i) => {
    const cx = startX + i * (cardW + gap);
    const hover = mouse.x >= cx && mouse.x <= cx + cardW && mouse.y >= cardY && mouse.y <= cardY + cardH;
    const lift = hover ? -8 : 0;
    ctx.fillStyle = 'rgba(16,10,40,0.72)';
    ctx.beginPath(); ctx.roundRect(cx, cardY + lift, cardW, cardH, 18); ctx.fill();
    ctx.fillStyle = card.color;
    ctx.beginPath(); ctx.roundRect(cx, cardY + lift, cardW, 54, 18); ctx.fill();
    ctx.fillRect(cx, cardY + lift + 36, cardW, 18);
    ctx.strokeStyle = hover ? '#ffd23f' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = hover ? 3.5 : 1.5;
    ctx.beginPath(); ctx.roundRect(cx, cardY + lift, cardW, cardH, 18); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillText(card.title, cx + cardW / 2, cardY + lift + 37);
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(card.sub, cx + cardW / 2, cardY + lift + 88);
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`press ${card.key} or click`, cx + cardW / 2, cardY + lift + 120);
    if (mouse.clicked && hover) {
      mouse.clicked = false;
      audio.click();
      resetRace(card.mode);
    }
  });

  panel(W / 2 - 430, H * 0.80, 860, 86, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('W / UP accelerate    S / DOWN brake    A D / LEFT RIGHT steer    SPACE use item', W / 2, H * 0.80 + 34);
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Hold SHIFT while steering to drift — release for a turbo.  P pause · R restart · M sound', W / 2, H * 0.80 + 62);
}

function drawCountdown() {
  const n = Math.ceil(game.countdown - 0.6);
  // traffic light gantry readout
  const lit = n >= 3 ? 1 : n === 2 ? 2 : 3;
  panel(W / 2 - 118, H * 0.16, 236, 84, 18);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lit ? (n <= 0 ? '#4cc96f' : '#e63950') : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(W / 2 + (i - 1) * 68, H * 0.16 + 42, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = '900 110px system-ui, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(20,12,40,0.9)';
  const label = n > 0 ? String(n) : 'GO!';
  ctx.strokeText(label, W / 2, H * 0.16 + 210);
  ctx.fillStyle = n > 0 ? '#ffffff' : '#4cc96f';
  ctx.fillText(label, W / 2, H * 0.16 + 210);
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText('Hold UP to rev — the grid is yours to climb', W / 2, H * 0.16 + 248);
}

function drawResults() {
  ctx.fillStyle = 'rgba(14,8,36,0.45)';
  ctx.fillRect(0, 0, W, H);
  const pw = Math.min(560, W * 0.6);
  const ph = 150 + game.results.length * 44 + 92;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  panel(px, py, pw, ph, 22);
  ctx.textAlign = 'center';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#7df9ff';
  ctx.fillText(game.mode === 'trial' ? 'TIME TRIAL COMPLETE' : 'RACE COMPLETE', W / 2, py + 48);
  ctx.font = '900 62px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,12,40,0.9)';
  const headline = game.mode === 'trial'
    ? fmtTime(player.finishTime)
    : `YOU FINISHED ${ordinal(game.finishPlace).toUpperCase()}!`;
  ctx.strokeText(headline, W / 2, py + 112);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(headline, W / 2, py + 112);
  if (game.finishPlace === 1 && game.mode !== 'trial') {
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText('★', px + 56, py + 104);
    ctx.fillText('★', px + pw - 56, py + 104);
  }
  game.results.forEach((row, i) => {
    const ry = py + 150 + i * 44;
    if (row.you) {
      ctx.fillStyle = 'rgba(255,210,63,0.22)';
      ctx.beginPath(); ctx.roundRect(px + 22, ry - 28, pw - 44, 38, 10); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ordinal(i + 1), px + 44, ry);
    ctx.fillStyle = row.body;
    ctx.beginPath(); ctx.arc(px + 118, ry - 8, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = row.you ? '#ffd23f' : '#ffffff';
    ctx.fillText(row.name, px + 142, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(fmtTime(row.time), px + pw - 44, ry);
  });
  const btnY = py + ph - 72;
  const buttons = [
    { label: 'RACE AGAIN  (Enter)', x: W / 2 - 248, action: () => resetRace(game.mode) },
    { label: 'MAIN MENU  (Esc)', x: W / 2 + 16, action: () => toMenu() },
  ];
  for (const btn of buttons) {
    const hover = mouse.x >= btn.x && mouse.x <= btn.x + 232 && mouse.y >= btnY && mouse.y <= btnY + 48;
    ctx.fillStyle = hover ? '#e63950' : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(btn.x, btnY, 232, 48, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(btn.x, btnY, 232, 48, 14); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(btn.label, btn.x + 116, btnY + 30);
    if (mouse.clicked && hover) {
      mouse.clicked = false;
      audio.click();
      btn.action();
    }
  }
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Coins collected: ${player.coins}    Best lap: ${fmtTime(game.bestLap)}`, W / 2, py + ph - 86);
}

function drawPaused() {
  ctx.fillStyle = 'rgba(14,8,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', W / 2, H * 0.44);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('P / Esc resume · R restart · M sound', W / 2, H * 0.44 + 44);
}

// ------------------------------------------------------------------ loop
buildTrack();
buildMap();
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);

  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawSky();
  if (game.state === 'menu') {
    // slow attract-mode cruise behind the menu
    player.progress = (game.time * 2600) % trackLength;
    player.x = Math.sin(game.time * 0.35) * 0.4;
    player.speed = 5200;
    game.skyOffset += dt * 0.10;
    game.hillOffset += dt * 0.22;
    renderRoad();
    drawMenu();
  } else {
    renderRoad();
    drawPlayerKart();
    drawHUD();
    if (game.state === 'countdown') drawCountdown();
    if (game.state === 'results') drawResults();
    if (game.paused) drawPaused();
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.7);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  mouse.clicked = false;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// small read-only hook so automated playtests can see the race state
window.__kart = {
  snapshot() {
    const seg = findSegment(player.progress + PLAYER_Z);
    return {
      state: game.state,
      mode: game.mode,
      paused: game.paused,
      lap: player.lap,
      lapsTotal: game.lapsTotal,
      rank: playerRank(),
      speed: Math.round(player.speed),
      x: Number(player.x.toFixed(3)),
      curve: seg.curve,
      item: player.item,
      coins: player.coins,
      progress: Math.round(player.progress),
      raceTime: Number(game.raceTime.toFixed(2)),
      finished: player.finished,
      finishPlace: game.finishPlace,
    };
  },
  start(mode) { resetRace(mode || 'gp'); },
};
