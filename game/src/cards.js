// Card definitions for EMBERFALL DUELS: four suits told apart by colour AND shape,
// values 1-9, lantern costs 0-3, and one readable effect per card.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', shape: 'triangle', color: '#ff8a3c', deep: '#7a2d08', glow: '#ffc46b' },
  tide: { id: 'tide', name: 'Tide', shape: 'droplet', color: '#4db8ff', deep: '#0b3d63', glow: '#a8e2ff' },
  thorn: { id: 'thorn', name: 'Thorn', shape: 'leaf', color: '#63e08a', deep: '#14532a', glow: '#c2ffd2' },
  star: { id: 'star', name: 'Star', shape: 'diamond', color: '#c792ff', deep: '#3d1a63', glow: '#ecd9ff' },
};
export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'star'];

// One effect per card. `line` is the 2-4 word text printed on the card face.
export const EFFECTS = {
  strike: { id: 'strike', label: 'STRIKE', line: 'Strike +2 dmg', icon: 'burst' },
  shield: { id: 'shield', label: 'SHIELD', line: 'Shield +4', icon: 'shield' },
  heal: { id: 'heal', label: 'HEAL', line: 'Heal 3 HP', icon: 'cross' },
  draw: { id: 'draw', label: 'DRAW', line: 'Draw 1 card', icon: 'cards' },
  burn: { id: 'burn', label: 'BURN', line: 'Burn 2 x2', icon: 'flame' },
  freeze: { id: 'freeze', label: 'FREEZE', line: 'Freeze foe', icon: 'snow' },
  leech: { id: 'leech', label: 'LEECH', line: 'Leech 2 HP', icon: 'drop' },
};
export const EFFECT_ORDER = ['strike', 'shield', 'heal', 'draw', 'burn', 'freeze', 'leech'];

const NAMES = {
  ember: ['Cinder Jab', 'Ashfall', 'Coal Sprite', 'Flame Waltz', 'Ember Knight', 'Pyre Song', 'Lantern Wrath'],
  tide: ['Puddle Hex', 'Mist Veil', 'Ripple Guard', 'Tide Caller', 'Deep Lantern', 'Wave Breaker', 'Moonlit Flood'],
  thorn: ['Briar Pup', 'Moss Shield', 'Vine Snare', 'Thorn Dancer', 'Root Warden', 'Bloom Revenge', 'Elder Briar'],
  star: ['Spark Mote', 'Comet Tail', 'Star Lantern', 'Void Glimmer', 'Nova Herald', 'Eclipse Kiss', 'Falling Crown'],
};

// Lantern cost grows with value, so a huge card is a whole turn's decision.
export function costForValue(value) {
  if (value <= 2) return 0;
  if (value <= 4) return 1;
  if (value <= 7) return 2;
  return 3;
}

let nextCardId = 1;
export function makeCard(suit, value, effect) {
  const suitIndex = SUIT_ORDER.indexOf(suit);
  const namePool = NAMES[suit];
  return {
    id: nextCardId++,
    suit,
    value,
    cost: costForValue(value),
    effect,
    name: namePool[Math.min(namePool.length - 1, Math.max(0, value - 2))] || `${SUITS[suit].name} ${value}`,
    hp: value, // lane health: a clash deals the other card's value to this card
    frozen: false,
    spawnT: 0,
    suitIndex,
  };
}

// A 28-card deck: every suit fields values 2,3,4,5,6,7,9 with rotating effects,
// so each hand mixes cheap combo pieces with one expensive finisher.
export function buildDeckCards() {
  const values = [2, 3, 4, 5, 6, 7, 9];
  const cards = [];
  SUIT_ORDER.forEach((suit, suitIndex) => {
    values.forEach((value, i) => {
      const effect = EFFECT_ORDER[(i + suitIndex * 2) % EFFECT_ORDER.length];
      cards.push(makeCard(suit, value, effect));
    });
  });
  return cards;
}

export function suitOf(card) {
  return SUITS[card.suit];
}
export function effectOf(card) {
  return EFFECTS[card.effect];
}
