// Deck, discard pile and the seeded RNG. Deterministic seeds make the
// screenshot states (?shot=cover&seed=1) render the exact same duel every time.
import { buildDeckCards } from './cards.js';

// Small fast seeded RNG (mulberry32): same seed, same shuffle, same duel.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace(cards, rng) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function freshDeck(rng) {
  return shuffleInPlace(buildDeckCards(), rng);
}

// Draw up to `count` cards; when the deck runs out the discard pile is
// reshuffled back in, so a long duel never stalls on an empty deck.
export function drawCards(hero, count, rng) {
  const drawn = [];
  for (let n = 0; n < count; n++) {
    if (hero.deck.length === 0 && hero.discard.length > 0) {
      hero.deck = shuffleInPlace(hero.discard.splice(0), rng);
      hero.reshuffled = true;
    }
    const card = hero.deck.pop();
    if (!card) break;
    card.hp = card.value;
    card.frozen = false;
    hero.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

export function drawUpTo(hero, handSize, rng) {
  return drawCards(hero, Math.max(0, handSize - hero.hand.length), rng);
}

export function discardCard(hero, card) {
  card.frozen = false;
  hero.discard.push(card);
}
