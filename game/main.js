// main.js — Starlight Cartographer: game loop, input, camera, scanning,
// harvesting, hazards and the survey mission itself.

import { buildWorld, nearestPlanet, MISSION_CARGO_GOAL, WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { createShip, updateShip, drawShip, SHIP_RADIUS } from './ship.js';
import { drawPlanet, drawNode, drawWisp, drawStar, drawStation, drawAsteroid } from './planets.js';
import { updateHud, addLog, clearLog, showToast, setScanning, showOverlay, hideOverlays, showResults, showWrecked } from './hud.js';
import { unlockAudio, setMuted, isMuted, playCollect, playDiscovery, playHit, playComplete, playScanTick } from './audio.js';
import { shotPreset, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const SCAN_RANGE = 340;        // max surface distance to start a scan
const SCAN_TIME = 2.5;         // seconds a scan takes
const DOCK_RADIUS = 240;
const FLARE_DRAIN = 4;         // hull per second inside the flare zone
const ASTEROID_HIT = 8;

let state = null;
let camera = { x: 0, y: 0, zoom: 1, targetZoom: 1 };
let keys = {};
let mouse = { x: 0, y: 0, worldX: 0, worldY: 0, hoverPlanet: null };
let lastTime = 0;
let flareWarnedAt = -99;
let fuelWarned = false;
let scanTickAt = 0;

/** Fresh game state: new world, ship at Haven Ring, empty manifest. */
function createState() {
  const world = buildWorld();
  const s = {
    world,
    ship: createShip(world.station.x + 170, world.station.y + 60),
    phase: 'title',           // title | playing | paused | complete | wrecked
    cargo: 0,
    credits: 0,
    elapsed: 0,
    discoveries: 0,
    scanning: null,           // { planet, progress, duration }
    navTarget: null,
    particles: [],            // collect sparkles
    docked: false,
    log(tag, html) { addLog(this, tag, html); },
  };
  s.ship.angle = -Math.PI / 2;
  return s;
}

function resetGame() {
  state = createState();
  clearLog();
  camera.zoom = 1;
  camera.targetZoom = 1;
  camera.x = state.ship.x - canvas.width / 2;
  camera.y = state.ship.y - canvas.height / 2;
  setScanning(false);
  hideOverlays();
  updateHud(state);
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

// ------------------------------------------------------------ input

window.addEventListener('resize', resizeCanvas);

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  unlockAudio();
  if (e.key.toLowerCase() === 'p' && (state.phase === 'playing' || state.phase === 'paused')) togglePause();
  if (e.key.toLowerCase() === 'r' && state.phase !== 'title') restartFromOverlay();
  if (e.key.toLowerCase() === 'm') {
    const muted = setMuted(!isMuted());
    showToast(muted ? 'Sound muted' : 'Sound on');
  }
  if (e.key.toLowerCase() === 'e' && state.phase === 'playing') tryScan();
});

window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

canvas.addEventListener('click', (e) => {
  unlockAudio();
  if (state.phase !== 'playing') return;
  const wx = camera.x + e.clientX / camera.zoom;
  const wy = camera.y + e.clientY / camera.zoom;
  // Clicked a planet? Scan it if close enough, else plot a course to it.
  for (const p of state.world.planets) {
    if (Math.hypot(p.x - wx, p.y - wy) < p.radius + 50) {
      const surf = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.radius;
      if (surf <= SCAN_RANGE) { tryScan(p); return; }
      state.navTarget = { x: p.x, y: p.y, label: p.name };
      state.log('mission', `<b>Nav plotted:</b> course set for ${p.name}.`);
      return;
    }
  }
  // Clicked the station? Plot a course home.
  const st = state.world.station;
  if (Math.hypot(st.x - wx, st.y - wy) < st.radius + 60) {
    state.navTarget = { x: st.x, y: st.y, label: 'Haven Ring' };
    state.log('mission', '<b>Nav plotted:</b> returning to Haven Ring.');
    return;
  }
  // Otherwise: a plain nav target in open space.
  state.navTarget = { x: wx, y: wy, label: 'waypoint' };
});

document.getElementById('start-btn').addEventListener('click', () => {
  unlockAudio();
  startPlaying();
});
document.getElementById('resume-btn').addEventListener('click', () => togglePause());
document.getElementById('again-btn').addEventListener('click', () => restartFromOverlay());
document.getElementById('retry-btn').addEventListener('click', () => restartFromOverlay());

function startPlaying() {
  state.phase = 'playing';
  hideOverlays();
  state.log('mission', '<b>Survey begun.</b> Kestrel departed Haven Ring for the Veyl Reach.');
  state.log('mission', 'Chart all 6 worlds and gather 60 cargo to complete the survey.');
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    showOverlay('pause-overlay');
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    hideOverlays();
  }
}

function restartFromOverlay() {
  resetGame();
  startPlaying();
}

// ------------------------------------------------------------ scanning & harvest

function tryScan(planet) {
  if (state.scanning) return;
  const target = planet || nearestPlanet(state.world.planets, state.ship.x, state.ship.y, SCAN_RANGE);
  if (!target) {
    showToast('No world in scan range', 'Fly closer to a planet, then press E.');
    return;
  }
  if (target.charted) {
    showToast(`${target.name} already charted`, `${target.resource.name} nodes are marked on your map.`);
    return;
  }
  state.scanning = { planet: target, progress: 0, duration: SCAN_TIME };
  setScanning(true, `Scanning ${target.name}…`);
  state.log('scan', `<b>Scanning ${target.name}…</b> spectrograph resolving. Hold position.`);
}

function finishScan() {
  const { planet } = state.scanning;
  state.scanning = null;
  setScanning(false);
  planet.charted = true;
  planet.scanFlash = 1;
  state.discoveries += 1;
  playDiscovery();
  showToast(`DISCOVERED: ${planet.name}`, `${planet.resource.name} — ${planet.resource.total} units · ${planet.note}`);
  state.log('scan', `<b>Charted ${planet.name}.</b> ${planet.resource.name} detected — ${planet.resource.total} units. ${planet.note}`);
  checkMissionComplete();
}

function checkMissionComplete() {
  const charted = state.world.planets.filter((p) => p.charted).length;
  if (charted === 6 && state.cargo >= MISSION_CARGO_GOAL && state.phase === 'playing') {
    state.phase = 'complete';
    playComplete();
    state.log('mission', '<b>SURVEY COMPLETE.</b> All 6 worlds charted, cargo hold full. The Veyl Reach is mapped.');
    showResults(state);
  }
}

function collectNode(node) {
  node.taken = true;
  state.cargo += node.amount;
  state.credits += node.amount * node.value;
  playCollect();
  burst(node.x, node.y, '#ffd479');
  state.log('cargo', `<b>Harvested ${node.amount} ${node.resource}.</b> +${node.amount * node.value} cr. Cargo ${state.cargo} / 60.`);
  checkMissionComplete();
}

function collectWisp(wisp) {
  wisp.taken = true;
  wisp.respawn = 45;
  state.ship.fuel = Math.min(100, state.ship.fuel + wisp.fuel);
  fuelWarned = false;
  playCollect();
  burst(wisp.x, wisp.y, '#7fe3a0');
  state.log('fuel', `<b>Helium wisp gathered.</b> +${wisp.fuel} fuel. Tanks at ${Math.round(state.ship.fuel)}%.`);
}

function burst(x, y, color) {
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, max: 0.6, color });
  }
}

// ------------------------------------------------------------ update

function update(dt) {
  if (state.phase !== 'playing') return;
  state.elapsed += dt;
  const ship = state.ship;
  const world = state.world;

  const input = {
    thrust: keys['w'] || keys['arrowup'] || !!state.demoThrust,
    left: keys['a'] || keys['arrowleft'],
    right: keys['d'] || keys['arrowright'],
    brake: keys[' '] || keys['s'] || keys['arrowdown'],
    navTarget: state.navTarget,
  };
  updateShip(ship, input, dt);
  if (input.navTarget === null) state.navTarget = null;

  // Docking at Haven Ring refuels and repairs.
  const dockD = Math.hypot(ship.x - world.station.x, ship.y - world.station.y);
  const docked = dockD < DOCK_RADIUS;
  if (docked) {
    const before = ship.fuel;
    ship.fuel = Math.min(100, ship.fuel + 14 * dt);
    ship.hull = Math.min(100, ship.hull + 8 * dt);
    if (!state.docked && before < 99) {
      state.log('fuel', '<b>Docked at Haven Ring.</b> Refuelling and repairing…');
    }
    if (ship.fuel >= 100) fuelWarned = false;
  }
  state.docked = docked;

  // Empty tank: the pilot must drift to fuel.
  if (ship.fuel <= 0 && !fuelWarned) {
    fuelWarned = true;
    showToast('FUEL EMPTY', 'Drift to Haven Ring or a helium wisp — no thrust until then.');
    state.log('fuel', '<b>Fuel empty.</b> Thrust offline. Drift to Haven Ring or a helium wisp.');
  }

  // Solar flare zone burns the hull.
  const flareD = Math.hypot(ship.x - world.star.x, ship.y - world.star.y);
  if (flareD < world.star.flareRadius && ship.invulnerable <= 0) {
    ship.hull -= FLARE_DRAIN * dt;
    if (state.elapsed - flareWarnedAt > 8) {
      flareWarnedAt = state.elapsed;
      state.log('hazard', '<b>Solar flare zone!</b> Hull burning — pull away from Solmar.');
      showToast('WARNING — solar flare zone', 'Hull integrity falling. Pull away from Solmar.');
    }
  }

  // Asteroid impacts.
  for (const rock of world.asteroids) {
    rock.angle += rock.spin * dt;
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    if (d < rock.radius + SHIP_RADIUS && ship.invulnerable <= 0) {
      ship.hull -= ASTEROID_HIT;
      ship.invulnerable = 1;
      ship.vx = (ship.x - rock.x) / d * 160;
      ship.vy = (ship.y - rock.y) / d * 160;
      playHit();
      state.log('hazard', `<b>Asteroid impact!</b> Hull −${ASTEROID_HIT}. Integrity ${Math.max(0, Math.round(ship.hull))}%.`);
      if (ship.hull <= 0) return wreckShip();
    }
  }
  if (ship.hull <= 0) return wreckShip();

  // Scanning resolves over time; drifting too far away cancels it.
  if (state.scanning) {
    const sc = state.scanning;
    sc.progress += dt / sc.duration;
    if (state.elapsed - scanTickAt > 0.5) { scanTickAt = state.elapsed; playScanTick(); }
    const d = Math.hypot(ship.x - sc.planet.x, ship.y - sc.planet.y) - sc.planet.radius;
    if (d > SCAN_RANGE + 200) {
      state.scanning = null;
      setScanning(false);
      state.log('scan', `<b>Scan of ${sc.planet.name} lost.</b> Drifted out of range — fly back and try again.`);
    } else if (sc.progress >= 1) {
      finishScan();
    }
  }

  // Harvest nodes around charted worlds.
  for (const p of world.planets) {
    if (!p.charted) continue;
    if (p.scanFlash > 0) p.scanFlash = Math.max(0, p.scanFlash - dt * 0.8);
    for (const node of p.nodes) {
      if (node.taken) continue;
      if (Math.hypot(ship.x - node.x, ship.y - node.y) < 46) collectNode(node);
    }
  }

  // Helium wisps: fuel pickups, respawning over time.
  for (const wisp of world.wisps) {
    if (wisp.taken) {
      wisp.respawn -= dt;
      if (wisp.respawn <= 0) wisp.taken = false;
      continue;
    }
    if (Math.hypot(ship.x - wisp.x, ship.y - wisp.y) < 40) collectWisp(wisp);
  }

  // Particles and hover target.
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  const wx = camera.x + mouse.x / camera.zoom;
  const wy = camera.y + mouse.y / camera.zoom;
  mouse.hoverPlanet = null;
  for (const p of world.planets) {
    if (Math.hypot(p.x - wx, p.y - wy) < p.radius + 30) { mouse.hoverPlanet = p; break; }
  }

  updateHud(state);
}

function wreckShip() {
  state.phase = 'wrecked';
  state.scanning = null;
  setScanning(false);
  showWrecked(state);
}

// ------------------------------------------------------------ render

function render(time) {
  const world = state.world;
  const ship = state.ship;
  const vw = canvas.width;
  const vh = canvas.height;

  // Camera follows the ship; zoom eases toward its target.
  camera.zoom += (camera.targetZoom - camera.zoom) * 0.08;
  const tx = ship.x - vw / 2 / camera.zoom;
  const ty = ship.y - vh / 2 / camera.zoom;
  camera.x += (tx - camera.x) * 0.12;
  camera.y += (ty - camera.y) * 0.12;

  // Space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, vh);
  bg.addColorStop(0, '#070b1d');
  bg.addColorStop(0.6, '#050816');
  bg.addColorStop(1, '#03040c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, vw, vh);

  ctx.save();
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Nebulae (world-locked, drawn first).
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius);
    g.addColorStop(0, `${n.color}${n.alpha})`);
    g.addColorStop(1, `${n.color}0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax starfield.
  for (let layer = 0; layer < 3; layer++) {
    const par = 0.35 + layer * 0.3;
    for (const s of world.starLayers[layer]) {
      const sx = camera.x * (1 - par) + s.x * par;
      const sy = camera.y * (1 - par) + s.y * par;
      const tw = 0.6 + 0.4 * Math.sin(time * 1.5 + s.twinkle);
      ctx.globalAlpha = s.bright * tw;
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  drawStar(ctx, world.star, time);
  drawStation(ctx, world.station, time);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  for (const p of world.planets) drawPlanet(ctx, p, time, mouse.hoverPlanet === p);
  for (const p of world.planets) {
    if (!p.charted) continue;
    for (const node of p.nodes) drawNode(ctx, node, time);
  }
  for (const wisp of world.wisps) drawWisp(ctx, wisp, time);

  // Nav route: dotted line from the ship to its target.
  if (state.navTarget) {
    const nt = state.navTarget;
    ctx.strokeStyle = 'rgba(94,230,255,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(nt.x, nt.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(94,230,255,0.9)';
    ctx.beginPath();
    ctx.arc(nt.x, nt.y, 12 + Math.sin(time * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#bff1ff';
    ctx.fillText(`▸ ${nt.label}`, nt.x, nt.y - 20);
  }

  // Scan progress ring around the ship.
  if (state.scanning) {
    const sc = state.scanning;
    ctx.strokeStyle = 'rgba(94,230,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 34, -Math.PI / 2, -Math.PI / 2 + sc.progress * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(94,230,255,0.25)';
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#bff1ff';
    ctx.fillText(`SCANNING ${Math.round(sc.progress * 100)}%`, ship.x, ship.y - 46);
  }

  // Collect sparkles.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, ship, time);
  ctx.restore();

  drawMinimap(vw, vh);
  drawWorldEdgeWarning(vw, vh);
}

/** Star-map minimap, bottom-right: the whole Reach at a glance. */
function drawMinimap(vw, vh) {
  const mw = 230;
  const mh = 158;
  const mx = vw - mw - 14;
  const my = vh - mh - 14;
  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;

  ctx.fillStyle = 'rgba(7,13,28,0.78)';
  ctx.strokeStyle = 'rgba(94,200,235,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7fd4ef';
  ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP — VEYL REACH', mx + 8, my + 14);

  const ox = mx;
  const oy = my + 18;
  const drawAt = (x, y) => [ox + x * sx, oy + y * sy];

  // Star.
  const [stx, sty] = drawAt(state.world.star.x, state.world.star.y);
  ctx.fillStyle = '#ffb03d';
  ctx.beginPath();
  ctx.arc(stx, sty, 5, 0, Math.PI * 2);
  ctx.fill();

  // Planets: filled when charted, hollow when not.
  for (const p of state.world.planets) {
    const [px, py] = drawAt(p.x, p.y);
    ctx.fillStyle = p.charted ? p.light : '#0a1424';
    ctx.strokeStyle = p.light;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, p.charted ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Station.
  const [hx, hy] = drawAt(state.world.station.x, state.world.station.y);
  ctx.fillStyle = '#7fe3a0';
  ctx.fillRect(hx - 3, hy - 3, 6, 6);

  // Nav target.
  if (state.navTarget) {
    const [nx, ny] = drawAt(state.navTarget.x, state.navTarget.y);
    ctx.strokeStyle = '#5ee6ff';
    ctx.beginPath();
    ctx.arc(nx, ny, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ship.
  const [shx, shy] = drawAt(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(shx, shy);
  ctx.rotate(state.ship.angle);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4.5);
  ctx.lineTo(-5, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Viewport rectangle, clipped to the minimap panel.
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, mw, mh - 18);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(
    ox + camera.x * sx,
    oy + camera.y * sy,
    (vw / camera.zoom) * sx,
    (vh / camera.zoom) * sy,
  );
  ctx.restore();
}

/** Edge-of-map warning when the ship nears the Reach boundary. */
function drawWorldEdgeWarning(vw, vh) {
  const ship = state.ship;
  const near = ship.x < 260 || ship.x > WORLD_WIDTH - 260 || ship.y < 260 || ship.y > WORLD_HEIGHT - 260;
  if (!near || state.phase !== 'playing') return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,180,84,0.9)';
  ctx.fillText('— EDGE OF THE CHARTED REACH — turn back —', vw / 2, vh - 170);
}

// ------------------------------------------------------------ loop & boot

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}

resizeCanvas();
resetGame();

const preset = shotPreset();
if (preset) {
  const { zoom, showResults: showRes } = applyShot(state, preset);
  camera.targetZoom = zoom;
  camera.zoom = zoom;
  state.phase = 'playing';
  hideOverlays();
  camera.x = state.ship.x - canvas.width / 2 / zoom;
  camera.y = state.ship.y - canvas.height / 2 / zoom;
  updateHud(state);
  if (showRes) {
    state.phase = 'complete';
    showResults(state);
  }
  if (preset === 'scan' && state.scanning) {
    setScanning(true, `Scanning ${state.scanning.planet.name}…`);
  }
} else {
  showOverlay('title-overlay');
}

// Draw the first frame immediately so a screenshot never catches a blank canvas.
render(0);
requestAnimationFrame(frame);
