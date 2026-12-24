// render.js — painting Embervale. Layered 2.5D canvas: pre-painted terrain,
// animated water, y-sorted trees/buildings/landmarks/people, beacon light
// beams, drifting clouds, birds, fireflies and the dawn-to-night tint.


// t: 0.25 sunrise · 0.30 golden morning · 0.50 noon · 0.75 sunset · 0.82 dusk · 0.95 night
function daylightState(t) {
  const sun = Math.sin(((t - 0.25) / 0.5) * Math.PI);        // -1..1
  const dark = clamp(0.45 - sun * 0.75, 0, 0.82);
  const warm = clamp(1 - Math.abs(sun) * 2.4, 0, 1) * (t > 0.2 && t < 0.9 ? 1 : 0.25);
  return { sun, dark, warm };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function shadow(c, x, y, rx, ry, alpha = 0.22) {
  c.fillStyle = 'rgba(20,40,30,' + alpha + ')';
  c.beginPath(); c.ellipse(x + rx * 0.35, y + ry * 0.4, rx, ry, 0, 0, 7); c.fill();
}
function glow(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', String(alpha)));
  g.addColorStop(1, color.replace('A', '0'));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

// ---- people -----------------------------------------------------------------
function drawPerson(c, x, y, z, o) {
  const s = z * (o.small ? 0.72 : 1);
  const bob = o.moving ? Math.abs(Math.sin(o.phase)) * 3.2 * s : Math.sin(o.phase * 0.4) * 0.7 * s;
  const swing = o.moving ? Math.sin(o.phase) * 9 * s : 0;
  shadow(c, x, y + 2 * s, 13 * s, 5 * s, 0.28);
  c.lineCap = 'round';
  if (!o.swimming) {                                    // legs + boots
    c.strokeStyle = o.legs || '#4a3a52'; c.lineWidth = 6.5 * s;
    c.beginPath(); c.moveTo(x - 4 * s, y - 16 * s - bob); c.lineTo(x - 4 * s + swing, y - 1 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 4 * s, y - 16 * s - bob); c.lineTo(x + 4 * s - swing, y - 1 * s); c.stroke();
  }
  const hipY = y - (o.swimming ? 8 : 17) * s - bob;
  c.fillStyle = o.coat;                                 // tunic / dress
  c.beginPath();
  c.moveTo(x - 10 * s, hipY + 4 * s); c.lineTo(x - 7.5 * s, hipY - 17 * s);
  c.lineTo(x + 7.5 * s, hipY - 17 * s); c.lineTo(x + 10 * s, hipY + 4 * s);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.16)';                     // shaded side
  c.fillRect(x + 2 * s, hipY - 17 * s, 6 * s, 21 * s);
  c.fillStyle = o.belt || '#5a3d22'; c.fillRect(x - 8.5 * s, hipY - 3 * s, 17 * s, 3.6 * s);
  c.strokeStyle = o.coat; c.lineWidth = 5.6 * s;        // arms
  c.beginPath(); c.moveTo(x - 7 * s, hipY - 14 * s); c.lineTo(x - 12 * s - swing * 0.7, hipY - 1 * s); c.stroke();
  c.beginPath(); c.moveTo(x + 7 * s, hipY - 14 * s);
  c.lineTo(x + 12 * s + (o.lantern ? 3 * s : swing * 0.7), hipY - (o.lantern ? 5 : 1) * s); c.stroke();
  const headY = hipY - 26 * s;
  c.fillStyle = o.skin; c.beginPath(); c.arc(x, headY, 8.4 * s, 0, 7); c.fill();
  c.fillStyle = o.hair;                                 // hair cap + bun
  c.beginPath(); c.arc(x, headY - 2.2 * s, 8.6 * s, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  if (o.bun) { c.beginPath(); c.arc(x - 7.5 * s * (o.facing || 1), headY - 6 * s, 4.2 * s, 0, 7); c.fill(); }
  if (o.beard) {
    c.fillStyle = '#e8e4da';
    c.beginPath(); c.ellipse(x, headY + 8 * s, 6.4 * s, 10 * s, 0, 0, 7); c.fill();
  }
  if (o.scarf) {
    c.fillStyle = TOKENS.ember;
    c.beginPath(); c.ellipse(x, hipY - 18.5 * s, 8.6 * s, 4.4 * s, 0, 0, 7); c.fill();
    c.beginPath();
    c.moveTo(x - 8 * s * (o.facing || 1), hipY - 18 * s);
    c.quadraticCurveTo(x - 20 * s * (o.facing || 1), hipY - 12 * s + Math.sin(o.phase * 1.3) * 2.4 * s,
      x - 17 * s * (o.facing || 1), hipY - 3 * s);
    c.lineTo(x - 7 * s * (o.facing || 1), hipY - 8 * s); c.closePath(); c.fill();
  }
  if (o.staff) {
    c.strokeStyle = '#6e4c28'; c.lineWidth = 3.4 * s;
    c.beginPath(); c.moveTo(x + 14 * s, hipY - 30 * s); c.lineTo(x + 15 * s, y); c.stroke();
    glow(c, x + 14 * s, hipY - 33 * s, 20 * s, 'rgba(255,179,64,A)', 0.55);
    c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(x + 14 * s, hipY - 33 * s, 3.6 * s, 0, 7); c.fill();
  }
  if (o.lantern) {
    const lx = x + 16 * s, ly = hipY - 2 * s + Math.sin(o.phase * 1.7) * 1.6 * s;
    glow(c, lx, ly, 34 * s, 'rgba(255,179,64,A)', 0.5 + (o.dark || 0) * 0.4);
    c.fillStyle = '#3a2c1c'; rr(c, lx - 4.4 * s, ly - 6 * s, 8.8 * s, 12 * s, 2 * s); c.fill();
    c.fillStyle = '#ffcf7a'; rr(c, lx - 2.8 * s, ly - 4 * s, 5.6 * s, 8 * s, 1.6 * s); c.fill();
  }
  if (o.swimming) {
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2.4 * s;
    c.beginPath(); c.ellipse(x, y + 2 * s, 17 * s + Math.sin(o.phase * 2) * 3 * s, 6 * s, 0, 0, 7); c.stroke();
  }
}

// ---- sail-cart ---------------------------------------------------------------
function drawCart(c, x, y, z, cart, driving, dark, t) {
  const s = z;
  shadow(c, x, y + 16 * s, 46 * s, 13 * s, 0.3);
  c.save(); c.translate(x, y); c.rotate(cart.angle);
  c.scale(s, s);
  // wheels
  for (const wy of [-24, 24]) {
    c.save(); c.translate(-6, wy);
    c.fillStyle = '#5a3d22'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill();
    c.fillStyle = '#8a6238'; c.beginPath(); c.arc(0, 0, 13.5, 0, 7); c.fill();
    c.strokeStyle = '#5a3d22'; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = cart.wheelPhase + i * Math.PI / 2;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke();
    }
    c.fillStyle = '#3a2c1c'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill();
    c.restore();
  }
  // bed + rails + cargo
  c.fillStyle = '#a67c48'; rr(c, -38, -22, 76, 44, 7); c.fill();
  c.fillStyle = '#8a6238'; rr(c, -38, -22, 76, 10, 5); c.fill();
  c.strokeStyle = 'rgba(70,45,20,0.55)'; c.lineWidth = 2.4;
  for (let px = -26; px <= 30; px += 14) { c.beginPath(); c.moveTo(px, -20); c.lineTo(px, 20); c.stroke(); }
  c.fillStyle = '#c94f4f'; rr(c, -34, -16, 20, 15, 4); c.fill();          // crate
  c.fillStyle = '#2e8f86'; c.beginPath(); c.arc(-24, 12, 9, 0, 7); c.fill(); // barrel
  c.fillStyle = '#e8d9b0'; c.beginPath(); c.ellipse(26, 13, 11, 8, 0.4, 0, 7); c.fill(); // sack
  // mast + billowing sail
  const billow = 10 + cart.sail * 22 + Math.sin(t * 3.1) * 3;
  c.strokeStyle = '#5a3d22'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(8, 0); c.lineTo(8, -96); c.stroke();
  c.beginPath(); c.moveTo(8, -96); c.lineTo(-40, -52); c.stroke();
  const sailGrad = c.createLinearGradient(8, -96, -40, -40);
  sailGrad.addColorStop(0, '#fff6e0'); sailGrad.addColorStop(1, '#f3d9a4');
  c.fillStyle = sailGrad;
  c.beginPath();
  c.moveTo(8, -96);
  c.quadraticCurveTo(8 - billow, -72, -40, -52);
  c.quadraticCurveTo(-12, -58 - billow * 0.35, 8, -44);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(160,110,50,0.6)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = TOKENS.ember;                                             // ember stripe
  c.beginPath(); c.moveTo(4, -88); c.quadraticCurveTo(-billow * 0.7, -70, -30, -56);
  c.lineTo(-22, -52); c.quadraticCurveTo(-2, -64, 4, -76); c.closePath(); c.fill();
  c.fillStyle = '#c94f4f';                                                // pennant
  c.beginPath(); c.moveTo(8, -96); c.lineTo(30 + Math.sin(t * 6) * 3, -90); c.lineTo(8, -84); c.closePath(); c.fill();
  c.restore();
  // bow lantern + driver
  const lx = x + Math.cos(cart.angle) * 40 * s, ly = y + Math.sin(cart.angle) * 40 * s - 20 * s;
  glow(c, lx, ly, 30 * s, 'rgba(255,179,64,A)', 0.35 + dark * 0.45);
  c.fillStyle = '#ffcf7a'; c.beginPath(); c.arc(lx, ly, 4.4 * s, 0, 7); c.fill();
  if (driving) {
    drawPerson(c, x + Math.cos(cart.angle) * 16 * s, y + Math.sin(cart.angle) * 16 * s - 8 * s, z * 1.2, {
      coat: '#2e7f86', skin: '#e8b48c', hair: '#3a2418', bun: true, scarf: true,
      facing: Math.cos(cart.angle) >= 0 ? 1 : -1, phase: t * 2, moving: false, dark,
    });
  }
}

// ---- nature & buildings -------------------------------------------------------
function drawTree(c, x, y, z, tree, dark) {
  const s = z * tree.s;
  shadow(c, x, y, 26 * s, 9 * s, 0.2);
  c.fillStyle = '#6e4c28';
  c.fillRect(x - 3.4 * s, y - 22 * s, 6.8 * s, 22 * s);
  if (tree.pine) {
    const greens = ['#2c5e3c', '#35704a', '#3f8455'];
    for (let i = 0; i < 3; i++) {
      const w = (40 - i * 10) * s, top = y - (34 + i * 26) * s;
      c.fillStyle = greens[i];
      c.beginPath();
      c.moveTo(x - w / 2, top + 30 * s); c.lineTo(x, top); c.lineTo(x + w / 2, top + 30 * s);
      c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(255,255,220,0.14)';
    c.beginPath(); c.moveTo(x, y - 86 * s); c.lineTo(x + 9 * s, y - 58 * s); c.lineTo(x, y - 58 * s); c.closePath(); c.fill();
  } else {
    const tones = tree.hue < 0.18 ? ['#c97b3d', '#e09a4e'] : ['#4d8f47', '#65a854'];
    c.fillStyle = tones[0];
    for (const [ox, oy, r] of [[-17, -40, 21], [17, -42, 22], [0, -58, 26], [-8, -30, 18], [11, -30, 18]]) {
      c.beginPath(); c.arc(x + ox * s, y + oy * s, r * s, 0, 7); c.fill();
    }
    c.fillStyle = tones[1];
    for (const [ox, oy, r] of [[-9, -52, 15], [12, -56, 14], [0, -38, 13]]) {
      c.beginPath(); c.arc(x + ox * s, y + oy * s, r * s, 0, 7); c.fill();
    }
    c.fillStyle = 'rgba(255,246,200,0.20)';
    c.beginPath(); c.arc(x - 8 * s, y - 62 * s, 10 * s, 0, 7); c.fill();
  }
  if (dark > 0.45 && tree.hue > 0.86) glow(c, x, y - 44 * s, 16 * s, 'rgba(190,255,170,A)', 0.35);
}

function drawHouse(c, x, y, z, h, dark) {
  const s = z, w = h.w * s, wallH = h.h * 0.62 * s, roofH = h.h * 0.62 * s;
  shadow(c, x, y + 6 * s, w * 0.58, 13 * s, 0.26);
  c.fillStyle = h.wall; rr(c, x - w / 2, y - wallH, w, wallH, 3 * s); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(x + w * 0.18, y - wallH, w * 0.32, wallH);
  c.fillStyle = '#8a6238';                                                  // timber beams
  c.fillRect(x - w / 2, y - wallH, w, 5 * s);
  c.fillRect(x - w / 2, y - 6 * s, w, 6 * s);
  c.fillStyle = h.roof;                                                     // gable roof
  c.beginPath();
  c.moveTo(x - w / 2 - 9 * s, y - wallH + 3 * s);
  c.lineTo(x, y - wallH - roofH);
  c.lineTo(x + w / 2 + 9 * s, y - wallH + 3 * s);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.beginPath(); c.moveTo(x, y - wallH - roofH); c.lineTo(x + w / 2 + 9 * s, y - wallH + 3 * s);
  c.lineTo(x, y - wallH + 3 * s); c.closePath(); c.fill();
  c.fillStyle = '#7a6a58'; c.fillRect(x + w * 0.24, y - wallH - roofH * 0.72, 11 * s, 22 * s); // chimney
  c.fillStyle = '#5a3d22'; rr(c, x - 9 * s, y - 30 * s, 18 * s, 30 * s, 7 * s); c.fill();     // door
  c.fillStyle = TOKENS.ember; c.beginPath(); c.arc(x + 5 * s, y - 15 * s, 2 * s, 0, 7); c.fill();
  for (const wx of [-w * 0.32, w * 0.32]) {                                 // windows
    c.fillStyle = dark > 0.25 ? '#ffd98a' : '#bfe0e8';
    rr(c, x + wx - 8 * s, y - wallH + 13 * s, 16 * s, 17 * s, 2.5 * s); c.fill();
    c.strokeStyle = '#8a6238'; c.lineWidth = 2.2 * s;
    c.strokeRect(x + wx - 8 * s, y - wallH + 13 * s, 16 * s, 17 * s);
    c.beginPath(); c.moveTo(x + wx, y - wallH + 13 * s); c.lineTo(x + wx, y - wallH + 30 * s); c.stroke();
    if (dark > 0.25) glow(c, x + wx, y - wallH + 21 * s, 22 * s, 'rgba(255,200,110,A)', 0.35);
  }
}

function drawStall(c, x, y, z, stall, dark) {
  const s = z;
  shadow(c, x, y + 8 * s, 40 * s, 10 * s, 0.24);
  c.fillStyle = '#8a6238'; rr(c, x - 34 * s, y - 16 * s, 68 * s, 20 * s, 3 * s); c.fill();
  const goods = ['#e0533d', '#e0a33e', '#7ab648', '#a05ec9', '#e0533d', '#f2d06b'];
  goods.forEach((g, i) => {
    c.fillStyle = g;
    c.beginPath(); c.arc(x - 26 * s + i * 10.5 * s, y - 19 * s - (i % 2) * 4 * s, 5.4 * s, 0, 7); c.fill();
  });
  c.strokeStyle = '#6e4c28'; c.lineWidth = 4 * s; c.lineCap = 'round';
  for (const px of [-32, 32]) { c.beginPath(); c.moveTo(x + px * s, y + 4 * s); c.lineTo(x + px * s, y - 52 * s); c.stroke(); }
  for (let i = 0; i < 6; i++) {                                             // striped awning
    c.fillStyle = i % 2 ? '#fff3dd' : stall.c;
    c.beginPath();
    c.moveTo(x + (-42 + i * 14) * s, y - 44 * s);
    c.lineTo(x + (-35 + i * 14) * s, y - 62 * s);
    c.lineTo(x + (-21 + i * 14) * s, y - 62 * s);
    c.lineTo(x + (-28 + i * 14) * s, y - 44 * s);
    c.closePath(); c.fill();
  }
  if (dark > 0.3) glow(c, x, y - 34 * s, 40 * s, 'rgba(255,190,100,A)', 0.4);
}

function drawLampPost(c, x, y, z, dark) {
  const s = z;
  c.strokeStyle = '#4a3a2a'; c.lineWidth = 4 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 44 * s); c.stroke();
  c.beginPath(); c.moveTo(x, y - 44 * s); c.quadraticCurveTo(x + 12 * s, y - 48 * s, x + 13 * s, y - 40 * s); c.stroke();
  glow(c, x + 13 * s, y - 34 * s, (20 + dark * 30) * s, 'rgba(255,190,100,A)', 0.35 + dark * 0.45);
  c.fillStyle = '#3a2c1c'; rr(c, x + 8 * s, y - 41 * s, 10 * s, 14 * s, 2.5 * s); c.fill();
  c.fillStyle = '#ffcf7a'; rr(c, x + 10 * s, y - 38.5 * s, 6 * s, 9 * s, 2 * s); c.fill();
}

function drawSignpost(c, x, y, z, sign) {
  const s = z;
  shadow(c, x, y, 12 * s, 4 * s, 0.2);
  c.fillStyle = '#6e4c28'; c.fillRect(x - 2.6 * s, y - 46 * s, 5.2 * s, 46 * s);
  c.fillStyle = '#a67c48';
  c.beginPath();
  c.moveTo(x - 42 * s, y - 52 * s); c.lineTo(x + 32 * s, y - 52 * s); c.lineTo(x + 43 * s, y - 44 * s);
  c.lineTo(x + 32 * s, y - 36 * s); c.lineTo(x - 42 * s, y - 36 * s); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(70,45,20,0.7)'; c.lineWidth = 1.8 * s; c.stroke();
  c.fillStyle = '#3a2a18'; c.font = '700 ' + Math.max(9, 11.5 * s) + 'px Georgia, serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(sign.label.replace(' →', ''), x, y - 44 * s);
}

// ---- landmarks ---------------------------------------------------------------
function drawWindmill(c, x, y, z, t, dark) {
  const s = z;
  shadow(c, x, y + 8 * s, 58 * s, 15 * s, 0.28);
  c.fillStyle = '#7fae56'; c.beginPath(); c.ellipse(x, y + 4 * s, 92 * s, 26 * s, 0, 0, 7); c.fill();
  const grad = c.createLinearGradient(x - 40 * s, 0, x + 40 * s, 0);
  grad.addColorStop(0, '#e8dcc0'); grad.addColorStop(0.6, '#f7ecd4'); grad.addColorStop(1, '#d9c8a4');
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(x - 40 * s, y); c.lineTo(x - 26 * s, y - 118 * s);
  c.lineTo(x + 26 * s, y - 118 * s); c.lineTo(x + 40 * s, y); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(140,115,80,0.5)'; c.lineWidth = 2 * s;
  for (let i = 1; i < 5; i++) {
    const yy = y - i * 24 * s, wHalf = lerp(40, 27, i / 5) * s;
    c.beginPath(); c.moveTo(x - wHalf, yy); c.lineTo(x + wHalf, yy); c.stroke();
  }
  c.fillStyle = '#8a4a63';                                                  // cap
  c.beginPath(); c.moveTo(x - 33 * s, y - 116 * s); c.lineTo(x, y - 152 * s);
  c.lineTo(x + 33 * s, y - 116 * s); c.closePath(); c.fill();
  c.fillStyle = '#5a3d22'; rr(c, x - 10 * s, y - 34 * s, 20 * s, 34 * s, 8 * s); c.fill();
  c.fillStyle = dark > 0.25 ? '#ffd98a' : '#bfe0e8';
  rr(c, x - 7 * s, y - 84 * s, 14 * s, 16 * s, 3 * s); c.fill();
  const hubY = y - 124 * s;                                                 // sails
  for (let i = 0; i < 4; i++) {
    const a = t * 0.55 + i * Math.PI / 2 + 0.4;
    c.save(); c.translate(x, hubY); c.rotate(a); c.scale(s, s);
    c.strokeStyle = '#6e4c28'; c.lineWidth = 4.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -74); c.stroke();
    c.fillStyle = 'rgba(255,246,224,0.94)';
    c.beginPath(); c.moveTo(2, -72); c.lineTo(24, -66); c.lineTo(24, -26); c.lineTo(2, -20); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,110,50,0.65)'; c.lineWidth = 1.8; c.stroke();
    c.restore();
  }
  c.fillStyle = '#5a3d22'; c.beginPath(); c.arc(x, hubY, 7 * s, 0, 7); c.fill();
}

function drawLighthouse(c, x, y, z, t, dark, lit) {
  const s = z;
  shadow(c, x, y + 8 * s, 54 * s, 14 * s, 0.28);
  c.fillStyle = '#8d8a82';                                                  // rocky point
  c.beginPath(); c.ellipse(x, y + 6 * s, 84 * s, 24 * s, 0, 0, 7); c.fill();
  c.fillStyle = '#a5a29a';
  c.beginPath(); c.ellipse(x - 18 * s, y, 52 * s, 16 * s, 0, 0, 7); c.fill();
  const H = 168;
  for (let i = 0; i < 5; i++) {                                             // striped tower
    const y0 = y - (H / 5) * i, y1 = y - (H / 5) * (i + 1);
    const w0 = lerp(34, 21, i / 5) * s, w1 = lerp(34, 21, (i + 1) / 5) * s;
    c.fillStyle = i % 2 ? '#c94f4f' : '#f7ecd4';
    c.beginPath();
    c.moveTo(x - w0, y0); c.lineTo(x - w1, y1); c.lineTo(x + w1, y1); c.lineTo(x + w0, y0);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.10)';
    c.beginPath(); c.moveTo(x + w0 * 0.3, y0); c.lineTo(x + w1 * 0.3, y1);
    c.lineTo(x + w1, y1); c.lineTo(x + w0, y0); c.closePath(); c.fill();
  }
  c.fillStyle = '#3a4a63'; c.fillRect(x - 27 * s, y - H - 8 * s, 54 * s, 9 * s);   // gallery
  c.strokeStyle = '#3a4a63'; c.lineWidth = 2.6 * s;
  for (let i = -3; i <= 3; i++) {
    c.beginPath(); c.moveTo(x + i * 8 * s, y - H - 8 * s); c.lineTo(x + i * 8 * s, y - H - 20 * s); c.stroke();
  }
  const lampOn = lit || dark > 0.3;
  c.fillStyle = lampOn ? '#ffe2a0' : '#bfe0e8';
  rr(c, x - 15 * s, y - H - 34 * s, 30 * s, 26 * s, 3 * s); c.fill();
  c.strokeStyle = '#3a4a63'; c.lineWidth = 3 * s; c.strokeRect(x - 15 * s, y - H - 34 * s, 30 * s, 26 * s);
  c.fillStyle = '#c94f4f';
  c.beginPath(); c.moveTo(x - 20 * s, y - H - 34 * s); c.lineTo(x, y - H - 56 * s);
  c.lineTo(x + 20 * s, y - H - 34 * s); c.closePath(); c.fill();
  if (lampOn) {                                                             // rotating beam
    const a = t * 0.5;
    const bx = x + Math.cos(a) * 330 * s, by = y - H - 21 * s + Math.sin(a) * 60 * s;
    const g = c.createLinearGradient(x, y - H - 21 * s, bx, by);
    g.addColorStop(0, 'rgba(255,224,150,' + (0.34 + dark * 0.4) + ')');
    g.addColorStop(1, 'rgba(255,224,150,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x, y - H - 21 * s);
    c.lineTo(bx, by - 34 * s); c.lineTo(bx, by + 34 * s); c.closePath(); c.fill();
    glow(c, x, y - H - 21 * s, 52 * s, 'rgba(255,210,120,A)', 0.55 + dark * 0.35);
  }
  drawHouse(c, x + 86 * s, y + 16 * s, z * 0.8, { w: 78, h: 62, wall: '#f2dfc2', roof: '#2e6f73' }, dark);
}

function drawTemple(c, x, y, z, t, dark) {
  const s = z;
  shadow(c, x, y + 16 * s, 110 * s, 20 * s, 0.26);
  for (let i = 0; i < 3; i++) {                                             // stepped platform
    c.fillStyle = ['#a8a294', '#b5b0a2', '#c2bdae'][i];
    rr(c, x - (118 - i * 20) * s, y - i * 15 * s, (236 - i * 40) * s, 18 * s, 4 * s); c.fill();
  }
  const colY = y - 30 * s;
  for (let i = -2; i <= 2; i++) {                                           // columns, one broken
    const cx = x + i * 44 * s;
    const hgt = i === 1 ? 44 : 96 - Math.abs(i) * 8;
    const grad = c.createLinearGradient(cx - 11 * s, 0, cx + 11 * s, 0);
    grad.addColorStop(0, '#b0ab9c'); grad.addColorStop(0.5, '#d8d2c2'); grad.addColorStop(1, '#a09a8a');
    c.fillStyle = grad; c.fillRect(cx - 11 * s, colY - hgt * s, 22 * s, hgt * s);
    c.fillStyle = '#98927f'; c.fillRect(cx - 14 * s, colY - 7 * s, 28 * s, 8 * s);
    if (i !== 1) c.fillRect(cx - 14 * s, colY - (hgt + 7) * s, 28 * s, 8 * s);
    c.strokeStyle = 'rgba(90,100,70,0.75)'; c.lineWidth = 3 * s;            // vines
    c.beginPath(); c.moveTo(cx - 8 * s, colY);
    c.quadraticCurveTo(cx + 10 * s, colY - hgt * 0.5 * s, cx - 4 * s, colY - hgt * 0.85 * s); c.stroke();
  }
  c.fillStyle = '#c9c3b2';                                                  // architrave (broken span)
  c.fillRect(x - 108 * s, colY - 112 * s, 132 * s, 15 * s);
  c.fillRect(x + 62 * s, colY - 112 * s, 46 * s, 15 * s);
  c.fillStyle = '#b5b0a2';
  c.beginPath(); c.moveTo(x - 108 * s, colY - 112 * s); c.lineTo(x - 42 * s, colY - 142 * s);
  c.lineTo(x + 24 * s, colY - 112 * s); c.closePath(); c.fill();
  c.fillStyle = 'rgba(70,160,170,0.8)';                                     // reflecting pool
  c.beginPath(); c.ellipse(x, y + 34 * s, 74 * s, 15 * s, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2 * s;
  c.beginPath(); c.ellipse(x, y + 34 * s, 52 * s + Math.sin(t * 2) * 4 * s, 9 * s, 0, 0, 7); c.stroke();
  if (dark > 0.3) glow(c, x, colY - 60 * s, 70 * s, 'rgba(120,230,210,A)', 0.22);
}

function drawWaterfall(c, x, y, z, t, dark) {
  const s = z;
  shadow(c, x, y + 20 * s, 120 * s, 20 * s, 0.24);
  const cliff = c.createLinearGradient(x - 130 * s, 0, x + 130 * s, 0);
  cliff.addColorStop(0, '#7d7a72'); cliff.addColorStop(0.5, '#9a968c'); cliff.addColorStop(1, '#6e6b63');
  c.fillStyle = cliff;
  c.beginPath();
  c.moveTo(x - 135 * s, y + 26 * s); c.lineTo(x - 118 * s, y - 150 * s);
  c.lineTo(x - 40 * s, y - 182 * s); c.lineTo(x + 55 * s, y - 176 * s);
  c.lineTo(x + 122 * s, y - 138 * s); c.lineTo(x + 138 * s, y + 26 * s);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.13)';
  c.beginPath(); c.moveTo(x - 118 * s, y - 150 * s); c.lineTo(x - 40 * s, y - 182 * s);
  c.lineTo(x - 20 * s, y + 26 * s); c.lineTo(x - 90 * s, y + 26 * s); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,58,52,0.5)'; c.lineWidth = 3 * s;
  for (const [ox, oy] of [[-84, -90], [76, -104], [-58, -34], [92, -40]]) {
    c.beginPath(); c.moveTo(x + ox * s, y + oy * s); c.lineTo(x + (ox + 16) * s, y + (oy + 52) * s); c.stroke();
  }
  c.fillStyle = '#4d8f47';                                                  // mossy brow
  c.beginPath(); c.ellipse(x - 6 * s, y - 176 * s, 92 * s, 20 * s, 0, 0, 7); c.fill();
  const fallW = 54 * s, fallTop = y - 168 * s, fallBot = y + 30 * s;
  const fg = c.createLinearGradient(0, fallTop, 0, fallBot);
  fg.addColorStop(0, 'rgba(200,240,250,0.95)'); fg.addColorStop(1, 'rgba(110,200,225,0.9)');
  c.fillStyle = fg; c.fillRect(x - fallW / 2, fallTop, fallW, fallBot - fallTop);
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const fx = x - fallW / 2 + (i + 0.5) * (fallW / 7);
    const off = ((t * 260 + i * 47) % 60) * s;
    c.lineWidth = (2.6 + (i % 3)) * s;
    c.beginPath(); c.moveTo(fx, fallTop + off); c.lineTo(fx, fallTop + off + 44 * s); c.stroke();
    c.beginPath(); c.moveTo(fx, fallTop + off + 92 * s); c.lineTo(fx, fallTop + off + 136 * s); c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.75)';                                   // foam + mist
  c.beginPath(); c.ellipse(x, fallBot + 4 * s, 58 * s, 13 * s, 0, 0, 7); c.fill();
  for (let i = 0; i < 5; i++) {
    const mx = x + Math.sin(t * 0.9 + i * 1.7) * 40 * s;
    glow(c, mx, fallBot - 8 * s - i * 5 * s, (26 + i * 6) * s, 'rgba(255,255,255,A)', 0.20);
  }
  if (dark < 0.4) {                                                         // faint rainbow
    const cols = ['rgba(255,110,90,0.20)', 'rgba(255,190,80,0.20)', 'rgba(120,220,140,0.20)', 'rgba(110,170,255,0.20)'];
    cols.forEach((col, i) => {
      c.strokeStyle = col; c.lineWidth = 7 * s;
      c.beginPath(); c.arc(x + 30 * s, fallBot, (86 + i * 8) * s, Math.PI * 1.08, Math.PI * 1.62); c.stroke();
    });
  }
}

function drawObservatory(c, x, y, z, t, dark) {
  const s = z;
  shadow(c, x, y + 8 * s, 66 * s, 15 * s, 0.28);
  c.fillStyle = '#7fae56'; c.beginPath(); c.ellipse(x, y + 6 * s, 104 * s, 28 * s, 0, 0, 7); c.fill();
  const grad = c.createLinearGradient(x - 52 * s, 0, x + 52 * s, 0);
  grad.addColorStop(0, '#d9c8a4'); grad.addColorStop(0.55, '#f2e4c4'); grad.addColorStop(1, '#c9b18c');
  c.fillStyle = grad; rr(c, x - 52 * s, y - 64 * s, 104 * s, 64 * s, 6 * s); c.fill();
  c.fillStyle = '#5a3d22'; rr(c, x - 10 * s, y - 32 * s, 20 * s, 32 * s, 8 * s); c.fill();
  for (const wx of [-32, 32]) {
    c.fillStyle = dark > 0.25 ? '#ffd98a' : '#bfe0e8';
    rr(c, x + (wx - 8) * s, y - 50 * s, 16 * s, 18 * s, 3 * s); c.fill();
  }
  const dome = c.createLinearGradient(x - 48 * s, 0, x + 48 * s, 0);
  dome.addColorStop(0, '#3e6e7e'); dome.addColorStop(0.5, '#5b97a8'); dome.addColorStop(1, '#2e5566');
  c.fillStyle = dome;
  c.beginPath(); c.arc(x, y - 64 * s, 48 * s, Math.PI, 0); c.closePath(); c.fill();
  c.fillStyle = '#22303e';                                                  // telescope slit
  c.save(); c.translate(x, y - 64 * s); c.rotate(-0.5);
  c.fillRect(-6 * s, -52 * s, 12 * s, 40 * s);
  c.fillStyle = '#c9a24a'; c.fillRect(-4 * s, -66 * s, 8 * s, 30 * s);
  c.restore();
  c.fillStyle = TOKENS.ember; c.beginPath(); c.arc(x, y - 116 * s, 4 * s, 0, 7); c.fill();
  if (dark > 0.35) glow(c, x, y - 90 * s, 60 * s, 'rgba(160,200,255,A)', 0.25);
}

function drawFountain(c, x, y, z, t, dark) {
  const s = z;
  shadow(c, x, y + 10 * s, 46 * s, 12 * s, 0.24);
  c.fillStyle = '#a8a294'; c.beginPath(); c.ellipse(x, y, 44 * s, 17 * s, 0, 0, 7); c.fill();
  c.fillStyle = '#4db3c9'; c.beginPath(); c.ellipse(x, y - 3 * s, 37 * s, 13 * s, 0, 0, 7); c.fill();
  c.fillStyle = '#c2bdae'; c.fillRect(x - 5 * s, y - 38 * s, 10 * s, 36 * s);
  c.beginPath(); c.ellipse(x, y - 38 * s, 17 * s, 6.5 * s, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(220,245,255,0.9)'; c.lineWidth = 2.6 * s; c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(t * 4 + i) * 2 * s;
    c.beginPath(); c.moveTo(x, y - 46 * s);
    c.quadraticCurveTo(x + i * 13 * s + sway, y - 52 * s, x + i * 17 * s, y - 6 * s); c.stroke();
  }
  if (dark > 0.3) glow(c, x, y - 20 * s, 52 * s, 'rgba(140,220,235,A)', 0.3);
}

function drawBeacon(c, x, y, z, state, t, dark) {
  const s = z;
  shadow(c, x, y + 4 * s, 20 * s, 7 * s, 0.26);
  c.fillStyle = '#8d8a82';                                                  // stone plinth
  c.beginPath(); c.moveTo(x - 20 * s, y + 4 * s); c.lineTo(x - 13 * s, y - 16 * s);
  c.lineTo(x + 13 * s, y - 16 * s); c.lineTo(x + 20 * s, y + 4 * s); c.closePath(); c.fill();
  c.fillStyle = '#4a3a2a'; c.fillRect(x - 3.4 * s, y - 74 * s, 6.8 * s, 60 * s);
  c.strokeStyle = '#4a3a2a'; c.lineWidth = 4 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 16 * s, y - 66 * s); c.lineTo(x + 16 * s, y - 66 * s); c.stroke();
  const lit = state === 'lit', current = state === 'current';
  if (lit) glow(c, x, y - 52 * s, (56 + dark * 50) * s, 'rgba(255,190,90,A)', 0.65);
  else if (current) glow(c, x, y - 52 * s, (34 + Math.sin(t * 3.4) * 8) * s, 'rgba(255,179,64,A)', 0.45);
  c.fillStyle = '#33261a'; rr(c, x - 13 * s, y - 68 * s, 26 * s, 34 * s, 4 * s); c.fill();
  c.fillStyle = lit ? '#ffe2a0' : current ? '#ffcf7a' : '#7d8aa0';
  rr(c, x - 9 * s, y - 64 * s, 18 * s, 26 * s, 3 * s); c.fill();
  c.strokeStyle = '#33261a'; c.lineWidth = 2.4 * s;
  c.beginPath(); c.moveTo(x, y - 64 * s); c.lineTo(x, y - 38 * s); c.stroke();
  c.beginPath(); c.moveTo(x - 9 * s, y - 51 * s); c.lineTo(x + 9 * s, y - 51 * s); c.stroke();
  c.fillStyle = '#c94f4f';
  c.beginPath(); c.moveTo(x - 16 * s, y - 68 * s); c.lineTo(x, y - 82 * s);
  c.lineTo(x + 16 * s, y - 68 * s); c.closePath(); c.fill();
  if (current) {                                                            // pulsing ring + chevron
    const pulse = (t * 0.8) % 1;
    c.strokeStyle = 'rgba(255,179,64,' + (0.75 * (1 - pulse)) + ')'; c.lineWidth = 3.4 * s;
    c.beginPath(); c.ellipse(x, y + 6 * s, (26 + pulse * 34) * s, (10 + pulse * 13) * s, 0, 0, 7); c.stroke();
    const bobY = y - 104 * s + Math.sin(t * 3.4) * 5 * s;
    c.fillStyle = TOKENS.ember;
    c.beginPath(); c.moveTo(x - 11 * s, bobY); c.lineTo(x + 11 * s, bobY); c.lineTo(x, bobY + 14 * s);
    c.closePath(); c.fill();
  }
}

// ---- whole scene ---------------------------------------------------------------
function drawWorld(c, G, view) {
  const cam = G.camera, z = cam.zoom, t = G.t;
  const day = daylightState(G.timeOfDay);
  const viewW = view.w / z, viewH = view.h / z;
  const left = cam.x - viewW / 2, top = cam.y - viewH / 2;
  const w2sx = (x) => (x - left) * z, w2sy = (y) => (y - top) * z;
  const inView = (x, y, m = 160) => x > left - m && x < left + viewW + m && y > top - m && y < top + viewH + m;

  // Beyond the vale: sky to the north, sea to the west and south.
  const bg = c.createLinearGradient(0, 0, 0, view.h);
  if (day.dark > 0.45) { bg.addColorStop(0, '#141d38'); bg.addColorStop(1, '#1d3a52'); }
  else if (day.warm > 0.45) { bg.addColorStop(0, '#f7c98a'); bg.addColorStop(0.55, '#a8c8d8'); bg.addColorStop(1, '#3d8cab'); }
  else { bg.addColorStop(0, '#a8d4e8'); bg.addColorStop(1, '#3d9db8'); }
  c.fillStyle = bg; c.fillRect(0, 0, view.w, view.h);
  if (top < 30) {                                                           // distant hills + sun/moon
    c.fillStyle = day.dark > 0.45 ? 'rgba(30,44,74,0.9)' : 'rgba(90,130,110,0.75)';
    c.beginPath(); c.moveTo(0, w2sy(6));
    for (let sx = 0; sx <= view.w; sx += 46) {
      const wx = left + sx / z;
      c.lineTo(sx, w2sy(6) - (46 + Math.sin(wx * 0.004) * 30 + Math.sin(wx * 0.011) * 14) * z);
    }
    c.lineTo(view.w, w2sy(6)); c.closePath(); c.fill();
    const sunX = view.w * (0.18 + ((G.timeOfDay - 0.25) / 0.5) * 0.64);
    const sunY = w2sy(0) - 70 - Math.max(0, day.sun) * 90;
    if (day.dark < 0.7) glow(c, sunX, sunY, 90, 'rgba(255,214,140,A)', 0.75);
    c.fillStyle = day.dark > 0.55 ? '#e8ecf5' : '#ffe9b8';
    c.beginPath(); c.arc(sunX, sunY, day.dark > 0.55 ? 17 : 24, 0, 7); c.fill();
  }

  c.drawImage(G.terrain, left, top, viewW, viewH, 0, 0, view.w, view.h);

  // Cloud shadows drifting over the vale.
  c.fillStyle = 'rgba(30,60,50,0.09)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 613 + t * 26) % (WORLD.w + 700)) - 350;
    const cy = 220 + ((i * 389) % 1500);
    if (!inView(cx, cy, 340)) continue;
    c.beginPath(); c.ellipse(w2sx(cx) + 60 * z, w2sy(cy) + 44 * z, 210 * z, 62 * z, 0, 0, 7); c.fill();
  }

  // Water sparkle.
  c.fillStyle = 'rgba(255,255,255,0.55)';
  const grid = 52;
  for (let gy = Math.floor(top / grid) * grid; gy < top + viewH; gy += grid) {
    for (let gx = Math.floor(left / grid) * grid; gx < left + viewW; gx += grid) {
      const px = gx + ((gx * 7 + gy * 13) % 29), py = gy + ((gx * 11 + gy * 5) % 23);
      if (!isWater(px, py)) continue;
      const tw = Math.sin(t * 2.6 + px * 0.05 + py * 0.03);
      if (tw > 0.45) {
        c.globalAlpha = (tw - 0.45) * 1.4;
        c.beginPath(); c.ellipse(w2sx(px), w2sy(py), 9 * z, 2.6 * z, 0, 0, 7); c.fill();
      }
    }
  }
  c.globalAlpha = 1;

  // Flowers.
  for (const f of G.objects.flowers) {
    if (!inView(f.x, f.y, 20)) continue;
    c.fillStyle = f.c < 0.4 ? '#f2d06b' : f.c < 0.7 ? '#f5f0e0' : '#e08ab0';
    c.beginPath(); c.arc(w2sx(f.x), w2sy(f.y), 3 * z, 0, 7); c.fill();
  }
  // Fences.
  c.strokeStyle = '#8a6238'; c.lineWidth = 3.4 * z; c.lineCap = 'round';
  for (const f of G.objects.fences) {
    if (!inView(f.x, f.y, 140)) continue;
    c.beginPath(); c.moveTo(w2sx(f.x), w2sy(f.y - 9)); c.lineTo(w2sx(f.x + f.len), w2sy(f.y - 9)); c.stroke();
    for (let px = 0; px <= f.len; px += 22) {
      c.beginPath(); c.moveTo(w2sx(f.x + px), w2sy(f.y)); c.lineTo(w2sx(f.x + px), w2sy(f.y - 15)); c.stroke();
    }
  }

  // Route dots from Wren toward the current beacon.
  const target = G.quest.stage < BEACON_ORDER.length ? BEACON_ORDER[G.quest.stage].beacon : null;
  if (target && G.mode === 'play') {
    const d = dist(G.player.x, G.player.y, target.x, target.y);
    const steps = Math.min(9, Math.floor(d / 64));
    for (let i = 1; i <= steps; i++) {
      const px = lerp(G.player.x, target.x, (i * 64) / d);
      const py = lerp(G.player.y, target.y, (i * 64) / d);
      const a = 0.75 - i * 0.07;
      c.fillStyle = 'rgba(46,196,182,' + a + ')';
      c.beginPath(); c.arc(w2sx(px), w2sy(py - 4), 5.2 * z, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,' + a + ')';
      c.beginPath(); c.arc(w2sx(px), w2sy(py - 4), 2.2 * z, 0, 7); c.fill();
    }
  }
  if (G.player.clickTarget) {
    const p = G.player.clickTarget;
    c.strokeStyle = 'rgba(255,179,64,0.9)'; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(w2sx(p.x), w2sy(p.y), 13, 6, 0, 0, 7); c.stroke();
  }

  // Ember shards.
  for (const sh of G.quest.shards) {
    if (sh.taken || !inView(sh.x, sh.y, 60)) continue;
    const bobY = Math.sin(t * 2.8 + sh.x * 0.02) * 5;
    const sx = w2sx(sh.x), sy = w2sy(sh.y - 16 + bobY);
    glow(c, sx, sy, 26 * z, 'rgba(255,160,60,A)', 0.55);
    c.fillStyle = '#ffb340';
    c.beginPath(); c.moveTo(sx, sy - 11 * z); c.lineTo(sx + 7 * z, sy); c.lineTo(sx, sy + 11 * z);
    c.lineTo(sx - 7 * z, sy); c.closePath(); c.fill();
    c.fillStyle = '#fff0c8';
    c.beginPath(); c.moveTo(sx, sy - 11 * z); c.lineTo(sx + 7 * z, sy); c.lineTo(sx, sy); c.closePath(); c.fill();
  }

  // Y-sorted standing things.
  const drawables = [];
  const add = (y, fn) => drawables.push({ y, fn });
  for (const tree of G.objects.trees) if (inView(tree.x, tree.y, 130))
    add(tree.y, () => drawTree(c, w2sx(tree.x), w2sy(tree.y), z, tree, day.dark));
  for (const rock of G.objects.rocks) if (inView(rock.x, rock.y, 80))
    add(rock.y, () => {
      const s = z * rock.s, sx = w2sx(rock.x), sy = w2sy(rock.y);
      shadow(c, sx, sy, 20 * s, 7 * s, 0.2);
      c.fillStyle = '#97938a';
      c.beginPath();
      c.moveTo(sx - 20 * s, sy); c.lineTo(sx - 12 * s, sy - 18 * s); c.lineTo(sx + 4 * s, sy - 24 * s);
      c.lineTo(sx + 19 * s, sy - 10 * s); c.lineTo(sx + 20 * s, sy); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.beginPath(); c.moveTo(sx - 12 * s, sy - 18 * s); c.lineTo(sx + 4 * s, sy - 24 * s);
      c.lineTo(sx + 6 * s, sy - 6 * s); c.lineTo(sx - 6 * s, sy - 6 * s); c.closePath(); c.fill();
    });
  for (const lamp of G.objects.lamps) if (inView(lamp.x, lamp.y, 90))
    add(lamp.y, () => drawLampPost(c, w2sx(lamp.x), w2sy(lamp.y), z, day.dark));
  for (const sign of SIGNPOSTS) if (inView(sign.x, sign.y, 110))
    add(sign.y, () => drawSignpost(c, w2sx(sign.x), w2sy(sign.y), z, sign));
  for (const h of HOUSES) if (inView(h.x, h.y, 170))
    add(h.y + 26, () => drawHouse(c, w2sx(h.x), w2sy(h.y + 26), z, h, day.dark));
  for (const st of STALLS) if (inView(st.x, st.y, 130))
    add(st.y + 14, () => drawStall(c, w2sx(st.x), w2sy(st.y + 14), z, st, day.dark));
  add(1262, () => { if (inView(1250, 1238, 140)) drawFountain(c, w2sx(1250), w2sy(1238), z, t, day.dark); });

  const litById = {};
  BEACON_ORDER.forEach((l, i) => { litById[l.id] = G.quest.lit[i]; });
  for (const lm of LANDMARKS) {
    if (!inView(lm.x, lm.y, 420)) continue;
    if (lm.id === 'windmill') add(lm.y + 6, () => drawWindmill(c, w2sx(lm.x), w2sy(lm.y + 6), z, t, day.dark));
    if (lm.id === 'lighthouse') add(lm.y + 10, () => drawLighthouse(c, w2sx(lm.x), w2sy(lm.y + 10), z, t, day.dark, litById.lighthouse));
    if (lm.id === 'temple') add(lm.y + 40, () => drawTemple(c, w2sx(lm.x), w2sy(lm.y + 40), z, t, day.dark));
    if (lm.id === 'waterfall') add(lm.y + 60, () => drawWaterfall(c, w2sx(lm.x), w2sy(lm.y + 60), z, t, day.dark));
    if (lm.id === 'observatory') add(lm.y + 8, () => drawObservatory(c, w2sx(lm.x), w2sy(lm.y + 8), z, t, day.dark));
  }
  BEACON_ORDER.forEach((lm, i) => {
    if (!inView(lm.beacon.x, lm.beacon.y, 160)) return;
    const state = G.quest.lit[i] ? 'lit' : i === G.quest.stage ? 'current' : 'cold';
    add(lm.beacon.y + 6, () => drawBeacon(c, w2sx(lm.beacon.x), w2sy(lm.beacon.y + 6), z, state, t, day.dark));
  });

  // Market bunting between stalls.
  if (inView(1250, 1220, 420)) {
    const flags = ['#c94f4f', '#ffb340', '#2ec4b6', '#7a5aa8', '#e8e4da'];
    for (const [ax, ay, bx, by] of [[1145, 1152, 1355, 1147], [1180, 1267, 1330, 1260]]) {
      c.strokeStyle = 'rgba(70,50,30,0.8)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(w2sx(ax), w2sy(ay));
      c.quadraticCurveTo(w2sx((ax + bx) / 2), w2sy((ay + by) / 2 + 34), w2sx(bx), w2sy(by)); c.stroke();
      for (let i = 1; i < 12; i++) {
        const u = i / 12;
        const px = lerp(lerp(ax, (ax + bx) / 2, u), lerp((ax + bx) / 2, bx, u), u);
        const py = lerp(lerp(ay, (ay + by) / 2 + 34, u), lerp((ay + by) / 2 + 34, by, u), u);
        c.fillStyle = flags[i % flags.length];
        c.beginPath(); c.moveTo(w2sx(px) - 7 * z, w2sy(py)); c.lineTo(w2sx(px) + 7 * z, w2sy(py));
        c.lineTo(w2sx(px), w2sy(py) + 15 * z); c.closePath(); c.fill();
      }
    }
  }

  for (const npc of G.npcs) {
    if (!inView(npc.x, npc.y, 80)) continue;
    add(npc.y, () => drawPerson(c, w2sx(npc.x), w2sy(npc.y), z, {
      coat: npc.coat, skin: npc.skin, hair: npc.hair, small: npc.small,
      facing: npc.facing, phase: npc.phase, moving: npc.moving, dark: day.dark,
    }));
  }
  add(ELDER.y, () => {
    if (!inView(ELDER.x, ELDER.y, 80)) return;
    drawPerson(c, w2sx(ELDER.x), w2sy(ELDER.y), z * 1.04, {
      coat: '#5e4a7a', skin: '#d9a06b', hair: '#e8e4da', beard: true, staff: true,
      facing: 1, phase: t * 1.4, moving: false, dark: day.dark,
    });
    if (!G.quest.talkedToElder && !G.dialogue) {                              // quest marker
      const bobY = w2sy(ELDER.y) - 74 * z + Math.sin(t * 3.2) * 4;
      c.fillStyle = TOKENS.ember;
      c.beginPath(); c.arc(w2sx(ELDER.x), bobY, 11, 0, 7); c.fill();
      c.fillStyle = TOKENS.ink; c.font = '900 15px system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('!', w2sx(ELDER.x), bobY + 1);
    }
  });
  add(G.cart.y + 18, () => drawCart(c, w2sx(G.cart.x), w2sy(G.cart.y), z, G.cart, G.player.driving, day.dark, t));
  if (!G.player.driving) {
    add(G.player.y, () => {
      c.save();                                                         // amber ground ring under Wren
      c.globalAlpha = 0.9;
      c.strokeStyle = TOKENS.ember; c.lineWidth = 3;
      c.beginPath();
      c.ellipse(w2sx(G.player.x), w2sy(G.player.y) + 2, 26 * z, 9 * z, 0, 0, 7);
      c.stroke();
      c.restore();
      drawPerson(c, w2sx(G.player.x), w2sy(G.player.y), z * 1.38, {
        coat: '#2e7f86', legs: '#4a3a52', skin: '#e8b48c', hair: '#3a2418', bun: true, scarf: true,
        lantern: true, facing: G.player.facing, phase: G.player.walkPhase,
        moving: Math.hypot(G.player.vx, G.player.vy) > 30, swimming: G.player.swimming, dark: day.dark,
      });
    });
  }

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Particles (dust, sparkles).
  for (const p of G.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    c.fillStyle = p.kind === 'spark' ? 'rgba(255,205,110,' + a + ')' : 'rgba(226,204,164,' + a * 0.55 + ')';
    c.beginPath(); c.arc(w2sx(p.x), w2sy(p.y), p.r * z * (p.kind === 'dust' ? 1.7 - a * 0.7 : 1), 0, 7); c.fill();
  }

  // Clouds themselves, soft and high.
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 613 + t * 26) % (WORLD.w + 700)) - 350;
    const cy = 220 + ((i * 389) % 1500);
    if (!inView(cx, cy, 380)) continue;
    const sx = w2sx(cx), sy = w2sy(cy);
    for (const [ox, oy, r] of [[-90, 8, 74], [0, -14, 96], [92, 6, 78], [30, 16, 70]]) {
      glow(c, sx + ox * z, sy + oy * z, r * z, 'rgba(255,252,246,A)', day.dark > 0.5 ? 0.10 : 0.30);
    }
  }
  // Birds.
  if (day.dark < 0.6) {
    c.strokeStyle = 'rgba(40,55,75,0.75)'; c.lineWidth = 2.2; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = ((t * (34 + i * 4) + i * 470) % (WORLD.w + 300)) - 150;
      const by = 300 + i * 190 + Math.sin(t * 1.3 + i * 2) * 26;
      if (!inView(bx, by, 60)) continue;
      const flap = Math.sin(t * 9 + i * 1.8) * 5;
      const sx = w2sx(bx), sy = w2sy(by);
      c.beginPath();
      c.moveTo(sx - 11, sy + flap); c.quadraticCurveTo(sx - 4, sy - 4, sx, sy);
      c.quadraticCurveTo(sx + 4, sy - 4, sx + 11, sy + flap);
      c.stroke();
    }
  }

  // Day-cycle tint, warm wash, vignette.
  if (day.warm > 0.03) {
    c.fillStyle = 'rgba(255,150,70,' + day.warm * 0.13 + ')';
    c.fillRect(0, 0, view.w, view.h);
  }
  if (day.dark > 0.03) {
    c.fillStyle = 'rgba(18,26,58,' + day.dark * 0.52 + ')';
    c.fillRect(0, 0, view.w, view.h);
    // Lantern pools cut through the dark (drawn after tint).
    glow(c, w2sx(G.player.x), w2sy(G.player.y - 20), 150 * z, 'rgba(255,190,100,A)', day.dark * 0.34);
    for (const lamp of G.objects.lamps) {
      if (!inView(lamp.x, lamp.y, 90)) continue;
      glow(c, w2sx(lamp.x + 13), w2sy(lamp.y - 34), 62 * z, 'rgba(255,190,100,A)', day.dark * 0.30);
    }
    // Fireflies.
    for (let i = 0; i < 42; i++) {
      const fx = cam.x + Math.sin(i * 37.7 + t * 0.35) * viewW * 0.48;
      const fy = cam.y + Math.cos(i * 53.3 + t * 0.28) * viewH * 0.44;
      const tw = Math.sin(t * 2.2 + i * 2.4);
      if (tw > 0.25) glow(c, w2sx(fx), w2sy(fy), 9, 'rgba(210,255,160,A)', (tw - 0.25) * day.dark * 0.8);
    }
  }
  // Lit beacon light beams — visible across the whole vale.
  BEACON_ORDER.forEach((lm, i) => {
    if (!G.quest.lit[i]) return;
    const sx = w2sx(lm.beacon.x), sy = w2sy(lm.beacon.y - 52);
    if (sx < -260 || sx > view.w + 260) return;
    const beamH = 560 * z, beamW = 46 * z;
    const g = c.createLinearGradient(0, sy - beamH, 0, sy);
    const beamAlpha = 0.34 + day.dark * 0.44;
    g.addColorStop(0, 'rgba(255,205,110,' + beamAlpha * 0.30 + ')');
    g.addColorStop(0.65, 'rgba(255,205,110,' + beamAlpha * 0.78 + ')');
    g.addColorStop(1, 'rgba(255,205,110,' + beamAlpha + ')');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(sx - beamW * 0.32, sy); c.lineTo(sx - beamW, sy - beamH);
    c.lineTo(sx + beamW, sy - beamH); c.lineTo(sx + beamW * 0.32, sy);
    c.closePath(); c.fill();
    glow(c, sx, sy, 66 * z, 'rgba(255,200,105,A)', 0.5 + day.dark * 0.3);
  });


  const vig = c.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.52, view.w / 2, view.h / 2, view.h * 1.05);
  vig.addColorStop(0, 'rgba(10,16,34,0)'); vig.addColorStop(1, 'rgba(10,16,34,0.30)');
  c.fillStyle = vig; c.fillRect(0, 0, view.w, view.h);

  return { left, top, viewW, viewH, day };
}
