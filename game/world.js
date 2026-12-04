// world.js — the Veyl Reach star map: seeded generation of the star,
// planets, station, asteroid belts, resource nodes and helium wisps.
// Everything here is deterministic: the same seed always builds the same map.

/** Small deterministic PRNG (mulberry32) so the map is identical every run. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;
export const WORLD_SEED = 20261204;

/** Worlds worth reaching: name, palette, resource, and a one-line survey note. */
export const PLANET_DEFS = [
  {
    id: 'cinderfall', name: 'Cinderfall', kind: 'lava world',
    x: 1500, y: 2650, radius: 92,
    base: '#8a2f16', dark: '#4a1408', light: '#ff9a3d', atmo: 'rgba(255,122,40,0.45)',
    resource: { name: 'Ember Ore', unit: 'ore', value: 12, total: 24 },
    note: 'Rivers of molten glass run between basalt ridges. The ore glows even in the dark.',
  },
  {
    id: 'tideglass', name: 'Tideglass', kind: 'ocean world',
    x: 3650, y: 850, radius: 112,
    base: '#14557e', dark: '#0a2c47', light: '#7fe3ff', atmo: 'rgba(90,200,255,0.5)',
    resource: { name: 'Aqua Crystals', unit: 'crystals', value: 16, total: 20 },
    note: 'One endless sea under a glassy sky. Crystal reefs ring the equator like a crown.',
  },
  {
    id: 'rustvale', name: 'Rustvale', kind: 'desert world',
    x: 4450, y: 2750, radius: 96,
    base: '#a35a24', dark: '#5e2f10', light: '#ffc27a', atmo: 'rgba(255,170,80,0.35)',
    resource: { name: 'Ferric Dust', unit: 'dust', value: 10, total: 18 },
    note: 'Dune seas of red iron dust. Old riverbeds suggest this world was once wet.',
  },
  {
    id: 'frostmere', name: 'Frostmere', kind: 'ice world',
    x: 700, y: 2150, radius: 86,
    base: '#7fa8c9', dark: '#33506e', light: '#eaf7ff', atmo: 'rgba(190,225,255,0.5)',
    resource: { name: 'Glacial Shards', unit: 'shards', value: 14, total: 16 },
    note: 'Frozen methane seas, cracked into blue plates. Something glints beneath the ice.',
  },
  {
    id: 'verdant', name: 'Verdant Hollow', kind: 'jungle world',
    x: 3350, y: 3050, radius: 102,
    base: '#2e7d46', dark: '#123f22', light: '#a5e88a', atmo: 'rgba(120,230,140,0.4)',
    resource: { name: 'Spore Pods', unit: 'pods', value: 15, total: 22 },
    note: 'A single forest covers the whole globe. Spore clouds drift for kilometres.',
  },
  {
    id: 'maws', name: 'The Hollow Maw', kind: 'anomaly',
    x: 4750, y: 1150, radius: 72,
    base: '#3a2a6e', dark: '#12081f', light: '#c9a7ff', atmo: 'rgba(180,130,255,0.55)',
    resource: { name: 'Void Data', unit: 'data', value: 20, total: 12 },
    note: 'Not a planet at all — a wound in space that hums. Its data is worth a fortune.',
  },
];

export const MISSION_CARGO_GOAL = 60;

/**
 * Build the whole map from the fixed seed. Returns the star, the home
 * station, the six planets (each with its hidden resource nodes), the
 * asteroid belts, drifting helium wisps, the nebula backdrop and stars.
 */
export function buildWorld() {
  const rand = mulberry32(WORLD_SEED);

  const star = { x: 2600, y: 1800, radius: 210, flareRadius: 430, name: 'Solmar' };
  const station = { x: 900, y: 900, radius: 54, name: 'Haven Ring', dockRadius: 240 };

  const planets = PLANET_DEFS.map((def) => {
    const nodes = [];
    const count = def.resource.total / 2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand() * 0.6;
      const d = def.radius + 70 + rand() * 130;
      nodes.push({
        x: def.x + Math.cos(a) * d,
        y: def.y + Math.sin(a) * d,
        amount: 2,
        resource: def.resource.name,
        value: def.resource.value,
        taken: false,
        bob: rand() * Math.PI * 2,
      });
    }
    return { ...def, charted: false, nodes, scanFlash: 0 };
  });

  // Three drifting asteroid belts, each a cluster of tumbling rocks.
  const belts = [
    { x: 2200, y: 620, spread: 420 },
    { x: 1250, y: 3250, spread: 380 },
    { x: 4200, y: 1850, spread: 340 },
  ];
  const asteroids = [];
  for (const belt of belts) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * belt.spread;
      const verts = [];
      const nv = 7 + Math.floor(rand() * 4);
      for (let v = 0; v < nv; v++) {
        const va = (v / nv) * Math.PI * 2;
        verts.push({ a: va, r: 0.7 + rand() * 0.6 });
      }
      asteroids.push({
        x: belt.x + Math.cos(a) * d,
        y: belt.y + Math.sin(a) * d,
        radius: 16 + rand() * 26,
        angle: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 0.5,
        vx: (rand() - 0.5) * 8,
        vy: (rand() - 0.5) * 8,
        verts,
        shade: 0.55 + rand() * 0.4,
      });
    }
  }

  // Helium wisps: drifting fuel pickups scattered across the Reach.
  const wisps = [];
  for (let i = 0; i < 16; i++) {
    wisps.push({
      x: 300 + rand() * (WORLD_WIDTH - 600),
      y: 300 + rand() * (WORLD_HEIGHT - 600),
      fuel: 12,
      taken: false,
      bob: rand() * Math.PI * 2,
      respawn: 0,
    });
  }

  // Nebula backdrop: soft coloured clouds, drawn far behind everything.
  const nebulae = [];
  const nebulaColors = ['rgba(64,40,140,', 'rgba(16,90,110,', 'rgba(150,60,30,', 'rgba(30,80,60,'];
  for (let i = 0; i < 14; i++) {
    nebulae.push({
      x: rand() * WORLD_WIDTH,
      y: rand() * WORLD_HEIGHT,
      radius: 320 + rand() * 420,
      color: nebulaColors[i % nebulaColors.length],
      alpha: 0.10 + rand() * 0.10,
    });
  }

  // Three parallax star layers for depth.
  const starLayers = [[], [], []];
  for (let layer = 0; layer < 3; layer++) {
    const n = 150 - layer * 35;
    for (let i = 0; i < n; i++) {
      starLayers[layer].push({
        x: rand() * WORLD_WIDTH,
        y: rand() * WORLD_HEIGHT,
        r: 0.6 + rand() * (1.6 - layer * 0.4),
        twinkle: rand() * Math.PI * 2,
        bright: 0.5 + rand() * 0.5,
      });
    }
  }

  return { star, station, planets, asteroids, wisps, nebulae, starLayers };
}

/** Distance from a point to the nearest charted-or-not planet, for scans. */
export function nearestPlanet(planets, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
