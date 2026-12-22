// Sunset Harbor Kart — all artwork is drawn in code on canvas 2D.
// Karts are seen from behind, the way the chase camera sees them.

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

export function drawKart(ctx, cx, groundY, w, body, helmet, lean = 0, opts = {}) {
  const h = w * 0.78;
  const top = groundY - h;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.rotate(lean * 0.06);
  ctx.translate(-cx, -groundY);

  // soft shadow
  ctx.fillStyle = 'rgba(20,10,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY - h * 0.015, w * 0.52, h * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  const wheelW = w * 0.19;
  const wheelH = h * 0.34;
  const wheelY = groundY - wheelH;
  // rear wheels with hubcaps
  for (const side of [-1, 1]) {
    const wx = cx + side * w * 0.40 - wheelW / 2;
    ctx.fillStyle = '#17171f';
    rr(ctx, wx, wheelY, wheelW, wheelH, wheelW * 0.32); ctx.fill();
    ctx.fillStyle = '#2c2c38';
    rr(ctx, wx + wheelW * 0.14, wheelY + wheelH * 0.08, wheelW * 0.72, wheelH * 0.84, wheelW * 0.26); ctx.fill();
    ctx.fillStyle = '#c9ced9';
    ctx.beginPath();
    ctx.ellipse(wx + wheelW / 2, wheelY + wheelH / 2, wheelW * 0.24, wheelH * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(body, -30);
    ctx.beginPath();
    ctx.ellipse(wx + wheelW / 2, wheelY + wheelH / 2, wheelW * 0.11, wheelH * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    // front wheels peeking out
    ctx.fillStyle = '#1d1d27';
    const fw = wheelW * 0.72;
    rr(ctx, cx + side * w * 0.34 - fw / 2, groundY - h * 0.30, fw, h * 0.20, fw * 0.3); ctx.fill();
  }

  // chassis / rear bodywork
  const bodyGrad = ctx.createLinearGradient(cx, top + h * 0.34, cx, groundY);
  bodyGrad.addColorStop(0, shade(body, 46));
  bodyGrad.addColorStop(0.55, body);
  bodyGrad.addColorStop(1, shade(body, -52));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.40, groundY - h * 0.10);
  ctx.quadraticCurveTo(cx - w * 0.46, groundY - h * 0.34, cx - w * 0.30, groundY - h * 0.42);
  ctx.lineTo(cx + w * 0.30, groundY - h * 0.42);
  ctx.quadraticCurveTo(cx + w * 0.46, groundY - h * 0.34, cx + w * 0.40, groundY - h * 0.10);
  ctx.quadraticCurveTo(cx, groundY - h * 0.015, cx - w * 0.40, groundY - h * 0.10);
  ctx.fill();

  // racing stripe + number plate
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, cx - w * 0.075, groundY - h * 0.42, w * 0.15, h * 0.30, w * 0.03); ctx.fill();
  ctx.fillStyle = '#20242e';
  ctx.font = `900 ${Math.max(6, w * 0.13)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number ?? ''), cx, groundY - h * 0.265);

  // exhaust pipes
  for (const side of [-1, 1]) {
    const ex = cx + side * w * 0.20;
    ctx.fillStyle = '#3a3f4d';
    rr(ctx, ex - w * 0.045, groundY - h * 0.20, w * 0.09, h * 0.13, w * 0.03); ctx.fill();
    ctx.fillStyle = '#101018';
    ctx.beginPath();
    ctx.ellipse(ex, groundY - h * 0.075, w * 0.038, h * 0.028, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // seat back
  ctx.fillStyle = shade(body, -70);
  rr(ctx, cx - w * 0.21, top + h * 0.34, w * 0.42, h * 0.20, w * 0.07); ctx.fill();

  // driver torso + arms to the wheel
  ctx.fillStyle = shade(helmet, -18);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.17, top + h * 0.52);
  ctx.quadraticCurveTo(cx - w * 0.19, top + h * 0.30, cx, top + h * 0.28);
  ctx.quadraticCurveTo(cx + w * 0.19, top + h * 0.30, cx + w * 0.17, top + h * 0.52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade(helmet, -18);
  ctx.lineWidth = Math.max(2, w * 0.075);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * w * 0.15, top + h * 0.36);
    ctx.quadraticCurveTo(cx + side * w * 0.27, top + h * 0.40, cx + side * w * 0.20, top + h * 0.47);
    ctx.stroke();
  }

  // helmet with visor stripe and shine
  const hr = w * 0.185;
  const hy = top + h * 0.185;
  const helmGrad = ctx.createRadialGradient(cx - hr * 0.4, hy - hr * 0.5, hr * 0.2, cx, hy, hr * 1.25);
  helmGrad.addColorStop(0, shade(helmet, 70));
  helmGrad.addColorStop(0.6, helmet);
  helmGrad.addColorStop(1, shade(helmet, -55));
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(cx, hy, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(cx, hy - hr * 0.08, hr * 0.20, hr * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(helmet, 10);
  ctx.beginPath();
  ctx.ellipse(cx, hy + hr * 0.62, hr * 0.86, hr * 0.30, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(cx - hr * 0.48, hy - hr * 0.48, hr * 0.20, hr * 0.34, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // rear wing on two struts
  ctx.fillStyle = shade(body, -38);
  for (const side of [-1, 1]) {
    ctx.fillRect(cx + side * w * 0.24 - w * 0.018, top + h * 0.30, w * 0.036, h * 0.16);
  }
  const wingGrad = ctx.createLinearGradient(cx - w * 0.44, 0, cx + w * 0.44, 0);
  wingGrad.addColorStop(0, shade(body, -30));
  wingGrad.addColorStop(0.5, shade(body, 30));
  wingGrad.addColorStop(1, shade(body, -30));
  ctx.fillStyle = wingGrad;
  rr(ctx, cx - w * 0.44, top + h * 0.255, w * 0.88, h * 0.085, h * 0.04); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `900 ${Math.max(5, h * 0.055)}px system-ui, sans-serif`;
  ctx.fillText(opts.wingText ?? '', cx, top + h * 0.30);

  ctx.restore();
}

export function drawItemBox(ctx, cx, cy, size, t) {
  const bob = Math.sin(t * 3 + cx * 0.01) * size * 0.08;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(Math.sin(t * 2.2) * 0.14);
  const g = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  g.addColorStop(0, '#7df9ff');
  g.addColorStop(0.5, '#2fb9ff');
  g.addColorStop(1, '#7a5cff');
  ctx.shadowColor = 'rgba(80,200,255,0.85)';
  ctx.shadowBlur = size * 0.35;
  ctx.fillStyle = g;
  rr(ctx, -size / 2, -size / 2, size, size, size * 0.18); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  rr(ctx, -size / 2, -size / 2, size, size, size * 0.18); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${size * 0.72}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.restore();
}

export function drawCoin(ctx, cx, cy, size, t) {
  const squash = Math.abs(Math.cos(t * 4 + cx * 0.02)) * 0.75 + 0.25;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 3 + cx) * size * 0.06);
  ctx.scale(squash, 1);
  const g = ctx.createRadialGradient(-size * 0.3, -size * 0.3, size * 0.1, 0, 0, size);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(0.6, '#ffd23f');
  g.addColorStop(1, '#e08a00');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b96a00';
  ctx.lineWidth = Math.max(1, size * 0.12);
  ctx.beginPath(); ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#b96a00';
  ctx.font = `900 ${size * 0.95}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, size * 0.05);
  ctx.restore();
}

export function drawBanana(ctx, cx, groundY, size) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.fillStyle = 'rgba(20,10,40,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.55, size * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = size * 0.34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -size * 0.55, size * 0.55, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.strokeStyle = '#e0a800';
  ctx.lineWidth = size * 0.10;
  ctx.beginPath();
  ctx.arc(0, -size * 0.55, size * 0.72, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  ctx.restore();
}

export function drawPalm(ctx, cx, groundY, h, lean = 0.2, hue = 0) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = Math.max(2, h * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(lean * h * 0.35, -h * 0.55, lean * h * 0.62, -h);
  ctx.stroke();
  const tx = lean * h * 0.62;
  const ty = -h;
  ctx.strokeStyle = hue ? '#1f9d63' : '#22b573';
  ctx.lineWidth = Math.max(2, h * 0.035);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    const len = h * (0.42 + (i % 3) * 0.05);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(a) * len * 0.7, ty - Math.sin(a) * len * 0.75,
      tx + Math.cos(a) * len, ty - Math.sin(a) * len * 0.35 + h * 0.10);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2b';
  for (const dx of [-0.05, 0.05]) {
    ctx.beginPath();
    ctx.arc(tx + dx * h, ty + h * 0.045, Math.max(1.5, h * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSign(ctx, cx, groundY, w, text, bg, fg = '#ffffff') {
  const h = w * 0.42;
  ctx.fillStyle = '#4a3a30';
  ctx.fillRect(cx - w * 0.03, groundY - h * 0.9, w * 0.06, h * 0.9);
  ctx.fillStyle = bg;
  rr(ctx, cx - w / 2, groundY - h * 1.85, w, h, w * 0.06); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1, w * 0.02);
  rr(ctx, cx - w / 2, groundY - h * 1.85, w, h, w * 0.06); ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = `900 ${h * 0.52}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, groundY - h * 1.34);
}

export function drawBuilding(ctx, cx, groundY, w, h, color, seed = 1) {
  ctx.fillStyle = shade(color, -18);
  ctx.fillRect(cx - w / 2, groundY - h, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(cx - w / 2, groundY - h, w * 0.82, h);
  ctx.fillStyle = shade(color, -46);
  ctx.fillRect(cx - w / 2 - w * 0.04, groundY - h - h * 0.035, w * 1.08, h * 0.045);
  const cols = Math.max(2, Math.floor(w / 26));
  const rows = Math.max(3, Math.floor(h / 34));
  let s = seed * 7919;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = rand() > 0.42;
      ctx.fillStyle = lit ? 'rgba(255,214,120,0.95)' : 'rgba(30,34,64,0.75)';
      const ww = w / cols;
      const hh = h / rows;
      ctx.fillRect(cx - w / 2 + c * ww + ww * 0.22, groundY - h + r * hh + hh * 0.24, ww * 0.56, hh * 0.5);
    }
  }
}

export function drawLighthouse(ctx, cx, groundY, h) {
  const w = h * 0.30;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e63950' : '#f5f0e6';
    const y0 = groundY - (h * 0.82 * (i + 1)) / 5;
    const ww = w * (1 - i * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx - ww / 2, y0 + h * 0.164);
    ctx.lineTo(cx - ww * 0.44, y0);
    ctx.lineTo(cx + ww * 0.44, y0);
    ctx.lineTo(cx + ww / 2, y0 + h * 0.164);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#26304d';
  ctx.fillRect(cx - w * 0.34, groundY - h * 0.92, w * 0.68, h * 0.10);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.arc(cx, groundY - h * 0.87, w * 0.20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63950';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, groundY - h * 0.92);
  ctx.lineTo(cx, groundY - h * 1.04);
  ctx.lineTo(cx + w * 0.42, groundY - h * 0.92);
  ctx.closePath(); ctx.fill();
}

export function drawFerris(ctx, cx, groundY, r, t) {
  ctx.strokeStyle = 'rgba(240,240,255,0.9)';
  ctx.lineWidth = Math.max(2, r * 0.03);
  ctx.beginPath(); ctx.arc(cx, groundY - r * 1.25, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, groundY);
  ctx.lineTo(cx, groundY - r * 1.25);
  ctx.lineTo(cx + r * 0.55, groundY);
  ctx.stroke();
  const cols = ['#ff5d8f', '#ffd23f', '#3fd0c9', '#7a5cff', '#ff8c42', '#4cc96f'];
  for (let i = 0; i < 12; i++) {
    const a = t * 0.12 + (i / 12) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = groundY - r * 1.25 + Math.sin(a) * r;
    ctx.fillStyle = cols[i % cols.length];
    rr(ctx, x - r * 0.09, y, r * 0.18, r * 0.15, r * 0.04); ctx.fill();
  }
}

export function drawArch(ctx, cx, groundY, w, h, text) {
  // start/finish gantry spanning the road
  for (const side of [-1, 1]) {
    const x = cx + side * w / 2;
    ctx.fillStyle = '#26304d';
    ctx.fillRect(x - w * 0.022, groundY - h, w * 0.044, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#26304d';
      ctx.fillRect(x - w * 0.022, groundY - h + (h / 6) * i, w * 0.044, h / 12);
    }
  }
  ctx.fillStyle = '#1d2a52';
  rr(ctx, cx - w / 2 - w * 0.03, groundY - h - h * 0.20, w * 1.06, h * 0.20, h * 0.05); ctx.fill();
  // checker strip
  const sq = (w * 1.06) / 24;
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#141824';
    ctx.fillRect(cx - w / 2 - w * 0.03 + i * sq, groundY - h - h * 0.20, sq, h * 0.055);
    ctx.fillStyle = i % 2 ? '#141824' : '#ffffff';
    ctx.fillRect(cx - w / 2 - w * 0.03 + i * sq, groundY - h - h * 0.145, sq, h * 0.055);
  }
  ctx.fillStyle = '#ffd23f';
  ctx.font = `900 ${h * 0.115}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, groundY - h - h * 0.045);
  // traffic lights
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#141824';
    ctx.beginPath(); ctx.arc(cx + (i - 1) * w * 0.09, groundY - h + h * 0.06, h * 0.045, 0, Math.PI * 2); ctx.fill();
  }
}
