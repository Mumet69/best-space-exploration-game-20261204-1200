// shots.js — screenshot presets: URL parameters that pre-seed a lively
// mid-game state so a screenshot shows the game at its best.
//   ?shot=orbit    ship mid-flight near Tideglass, cargo aboard, log full
//   ?shot=scan     a scan resolving on Cinderfall
//   ?shot=map      zoomed-out star map with a nav route plotted
//   ?shot=complete the mission-complete results screen
// These are part of the game itself: the same states a player can reach.

import { nearestPlanet } from './world.js';

/** Read the requested preset name from the URL, or null for normal play. */
export function shotPreset() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  return ['orbit', 'scan', 'map', 'complete'].includes(shot) ? shot : null;
}

function seedLog(state, entries) {
  // entries: [tag, html] pairs, oldest first; addLog prepends, so reverse.
  for (const [tag, html] of [...entries].reverse()) {
    state.log(tag, html);
  }
}

/**
 * Apply a preset to a freshly built state. Returns the camera zoom to use
 * (null keeps the normal zoom) and whether the results overlay should show.
 */
export function applyShot(state, preset) {
  const world = state.world;
  const tideglass = world.planets.find((p) => p.id === 'tideglass');
  const cinderfall = world.planets.find((p) => p.id === 'cinderfall');
  const rustvale = world.planets.find((p) => p.id === 'rustvale');
  const frostmere = world.planets.find((p) => p.id === 'frostmere');
  const verdant = world.planets.find((p) => p.id === 'verdant');
  const maws = world.planets.find((p) => p.id === 'maws');

  if (preset === 'orbit') {
    tideglass.charted = true;
    cinderfall.charted = true;
    state.ship.x = tideglass.x - 260;
    state.ship.y = tideglass.y + 150;
    state.ship.vx = 120;
    state.ship.vy = -40;
    state.ship.angle = -0.4;
    state.ship.fuel = 64;
    state.demoThrust = true;
    state.cargo = 18;
    state.credits = 236;
    state.elapsed = 284;
    state.discoveries = 2;
    seedLog(state, [
      ['mission', '<b>Survey begun.</b> Kestrel departed Haven Ring for the Veyl Reach.'],
      ['scan', `<b>Charted Cinderfall.</b> ${cinderfall.resource.name} detected — ${cinderfall.resource.total} units. ${cinderfall.note}`],
      ['cargo', `<b>Harvested 8 Ember Ore</b> from Cinderfall orbit. Cargo hold filling up.`],
      ['scan', `<b>Charted Tideglass.</b> ${tideglass.resource.name} detected — ${tideglass.resource.total} units. ${tideglass.note}`],
      ['cargo', `<b>Harvested 10 Aqua Crystals.</b> The reefs glitter even from orbit.`],
      ['fuel', `<b>Helium wisp gathered.</b> +12 fuel. Tanks holding at 64%.`],
    ]);
    return { zoom: 1, showResults: false };
  }

  if (preset === 'scan') {
    cinderfall.charted = false;
    frostmere.charted = true;
    state.ship.x = cinderfall.x - 190;
    state.ship.y = cinderfall.y + 60;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -0.3;
    state.ship.fuel = 71;
    state.cargo = 12;
    state.credits = 148;
    state.elapsed = 173;
    state.discoveries = 1;
    state.scanning = { planet: cinderfall, progress: 0.62, duration: 2.5 };
    cinderfall.scanFlash = 0.6;
    seedLog(state, [
      ['mission', '<b>Survey begun.</b> Kestrel departed Haven Ring for the Veyl Reach.'],
      ['scan', `<b>Charted Frostmere.</b> ${frostmere.resource.name} detected — ${frostmere.resource.total} units.`],
      ['cargo', `<b>Harvested 12 Glacial Shards.</b> Cold cargo, warm credits.`],
      ['fuel', `<b>Helium wisp gathered.</b> +12 fuel.`],
      ['scan', '<b>Scanning Cinderfall…</b> spectrograph resolving. Hold position.'],
    ]);
    return { zoom: 1, showResults: false };
  }

  if (preset === 'map') {
    for (const p of [tideglass, cinderfall, rustvale, frostmere]) p.charted = true;
    state.ship.x = 2400;
    state.ship.y = 2600;
    state.ship.vx = 90;
    state.ship.vy = 40;
    state.ship.angle = 0.44;
    state.ship.fuel = 52;
    state.demoThrust = true;
    state.cargo = 34;
    state.credits = 486;
    state.elapsed = 512;
    state.discoveries = 4;
    state.navTarget = { x: verdant.x, y: verdant.y, label: verdant.name };
    seedLog(state, [
      ['scan', `<b>Charted Tideglass.</b> ${tideglass.resource.name} detected.`],
      ['scan', `<b>Charted Cinderfall.</b> ${cinderfall.resource.name} detected.`],
      ['scan', `<b>Charted Rustvale.</b> ${rustvale.resource.name} detected.`],
      ['scan', `<b>Charted Frostmere.</b> ${frostmere.resource.name} detected.`],
      ['cargo', '<b>Harvested 34 units</b> across four worlds. Hold at 34 / 60.'],
      ['mission', '<b>Nav plotted:</b> Verdant Hollow next — two worlds remain uncharted.'],
    ]);
    return { zoom: 0.34, showResults: false };
  }

  if (preset === 'complete') {
    for (const p of world.planets) p.charted = true;
    state.ship.x = world.station.x + 160;
    state.ship.y = world.station.y + 90;
    state.ship.fuel = 88;
    state.ship.hull = 92;
    state.ship.fuelUsed = 312;
    state.cargo = 64;
    state.credits = 1042;
    state.elapsed = 896;
    state.discoveries = 6;
    state.phase = 'complete';
    seedLog(state, [
      ['scan', `<b>Charted ${maws.name}.</b> ${maws.resource.name} secured — the anomaly hums its approval.`],
      ['cargo', '<b>Harvested 12 Void Data.</b> The Guild will pay handsomely for this.'],
      ['mission', '<b>SURVEY COMPLETE.</b> All 6 worlds charted, 64 cargo aboard. The Veyl Reach is mapped.'],
    ]);
    return { zoom: 1, showResults: true };
  }

  return { zoom: 1, showResults: false };
}

export { nearestPlanet };
