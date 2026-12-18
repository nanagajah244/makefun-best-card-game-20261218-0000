// The Warden's brain: it telegraphs its next play face-up (card + target lane),
// so every Warden turn is readable and counterable — block the lane, freeze the
// card, or race it. Heuristics: lethal first, then open-lane strikes, then
// winning clashes, then effect value, always respecting its lantern energy.

export function scoreWardenPlay(state, card, lane) {
  const warden = state.warden;
  const player = state.player;
  if (card.cost > warden.energy) return -Infinity;
  if (warden.lanes[lane]) return -Infinity; // own lane must be empty
  const blocker = player.lanes[lane];
  let score = card.value * 0.6 - card.cost * 0.8;
  if (!blocker) {
    score += card.value * 1.6; // strikes the hero directly
    if (card.value + (card.effect === 'strike' ? 2 : 0) >= player.hp + player.shield) score += 100; // lethal
  } else {
    if (card.value >= blocker.hp) score += 6 + blocker.value; // wins the clash, opens the lane
    else score += 1.5; // chips the blocker
    if (blocker.value >= card.hp) score -= 2; // dies doing it
  }
  if (card.effect === 'burn') score += 3;
  if (card.effect === 'freeze' && blocker) score += 3.5;
  if (card.effect === 'shield' && warden.hp <= 12) score += 4;
  if (card.effect === 'heal' && warden.hp <= 15) score += 4;
  if (card.effect === 'leech') score += 2;
  if (card.effect === 'draw') score += 1.5;
  return score;
}

// Pick the telegraphed play: best affordable card into its best lane.
// Returns { handIndex, lane } or null when the Warden cannot play.
export function chooseTelegraph(state) {
  let best = null;
  state.warden.hand.forEach((card, handIndex) => {
    for (let lane = 0; lane < 3; lane++) {
      const score = scoreWardenPlay(state, card, lane);
      if (score > -Infinity && (!best || score > best.score)) {
        best = { handIndex, lane, score };
      }
    }
  });
  return best;
}

export function telegraphLabel(state) {
  if (!state.telegraph) return 'The Warden hesitates…';
  const card = state.warden.hand[state.telegraph.handIndex];
  if (!card) return 'The Warden hesitates…';
  const blocked = Boolean(state.player.lanes[state.telegraph.lane]);
  return blocked
    ? `NEXT: ${card.value} into lane ${state.telegraph.lane + 1} — clash!`
    : `NEXT: ${card.value} strikes lane ${state.telegraph.lane + 1}!`;
}
