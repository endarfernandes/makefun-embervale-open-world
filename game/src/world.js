// world.js — the geography of Embervale: terrain zones, the river and lake,
// roads and bridges, landmarks, trees, houses, shards and named regions.
// It also pre-renders the painted terrain once; the minimap and the full
// map reuse that exact painting, so the map always matches the world.


// The five beacon landmarks, in quest order, plus one extra landmark.
const LANDMARKS = [
  { id: 'town',       name: 'Lantern Market',  short: 'Market Town',    x: 1250, y: 1218, beacon: { x: 1250, y: 1152 } },
  { id: 'windmill',   name: 'Windmill Hill',   short: 'Windmill',       x: 730,  y: 560,  beacon: { x: 806,  y: 596 } },
  { id: 'lighthouse', name: 'Ember Point',     short: 'Lighthouse',     x: 340,  y: 1400, beacon: { x: 428,  y: 1436 } },
  { id: 'temple',     name: 'Sunken Temple',   short: 'Temple',         x: 2060, y: 640,  beacon: { x: 2060, y: 742 } },
  { id: 'waterfall',  name: 'Waterfall Gorge', short: 'Waterfall',      x: 2265, y: 330,  beacon: { x: 2168, y: 442 } },
  { id: 'observatory',name: 'Observatory Hill',short: 'Observatory',    x: 2080, y: 1410, beacon: null },
];
const BEACON_ORDER = LANDMARKS.filter(l => l.beacon);

// Roads connect every landmark; the cart is fast here, slow cross-country.
const ROADS = [
  [[1250, 1250], [950, 1300], [650, 1335], [450, 1385], [392, 1418]],                 // coast road
  [[1250, 1250], [1105, 1055], [925, 825], [790, 645], [748, 585]],                   // windmill road
  [[1250, 1250], [1490, 1185], [1720, 1125], [1905, 905], [2005, 725], [2052, 688]],  // temple road
  [[2060, 690], [2145, 520], [2185, 455]],                                            // gorge path
  [[1250, 1250], [1455, 1425], [1750, 1505], [2035, 1435]],                           // observatory road
  [[760, 545], [1150, 435], [1590, 480], [1895, 562], [2035, 635]],                   // north road
  [[1015, 1295], [1250, 1250]],                                                       // start spur (part of coast road)
];

const RIVER = [[2300, 120], [2265, 330], [2090, 555], [1905, 755], [1795, 940],
                      [1725, 1125], [1765, 1395], [1705, 1650], [1735, 1920]];
const LAKE = { x: 1810, y: 985, rx: 215, ry: 140 };
const BRIDGES = [
  { x1: 1635, y1: 1148, x2: 1810, y2: 1102 },   // south bridge (temple road)
  { x1: 1815, y1: 545,  x2: 1975, y2: 580 },    // north bridge (north road)
];

const FORESTS = [
  { x: 480, y: 330, rx: 430, ry: 260 }, { x: 2150, y: 830, rx: 360, ry: 300 },
  { x: 420, y: 920, rx: 300, ry: 240 }, { x: 1500, y: 300, rx: 330, ry: 190 },
  { x: 2350, y: 1250, rx: 260, ry: 320 },
];
const FIELDS = [
  { x: 880, y: 880, w: 330, h: 210 }, { x: 1330, y: 760, w: 300, h: 190 },
  { x: 560, y: 1080, w: 260, h: 170 }, { x: 1450, y: 1330, w: 280, h: 150 },
];
const ROCKS = [
  { x: 2280, y: 300, rx: 300, ry: 260 }, { x: 2080, y: 1440, rx: 280, ry: 220 },
  { x: 240, y: 1620, rx: 260, ry: 200 },
];

const REGIONS = [
  { name: 'Lantern Market',   x: 1250, y: 1230, r: 300 },
  { name: 'Windmill Hill',    x: 730,  y: 560,  r: 290 },
  { name: 'Ember Point',      x: 380,  y: 1400, r: 320 },
  { name: 'Sunken Temple',    x: 2060, y: 660,  r: 300 },
  { name: 'Waterfall Gorge',  x: 2240, y: 380,  r: 310 },
  { name: 'Observatory Hill', x: 2080, y: 1420, r: 300 },
  { name: 'Mirror Lake',      x: 1810, y: 985,  r: 330 },
  { name: 'Pinewatch Forest', x: 480,  y: 360,  r: 420 },
  { name: 'Wheatmere Fields', x: 1030, y: 960,  r: 400 },
  { name: 'Embervale Coast',  x: 330,  y: 980,  r: 380 },
];

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
  return dist(px, py, x1 + dx * t, y1 + dy * t);
}
function distToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++)
    best = Math.min(best, distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  return best;
}
function inEllipse(px, py, e, pad = 0) {
  const dx = (px - e.x) / (e.rx + pad), dy = (py - e.y) / (e.ry + pad);
  return dx * dx + dy * dy < 1;
}

function roadDistance(x, y) {
  let best = Infinity;
  for (const road of ROADS) best = Math.min(best, distToPolyline(x, y, road));
  return best;
}
function onBridge(x, y) {
  return BRIDGES.some(b => distToSegment(x, y, b.x1, b.y1, b.x2, b.y2) < 34);
}
function isWater(x, y) {
  if (onBridge(x, y)) return false;
  if (x < 150 + Math.sin(y * 0.004) * 55) return true;              // western sea
  if (y > 1795 + Math.sin(x * 0.003) * 40 && x < 1500) return true; // southern shore
  if (inEllipse(x, y, LAKE)) return true;
  if (distToPolyline(x, y, RIVER) < 36) return true;
  return false;
}
function terrainAt(x, y) {
  if (onBridge(x, y)) return 'bridge';
  if (isWater(x, y)) return 'water';
  if (roadDistance(x, y) < 27) return 'road';
  if (dist(x, y, 1250, 1235) < 185) return 'plaza';
  if (x < 235 + Math.sin(y * 0.004) * 55) return 'sand';
  if (inEllipse(x, y, LAKE, 42) || distToPolyline(x, y, RIVER) < 58) return 'sand';
  for (const f of FIELDS) if (x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h) return 'wheat';
  for (const r of ROCKS) if (inEllipse(x, y, r)) return 'rock';
  for (const f of FORESTS) if (inEllipse(x, y, f)) return 'forest';
  return 'grass';
}

// ---- placed objects (deterministic) ---------------------------------------
function buildObjects() {
  const rng = makeRng(20261224);
  const trees = [], rocks = [], flowers = [], lamps = [], fences = [];
  let guard = 0;
  while (trees.length < 430 && guard++ < 6000) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const t = terrainAt(x, y);
    if (t === 'water' || t === 'road' || t === 'plaza' || t === 'sand' || t === 'bridge') continue;
    const forestBias = t === 'forest' ? 0.92 : t === 'wheat' ? 0.04 : 0.30;
    if (rng() > forestBias) continue;
    if (LANDMARKS.some(l => dist(x, y, l.x, l.y) < 105)) continue;
    if (trees.some(o => dist(x, y, o.x, o.y) < 44)) continue;
    trees.push({ x, y, s: 0.8 + rng() * 0.55, pine: t === 'forest' || rng() < 0.35, hue: rng() });
  }
  guard = 0;
  while (rocks.length < 90 && guard++ < 3000) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const t = terrainAt(x, y);
    if (t === 'water' || t === 'road' || t === 'plaza' || t === 'wheat') continue;
    if (rng() > (t === 'rock' ? 0.9 : 0.22)) continue;
    rocks.push({ x, y, s: 0.6 + rng() * 1.1, seed: rng() * 10 });
  }
  for (let i = 0; i < 260; i++) {
    const x = 80 + rng() * (WORLD.w - 160), y = 80 + rng() * (WORLD.h - 160);
    const t = terrainAt(x, y);
    if (t === 'grass' || t === 'forest') flowers.push({ x, y, c: rng() });
  }
  // Lantern posts along the roads — the Lantern Road itself.
  for (const road of ROADS.slice(0, 6)) {
    for (let i = 0; i < road.length - 1; i++) {
      const [x1, y1] = road[i], [x2, y2] = road[i + 1];
      const len = dist(x1, y1, x2, y2), steps = Math.floor(len / 210);
      for (let sIdx = 1; sIdx <= steps; sIdx++) {
        const t = sIdx / (steps + 1);
        const nx = -(y2 - y1) / len, ny = (x2 - x1) / len, side = (sIdx % 2 ? 1 : -1) * 40;
        lamps.push({ x: x1 + (x2 - x1) * t + nx * side, y: y1 + (y2 - y1) * t + ny * side });
      }
    }
  }
  for (let i = 0; i < 26; i++) { // field fences
    const f = FIELDS[i % FIELDS.length];
    fences.push({ x: f.x + rng() * f.w, y: f.y - 6 + (i % 2) * (f.h + 12), len: 60 + rng() * 90 });
  }
  return { trees, rocks, flowers, lamps, fences };
}

const HOUSES = [
  { x: 1085, y: 1135, w: 96, h: 74, wall: '#f2dfc2', roof: '#b4552d' },
  { x: 1210, y: 1095, w: 104, h: 80, wall: '#f7ecd4', roof: '#8a4a63' },
  { x: 1360, y: 1125, w: 92, h: 72, wall: '#eed9b8', roof: '#2e6f73' },
  { x: 1445, y: 1245, w: 98, h: 76, wall: '#f2dfc2', roof: '#b4552d' },
  { x: 1050, y: 1290, w: 90, h: 70, wall: '#e8d3ae', roof: '#7a5a34' },
  { x: 1375, y: 1360, w: 100, h: 74, wall: '#f7ecd4', roof: '#a03d3d' },
  { x: 1160, y: 1385, w: 88, h: 68, wall: '#eed9b8', roof: '#2e6f73' },
  { x: 1520, y: 1330, w: 84, h: 66, wall: '#f2dfc2', roof: '#8a4a63' },
];
const STALLS = [
  { x: 1145, y: 1210, c: '#c94f4f' }, { x: 1355, y: 1205, c: '#2e8f86' },
  { x: 1180, y: 1325, c: '#e0a33e' }, { x: 1330, y: 1318, c: '#7a5aa8' },
  { x: 1252, y: 1348, c: '#c94f4f' },
];
const SIGNPOSTS = [
  { x: 1040, y: 1245, label: 'Market →' },
  { x: 905, y: 855, label: 'Windmill' },
  { x: 620, y: 1295, label: 'Ember Point' },
  { x: 1560, y: 1140, label: 'Temple' },
  { x: 2100, y: 540, label: 'Waterfall' },
  { x: 1600, y: 1460, label: 'Observatory' },
];
const SHARD_SPOTS = [
  [880, 1240], [700, 1150], [470, 1240], [980, 950], [1080, 760], [640, 700],
  [830, 430], [1250, 520], [1560, 430], [1840, 700], [1980, 860], [2200, 760],
  [2330, 520], [2050, 300], [1620, 1240], [1960, 1280], [2220, 1560], [1880, 1620],
  [900, 1520], [560, 1560], [1300, 1580], [420, 760],
];

// Circle colliders the player and cart push against.
function buildColliders(objects) {
  const cols = [];
  for (const t of objects.trees) cols.push({ x: t.x, y: t.y + 4, r: 11 * t.s });
  for (const r of objects.rocks) if (r.s > 0.85) cols.push({ x: r.x, y: r.y, r: 14 * r.s });
  for (const h of HOUSES) cols.push({ x: h.x, y: h.y + 18, r: h.w * 0.46 });
  for (const s of STALLS) cols.push({ x: s.x, y: s.y + 10, r: 34 });
  cols.push({ x: 1250, y: 1238, r: 40 });            // fountain
  cols.push({ x: 730, y: 560, r: 52 });              // windmill base
  cols.push({ x: 340, y: 1400, r: 46 });             // lighthouse base
  cols.push({ x: 2080, y: 1410, r: 58 });            // observatory
  cols.push({ x: 2060, y: 650, r: 66 });             // temple platform
  for (const l of BEACON_ORDER) cols.push({ x: l.beacon.x, y: l.beacon.y, r: 16 });
  // Keep Wren's starting spot and the parked sail-cart clear of colliders.
  return cols.filter(col => dist(col.x, col.y, START.x, START.y) > 78
    && dist(col.x, col.y, CART_START.x, CART_START.y) > 88);
}

// ---- painted terrain -------------------------------------------------------
function paintTerrain() {
  const cv = document.createElement('canvas');
  cv.width = WORLD.w; cv.height = WORLD.h;
  const c = cv.getContext('2d');
  const rng = makeRng(777);

  const base = c.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  base.addColorStop(0, '#7fae56'); base.addColorStop(0.55, '#8fb95e'); base.addColorStop(1, '#79a653');
  c.fillStyle = base; c.fillRect(0, 0, WORLD.w, WORLD.h);

  // Soft meadow patches.
  for (let i = 0; i < 240; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, r = 60 + rng() * 190;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const tone = rng() < 0.5 ? 'rgba(255,240,170,0.10)' : 'rgba(46,94,52,0.12)';
    g.addColorStop(0, tone); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  // Forest floor.
  for (const f of FORESTS) {
    c.fillStyle = 'rgba(43,84,50,0.36)';
    c.beginPath(); c.ellipse(f.x, f.y, f.rx, f.ry, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(35,70,44,0.20)';
    c.beginPath(); c.ellipse(f.x, f.y, f.rx * 0.72, f.ry * 0.72, 0, 0, 7); c.fill();
  }
  // Rocky ground.
  for (const r of ROCKS) {
    c.fillStyle = 'rgba(154,149,140,0.62)';
    c.beginPath(); c.ellipse(r.x, r.y, r.rx, r.ry, 0.3, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.beginPath(); c.ellipse(r.x - 30, r.y - 26, r.rx * 0.7, r.ry * 0.66, 0.3, 0, 7); c.fill();
  }
  // Wheat fields with ploughed rows.
  for (const f of FIELDS) {
    c.fillStyle = '#dfb84f'; c.fillRect(f.x, f.y, f.w, f.h);
    c.fillStyle = '#ecca6a'; c.fillRect(f.x + 6, f.y + 6, f.w - 12, f.h - 12);
    c.strokeStyle = 'rgba(160,112,32,0.5)'; c.lineWidth = 3;
    for (let x = f.x + 14; x < f.x + f.w - 8; x += 17) {
      c.beginPath(); c.moveTo(x, f.y + 8); c.lineTo(x + 8, f.y + f.h - 8); c.stroke();
    }
    c.strokeStyle = 'rgba(120,84,26,0.65)'; c.lineWidth = 5; c.strokeRect(f.x, f.y, f.w, f.h);
  }

  const strokePath = (line, width, style, dash) => {
    c.strokeStyle = style; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    c.setLineDash(dash || []);
    c.beginPath(); c.moveTo(line[0][0], line[0][1]);
    for (let i = 1; i < line.length; i++) c.lineTo(line[i][0], line[i][1]);
    c.stroke(); c.setLineDash([]);
  };

  // Sand banks, then water over them.
  strokePath(RIVER, 104, '#e6cf9a');
  c.fillStyle = '#e6cf9a';
  c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx + 34, LAKE.ry + 30, 0, 0, 7); c.fill();
  c.beginPath(); // western + southern shore
  c.moveTo(0, 0);
  for (let y = 0; y <= WORLD.h; y += 60) c.lineTo(238 + Math.sin(y * 0.004) * 55, y);
  c.lineTo(0, WORLD.h); c.closePath(); c.fill();

  const waterGrad = c.createLinearGradient(0, 0, 0, WORLD.h);
  waterGrad.addColorStop(0, '#3d9db8'); waterGrad.addColorStop(0.6, '#2e86a8'); waterGrad.addColorStop(1, '#256f96');
  c.fillStyle = waterGrad;
  c.beginPath(); c.moveTo(0, 0);
  for (let y = 0; y <= WORLD.h; y += 60) c.lineTo(150 + Math.sin(y * 0.004) * 55, y);
  c.lineTo(0, WORLD.h); c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(0, WORLD.h); c.lineTo(0, 1805);
  for (let x = 0; x <= 1520; x += 80) c.lineTo(x, 1795 + Math.sin(x * 0.003) * 40);
  c.lineTo(1520, WORLD.h); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 7); c.fill();
  strokePath(RIVER, 72, '#2f8cab');
  strokePath(RIVER, 40, 'rgba(120,210,225,0.55)');

  // Shore foam.
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath();
  for (let y = 0; y <= WORLD.h; y += 40) {
    const x = 152 + Math.sin(y * 0.004) * 55;
    if (y === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx + 3, LAKE.ry + 3, 0, 0, 7); c.stroke();

  // Town plaza cobbles.
  c.fillStyle = '#c9b18c';
  c.beginPath(); c.arc(1250, 1235, 190, 0, 7); c.fill();
  c.strokeStyle = 'rgba(120,96,60,0.35)'; c.lineWidth = 3;
  for (let r = 34; r < 190; r += 32) { c.beginPath(); c.arc(1250, 1235, r, 0, 7); c.stroke(); }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    c.beginPath();
    c.moveTo(1250 + Math.cos(a) * 30, 1235 + Math.sin(a) * 30);
    c.lineTo(1250 + Math.cos(a) * 188, 1235 + Math.sin(a) * 188);
    c.stroke();
  }

  // Roads: dark edge, warm dirt, pale centre wear.
  for (const road of ROADS) {
    strokePath(road, 58, 'rgba(105,80,48,0.85)');
    strokePath(road, 48, '#d9b87e');
    strokePath(road, 30, '#e4c88f');
    strokePath(road, 4, 'rgba(255,244,214,0.55)', [16, 22]);
  }
  // Bridges: plank decks over the river.
  for (const b of BRIDGES) {
    const ang = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
    const len = dist(b.x1, b.y1, b.x2, b.y2);
    c.save(); c.translate(b.x1, b.y1); c.rotate(ang);
    c.fillStyle = '#8a6238'; c.fillRect(-6, -26, len + 12, 52);
    c.fillStyle = '#a67c48'; c.fillRect(-6, -22, len + 12, 44);
    c.strokeStyle = 'rgba(70,45,20,0.6)'; c.lineWidth = 3;
    for (let x = 4; x < len; x += 22) { c.beginPath(); c.moveTo(x, -22); c.lineTo(x, 22); c.stroke(); }
    c.fillStyle = '#6e4c28'; c.fillRect(-6, -30, len + 12, 8); c.fillRect(-6, 22, len + 12, 8);
    c.restore();
  }

  // Grass tufts and ground speckle for texture at play zoom.
  c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const t = terrainAt(x, y);
    if (t !== 'grass' && t !== 'forest') continue;
    c.strokeStyle = rng() < 0.5 ? 'rgba(52,104,52,0.55)' : 'rgba(190,220,120,0.5)';
    const s = 5 + rng() * 6;
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x - 3, y - s);
    c.moveTo(x + 3, y); c.lineTo(x + 4, y - s - 2);
    c.moveTo(x + 6, y); c.lineTo(x + 9, y - s);
    c.stroke();
  }
  for (let i = 0; i < 900; i++) { // sand / rock speckle
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const t = terrainAt(x, y);
    if (t !== 'sand' && t !== 'rock' && t !== 'road') continue;
    c.fillStyle = 'rgba(120,95,60,0.35)';
    c.beginPath(); c.arc(x, y, 2 + rng() * 3, 0, 7); c.fill();
  }
  // World edge: soft dark vignette baked in so borders read as vale rim.
  const rim = c.createRadialGradient(1300, 950, 700, 1300, 950, 1750);
  rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(24,44,40,0.42)');
  c.fillStyle = rim; c.fillRect(0, 0, WORLD.w, WORLD.h);
  return cv;
}
