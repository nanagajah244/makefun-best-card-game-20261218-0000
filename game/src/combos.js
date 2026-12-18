// Combo rules: two ways cards played in the same turn combine.
// RESONANCE — a second card of a suit already played this turn.
// CHAIN     — a card exactly one value above the previous card played.
// Both can trigger on the same card; the HUD banner announces each one.

export function detectCombos(playedThisTurn, newCard) {
  const resonance = playedThisTurn.some((card) => card.suit === newCard.suit);
  const previous = playedThisTurn[playedThisTurn.length - 1];
  const chain = Boolean(previous) && newCard.value === previous.value + 1;
  return { resonance, chain };
}

// Resonance pays out as +2 strike damage, or +3 shield on a shield card
// (a defensive resonance instead of an offensive one). Chain adds +2 damage.
export function comboBonus(combos, card) {
  let damage = 0;
  let shield = 0;
  if (combos.resonance) {
    if (card.effect === 'shield') shield += 3;
    else damage += 2;
  }
  if (combos.chain) damage += 2;
  return { damage, shield };
}

export function comboBannerText(combos) {
  const parts = [];
  if (combos.resonance) parts.push('RESONANCE +2');
  if (combos.chain) parts.push('CHAIN +2');
  return parts.join('   •   ');
}

// Hint for the HUD: which suits/values would combo if played next.
export function comboHints(playedThisTurn) {
  if (playedThisTurn.length === 0) return '';
  const suits = [...new Set(playedThisTurn.map((card) => card.suit))];
  const last = playedThisTurn[playedThisTurn.length - 1];
  return `Resonance: ${suits.join('/')}  •  Chain: play a ${last.value + 1}`;
}
