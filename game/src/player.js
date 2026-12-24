// player.js — Wren on foot and the sail-cart she drives. Movement has
// weight: acceleration, sprint stamina, slow swimming, and a cart that
// flies on roads but labours cross-country and will not enter water.


function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, facing: 1, moveAngle: 0, walkPhase: 0,
    stamina: 1, swimming: false, driving: false, stepAcc: 0, clickTarget: null,
  };
}
function createCart(x, y) {
  return { x, y, angle: -0.12, speed: 0, wheelPhase: 0, sail: 0 };
}

function resolveColliders(body, radius, colliders) {
  for (const col of colliders) {
    const d = dist(body.x, body.y, col.x, col.y);
    const min = radius + col.r;
    if (d > 0.001 && d < min) {
      body.x = col.x + ((body.x - col.x) / d) * min;
      body.y = col.y + ((body.y - col.y) / d) * min;
    }
  }
  body.x = clamp(body.x, 40, WORLD.w - 40);
  body.y = clamp(body.y, 40, WORLD.h - 40);
}

// Returns true on each footstep so main can play the sound.
function updatePlayer(p, input, dt, colliders, audio) {
  const axis = input.axis();
  let tx = axis.x, ty = axis.y;
  if (tx === 0 && ty === 0 && p.clickTarget) {
    const d = dist(p.x, p.y, p.clickTarget.x, p.clickTarget.y);
    if (d < 14) p.clickTarget = null;
    else { tx = (p.clickTarget.x - p.x) / d; ty = (p.clickTarget.y - p.y) / d; }
  } else if (tx !== 0 || ty !== 0) {
    p.clickTarget = null;
  }

  const ground = terrainAt(p.x, p.y);
  p.swimming = ground === 'water';
  const wantSprint = input.down('ShiftLeft', 'ShiftRight') && !p.swimming;
  const sprinting = wantSprint && p.stamina > 0.02 && (tx !== 0 || ty !== 0);
  if (sprinting) p.stamina = clamp(p.stamina - dt * 0.30, 0, 1);
  else p.stamina = clamp(p.stamina + dt * (tx === 0 && ty === 0 ? 0.30 : 0.16), 0, 1);

  let top = p.swimming ? SPEEDS.swim : sprinting ? SPEEDS.sprint : SPEEDS.walk;
  if (ground === 'forest') top *= 0.88;
  if (ground === 'wheat') top *= 0.92;
  const accel = p.swimming ? 3.2 : 9;
  p.vx += (tx * top - p.vx) * Math.min(1, dt * accel);
  p.vy += (ty * top - p.vy) * Math.min(1, dt * accel);
  p.x += p.vx * dt; p.y += p.vy * dt;
  resolveColliders(p, 13, colliders);

  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 24) {
    p.moveAngle = Math.atan2(p.vy, p.vx);
    if (Math.abs(p.vx) > 18) p.facing = p.vx > 0 ? 1 : -1;
    p.walkPhase += dt * speed * 0.055;
    p.stepAcc += speed * dt;
    if (p.stepAcc > 62) { p.stepAcc = 0; audio.footstep(p.swimming); }
  }
  return speed;
}

function updateCart(cart, p, input, dt, colliders, particles) {
  const onRoad = roadDistance(cart.x, cart.y) < 34 || terrainAt(cart.x, cart.y) === 'bridge'
    || terrainAt(cart.x, cart.y) === 'plaza';
  const topSpeed = onRoad ? SPEEDS.cartRoad : SPEEDS.cartOffroad;
  const throttle = input.down('KeyW', 'ArrowUp') ? 1 : input.down('KeyS', 'ArrowDown') ? -1 : 0;
  const steer = (input.down('KeyA', 'ArrowLeft') ? -1 : 0) + (input.down('KeyD', 'ArrowRight') ? 1 : 0);

  if (throttle > 0) cart.speed += (topSpeed - cart.speed) * Math.min(1, dt * 0.85);
  else if (throttle < 0) {
    if (cart.speed > 24) cart.speed -= 620 * dt;                    // brake
    else cart.speed = Math.max(-SPEEDS.cartReverse, cart.speed - 260 * dt);
  } else {
    cart.speed -= cart.speed * Math.min(1, dt * (onRoad ? 0.55 : 1.15)); // coast to a stop
    if (Math.abs(cart.speed) < 4) cart.speed = 0;
  }
  if (!onRoad && cart.speed > topSpeed) cart.speed -= 300 * dt;

  const grip = clamp(Math.abs(cart.speed) / 240, 0, 1);
  cart.angle += steer * 1.85 * grip * dt * (cart.speed < 0 ? -1 : 1);

  const nx = cart.x + Math.cos(cart.angle) * cart.speed * dt;
  const ny = cart.y + Math.sin(cart.angle) * cart.speed * dt;
  if (terrainAt(nx, ny) === 'water') {
    cart.speed *= 0.25;                                             // wheels refuse the river
  } else {
    cart.x = nx; cart.y = ny;
  }
  resolveColliders(cart, 30, colliders);
  cart.wheelPhase += cart.speed * dt * 0.045;
  cart.sail += ((Math.abs(cart.speed) / SPEEDS.cartRoad) - cart.sail) * Math.min(1, dt * 2);

  p.x = cart.x; p.y = cart.y - 6;
  p.facing = Math.cos(cart.angle) >= 0 ? 1 : -1;
  p.moveAngle = cart.angle;

  if (Math.abs(cart.speed) > 210 && Math.random() < 0.55) {
    particles.push({
      x: cart.x - Math.cos(cart.angle) * 34 + (Math.random() - 0.5) * 22,
      y: cart.y - Math.sin(cart.angle) * 34 + 14,
      vx: -Math.cos(cart.angle) * 40, vy: -18 - Math.random() * 22,
      life: 0.7, maxLife: 0.7, r: 5 + Math.random() * 7, kind: 'dust',
    });
  }
  return { onRoad, speed: Math.abs(cart.speed) };
}
