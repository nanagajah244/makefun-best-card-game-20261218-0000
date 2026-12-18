// EMBERFALL DUELS — entry point. Wires the duel state, renderer, input and
// synth audio into a requestAnimationFrame loop on a 1280x720 canvas that
// scales to fit the window. Screenshot states (?shot=cover|title|win|loss)
// render one deterministic preset duel, frozen mid-animation.
import { newDuel, startDuel, playCard, endPlayerTurn, applyShotState, gradeFor } from './duel-state.js';
import { drawDuel, drawTitle, drawEndScreen, handCardRect, laneRect, END_TURN_RECT, START_RECT, AGAIN_RECT } from './render-table.js';
import { attachInput, pointInRect } from './input.js';
import { updateEffects } from './effects.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

const state = newDuel(seed);
if (shot) {
  applyShotState(state, shot);
} else {
  state.phase = 'title';
}

function beginDuel() {
  ensureAudio();
  startDuel(state);
  sfx.draw();
}

function tryPlaySelected(lane) {
  if (state.phase !== 'duel' || state.selected < 0) return;
  const card = state.player.hand[state.selected];
  if (!card) return;
  if (card.cost > state.player.energy) {
    state.message = `Not enough lanterns: ${card.name} costs ${card.cost}, you have ${state.player.energy}.`;
    sfx.denied();
    return;
  }
  if (state.player.lanes[lane]) {
    state.message = `Lane ${lane + 1} is occupied — pick an empty lane.`;
    sfx.denied();
    return;
  }
  playCard(state, 'player', state.selected, lane);
  state.selected = -1;
  if (state.phase === 'duel') {
    state.message = state.player.energy > 0
      ? 'Played! Chain another card, or end your turn.'
      : 'Out of lanterns — end your turn (Space).';
  }
}

function selectCard(index) {
  if (state.phase !== 'duel') return;
  const card = state.player.hand[index];
  if (!card) return;
  ensureAudio();
  state.selected = state.selected === index ? -1 : index;
  if (state.selected >= 0) {
    sfx.select();
    state.message = card.cost > state.player.energy
      ? `${card.name} costs ${card.cost} lanterns — you have ${state.player.energy}.`
      : `${card.name} (${card.value}) selected — click a glowing lane (Q/W/E).`;
  }
}

function onClick(x, y) {
  ensureAudio();
  if (state.phase === 'title') {
    if (pointInRect(x, y, START_RECT)) beginDuel();
    return;
  }
  if (state.phase === 'win' || state.phase === 'loss') {
    if (pointInRect(x, y, AGAIN_RECT)) beginDuel();
    return;
  }
  if (pointInRect(x, y, END_TURN_RECT)) {
    endPlayerTurn(state);
    return;
  }
  for (let i = 0; i < state.player.hand.length; i++) {
    if (pointInRect(x, y, handCardRect('player', i, state.player.hand.length))) {
      selectCard(i);
      return;
    }
  }
  for (let lane = 0; lane < 3; lane++) {
    if (pointInRect(x, y, laneRect('player', lane))) {
      tryPlaySelected(lane);
      return;
    }
  }
  state.selected = -1;
}

function onHover(x, y) {
  state.hover = -1;
  state.hoverLane = -1;
  if (state.phase !== 'duel') return;
  for (let i = 0; i < state.player.hand.length; i++) {
    if (pointInRect(x, y, handCardRect('player', i, state.player.hand.length))) state.hover = i;
  }
  for (let lane = 0; lane < 3; lane++) {
    if (pointInRect(x, y, laneRect('player', lane))) state.hoverLane = lane;
  }
  canvas.style.cursor = state.hover >= 0 || state.hoverLane >= 0 || pointInRect(x, y, END_TURN_RECT) ? 'pointer' : 'default';
}

function onKey(key) {
  ensureAudio();
  if (key === 'm') { toggleMute(); return; }
  if (state.phase === 'title') {
    if (key === 'enter' || key === 'space') beginDuel();
    return;
  }
  if (state.phase === 'win' || state.phase === 'loss') {
    if (key === 'r' || key === 'enter') beginDuel();
    return;
  }
  if (['1', '2', '3', '4', '5'].includes(key)) selectCard(Number(key) - 1);
  else if (key === 'q') tryPlaySelected(0);
  else if (key === 'w') tryPlaySelected(1);
  else if (key === 'e') tryPlaySelected(2);
  else if (key === 'enter' && state.selected >= 0) {
    const lane = [0, 1, 2].find((l) => !state.player.lanes[l]);
    if (lane !== undefined) tryPlaySelected(lane);
  } else if (key === 'space') endPlayerTurn(state);
  else if (key === 'escape') state.selected = -1;
}

attachInput(canvas, { onClick, onHover, onKey });

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    state.time += dt;
    updateEffects(state.fx, dt);
    for (const anim of state.anims) anim.t += dt;
    state.anims = state.anims.filter((a) => a.t < a.dur);
    for (const hero of [state.player, state.warden]) {
      if (hero.ghostHp > hero.hp) hero.ghostHp = Math.max(hero.hp, hero.ghostHp - dt * 7);
      for (const card of hero.lanes) if (card) card.spawnT = Math.min(1, (card.spawnT ?? 1) + dt * 3.2);
    }
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'win' || state.phase === 'loss') drawEndScreen(ctx, state, gradeFor(state));
  else drawDuel(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
