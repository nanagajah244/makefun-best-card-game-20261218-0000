// Duel state and rules for EMBERFALL DUELS.
// Player HP 30 vs Warden HP 30, hand of 5, 3 lantern energy per turn, 3 lanes.
// Play a card into your empty lane: if the opposing lane is empty it strikes
// the hero for its value; if occupied, both lane cards clash and take damage
// equal to the other card's value (the survivor stays, HP shown on the card).
// Effects resolve on play; combos add damage/shield; burn ticks each turn.
import { makeCard } from './cards.js';
import { makeRng, freshDeck, drawCards, drawUpTo, discardCard } from './deck.js';
import { detectCombos, comboBonus, comboBannerText } from './combos.js';
import { chooseTelegraph } from './opponent-ai.js';
import { makeEffects, spawnFloater, spawnBurst, seedAmbientEmbers, spawnConfetti, showBanner, hitShake, flashAt } from './effects.js';
import { sfx } from './audio.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const LANE_CENTERS = [490, 640, 790];
export const WARDEN_LANE_Y = 256;
export const PLAYER_LANE_Y = 386;
export const MAX_HP = 30;
export const HAND_SIZE = 5;
export const TURN_ENERGY = 3;

function makeHero(name) {
  return {
    name, hp: MAX_HP, maxHp: MAX_HP, ghostHp: MAX_HP,
    shield: 0, burn: null, frozenTurns: 0,
    hand: [], deck: [], discard: [], lanes: [null, null, null],
    energy: TURN_ENERGY, reshuffled: false,
  };
}

export function newDuel(seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  const state = {
    phase: 'title', // title | duel | win | loss
    seed, rng, time: 0, turn: 1,
    player: makeHero('You'),
    warden: makeHero('The Warden'),
    selected: -1, hover: -1, hoverLane: -1,
    playedThisTurn: [], telegraph: null,
    message: 'Click a card, then a glowing lane.',
    stats: { damageDealt: 0, damageTaken: 0, combos: 0, cardsPlayed: 0, clashesWon: 0 },
    fx: makeEffects(), anims: [], busy: 0, shot: null,
  };
  seedAmbientEmbers(state.fx);
  return state;
}

export function startDuel(state) {
  const rng = state.rng;
  state.player = makeHero('You');
  state.warden = makeHero('The Warden');
  state.player.deck = freshDeck(rng);
  state.warden.deck = freshDeck(rng);
  drawUpTo(state.player, HAND_SIZE, rng);
  drawUpTo(state.warden, HAND_SIZE, rng);
  // The Warden's table is already set: two lane blockers guard its hero,
  // so the first turns are about clashing through, not free strikes.
  for (const lane of [0, 2]) {
    const blocker = state.warden.deck.pop();
    if (blocker) {
      blocker.hp = blocker.value;
      blocker.justPlayed = false;
      state.warden.lanes[lane] = blocker;
    }
  }
  state.turn = 1;
  state.selected = -1;
  state.playedThisTurn = [];
  state.stats = { damageDealt: 0, damageTaken: 0, combos: 0, cardsPlayed: 0, clashesWon: 0 };
  state.phase = 'duel';
  state.message = 'Your move — clash through the Warden\'s blockers, counter its telegraph.';
  state.telegraph = chooseTelegraph(state);
  state.anims = state.player.hand.map((card, i) => ({ kind: 'deal', card, t: -i * 0.09, dur: 0.45, index: i }));
  return state;
}

export function legalLanes(state, side) {
  const hero = side === 'player' ? state.player : state.warden;
  return [0, 1, 2].filter((lane) => !hero.lanes[lane]);
}

export function canAfford(state, side, card) {
  const hero = side === 'player' ? state.player : state.warden;
  return card.cost <= hero.energy;
}

function heroAnchor(side) {
  // Just right of the hero panel, clear of the big HP number and both hands.
  return side === 'player' ? { x: 340, y: 566 } : { x: 340, y: 102 };
}
function laneAnchor(side, lane) {
  return { x: LANE_CENTERS[lane], y: side === 'player' ? PLAYER_LANE_Y : WARDEN_LANE_Y };
}

// Damage to a hero: shield absorbs first, the rest cuts HP (ghost bar lags).
export function damageHero(state, side, amount, label = '') {
  const hero = side === 'player' ? state.player : state.warden;
  if (amount <= 0) return 0;
  const absorbed = Math.min(hero.shield, amount);
  hero.shield -= absorbed;
  const dealt = amount - absorbed;
  hero.hp = Math.max(0, hero.hp - dealt);
  if (side === 'warden') state.stats.damageDealt += dealt;
  else state.stats.damageTaken += dealt;
  const at = heroAnchor(side);
  spawnFloater(state.fx, at.x, at.y, `-${amount}${label}`, side === 'warden' ? '#ff6b5e' : '#ff9a4d', amount >= 7);
  if (absorbed > 0) spawnFloater(state.fx, at.x + 86, at.y + 30, `shield -${absorbed}`, '#7fd4ff');
  spawnBurst(state.fx, at.x, at.y + 26, side === 'warden' ? '#ff8a3c' : '#ffb03c', 18);
  hitShake(state.fx, amount >= 7 ? 9 : 5);
  checkEnd(state);
  return dealt;
}

export function healHero(state, side, amount) {
  const hero = side === 'player' ? state.player : state.warden;
  const healed = Math.min(hero.maxHp - hero.hp, amount);
  hero.hp += healed;
  hero.ghostHp = Math.max(hero.ghostHp, hero.hp);
  const at = heroAnchor(side);
  if (healed > 0) spawnFloater(state.fx, at.x, at.y, `+${healed}`, '#63e08a', healed >= 3);
  return healed;
}

export function gainShield(state, side, amount) {
  const hero = side === 'player' ? state.player : state.warden;
  hero.shield += amount;
  const at = heroAnchor(side);
  spawnFloater(state.fx, at.x, at.y, `+${amount} shield`, '#7fd4ff');
}

// Resolve one card play for either side. Returns a short event summary.
export function playCard(state, side, handIndex, lane) {
  const hero = side === 'player' ? state.player : state.warden;
  const foe = side === 'player' ? state.warden : state.player;
  const foeSide = side === 'player' ? 'warden' : 'player';
  const card = hero.hand[handIndex];
  if (!card || hero.lanes[lane] || card.cost > hero.energy || state.phase !== 'duel') return null;

  hero.hand.splice(handIndex, 1);
  hero.energy -= card.cost;
  card.hp = card.value;
  card.justPlayed = true; // it strikes/clashes now; lane attacks start next turn
  card.spawnT = 0;
  hero.lanes[lane] = card;
  if (side === 'player') state.stats.cardsPlayed++;

  // Combos only chain within the player's turn (the Warden plays one card).
  let bonus = { damage: 0, shield: 0 };
  if (side === 'player') {
    const combos = detectCombos(state.playedThisTurn, card);
    bonus = comboBonus(combos, card);
    if (combos.resonance || combos.chain) {
      state.stats.combos += (combos.resonance ? 1 : 0) + (combos.chain ? 1 : 0);
      showBanner(state.fx, comboBannerText(combos), `${card.name} ignites the table`);
      sfx.combo();
    }
    state.playedThisTurn.push(card);
  }

  const at = laneAnchor(side, lane);
  const foeAt = laneAnchor(foeSide, lane);
  flashAt(state.fx, at.x, at.y, '#ffd98a');
  spawnBurst(state.fx, at.x, at.y, '#ffc46b', 14, 130);
  sfx.play();

  const blocker = foe.lanes[lane];
  let strikeDamage = card.value + bonus.damage + (card.effect === 'strike' ? 2 : 0);
  if (blocker) {
    // Clash: each lane card takes the other's value (+ strike/combo bonus).
    const incoming = blocker.frozen ? 0 : blocker.value;
    blocker.hp -= strikeDamage;
    card.hp -= incoming;
    spawnFloater(state.fx, foeAt.x, foeAt.y - 58, `-${strikeDamage}`, '#ff6b5e', strikeDamage >= 7);
    if (incoming > 0) spawnFloater(state.fx, at.x, at.y - 58, `-${incoming}`, '#ffb03c');
    else spawnFloater(state.fx, at.x, at.y - 58, 'FROZEN!', '#a8e2ff');
    spawnBurst(state.fx, (at.x + foeAt.x) / 2, (at.y + foeAt.y) / 2, '#ffd98a', 26, 220);
    hitShake(state.fx, 6);
    sfx.clash();
    if (blocker.hp <= 0) {
      foe.lanes[lane] = null;
      discardCard(foe, blocker);
      if (side === 'player') state.stats.clashesWon++;
      spawnFloater(state.fx, foeAt.x, foeAt.y + 52, 'SHATTERED', '#ffd98a');
    }
    if (card.hp <= 0) {
      hero.lanes[lane] = null;
      discardCard(hero, card);
    }
  } else {
    damageHero(state, foeSide, strikeDamage);
    sfx.strike();
  }

  // Card effect resolves on play, win or lose the clash.
  switch (card.effect) {
    case 'shield': gainShield(state, side, 4 + bonus.shield); sfx.shield(); break;
    case 'heal': healHero(state, side, 3); sfx.heal(); break;
    case 'draw': drawCards(hero, 1, state.rng); sfx.draw(); break;
    case 'burn':
      foe.burn = { amount: 2, turns: 2 };
      spawnFloater(state.fx, heroAnchor(foeSide).x, heroAnchor(foeSide).y - 34, 'BURN 2 x2', '#ff8a3c');
      sfx.burn(); break;
    case 'freeze': {
      const target = foe.lanes[lane];
      if (target) { target.frozen = true; spawnFloater(state.fx, foeAt.x, foeAt.y - 84, 'FROZEN', '#a8e2ff'); }
      else { foe.frozenTurns += 1; spawnFloater(state.fx, heroAnchor(foeSide).x, heroAnchor(foeSide).y - 34, 'FROZEN!', '#a8e2ff'); }
      sfx.freeze(); break;
    }
    case 'leech':
      if (!blocker) damageHero(state, foeSide, 2);
      healHero(state, side, 2);
      break;
    default: break; // strike already added its +2
  }
  if (bonus.shield > 0 && card.effect !== 'shield') gainShield(state, side, bonus.shield);
  checkEnd(state);
  return { card, lane, struck: !blocker };
}

// Lane attack phase: each surviving lane card (not just played) hits the
// opposing lane card for its value, or strikes the hero if that lane is open.
// This is what makes holding lanes — and clearing the Warden's — matter.
export function laneAttacks(state, side) {
  const hero = side === 'player' ? state.player : state.warden;
  const foe = side === 'player' ? state.warden : state.player;
  const foeSide = side === 'player' ? 'warden' : 'player';
  for (let lane = 0; lane < 3; lane++) {
    if (state.phase !== 'duel') return;
    const card = hero.lanes[lane];
    if (!card || card.justPlayed || card.frozen) continue;
    const blocker = foe.lanes[lane];
    if (blocker) {
      blocker.hp -= card.value;
      const at = laneAnchor(foeSide, lane);
      spawnFloater(state.fx, at.x, at.y - 62, `-${card.value}`, side === 'player' ? '#ff6b5e' : '#ffb03c');
      spawnBurst(state.fx, at.x, at.y, '#ffd98a', 12, 150);
      if (blocker.hp <= 0) {
        foe.lanes[lane] = null;
        discardCard(foe, blocker);
        if (side === 'player') state.stats.clashesWon++;
        spawnFloater(state.fx, at.x, at.y + 52, 'SHATTERED', '#ffd98a');
      }
    } else {
      damageHero(state, foeSide, card.value);
    }
  }
  for (const card of hero.lanes) if (card) card.justPlayed = false;
}

function tickBurn(state, side) {
  const hero = side === 'player' ? state.player : state.warden;
  if (!hero.burn) return;
  damageHero(state, side, hero.burn.amount, ' burn');
  hero.burn.turns -= 1;
  if (hero.burn.turns <= 0) hero.burn = null;
}

// End the player's turn: burn ticks, the Warden plays its telegraphed card
// (unless frozen), draws, telegraphs anew; then the player draws and refills.
export function endPlayerTurn(state) {
  if (state.phase !== 'duel') return;
  state.selected = -1;
  sfx.endTurn();
  tickBurn(state, 'warden');
  if (state.phase !== 'duel') return;
  laneAttacks(state, 'warden');
  if (state.phase !== 'duel') return;

  if (state.warden.frozenTurns > 0) {
    state.warden.frozenTurns -= 1;
    state.message = 'The Warden is frozen and skips its play!';
    spawnFloater(state.fx, 340, 96, 'FROZEN — SKIPS', '#a8e2ff', true);
  } else if (state.telegraph) {
    const { handIndex, lane } = state.telegraph;
    const card = state.warden.hand[handIndex];
    if (card) {
      state.message = `The Warden plays ${card.name} (${card.value}) into lane ${lane + 1}.`;
      playCard(state, 'warden', handIndex, lane);
    }
    // With lanterns to spare the Warden presses a second, smaller play —
    // the telegraph always shows the first (and usually biggest) threat.
    if (state.phase === 'duel' && state.warden.energy >= 1) {
      const extra = chooseTelegraph(state);
      const extraCard = extra && state.warden.hand[extra.handIndex];
      if (extraCard && extraCard.cost <= state.warden.energy) {
        state.message += ` Then ${extraCard.name} (${extraCard.value}) into lane ${extra.lane + 1}!`;
        playCard(state, 'warden', extra.handIndex, extra.lane);
      }
    }
  }
  if (state.phase !== 'duel') return;

  tickBurn(state, 'player');
  if (state.phase !== 'duel') return;
  // Your surviving lane cards attack as your new turn begins.
  laneAttacks(state, 'player');
  if (state.phase !== 'duel') return;

  state.warden.energy = TURN_ENERGY;
  drawUpTo(state.warden, HAND_SIZE, state.rng);
  for (const laneCard of state.warden.lanes) if (laneCard) laneCard.frozen = false;
  state.telegraph = chooseTelegraph(state);

  state.turn += 1;
  state.player.energy = TURN_ENERGY;
  state.playedThisTurn = [];
  const drawn = drawUpTo(state.player, HAND_SIZE, state.rng);
  for (const laneCard of state.player.lanes) if (laneCard) laneCard.frozen = false;
  state.anims = drawn.map((card, i) => ({ kind: 'deal', card, t: -i * 0.09, dur: 0.45, index: state.player.hand.indexOf(card) }));
  if (state.player.reshuffled) { state.message = 'Discard reshuffled into your deck.'; state.player.reshuffled = false; }
  else if (!state.message.includes('frozen')) state.message = 'Your move — counter the telegraph or strike first.';
}

export function gradeFor(state) {
  if (state.phase !== 'win') return '—';
  const score = state.player.hp * 2 + state.stats.combos * 6 - state.turn * 2;
  if (score >= 52) return 'S';
  if (score >= 40) return 'A';
  if (score >= 28) return 'B';
  return 'C';
}

export function checkEnd(state) {
  if (state.phase !== 'duel') return;
  if (state.warden.hp <= 0) {
    state.phase = 'win';
    spawnConfetti(state.fx);
    showBanner(state.fx, 'VICTORY', 'The last lantern is yours');
    sfx.win();
  } else if (state.player.hp <= 0) {
    state.phase = 'loss';
    showBanner(state.fx, 'DEFEAT', 'The lanterns go dark');
    sfx.lose();
  }
}

// ---- Deterministic screenshot states: real renders of exact preset duels ----
function presetCard(suit, value, effect, hp = null, frozen = false) {
  const card = makeCard(suit, value, effect);
  card.hp = hp === null ? value : hp;
  card.frozen = frozen;
  card.spawnT = 1;
  return card;
}
function fillerPile(count) {
  return Array.from({ length: count }, (_, i) => presetCard(['ember', 'tide', 'thorn', 'star'][i % 4], 2 + (i % 6), 'strike'));
}

export function applyShotState(state, shot) {
  state.shot = shot;
  state.time = 2.4; // frozen mid-animation moment
  if (shot === 'title') { state.phase = 'title'; return state; }

  startDuel(state);
  state.phase = 'duel';
  const p = state.player;
  const w = state.warden;

  if (shot === 'cover') {
    state.turn = 7;
    p.hp = 21; p.ghostHp = 26; p.shield = 6; p.energy = 2;
    w.hp = 18; w.ghostHp = 25; w.shield = 4; w.burn = { amount: 2, turns: 2 };
    w.hand = [presetCard('ember', 8, 'strike'), presetCard('tide', 5, 'shield'), presetCard('star', 6, 'freeze'), presetCard('thorn', 3, 'heal'), presetCard('ember', 7, 'burn')];
    p.hand = [presetCard('ember', 7, 'strike'), presetCard('tide', 5, 'shield'), presetCard('thorn', 6, 'leech'), presetCard('star', 4, 'draw'), presetCard('ember', 9, 'burn')];
    w.lanes = [presetCard('thorn', 5, 'shield', 3), null, presetCard('tide', 6, 'freeze', 6, true)];
    p.lanes = [presetCard('ember', 7, 'strike', 4), null, presetCard('star', 4, 'draw', 4)];
    p.deck = fillerPile(14); p.discard = fillerPile(6);
    w.deck = fillerPile(11); w.discard = fillerPile(8);
    state.selected = 0;
    state.playedThisTurn = [presetCard('ember', 6, 'strike')];
    state.telegraph = { handIndex: 0, lane: 1 };
    state.message = 'Block lane 2, or strike for 7 first?';
    state.stats = { damageDealt: 19, damageTaken: 9, combos: 4, cardsPlayed: 11, clashesWon: 3 };
    showBanner(state.fx, 'RESONANCE +2   •   CHAIN +2', 'Ember answers Ember');
    state.fx.banner.t = 0.55;
    spawnFloater(state.fx, 340, 100, '-7', '#ff6b5e', true);
    spawnFloater(state.fx, 340, 564, '+3', '#63e08a', true);
    spawnFloater(state.fx, LANE_CENTERS[0], 322, '-4', '#ff6b5e');
    spawnFloater(state.fx, 918, 322, '+6 shield', '#7fd4ff');
    spawnBurst(state.fx, LANE_CENTERS[1], 322, '#ffd98a', 26, 210);
    for (const particle of state.fx.particles) particle.t = Math.min(particle.t, particle.life * 0.45);
    state.anims = [];
    return state;
  }

  if (shot === 'win' || shot === 'loss') {
    state.turn = shot === 'win' ? 9 : 11;
    p.hand = [presetCard('ember', 7, 'strike'), presetCard('tide', 5, 'shield'), presetCard('star', 6, 'freeze')];
    w.hand = [presetCard('thorn', 5, 'shield'), presetCard('ember', 8, 'strike')];
    p.lanes = [presetCard('ember', 7, 'strike', 4), presetCard('tide', 6, 'shield', 6), null];
    w.lanes = [null, presetCard('thorn', 5, 'heal', 2), null];
    p.deck = fillerPile(9); p.discard = fillerPile(12);
    w.deck = fillerPile(7); w.discard = fillerPile(14);
    state.stats = shot === 'win'
      ? { damageDealt: 34, damageTaken: 16, combos: 6, cardsPlayed: 17, clashesWon: 5 }
      : { damageDealt: 22, damageTaken: 31, combos: 3, cardsPlayed: 19, clashesWon: 4 };
    if (shot === 'win') {
      p.hp = 14; p.ghostHp = 14; p.shield = 3; w.hp = 0; w.ghostHp = 8;
      state.phase = 'win';
      spawnConfetti(state.fx);
      for (const particle of state.fx.particles) if (particle.confetti) particle.y = ((particle.x * 7) % 640) + 20;
    } else {
      p.hp = 0; p.ghostHp = 9; w.hp = 9; w.ghostHp = 9; w.shield = 2;
      state.phase = 'loss';
    }
    state.fx.banner = null;
    state.telegraph = null;
    state.anims = [];
    return state;
  }
  return state;
}
