// ui.js — every screen the player reads: quest card, minimap, compass,
// stamina strip, discovery banners, dialogue, title, help, the full map,
// pause and the completion card. One token palette, one type system.


// (rr, the rounded-rect helper, is shared from render.js.)
function card(c, x, y, w, h, alpha = 1) {
  c.save(); c.globalAlpha = alpha;
  c.shadowColor = 'rgba(8,14,30,0.45)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
  c.fillStyle = TOKENS.inkSoft; rr(c, x, y, w, h, 16); c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = TOKENS.line; c.lineWidth = 1.2; rr(c, x, y, w, h, 16); c.stroke();
  c.restore();
}
function text(c, str, x, y, font, color, align = 'left', alpha = 1) {
  c.save(); c.globalAlpha = alpha;
  c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
  c.fillText(str, x, y);
  c.restore();
}
function wrap(c, str, x, y, maxW, lineH, font, color, maxLines = 3) {
  c.font = font; c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const words = str.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (c.measureText(trial).width > maxW && line) {
      c.fillText(line, x, y + lines * lineH); lines++; line = word;
      if (lines >= maxLines) return lines;
    } else line = trial;
  }
  if (line && lines < maxLines) { c.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}
function beaconPips(c, x, y, lit, stage) {
  for (let i = 0; i < 5; i++) {
    const px = x + i * 26;
    c.beginPath(); c.arc(px, y, 8.5, 0, 7);
    c.fillStyle = lit[i] ? TOKENS.ember : i === stage ? 'rgba(255,179,64,0.30)' : 'rgba(174,186,221,0.22)';
    c.fill();
    c.strokeStyle = i === stage && !lit[i] ? TOKENS.ember : 'rgba(255,243,221,0.35)';
    c.lineWidth = 1.6; c.stroke();
    c.fillStyle = lit[i] ? TOKENS.ink : TOKENS.parchment;
    c.font = '800 10px ' + FONTS.text; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(i + 1), px, y + 0.5);
  }
}
function shardIcon(c, x, y, s) {
  c.fillStyle = TOKENS.ember;
  c.beginPath(); c.moveTo(x, y - 9 * s); c.lineTo(x + 6 * s, y); c.lineTo(x, y + 9 * s);
  c.lineTo(x - 6 * s, y); c.closePath(); c.fill();
  c.fillStyle = '#fff0c8';
  c.beginPath(); c.moveTo(x, y - 9 * s); c.lineTo(x + 6 * s, y); c.lineTo(x, y); c.closePath(); c.fill();
}
function timeLabel(t) {
  if (t < 0.27) return 'Dawn';
  if (t < 0.42) return 'Morning';
  if (t < 0.60) return 'Midday';
  if (t < 0.73) return 'Afternoon';
  if (t < 0.80) return 'Dusk';
  return 'Night';
}

// ---- HUD ----------------------------------------------------------------------
function drawHUD(c, G, view) {
  const q = G.quest;
  // Quest card, top-left.
  const cardW = 318;
  card(c, 18, 18, cardW, 118);
  c.fillStyle = TOKENS.ember; rr(c, 18, 18, 6, 118, 3); c.fill();
  text(c, 'THE LANTERN ROAD', 40, 44, '800 11px ' + FONTS.text, TOKENS.teal);
  const qc = questCardText(q);
  text(c, qc.title, 40, 72, '700 21px ' + FONTS.display, TOKENS.parchment);
  wrap(c, qc.body, 40, 94, cardW - 44, 17, '500 13px ' + FONTS.text, TOKENS.muted, 2);
  beaconPips(c, 48, 122, q.lit, q.stage);
  const target = currentBeacon(q);
  if (target) {
    const d = Math.round(dist(G.player.x, G.player.y, target.beacon.x, target.beacon.y) / 10);
    text(c, d + ' m', 18 + cardW - 18, 127, '800 17px ' + FONTS.text, TOKENS.ember, 'right');
  }

  drawCompass(c, G, view);
  drawMinimap(c, G, view);

  if (!G.dialogue) {
  // Bottom-left status strip.
  const stripW = 342;
  card(c, 18, view.h - 64, stripW, 46);
  const driving = G.player.driving;
  text(c, driving ? 'SAIL-CART' : 'STAMINA', 36, view.h - 43, '800 10px ' + FONTS.text, TOKENS.muted);
  c.fillStyle = 'rgba(174,186,221,0.25)'; rr(c, 36, view.h - 37, 118, 9, 4.5); c.fill();
  const frac = driving ? clamp(Math.abs(G.cart.speed) / 520, 0, 1) : G.player.stamina;
  c.fillStyle = driving ? TOKENS.teal : TOKENS.ember;
  if (frac > 0.02) { rr(c, 36, view.h - 37, 118 * frac, 9, 4.5); c.fill(); }
  shardIcon(c, 182, view.h - 40, 1);
  text(c, q.shardCount + ' / ' + q.shards.length, 196, view.h - 33, '800 16px ' + FONTS.text, TOKENS.parchment);
  text(c, 'ember shards', 196, view.h - 21, '600 10px ' + FONTS.text, TOKENS.muted);
  const litCount = q.lit.filter(Boolean).length;
  text(c, litCount + ' / 5', 282, view.h - 33, '800 16px ' + FONTS.text, TOKENS.parchment);
  text(c, 'beacons lit', 282, view.h - 21, '600 10px ' + FONTS.text, TOKENS.muted);
  text(c, timeLabel(G.timeOfDay) + (G.audio.muted ? '  ·  muted' : ''), 36, view.h - 72,
    '700 12px ' + FONTS.text, 'rgba(255,243,221,0.85)');

  // Controls hint, bottom-right.
  const hint = driving
    ? 'W / S drive & brake   ·   A / D steer   ·   E step off'
    : 'WASD move   ·   Shift sprint   ·   E interact   ·   M map   ·   H help';
  c.font = '600 12.5px ' + FONTS.text;
  const hintW = c.measureText(hint).width + 34;
  card(c, view.w - hintW - 18, view.h - 52, hintW, 34, 0.92);
  text(c, hint, view.w - 35, view.h - 30, '600 12.5px ' + FONTS.text, TOKENS.muted, 'right');

  }

  // Interaction prompt, bottom-centre.
  if (G.prompt && !G.dialogue) {
    c.font = '700 15px ' + FONTS.text;
    const w = c.measureText(G.prompt).width + 78;
    const x = view.w / 2 - w / 2, y = view.h - 108;
    card(c, x, y, w, 42);
    c.fillStyle = TOKENS.ember; rr(c, x + 12, y + 9, 26, 24, 6); c.fill();
    text(c, 'E', x + 25, y + 27, '900 15px ' + FONTS.text, TOKENS.ink, 'center');
    text(c, G.prompt, x + 50, y + 27, '700 15px ' + FONTS.text, TOKENS.parchment);
  }

  if (G.banner) drawBanner(c, G, view);
  if (G.dialogue) drawDialogue(c, G, view);
}

function drawCompass(c, G, view) {
  const w = 372, x = view.w / 2 - w / 2, y = 18;
  card(c, x, y, w, 38, 0.94);
  c.save();
  rr(c, x + 6, y + 4, w - 12, 30, 10); c.clip();
  const heading = Math.atan2(G.player.vx || Math.cos(G.player.moveAngle),
                             -(G.player.vy || Math.sin(G.player.moveAngle))) * 180 / Math.PI;
  const rel = (bearing) => ((bearing - heading + 540) % 360) - 180;
  for (let deg = 0; deg < 360; deg += 15) {
    const r = rel(deg);
    if (Math.abs(r) > 105) continue;
    const px = view.w / 2 + r * 1.65;
    c.fillStyle = 'rgba(174,186,221,0.55)';
    c.fillRect(px, y + (deg % 90 === 0 ? 24 : 28), 2, deg % 90 === 0 ? 9 : 5);
  }
  const cardinals = [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']];
  for (const [deg, label] of cardinals) {
    const r = rel(deg);
    if (Math.abs(r) > 105) continue;
    text(c, label, view.w / 2 + r * 1.65, y + 21,
      '900 15px ' + FONTS.text, label === 'N' ? TOKENS.ember : TOKENS.parchment, 'center');
  }
  const target = currentBeacon(G.quest);
  if (target) {
    const bearing = Math.atan2(target.beacon.x - G.player.x, -(target.beacon.y - G.player.y)) * 180 / Math.PI;
    const r = clamp(rel(bearing), -104, 104);
    const px = view.w / 2 + r * 1.65;
    c.fillStyle = TOKENS.teal;
    c.beginPath(); c.moveTo(px, y + 8); c.lineTo(px + 7, y + 19); c.lineTo(px, y + 30); c.lineTo(px - 7, y + 19);
    c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px, y + 19, 2.4, 0, 7); c.fill();
  }
  c.restore();
  c.fillStyle = TOKENS.ember;
  c.beginPath(); c.moveTo(view.w / 2 - 6, y + 2); c.lineTo(view.w / 2 + 6, y + 2);
  c.lineTo(view.w / 2, y + 10); c.closePath(); c.fill();
}

function drawMinimap(c, G, view) {
  const w = 228, h = 168, x = view.w - w - 18, y = 18;
  card(c, x, y, w, h);
  const mx = x + 9, my = y + 9, mw = w - 18, mh = h - 36;
  c.save(); rr(c, mx, my, mw, mh, 10); c.clip();
  c.drawImage(G.terrain, 0, 0, WORLD.w, WORLD.h, mx, my, mw, mh);
  c.fillStyle = 'rgba(22,33,58,0.12)'; c.fillRect(mx, my, mw, mh);
  const px = (wx) => mx + (wx / WORLD.w) * mw, py = (wy) => my + (wy / WORLD.h) * mh;
  LANDMARKS.forEach((lm) => {
    c.fillStyle = 'rgba(255,243,221,0.9)';
    c.beginPath(); c.arc(px(lm.x), py(lm.y), 2.6, 0, 7); c.fill();
  });
  BEACON_ORDER.forEach((lm, i) => {
    if (G.quest.lit[i]) {
      c.fillStyle = TOKENS.ember;
      c.beginPath(); c.arc(px(lm.beacon.x), py(lm.beacon.y), 4.4, 0, 7); c.fill();
    } else if (i === G.quest.stage) {
      const pulse = 5 + Math.sin(G.t * 4) * 1.8;
      c.strokeStyle = TOKENS.teal; c.lineWidth = 2.4;
      c.beginPath(); c.arc(px(lm.beacon.x), py(lm.beacon.y), pulse, 0, 7); c.stroke();
      c.fillStyle = TOKENS.teal;
      c.beginPath(); c.arc(px(lm.beacon.x), py(lm.beacon.y), 3.4, 0, 7); c.fill();
    }
  });
  if (!G.player.driving) {
    c.fillStyle = '#fff';
    c.fillRect(px(G.cart.x) - 2.5, py(G.cart.y) - 2.5, 5, 5);
  }
  const a = G.player.moveAngle;
  c.save(); c.translate(px(G.player.x), py(G.player.y)); c.rotate(a);
  c.fillStyle = '#fff'; c.strokeStyle = TOKENS.ink; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(8, 0); c.lineTo(-5.5, -5); c.lineTo(-2.5, 0); c.lineTo(-5.5, 5);
  c.closePath(); c.fill(); c.stroke();
  c.restore();
  c.restore();
  text(c, 'EMBERVALE', x + 14, y + h - 10, '800 11px ' + FONTS.text, TOKENS.muted);
  text(c, 'M — full map', x + w - 14, y + h - 10, '700 11px ' + FONTS.text, TOKENS.teal, 'right');
}

function drawBanner(c, G, view) {
  const b = G.banner;
  const alpha = clamp(Math.min(b.age / 0.35, (b.duration - b.age) / 0.6), 0, 1);
  if (alpha <= 0) return;
  const y = 96;
  c.save(); c.globalAlpha = alpha;
  c.font = '700 36px ' + FONTS.display;
  let w = Math.max(c.measureText(b.title).width, 340);
  if (b.sub) {
    c.font = '600 14.5px ' + FONTS.text;
    w = Math.max(w, c.measureText(b.sub).width);
  }
  w += 90;
  const x = view.w / 2 - w / 2;
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, 'rgba(22,33,58,0)');
  grad.addColorStop(0.18, 'rgba(22,33,58,0.88)');
  grad.addColorStop(0.82, 'rgba(22,33,58,0.88)');
  grad.addColorStop(1, 'rgba(22,33,58,0)');
  c.fillStyle = grad; c.fillRect(x, y, w, b.sub ? 84 : 62);
  c.fillStyle = TOKENS.ember; c.fillRect(view.w / 2 - 44, y + 8, 88, 3);
  text(c, b.title, view.w / 2, y + 46, '700 36px ' + FONTS.display, TOKENS.parchment, 'center');
  if (b.sub) text(c, b.sub, view.w / 2, y + 70, '600 14.5px ' + FONTS.text, TOKENS.muted, 'center');
  c.restore();
}

function drawDialogue(c, G, view) {
  const d = G.dialogue;
  const w = Math.min(780, view.w - 90), h = 128;
  const x = view.w / 2 - w / 2, y = view.h - h - 26;
  card(c, x, y, w, h, 0.97);
  c.fillStyle = TOKENS.ember; rr(c, x, y, 6, h, 3); c.fill();
  c.fillStyle = '#5e4a7a'; c.beginPath(); c.arc(x + 52, y + 52, 30, 0, 7); c.fill();
  c.strokeStyle = TOKENS.ember; c.lineWidth = 2.4; c.stroke();
  text(c, d.name.charAt(0), x + 52, y + 64, '700 32px ' + FONTS.display, TOKENS.parchment, 'center');
  text(c, d.name.toUpperCase(), x + 102, y + 38, '800 12px ' + FONTS.text, TOKENS.teal);
  wrap(c, d.lines[d.index], x + 102, y + 66, w - 140, 23, '500 17.5px ' + FONTS.text, TOKENS.parchment, 3);
  const last = d.index >= d.lines.length - 1;
  text(c, last ? 'E — close' : 'E — continue  (' + (d.index + 1) + '/' + d.lines.length + ')',
    x + w - 22, y + h - 16, '800 13px ' + FONTS.text, TOKENS.ember, 'right');
}

// ---- full map -------------------------------------------------------------------
function landmarkGlyph(c, id, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (id === 'town') {
    c.fillStyle = '#f2dfc2'; c.fillRect(-9, -2, 18, 12);
    c.fillStyle = '#b4552d'; c.beginPath(); c.moveTo(-12, -2); c.lineTo(0, -13); c.lineTo(12, -2); c.closePath(); c.fill();
  } else if (id === 'windmill') {
    c.fillStyle = '#f7ecd4'; c.beginPath(); c.moveTo(-7, 12); c.lineTo(-4, -6); c.lineTo(4, -6); c.lineTo(7, 12); c.closePath(); c.fill();
    c.strokeStyle = '#fff3dd'; c.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.5;
      c.beginPath(); c.moveTo(0, -8); c.lineTo(Math.cos(a) * 13, -8 + Math.sin(a) * 13); c.stroke();
    }
  } else if (id === 'lighthouse') {
    c.fillStyle = '#f7ecd4'; c.beginPath(); c.moveTo(-6, 13); c.lineTo(-4, -10); c.lineTo(4, -10); c.lineTo(6, 13); c.closePath(); c.fill();
    c.fillStyle = '#c94f4f'; c.fillRect(-5, -4, 10, 5); c.fillRect(-5.6, 5, 11.2, 5);
    c.fillStyle = TOKENS.ember; c.beginPath(); c.arc(0, -14, 4, 0, 7); c.fill();
  } else if (id === 'temple') {
    c.fillStyle = '#d8d2c2';
    for (const ox of [-10, -3.4, 3.4, 10]) c.fillRect(ox - 2.2, -6, 4.4, 17);
    c.beginPath(); c.moveTo(-14, -6); c.lineTo(0, -15); c.lineTo(14, -6); c.closePath(); c.fill();
    c.fillRect(-14, 11, 28, 3.4);
  } else if (id === 'waterfall') {
    c.strokeStyle = '#bfe8f5'; c.lineWidth = 3.4;
    for (const ox of [-7, 0, 7]) { c.beginPath(); c.moveTo(ox, -13); c.lineTo(ox, 8); c.stroke(); }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 11, 13, 4.4, 0, 0, 7); c.fill();
  } else {
    c.fillStyle = '#f2e4c4'; c.fillRect(-10, 0, 20, 12);
    c.fillStyle = '#5b97a8'; c.beginPath(); c.arc(0, 0, 11, Math.PI, 0); c.closePath(); c.fill();
  }
  c.restore();
}

function drawMap(c, G, view) {
  c.fillStyle = 'rgba(12,18,36,0.72)'; c.fillRect(0, 0, view.w, view.h);
  const w = Math.min(1060, view.w - 56), h = Math.min(648, view.h - 44);
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  card(c, x, y, w, h, 0.98);
  text(c, 'EMBERVALE', x + 30, y + 44, '700 30px ' + FONTS.display, TOKENS.parchment);
  text(c, 'The Lantern Road — five beacons, one vale', x + 30, y + 68, '600 14px ' + FONTS.text, TOKENS.muted);
  const qc = questCardText(G.quest);
  text(c, qc.title, x + w - 30, y + 44, '700 17px ' + FONTS.display, TOKENS.ember, 'right');
  beaconPips(c, x + w - 148, y + 66, G.quest.lit, G.quest.stage);

  const mx = x + 26, my = y + 84, mw = w - 52, mh = h - 150;
  const scale = Math.min(mw / WORLD.w, mh / WORLD.h);
  const dw = WORLD.w * scale, dh = WORLD.h * scale;
  const ox = mx + (mw - dw) / 2, oy = my + (mh - dh) / 2;
  const px = (wx) => ox + wx * scale, py = (wy) => oy + wy * scale;
  c.save(); rr(c, ox, oy, dw, dh, 12); c.clip();
  c.drawImage(G.terrain, 0, 0, WORLD.w, WORLD.h, ox, oy, dw, dh);
  c.fillStyle = 'rgba(22,33,58,0.10)'; c.fillRect(ox, oy, dw, dh);
  // Suggested road route to the current beacon.
  const target = currentBeacon(G.quest);
  if (target && ROUTES[target.id]) {
    const route = ROUTES[target.id];
    for (const [lw, style, dash] of [[7, 'rgba(255,243,221,0.85)', []], [4, TOKENS.teal, [11, 8]]]) {
      c.strokeStyle = style; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
      c.setLineDash(dash);
      c.beginPath();
      c.moveTo(px(G.player.x), py(G.player.y));
      for (const [rx, ry] of route) c.lineTo(px(rx), py(ry));
      c.stroke(); c.setLineDash([]);
    }
  }
  c.restore();
  c.strokeStyle = TOKENS.line; c.lineWidth = 1.4; rr(c, ox, oy, dw, dh, 12); c.stroke();

  for (const lm of LANDMARKS) {
    const lx = px(lm.x), ly = py(lm.y);
    c.fillStyle = 'rgba(22,33,58,0.82)';
    c.beginPath(); c.arc(lx, ly, 17, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,243,221,0.5)'; c.lineWidth = 1.4; c.stroke();
    landmarkGlyph(c, lm.id, lx, ly + 1, 0.92);
    c.font = '800 13.5px ' + FONTS.text;
    const labelW = c.measureText(lm.name).width + 18;
    const labelX = clamp(lx - labelW / 2, ox + 4, ox + dw - labelW - 4);
    const labelY = ly + 22;
    c.fillStyle = 'rgba(22,33,58,0.85)'; rr(c, labelX, labelY, labelW, 22, 11); c.fill();
    text(c, lm.name, labelX + labelW / 2, labelY + 15.5, '800 13.5px ' + FONTS.text, TOKENS.parchment, 'center');
  }
  BEACON_ORDER.forEach((lm, i) => {
    const bx = px(lm.beacon.x), by = py(lm.beacon.y);
    if (G.quest.lit[i]) {
      c.fillStyle = TOKENS.ember; c.beginPath(); c.arc(bx, by, 6.5, 0, 7); c.fill();
      c.strokeStyle = '#fff3dd'; c.lineWidth = 1.8; c.stroke();
    } else if (i === G.quest.stage) {
      const pulse = 9 + Math.sin(G.t * 4) * 3;
      c.strokeStyle = TOKENS.teal; c.lineWidth = 3;
      c.beginPath(); c.arc(bx, by, pulse, 0, 7); c.stroke();
      c.fillStyle = TOKENS.teal; c.beginPath(); c.arc(bx, by, 5.5, 0, 7); c.fill();
    } else {
      c.fillStyle = 'rgba(174,186,221,0.9)'; c.beginPath(); c.arc(bx, by, 4.5, 0, 7); c.fill();
    }
  });
  // Cart + player markers.
  c.fillStyle = '#fff'; c.fillRect(px(G.cart.x) - 4, py(G.cart.y) - 4, 8, 8);
  c.strokeStyle = TOKENS.ink; c.lineWidth = 1.6; c.strokeRect(px(G.cart.x) - 4, py(G.cart.y) - 4, 8, 8);
  c.save(); c.translate(px(G.player.x), py(G.player.y)); c.rotate(G.player.moveAngle);
  c.fillStyle = '#fff'; c.strokeStyle = TOKENS.ink; c.lineWidth = 2;
  c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, -8); c.lineTo(-4, 0); c.lineTo(-9, 8);
  c.closePath(); c.fill(); c.stroke(); c.restore();
  text(c, 'Wren', px(G.player.x), py(G.player.y) - 18, '800 12.5px ' + FONTS.text, '#fff', 'center');

  // North arrow + legend.
  text(c, 'N', ox + dw - 18, oy + 30, '900 17px ' + FONTS.text, TOKENS.ember, 'center');
  c.fillStyle = TOKENS.ember;
  c.beginPath(); c.moveTo(ox + dw - 18, oy + 36); c.lineTo(ox + dw - 12, oy + 50);
  c.lineTo(ox + dw - 24, oy + 50); c.closePath(); c.fill();
  const ly = y + h - 30;
  const legend = [
    ['route', 'Suggested road route'], ['lit', 'Beacon lit'],
    ['next', 'Next beacon'], ['cart', 'Sail-cart'],
  ];
  let lx = x + 30;
  for (const [kind, label] of legend) {
    if (kind === 'route') {
      c.strokeStyle = TOKENS.teal; c.lineWidth = 4; c.setLineDash([8, 6]); c.lineCap = 'round';
      c.beginPath(); c.moveTo(lx, ly - 5); c.lineTo(lx + 34, ly - 5); c.stroke(); c.setLineDash([]);
      lx += 44;
    } else if (kind === 'lit') {
      c.fillStyle = TOKENS.ember; c.beginPath(); c.arc(lx + 7, ly - 5, 6.5, 0, 7); c.fill(); lx += 24;
    } else if (kind === 'next') {
      c.strokeStyle = TOKENS.teal; c.lineWidth = 3;
      c.beginPath(); c.arc(lx + 7, ly - 5, 7.5, 0, 7); c.stroke(); lx += 26;
    } else {
      c.fillStyle = '#fff'; c.fillRect(lx + 2, ly - 10, 9, 9); lx += 22;
    }
    text(c, label, lx, ly, '600 13.5px ' + FONTS.text, TOKENS.muted);
    c.font = '600 13.5px ' + FONTS.text;
    lx += c.measureText(label).width + 34;
  }
  text(c, 'M / Tab / Esc — close map', x + w - 30, ly, '700 13.5px ' + FONTS.text, TOKENS.teal, 'right');
}

// ---- title / help / pause / completion -----------------------------------------
function drawTitle(c, G, view) {
  const grad = c.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(16,24,48,0.34)');
  grad.addColorStop(0.45, 'rgba(16,24,48,0.10)');
  grad.addColorStop(1, 'rgba(16,24,48,0.78)');
  c.fillStyle = grad; c.fillRect(0, 0, view.w, view.h);

  const cx = view.w / 2;
  text(c, 'A  L A N T E R N - K E E P E R ’ S  T A L E', cx, 92,
    '800 14px ' + FONTS.text, TOKENS.teal, 'center');
  c.save();
  c.shadowColor = 'rgba(8,14,30,0.65)'; c.shadowBlur = 26; c.shadowOffsetY = 6;
  text(c, 'EMBERVALE', cx, 178, '700 96px ' + FONTS.display, TOKENS.parchment, 'center');
  c.restore();
  c.fillStyle = TOKENS.ember; c.fillRect(cx - 70, 200, 140, 4);
  text(c, 'THE LANTERN ROAD', cx, 242, '800 27px ' + FONTS.text, TOKENS.ember, 'center');
  text(c, 'Relight five beacon lanterns across the vale before the Long Dusk — on foot, or by sail-cart.',
    cx, 278, '500 17px ' + FONTS.text, 'rgba(255,243,221,0.92)', 'center');

  const bw = 252, bh = 58, bx = cx - bw / 2, by = view.h - 218;
  G.uiRects.start = { x: bx, y: by, w: bw, h: bh };
  const hover = G.input.mouse.x >= bx && G.input.mouse.x <= bx + bw
    && G.input.mouse.y >= by && G.input.mouse.y <= by + bh;
  c.save();
  c.shadowColor = 'rgba(224,123,42,0.55)'; c.shadowBlur = hover ? 30 : 18; c.shadowOffsetY = 6;
  c.fillStyle = hover ? '#ffc15e' : TOKENS.ember; rr(c, bx, by, bw, bh, 29); c.fill();
  c.restore();
  text(c, '▶   BEGIN THE ROAD', cx, by + 38, '900 19px ' + FONTS.text, TOKENS.ink, 'center');

  const lines = [
    'WASD / arrows — walk        Shift — sprint        E — talk, drive, relight',
    'M — map & route        H — help        P — pause        N — sound on/off        Click — walk there',
  ];
  lines.forEach((line, i) => {
    text(c, line, cx, view.h - 118 + i * 28, '600 15px ' + FONTS.text, 'rgba(255,243,221,0.88)', 'center');
  });
  text(c, 'An original open-world tale · sound starts with your first key or click',
    cx, view.h - 38, '600 12.5px ' + FONTS.text, 'rgba(174,186,221,0.85)', 'center');
}

function drawHelp(c, G, view) {
  c.fillStyle = 'rgba(12,18,36,0.66)'; c.fillRect(0, 0, view.w, view.h);
  const w = Math.min(640, view.w - 60), h = 520;
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  card(c, x, y, w, h, 0.98);
  text(c, 'How to keep the Lantern Road', x + 36, y + 54, '700 27px ' + FONTS.display, TOKENS.parchment);
  wrap(c, 'Elder Maren has charged you with relighting the five beacon lanterns of Embervale. '
    + 'Follow the teal route marker, or strike cross-country — the road is swift by sail-cart, '
    + 'the wilds are shorter on foot. Rivers can be swum, slowly; bridges keep your boots dry.',
    x + 36, y + 88, w - 72, 22, '500 15px ' + FONTS.text, TOKENS.muted, 4);
  const rows = [
    ['WASD / arrows', 'Walk (W/S drive the sail-cart, A/D steer)'],
    ['Shift', 'Sprint — watch the stamina bar'],
    ['E', 'Talk · climb into the cart · relight a beacon'],
    ['Mouse click', 'Walk to a point'],
    ['M or Tab', 'Full map with the suggested road route'],
    ['H', 'This help'], ['P or Esc', 'Pause'], ['N', 'Sound on / off'],
    ['R', 'Restart the tale (after completion)'],
  ];
  rows.forEach(([key, what], i) => {
    const ry = y + 196 + i * 33;
    c.fillStyle = 'rgba(255,179,64,0.16)'; rr(c, x + 36, ry - 19, 138, 26, 7); c.fill();
    text(c, key, x + 105, ry, '800 13.5px ' + FONTS.text, TOKENS.ember, 'center');
    text(c, what, x + 192, ry, '500 14.5px ' + FONTS.text, TOKENS.parchment);
  });
  text(c, 'H or Esc — back to the vale', x + w / 2, y + h - 24,
    '700 13.5px ' + FONTS.text, TOKENS.teal, 'center');
}

function drawPause(c, G, view) {
  c.fillStyle = 'rgba(12,18,36,0.62)'; c.fillRect(0, 0, view.w, view.h);
  const w = 420, h = 264, x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  card(c, x, y, w, h, 0.98);
  text(c, 'PAUSED', view.w / 2, y + 76, '700 44px ' + FONTS.display, TOKENS.parchment, 'center');
  c.fillStyle = TOKENS.ember; c.fillRect(view.w / 2 - 40, y + 94, 80, 3.4);
  text(c, 'The lanterns wait, Wren.', view.w / 2, y + 130, '500 16px ' + FONTS.text, TOKENS.muted, 'center');
  text(c, 'P or Esc — resume      H — help      M — map', view.w / 2, y + 190,
    '700 14.5px ' + FONTS.text, TOKENS.teal, 'center');
  beaconPips(c, view.w / 2 - 52, y + 226, G.quest.lit, G.quest.stage);
}

function drawCompletion(c, G, view) {
  c.fillStyle = 'rgba(12,18,36,0.55)'; c.fillRect(0, 0, view.w, view.h);
  const w = Math.min(620, view.w - 60), h = 470;
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  card(c, x, y, w, h, 0.98);
  c.fillStyle = TOKENS.ember; rr(c, x, y, w, 7, 3.5); c.fill();
  text(c, 'THE VALE IS LIT', view.w / 2, y + 82, '700 46px ' + FONTS.display, TOKENS.parchment, 'center');
  text(c, 'Five beacons burn from market to waterfall. The Long Dusk can come — Embervale is ready.',
    view.w / 2, y + 118, '500 15.5px ' + FONTS.text, TOKENS.muted, 'center');
  beaconPips(c, view.w / 2 - 52, y + 156, G.quest.lit, G.quest.stage);
  const secs = G.quest.finishedIn ?? G.elapsed;
  const rows = [
    ['Time on the road', fmtTime(secs)],
    ['Ember shards gathered', G.quest.shardCount + ' of ' + G.quest.shards.length],
    ['Beacons relit', '5 of 5'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 216 + i * 46;
    text(c, label, x + 70, ry, '600 16px ' + FONTS.text, TOKENS.muted);
    text(c, value, x + w - 70, ry, '800 20px ' + FONTS.text, TOKENS.parchment, 'right');
    if (i < 2) { c.fillStyle = TOKENS.line; c.fillRect(x + 70, ry + 16, w - 140, 1.2); }
  });
  text(c, ratingFor(secs, G.quest.shardCount, G.quest.shards.length),
    view.w / 2, y + 378, '700 26px ' + FONTS.display, TOKENS.ember, 'center');
  text(c, 'R — walk the road again      M — admire the map', view.w / 2, y + h - 34,
    '700 14.5px ' + FONTS.text, TOKENS.teal, 'center');
}
