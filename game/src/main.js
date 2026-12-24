// main.js — Embervale's conductor: builds the vale, runs the frame loop,
// routes input between title / play / map / help / pause / completion,
// and handles talking, driving, relighting and discovery.

// Classic scripts (loaded in order by index.html) rather than ES modules,
// so the game runs identically from file:// and http with no build step.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const view = { w: 1280, h: 720 };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const objects = buildObjects();
const G = {
  mode: 'title',
  t: 0,
  timeOfDay: START_TIME,
  elapsed: 0,
  terrain: paintTerrain(),
  objects,
  colliders: buildColliders(objects),
  player: createPlayer(START.x, START.y),
  cart: createCart(CART_START.x, CART_START.y),
  quest: createQuestState(),
  npcs: NPC_DEFS.map(d => ({ ...d, phase: Math.random() * 6, facing: 1, moving: false, tx: d.x, ty: d.y, wait: Math.random() * 3 })),
  camera: { x: 720, y: 980, zoom: 0.62 },
  input: createInput(canvas),
  audio: createAudio(),
  particles: [],
  banner: null,
  dialogue: null,
  prompt: null,
  lastRegion: null,
  completeTimer: 0,
  shotMode: false,
  uiRects: {},
};
window.__embervale = G; // handy for automated play-testing

function resetGame() {
  G.player = createPlayer(START.x, START.y);
  G.cart = createCart(CART_START.x, CART_START.y);
  G.quest = createQuestState();
  G.elapsed = 0;
  G.timeOfDay = START_TIME;
  G.banner = null; G.dialogue = null; G.prompt = null;
  G.lastRegion = null; G.completeTimer = 0; G.particles = [];
  G.camera = { x: START.x, y: START.y, zoom: CAMERA_ZOOM };
  G.mode = 'play';
  showBanner('Embervale', 'Speak with Elder Maren in Lantern Market, east along the road');
}

function showBanner(title, sub, duration = 3.6) {
  G.banner = { title, sub, age: 0, duration };
}
function burst(x, y, n, kind = 'spark') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      life: 0.9 + Math.random() * 0.7, maxLife: 1.4, r: 2.6 + Math.random() * 3.4, kind,
    });
  }
}

function nearestInteraction() {
  const p = G.player;
  if (p.driving) return { kind: 'exit-cart', label: 'Step off the sail-cart' };
  if (!G.quest.talkedToElder && dist(p.x, p.y, ELDER.x, ELDER.y) < 92)
    return { kind: 'elder', label: 'Speak with Elder Maren' };
  const target = currentBeacon(G.quest);
  if (target && dist(p.x, p.y, target.beacon.x, target.beacon.y) < 86)
    return { kind: 'beacon', label: 'Relight the ' + target.short + ' beacon' };
  if (dist(p.x, p.y, ELDER.x, ELDER.y) < 92)
    return { kind: 'elder', label: 'Speak with Elder Maren' };
  if (dist(p.x, p.y, G.cart.x, G.cart.y) < 92)
    return { kind: 'enter-cart', label: 'Climb into the sail-cart' };
  return null;
}

function interact() {
  const action = nearestInteraction();
  if (!action) return;
  const p = G.player;
  if (action.kind === 'enter-cart') {
    p.driving = true; p.clickTarget = null;
    G.audio.blip();
    showBanner('Sail-Cart', 'W / S to drive and brake · A / D to steer · roads are swift', 2.8);
  } else if (action.kind === 'exit-cart') {
    p.driving = false;
    G.cart.speed = 0;
    p.x = G.cart.x + Math.cos(G.cart.angle + Math.PI / 2) * 52;
    p.y = G.cart.y + Math.sin(G.cart.angle + Math.PI / 2) * 52 + 10;
    p.vx = 0; p.vy = 0;
    G.audio.blip();
  } else if (action.kind === 'elder') {
    G.dialogue = { name: 'Elder Maren', lines: ELDER_LINES, index: 0 };
    G.audio.blip();
  } else if (action.kind === 'beacon') {
    relightBeacon();
  }
}

function relightBeacon() {
  const q = G.quest;
  const target = currentBeacon(q);
  if (!target) return;
  q.lit[q.stage] = true;
  q.stage++;
  G.audio.beaconChime();
  burst(target.beacon.x, target.beacon.y - 52, 46);
  showBanner('Beacon Relit — ' + target.name, BEACON_LINES[target.id], 5.2);
  statusEl.textContent = 'Beacon relit: ' + target.name + '. ' + q.lit.filter(Boolean).length + ' of 5.';
  if (q.stage >= BEACON_ORDER.length) {
    q.finishedIn = G.elapsed;
    G.completeTimer = 3.0;
    G.audio.fanfare();
  }
}

function advanceDialogue() {
  const d = G.dialogue;
  if (!d) return;
  G.audio.blip();
  if (d.index < d.lines.length - 1) {
    d.index++;
  } else {
    G.dialogue = null;
    if (!G.quest.talkedToElder) {
      G.quest.talkedToElder = true;
      showBanner('The Lantern Road', 'Relight the market beacon by the fountain — then follow the teal marker', 4.2);
    }
  }
}

function updateNpcs(dt) {
  for (const npc of G.npcs) {
    const d = dist(npc.x, npc.y, npc.tx, npc.ty);
    if (d < 8) {
      npc.moving = false;
      npc.wait -= dt;
      if (npc.wait <= 0) {
        npc.wait = 1.5 + Math.random() * 3.5;
        npc.tx = npc.home[0] + (Math.random() - 0.5) * 190;
        npc.ty = npc.home[1] + (Math.random() - 0.5) * 130;
      }
    } else {
      npc.moving = true;
      const sp = npc.small ? 92 : 62;
      npc.x += ((npc.tx - npc.x) / d) * sp * dt;
      npc.y += ((npc.ty - npc.y) / d) * sp * dt;
      npc.facing = npc.tx >= npc.x ? 1 : -1;
      npc.phase += dt * 7.5;
    }
  }
}

function updatePlay(dt) {
  G.elapsed += dt;
  G.timeOfDay = (G.timeOfDay + dt / DAY_LENGTH) % 1;

  if (G.dialogue) {
    if (G.input.tapped('KeyE', 'Enter', 'Space') || G.input.mouse.clicked) advanceDialogue();
    G.prompt = null;
  } else {
    let speed = 0;
    if (G.player.driving) {
      const res = updateCart(G.cart, G.player, G.input, dt, G.colliders, G.particles);
      speed = res.speed;
    } else {
      speed = updatePlayer(G.player, G.input, dt, G.colliders, G.audio);
    }
    G.audio.update(dt, clamp(speed / 520, 0, 1), G.player.driving,
      G.timeOfDay > 0.8 || G.timeOfDay < 0.22 ? 1 : 0);

    const action = nearestInteraction();
    G.prompt = action ? action.label : null;
    if (G.input.tapped('KeyE') && action) interact();

    if (G.input.mouse.clicked && !G.player.driving) {
      const z = G.camera.zoom;
      const wx = G.camera.x + (G.input.mouse.x - view.w / 2) / z;
      const wy = G.camera.y + (G.input.mouse.y - view.h / 2) / z;
      G.player.clickTarget = { x: clamp(wx, 40, 2560), y: clamp(wy, 40, 1860) };
    }
  }

  // Ember shards.
  for (const sh of G.quest.shards) {
    if (!sh.taken && dist(G.player.x, G.player.y, sh.x, sh.y) < 36) {
      sh.taken = true;
      G.quest.shardCount++;
      G.audio.shard();
      burst(sh.x, sh.y - 16, 12);
      statusEl.textContent = 'Ember shard gathered: ' + G.quest.shardCount + ' of ' + G.quest.shards.length + '.';
    }
  }

  // Region discovery.
  const region = regionAt(G.player.x, G.player.y);
  const regionName = region ? region.name : null;
  if (regionName && regionName !== G.lastRegion && !G.quest.discovered.has(regionName)) {
    G.quest.discovered.add(regionName);
    if (!G.banner || G.banner.age > 1.2) {
      showBanner(regionName, 'Discovered — Embervale');
      G.audio.discover();
    }
  }
  G.lastRegion = regionName;

  if (G.completeTimer > 0) {
    G.completeTimer -= dt;
    if (G.completeTimer <= 0) G.mode = 'complete';
  }

  // Camera follows with velocity lookahead (screenshot scenes hold theirs).
  if (!G.shotMode) {
    const lookX = G.player.driving ? Math.cos(G.cart.angle) * clamp(G.cart.speed * 0.22, -90, 90) : G.player.vx * 0.22;
    const lookY = G.player.driving ? Math.sin(G.cart.angle) * clamp(G.cart.speed * 0.22, -70, 70) : G.player.vy * 0.22;
    const k = Math.min(1, dt * 3.6);
    G.camera.x += (G.player.x + lookX - G.camera.x) * k;
    G.camera.y += (G.player.y + lookY - 30 - G.camera.y) * k;
    G.camera.zoom += (CAMERA_ZOOM - G.camera.zoom) * Math.min(1, dt * 2.2);
    const halfW = view.w / G.camera.zoom / 2, halfH = view.h / G.camera.zoom / 2;
    G.camera.x = clamp(G.camera.x, halfW - 300, 2600 - halfW + 300);
    G.camera.y = clamp(G.camera.y, halfH - 240, 1900 - halfH + 240);
  }
}

function handleGlobalKeys() {
  const input = G.input;
  if (input.tapped('KeyN')) { G.audio.start(); G.audio.toggleMute(); }
  if (G.mode === 'title') {
    const r = G.uiRects.start;
    const clickedStart = input.mouse.clicked && r
      && input.mouse.x >= r.x && input.mouse.x <= r.x + r.w
      && input.mouse.y >= r.y && input.mouse.y <= r.y + r.h;
    if (input.tapped('Enter', 'Space') || clickedStart) {
      G.audio.start();
      resetGame();
    }
    return;
  }
  if (input.tapped('KeyM', 'Tab')) {
    G.audio.start();
    G.mode = G.mode === 'map' ? 'play' : 'map';
    return;
  }
  if (input.tapped('KeyH')) {
    G.mode = G.mode === 'help' ? 'play' : 'help';
    return;
  }
  if (input.tapped('KeyP')) {
    if (G.mode === 'play') G.mode = 'pause';
    else if (G.mode === 'pause') G.mode = 'play';
    return;
  }
  if (input.tapped('Escape')) {
    if (G.mode === 'map' || G.mode === 'help' || G.mode === 'pause') G.mode = 'play';
    else if (G.mode === 'play' && !G.dialogue) G.mode = 'pause';
    return;
  }
  if (input.tapped('KeyR') && (G.mode === 'complete' || G.mode === 'pause')) {
    G.shotMode = false;
    resetGame();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.t += dt;

  if (G.input.tapped('KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Enter', 'Space') || G.input.mouse.clicked)
    G.audio.start();
  handleGlobalKeys();

  if (G.mode === 'title') {
    G.timeOfDay = (G.timeOfDay + dt / (DAY_LENGTH * 3)) % 1;
    G.camera.x = 720 + Math.sin(G.t * 0.07) * 90;
    G.camera.y = 975 + Math.cos(G.t * 0.05) * 40;
    G.camera.zoom = 0.62;
    updateNpcs(dt);
  } else if (G.mode === 'play') {
    updatePlay(dt);
    updateNpcs(dt);
  }

  if (G.banner) {
    G.banner.age += dt;
    if (G.banner.age >= G.banner.duration) G.banner = null;
  }
  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.kind === 'spark' ? 130 : -26) * dt;
    p.vx *= 0.985;
  }
  G.particles = G.particles.filter(p => p.life > 0);

  drawWorld(ctx, G, view);
  if (G.mode === 'title') drawTitle(ctx, G, view);
  else {
    if (G.mode !== 'map' && G.mode !== 'complete') drawHUD(ctx, G, view);
    if (G.mode === 'map') drawMap(ctx, G, view);
    if (G.mode === 'help') drawHelp(ctx, G, view);
    if (G.mode === 'pause') drawPause(ctx, G, view);
    if (G.mode === 'complete') drawCompletion(ctx, G, view);
  }

  G.input.endFrame();
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShot(G, shot);
requestAnimationFrame(frame);
