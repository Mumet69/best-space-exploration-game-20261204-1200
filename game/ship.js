// ship.js — the survey ship Kestrel: Newtonian thrust/drift physics,
// engine exhaust particles, and the ship's own silhouette.

export const SHIP_THRUST = 300;      // px/s^2 while thrusting
export const SHIP_TURN = 3.4;        // rad/s
export const SHIP_MAX_SPEED = 330;   // px/s
export const SHIP_DRAG = 0.10;       // velocity damping per second
export const SHIP_RADIUS = 16;
export const FUEL_BURN = 5.5;        // fuel per second of thrust
export const FUEL_MAX = 100;
export const HULL_MAX = 100;

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,   // nose up
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    thrusting: false,
    turning: 0,
    exhaust: [],           // engine particles
    invulnerable: 0,      // seconds of post-hit grace
    fuelUsed: 0,
  };
}

/**
 * Step the ship one frame. `input` carries thrust/turn/brake booleans and an
 * optional nav target (autopilot). Returns true while the engine burns.
 */
export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  ship.turning = 0;

  if (input.left) ship.angle -= SHIP_TURN * dt;
  if (input.right) ship.angle += SHIP_TURN * dt;
  ship.turning = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  // Autopilot: steer toward the nav target and thrust when roughly aligned.
  if (input.navTarget) {
    const dx = input.navTarget.x - ship.x;
    const dy = input.navTarget.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 0.06) {
      ship.angle += Math.sign(diff) * Math.min(Math.abs(diff), SHIP_TURN * dt);
    }
    if (dist < 30) {
      input.navTarget = null;
    } else if (Math.abs(diff) < 0.5) {
      input.thrust = true;
    }
  }

  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
    ship.fuelUsed += FUEL_BURN * dt;
    ship.thrusting = true;
    // Spawn exhaust particles at the tail.
    const tx = ship.x - Math.cos(ship.angle) * 20;
    const ty = ship.y - Math.sin(ship.angle) * 20;
    ship.exhaust.push({
      x: tx, y: ty,
      vx: -Math.cos(ship.angle) * 120 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(ship.angle) * 120 + (Math.random() - 0.5) * 40,
      life: 0.45, max: 0.45,
    });
  }

  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.4 * dt);
    ship.vy *= Math.max(0, 1 - 2.4 * dt);
  }

  // Drag and speed cap keep drift readable rather than endless.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // World edge: soft bounce so the pilot can never leave the Reach.
  const m = 60;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 5200 - m) { ship.x = 5200 - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 3600 - m) { ship.y = 3600 - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  for (const p of ship.exhaust) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  ship.exhaust = ship.exhaust.filter((p) => p.life > 0);
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
}

/** Draw the Kestrel: a swept survey hull with a glass canopy and lit engines. */
export function drawShip(ctx, ship, time) {
  // Exhaust glow.
  for (const p of ship.exhaust) {
    const a = p.life / p.max;
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = '#ffb454';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5 * a + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 42) * 5;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    grad.addColorStop(0, 'rgba(255,200,90,0.95)');
    grad.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: long survey nose, swept wings, twin tail fins.
  ctx.fillStyle = '#dfe9f2';
  ctx.strokeStyle = '#5a7488';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(6, -6);
  ctx.lineTo(-8, -14);
  ctx.lineTo(-16, -12);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-16, 0);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-16, 12);
  ctx.lineTo(-8, 14);
  ctx.lineTo(6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Survey stripe and canopy.
  ctx.fillStyle = '#ff8c2f';
  ctx.fillRect(-2, -5, 8, 10);
  const canopy = ctx.createLinearGradient(8, -4, 18, 4);
  canopy.addColorStop(0, '#bff1ff');
  canopy.addColorStop(1, '#2f8fc9');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(10, -3.4);
  ctx.lineTo(6, 0);
  ctx.lineTo(10, 3.4);
  ctx.closePath();
  ctx.fill();

  // Engine lights.
  ctx.fillStyle = ship.thrusting ? '#ffd479' : '#7fd4ef';
  ctx.beginPath();
  ctx.arc(-14, -8, 2.4, 0, Math.PI * 2);
  ctx.arc(-14, 8, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}
