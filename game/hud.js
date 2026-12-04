// hud.js — the survey instruments: resource bars, mission tracker,
// discovery log, toasts and the pause / results / wrecked overlays.

const $ = (id) => document.getElementById(id);

let toastTimer = 0;

/** Refresh every resource figure from the live game state. */
export function updateHud(state) {
  const ship = state.ship;
  $('fuel-value').textContent = Math.round(ship.fuel);
  $('fuel-fill').style.width = `${Math.max(0, ship.fuel)}%`;
  $('hull-value').textContent = Math.round(ship.hull);
  $('hull-fill').style.width = `${Math.max(0, ship.hull)}%`;
  $('hull-fill').classList.toggle('low', ship.hull < 30);
  $('cargo-value').textContent = state.cargo;
  $('credits-value').textContent = `${state.credits} cr`;
  $('time-value').textContent = formatTime(state.elapsed);

  const charted = state.world.planets.filter((p) => p.charted).length;
  const goalChart = $('goal-chart').querySelector('span');
  goalChart.textContent = `${charted} / 6`;
  goalChart.className = charted === 6 ? 'done' : 'todo';
  const goalCargo = $('goal-cargo').querySelector('span');
  goalCargo.textContent = `${state.cargo} / 60`;
  goalCargo.className = state.cargo >= 60 ? 'done' : 'todo';

  $('world-list').innerHTML = state.world.planets.map((p) => {
    const mark = p.charted ? '✓' : '○';
    const cls = p.charted ? 'charted' : 'pending';
    const extra = p.charted ? ` — ${p.resource.name}` : ' — unscanned';
    return `<div class="${cls}">${mark} ${p.name}${extra}</div>`;
  }).join('');
}

/** Append one entry to the discovery log (newest on top, 9 kept). */
export function addLog(state, tag, html) {
  const list = $('log-list');
  const li = document.createElement('li');
  li.className = `tag-${tag}`;
  li.innerHTML = `<span class="time mono">${formatTime(state.elapsed)}</span>${html}`;
  list.prepend(li);
  while (list.children.length > 9) list.removeChild(list.lastChild);
}

export function clearLog() {
  $('log-list').innerHTML = '';
}

/** Big centre toast, e.g. a discovery landing. */
export function showToast(title, sub) {
  const el = $('toast');
  el.innerHTML = sub ? `${title}<span class="sub">${sub}</span>` : title;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}

export function setScanning(active, label) {
  const el = $('scan-banner');
  el.classList.toggle('show', active);
  if (label) el.textContent = label;
}

export function showOverlay(id) {
  for (const name of ['title-overlay', 'pause-overlay', 'results-overlay', 'wrecked-overlay']) {
    $(name).classList.toggle('hidden', name !== id);
  }
}

export function hideOverlays() {
  showOverlay(null);
}

/** Fill and show the mission-complete results card. */
export function showResults(state) {
  $('results-list').innerHTML = `
    <div class="row"><span>Worlds charted</span><span>6 / 6</span></div>
    <div class="row"><span>Cargo gathered</span><span>${state.cargo} units</span></div>
    <div class="row"><span>Credits earned</span><span>${state.credits} cr</span></div>
    <div class="row"><span>Survey time</span><span>${formatTime(state.elapsed)}</span></div>
    <div class="row"><span>Fuel burned</span><span>${Math.round(state.ship.fuelUsed)} units</span></div>
    <div class="row"><span>Hull remaining</span><span>${Math.round(state.ship.hull)}%</span></div>
    <div class="row"><span>Discoveries logged</span><span>${state.discoveries}</span></div>`;
  showOverlay('results-overlay');
}

/** Fill and show the wrecked-ship card. */
export function showWrecked(state) {
  const charted = state.world.planets.filter((p) => p.charted).length;
  $('wrecked-list').innerHTML = `
    <div class="row"><span>Worlds charted</span><span>${charted} / 6</span></div>
    <div class="row"><span>Cargo gathered</span><span>${state.cargo} units</span></div>
    <div class="row"><span>Credits earned</span><span>${state.credits} cr</span></div>
    <div class="row"><span>Survey time</span><span>${formatTime(state.elapsed)}</span></div>`;
  showOverlay('wrecked-overlay');
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
