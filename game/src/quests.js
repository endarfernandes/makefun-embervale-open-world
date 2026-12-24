// quests.js — the Lantern Road itself: Elder Maren's task, the chain of
// five beacon lanterns, ember shards, region discovery and the rating
// Wren earns when the vale is lit again.


const ELDER = { x: 1212, y: 1188, name: 'Elder Maren' };

const NPC_DEFS = [
  { name: 'Bram the miller', x: 1330, y: 1170, home: [1330, 1170], coat: '#7a5a34', skin: '#c98d5f', hair: '#4a3220' },
  { name: 'Sella', x: 1150, y: 1265, home: [1150, 1265], coat: '#a03d5e', skin: '#e8b48c', hair: '#2c1e14' },
  { name: 'Old Tam', x: 1295, y: 1305, home: [1295, 1305], coat: '#3e5e50', skin: '#d9a06b', hair: '#cfcfcf' },
  { name: 'Pip', x: 1195, y: 1330, home: [1195, 1330], coat: '#2e6f9e', skin: '#f0c297', hair: '#7a4a22', small: true },
  { name: 'Yara the fisher', x: 430, y: 1330, home: [430, 1330], coat: '#2e8f86', skin: '#b87a4e', hair: '#1c1410' },
];

const ELDER_LINES = [
  'Wren. The Long Dusk is coming early this year — look at the sky.',
  'Five beacon lanterns guard Embervale, and every one has gone cold. The vale needs its Lantern Road lit again.',
  'Start here at the market beacon, then follow the road: Windmill Hill, Ember Point lighthouse, the Sunken Temple, and last the Waterfall Gorge.',
  'Your sail-cart waits on the coast road — E to climb aboard. Roads are swift; cross-country is shorter but slower. Choose your route, keeper.',
  'Gather ember shards if you like. And Wren — when a beacon catches, you will see its light from anywhere in the vale.',
];

const BEACON_LINES = {
  town: 'The market beacon catches. Lantern Market glows again — now Windmill Hill, north-west on the hill road.',
  windmill: 'Windmill Hill burns bright above the wheat. Next: Ember Point, the lighthouse on the south-west coast.',
  lighthouse: 'Ember Point sweeps the sea once more. Cross the vale east to the Sunken Temple — mind the river bridges.',
  temple: 'The old temple remembers fire. One remains: the Waterfall Gorge, north along the river path.',
  waterfall: 'The last beacon roars to life above the falls. Embervale is lit, end to end!',
};

function createQuestState() {
  return {
    stage: 0,                       // index into BEACON_ORDER; 5 = complete
    lit: BEACON_ORDER.map(() => false),
    shards: SHARD_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
    shardCount: 0,
    talkedToElder: false,
    discovered: new Set(),
    startedAt: 0,
    finishedIn: null,
  };
}

function currentBeacon(q) {
  return q.stage < BEACON_ORDER.length ? BEACON_ORDER[q.stage] : null;
}

function questCardText(q) {
  const target = currentBeacon(q);
  if (!target) return { title: 'The Lantern Road is lit', body: 'Every beacon burns. Embervale is safe tonight.' };
  if (!q.talkedToElder && q.stage === 0)
    return { title: 'Speak with Elder Maren', body: 'She waits by the fountain in Lantern Market, east along the road.' };
  return {
    title: 'Relight the ' + target.short + ' beacon',
    body: 'Beacon ' + (q.stage + 1) + ' of 5 · ' + target.name + '. Press E beside its lantern post.',
  };
}

// Suggested road route to each beacon, drawn on the full map. The player
// is free to ignore it — cross-country is always an option.
const ROUTES = {
  town: [[1015, 1292], [1150, 1262], [1250, 1210], [1250, 1152]],
  windmill: [[1250, 1152], [1105, 1055], [925, 825], [790, 645], [806, 596]],
  lighthouse: [[806, 596], [790, 645], [925, 825], [1105, 1055], [1250, 1250], [950, 1300], [650, 1335], [450, 1385], [428, 1436]],
  temple: [[428, 1436], [650, 1335], [950, 1300], [1250, 1250], [1490, 1185], [1720, 1125], [1905, 905], [2005, 725], [2060, 742]],
  waterfall: [[2060, 742], [2005, 725], [2060, 690], [2145, 520], [2168, 442]],
};

function regionAt(x, y) {
  let best = null, bestD = Infinity;
  for (const r of REGIONS) {
    const d = dist(x, y, r.x, r.y);
    if (d < r.r && d < bestD) { best = r; bestD = d; }
  }
  return best;
}

function ratingFor(seconds, shards, totalShards) {
  const score = shards * 2 - Math.max(0, seconds - 420) / 30;
  if (shards >= totalShards - 2) return 'Keeper of the Whole Vale';
  if (score > 22) return 'Lantern Keeper, First Class';
  if (score > 10) return 'True Lantern Keeper';
  return 'Lantern Keeper';
}

function landmarkById(id) { return LANDMARKS.find(l => l.id === id); }
