// config.js — Embervale's shared constants: world size, palette tokens,
// speeds and timing. Every other module reads from here so the whole game
// speaks one visual and physical language.

const WORLD = { w: 2600, h: 1900 };

// Broadcast design tokens (one palette for HUD, cards and banners).
const TOKENS = {
  ink: '#16213a',        // dusk ink — card backgrounds
  surface: '#22304f',    // raised surface
  surfaceSoft: 'rgba(34,48,79,0.88)',
  inkSoft: 'rgba(22,33,58,0.86)',
  ember: '#ffb340',      // primary accent — lantern amber
  emberDeep: '#e07b2a',
  teal: '#2ec4b6',       // secondary accent — route / water
  parchment: '#fff3dd',  // primary text
  muted: '#aebadd',      // secondary text
  line: 'rgba(255,243,221,0.18)',
};

const FONTS = {
  display: 'Georgia, "Times New Roman", serif',
  text: 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
};

const SPEEDS = {
  walk: 215,        // world units per second on foot
  sprint: 340,
  swim: 105,
  cartRoad: 520,    // sail-cart top speed on a road
  cartOffroad: 300,
  cartReverse: 150,
};

const DAY_LENGTH = 480;      // seconds for one full dawn-to-dawn cycle
const START_TIME = 0.30;     // golden morning
const CAMERA_ZOOM = 0.82;    // world units -> screen pixels while playing

const START = { x: 1015, y: 1292 };       // Wren, on the coast road
const CART_START = { x: 1092, y: 1312 };  // sail-cart parked by the road

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
// Deterministic pseudo-random generator so the vale is identical every visit.
function makeRng(seed) {
  let s = seed >>> 0;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
