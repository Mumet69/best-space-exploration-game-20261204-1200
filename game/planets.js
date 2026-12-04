// planets.js — drawing the Reach: the star, the home station, each planet
// with its own surface character, and the harvestable nodes around them.

/** Draw one planet: atmosphere glow, shaded globe, surface features, label. */
export function drawPlanet(ctx, planet, time, hovered) {
  const { x, y, radius: r } = planet;

  // Atmosphere halo.
  const halo = ctx.createRadialGradient(x, y, r * 0.85, x, y, r * 1.45);
  halo.addColorStop(0, planet.atmo);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Globe shading: light from the star (top-left of the map).
  const globe = ctx.createRadialGradient(x - r * 0.45, y - r * 0.5, r * 0.1, x, y, r);
  globe.addColorStop(0, planet.light);
  globe.addColorStop(0.45, planet.base);
  globe.addColorStop(1, planet.dark);
  ctx.fillStyle = globe;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface character per world kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.id === 'cinderfall') drawLavaVeins(ctx, planet);
  if (planet.id === 'tideglass') drawOceanReefs(ctx, planet);
  if (planet.id === 'rustvale') drawDuneBands(ctx, planet);
  if (planet.id === 'frostmere') drawIceCracks(ctx, planet);
  if (planet.id === 'verdant') drawForestBlotches(ctx, planet, time);
  if (planet.id === 'maws') drawVoidSwirl(ctx, planet, time);
  drawCraters(ctx, planet);
  // Night side.
  const night = ctx.createRadialGradient(x + r * 0.55, y + r * 0.6, r * 0.2, x, y, r * 1.15);
  night.addColorStop(0, 'rgba(0,0,10,0.5)');
  night.addColorStop(0.6, 'rgba(0,0,10,0)');
  ctx.fillStyle = night;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();

  // Scan ring while a scan is resolving on this world.
  if (planet.scanFlash > 0) {
    ctx.strokeStyle = `rgba(127,227,160,${Math.min(1, planet.scanFlash)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 14 + (1 - planet.scanFlash) * 30, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hover / scan-range highlight.
  if (hovered) {
    ctx.strokeStyle = 'rgba(94,230,255,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(x, y, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Name plate.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(4,8,16,0.75)';
  const label = planet.charted
    ? `${planet.name} — ${planet.resource.name}`
    : `${planet.name} — UNSCANNED`;
  const w = ctx.measureText(label).width;
  ctx.fillRect(x - w / 2 - 7, y + r + 8, w + 14, 22);
  ctx.fillStyle = planet.charted ? '#eaf4fb' : '#ffd479';
  ctx.fillText(label, x, y + r + 24);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8fb6c9';
  ctx.fillText(planet.charted ? `${planet.kind} · charted` : `${planet.kind} · fly close & press E`, x, y + r + 40);
}

function drawCraters(ctx, planet) {
  const seed = planet.x * 7 + planet.y * 13;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 9; i++) {
    const a = ((seed + i * 97) % 360) * Math.PI / 180;
    const d = ((seed + i * 53) % 70) / 100 * planet.radius * 0.8;
    const cr = 3 + ((seed + i * 31) % 9);
    ctx.beginPath();
    ctx.arc(planet.x + Math.cos(a) * d, planet.y + Math.sin(a) * d, cr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLavaVeins(ctx, p) {
  ctx.strokeStyle = 'rgba(255,154,61,0.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const y0 = p.y - p.radius + i * p.radius * 0.45;
    ctx.moveTo(p.x - p.radius * 0.8, y0);
    ctx.bezierCurveTo(p.x - p.radius * 0.3, y0 + 14, p.x + p.radius * 0.2, y0 - 12, p.x + p.radius * 0.85, y0 + 6);
    ctx.stroke();
  }
}

function drawOceanReefs(ctx, p) {
  ctx.strokeStyle = 'rgba(127,227,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - p.radius * 0.5 + i * p.radius * 0.35, p.radius * 0.85, p.radius * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDuneBands(ctx, p) {
  ctx.strokeStyle = 'rgba(255,194,122,0.5)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x - p.radius, p.y - p.radius * 0.6 + i * p.radius * 0.3);
    ctx.quadraticCurveTo(p.x, p.y - p.radius * 0.6 + i * p.radius * 0.3 + 18, p.x + p.radius, p.y - p.radius * 0.6 + i * p.radius * 0.3);
    ctx.stroke();
  }
}

function drawIceCracks(ctx, p) {
  ctx.strokeStyle = 'rgba(234,247,255,0.8)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * p.radius * 0.9, p.y + Math.sin(a) * p.radius * 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(234,247,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - p.radius * 0.85, p.radius * 0.55, p.radius * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawForestBlotches(ctx, p, time) {
  ctx.fillStyle = 'rgba(165,232,138,0.35)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.4;
    const d = p.radius * 0.45;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 8 + (i % 3) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting spore clouds.
  ctx.fillStyle = `rgba(220,255,200,${0.25 + Math.sin(time * 0.8) * 0.08})`;
  ctx.beginPath();
  ctx.arc(p.x + Math.sin(time * 0.3) * 20, p.y - p.radius * 0.3, p.radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawVoidSwirl(ctx, p, time) {
  ctx.strokeStyle = 'rgba(201,167,255,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a0 = time * 0.6 + i * 2.1;
    ctx.beginPath();
    for (let t = 0; t <= Math.PI * 1.6; t += 0.25) {
      const rr = p.radius * (0.9 - t * 0.22);
      const px = p.x + Math.cos(a0 + t) * rr;
      const py = p.y + Math.sin(a0 + t) * rr;
      if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#05010d';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw a resource node: a glowing crystal that bobs above its world. */
export function drawNode(ctx, node, time) {
  if (node.taken) return;
  const bob = Math.sin(time * 2 + node.bob) * 5;
  const y = node.y + bob;
  const pulse = 0.7 + Math.sin(time * 3 + node.bob) * 0.3;
  ctx.save();
  ctx.translate(node.x, y);
  ctx.rotate(Math.PI / 4);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  glow.addColorStop(0, `rgba(255,212,121,${0.55 * pulse})`);
  glow.addColorStop(1, 'rgba(255,212,121,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd479';
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,212,121,0.9)';
  ctx.fillText(`+${node.amount} ${node.resource}`, node.x, y + 24);
}

/** Draw a helium wisp: fuel pickup drifting in open space. */
export function drawWisp(ctx, wisp, time) {
  if (wisp.taken) return;
  const bob = Math.sin(time * 1.6 + wisp.bob) * 6;
  const y = wisp.y + bob;
  const pulse = 0.6 + Math.sin(time * 2.4 + wisp.bob) * 0.4;
  const glow = ctx.createRadialGradient(wisp.x, y, 2, wisp.x, y, 24);
  glow.addColorStop(0, `rgba(127,227,160,${0.6 * pulse})`);
  glow.addColorStop(1, 'rgba(127,227,160,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(wisp.x, y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fe3a0';
  ctx.beginPath();
  ctx.arc(wisp.x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eafff1';
  ctx.beginPath();
  ctx.arc(wisp.x - 2, y - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(127,227,160,0.9)';
  ctx.fillText(`+${wisp.fuel} FUEL`, wisp.x, y + 22);
}

/** Draw the star Solmar: blazing core, corona, and the dangerous flare zone. */
export function drawStar(ctx, star, time) {
  const { x, y } = star;
  // Flare-zone warning ring.
  ctx.strokeStyle = 'rgba(255,90,40,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(x, y, star.flareRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,122,92,0.85)';
  ctx.fillText('SOLAR FLARE ZONE', x, y - star.flareRadius - 10);

  const flick = 1 + Math.sin(time * 2.2) * 0.05;
  const corona = ctx.createRadialGradient(x, y, star.radius * 0.5, x, y, star.radius * 2.2);
  corona.addColorStop(0, 'rgba(255,190,80,0.55)');
  corona.addColorStop(0.5, 'rgba(255,120,40,0.18)');
  corona.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(x, y, star.radius * 2.2 * flick, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, star.radius);
  core.addColorStop(0, '#fff6c9');
  core.addColorStop(0.55, '#ffb03d');
  core.addColorStop(1, '#e85d1f');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, star.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('SOLMAR', x, y + star.radius + 24);
}

/** Draw Haven Ring, the home station that refuels and repairs. */
export function drawStation(ctx, station, time) {
  const { x, y, radius: r } = station;
  const dock = ctx.createRadialGradient(x, y, r * 0.4, x, y, station.dockRadius);
  dock.addColorStop(0, 'rgba(127,227,160,0.10)');
  dock.addColorStop(1, 'rgba(127,227,160,0)');
  ctx.fillStyle = dock;
  ctx.beginPath();
  ctx.arc(x, y, station.dockRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#9fb8c9';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#33465a';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-time * 0.15);
  ctx.fillStyle = '#dfe9f2';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f8fc9';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#eafff1';
  ctx.fillText('HAVEN RING — home station', x, y + r + 22);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#7fe3a0';
  ctx.fillText('dock here to refuel + repair', x, y + r + 38);
}

/** Draw one tumbling asteroid. */
export function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = `rgb(${Math.floor(120 * rock.shade)},${Math.floor(110 * rock.shade)},${Math.floor(105 * rock.shade)})`;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  rock.verts.forEach((v, i) => {
    const px = Math.cos(v.a) * v.r * rock.radius;
    const py = Math.sin(v.a) * v.r * rock.radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
