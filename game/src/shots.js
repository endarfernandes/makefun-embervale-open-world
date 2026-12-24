// shots.js — screenshot scenes. Each ?shot= scene puts the real game into
// a real state (position, quest stage, time of day, dialogue, map) through
// the game's own systems, then the normal renderer draws it. Nothing is
// composited or faked: these are frames a player could reach.


function setQuest(G, stage, litCount, shardCount) {
  G.quest.stage = stage;
  G.quest.lit = G.quest.lit.map((_, i) => i < litCount);
  G.quest.talkedToElder = stage > 0 || litCount > 0;
  G.quest.shards.forEach((sh, i) => { sh.taken = i < shardCount; });
  G.quest.shardCount = shardCount;
}
function place(G, px, py, cartX, cartY, cartAngle, camX, camY, zoom, timeOfDay) {
  G.player.x = px; G.player.y = py; G.player.vx = 0; G.player.vy = 0;
  G.player.facing = 1; G.player.driving = false; G.player.clickTarget = null;
  G.cart.x = cartX; G.cart.y = cartY; G.cart.angle = cartAngle; G.cart.speed = 0; G.cart.sail = 0.35;
  G.camera.x = camX; G.camera.y = camY; G.camera.zoom = zoom;
  G.timeOfDay = timeOfDay;
  G.banner = null; G.dialogue = null; G.prompt = null;
  const region = regionAt(px, py);
  G.lastRegion = region ? region.name : null;
  if (region) G.quest.discovered.add(region.name);
}

function applyShot(G, name) {
  G.shotMode = true;
  G.mode = 'play';
  if (name === 'cover') {
    // Vale vista from the coast road: Wren and her sail-cart in the
    // foreground, Windmill Hill ahead, Ember Point lighthouse behind,
    // the market town and wheat fields filling the frame.
    setQuest(G, 1, 1, 4);
    place(G, 1040, 1000, 962, 1032, 0.12, 1040, 830, 0.72, 0.335);
    G.player.moveAngle = -2.05; // facing up the hill road toward the windmill
    G.elapsed = 214;
  } else if (name === 'map') {
    setQuest(G, 1, 1, 4);
    place(G, START.x, START.y, CART_START.x, CART_START.y, -0.12, START.x, START.y, 0.82, 0.36);
    G.mode = 'map';
    G.elapsed = 214;
  } else if (name === 'town') {
    // Elder Maren gives Wren the task in a busy market square.
    setQuest(G, 0, 0, 1);
    G.quest.talkedToElder = false;
    place(G, 1162, 1256, 1092, 1312, -0.12, 1246, 1218, 0.94, 0.375);
    G.player.moveAngle = -0.7;
    G.dialogue = { name: 'Elder Maren', lines: ELDER_LINES, index: 1 };
    G.elapsed = 96;
  } else if (name === 'dusk') {
    // The Windmill Hill beacon has just caught at dusk: beam, glow, banner.
    setQuest(G, 2, 2, 7);
    place(G, 826, 736, 848, 762, 0.93, 760, 610, 0.92, 0.772);
    G.player.moveAngle = -0.9;
    G.banner = {
      title: 'Beacon Relit',
      sub: 'Windmill Hill burns bright above the wheat',
      age: 0.7, duration: 4.5,
    };
    G.elapsed = 486;
  } else {
    G.shotMode = false;
    G.mode = 'title';
  }
}
