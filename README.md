# Emberfall Duels

[![Competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/nanagajah244/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/nanagajah244/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A lantern-lit card duel against the Warden. Both hands are face-up and the
Warden **telegraphs its next play** — the red NEXT card and its target lane —
so every turn is a readable decision: block the lane, freeze the threat, or
strike first and race him down. Original suits, art and sounds, all drawn and
synthesised in code; the game runs fully offline with zero network requests.

![Mid-duel: both hands, lanes, telegraph and combo banner](screenshots/1-cover-duel.jpg)

## How to play

- You and the Warden each have **30 HP**, a hand of **5 cards**, and **3 lantern
  energy** per turn. Cards cost 0–3 lanterns (the pips in the top corner).
- Play a card into one of your three empty **lanes**:
  - Opposing lane empty → the card **strikes the hero** for its value.
  - Opposing lane occupied → **clash**: both lane cards take damage equal to
    the other card's value. The survivor stays in its lane with its remaining
    HP shown on the badge; the dead go to the discard pile.
- Every card has one effect, printed on its face: **Strike +2**, **Shield +4**,
  **Heal 3**, **Draw 1**, **Burn 2×2** (damage over two turns), **Freeze**
  (a lane card deals no clash damage / the Warden skips a play), **Leech 2**.
- Four suits, told apart by colour **and** shape: Ember (orange triangle),
  Tide (blue droplet), Thorn (green leaf), Star (violet diamond).
- Combos within one turn:
  - **Resonance** — a second card of a suit you already played: +2 damage
    (or +3 shield on a shield card).
  - **Chain** — a card exactly one value above your previous card: +2 damage.
  - Both can trigger together; the banner announces them.
- Surviving lane cards **attack every turn**: they hit the opposing lane card
  for their value, or strike the hero if that lane is open. Holding lanes —
  and clearing the Warden's — is how games are won. The Warden starts with two
  lane blockers already on the table.
- End your turn and the Warden plays its telegraphed card (plus a second,
  smaller play if it has lanterns to spare), draws back to five, and
  telegraphs anew. Burn ticks, decks reshuffle from discard when empty, and
  the first hero to 0 HP falls.

## Controls

| Input | Action |
| --- | --- |
| Click card → click lane | Play the card |
| `1`–`5` | Select a card from your hand |
| `Q` / `W` / `E` | Play the selected card into lane 1 / 2 / 3 |
| `Enter` | Start duel / confirm play into first empty lane |
| `Space` or END TURN button | End your turn |
| `R` | Play again (on victory/defeat screens) |
| `M` | Mute / unmute the synth sound |
| `Esc` | Deselect |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. Screenshot states are
deterministic renders of preset duels: `?shot=cover|title|win|loss&seed=1`
(see `shots.json`).

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/src/cards.js` — suits, effects, card definitions
- `game/src/deck.js` — seeded RNG, deck/discard, reshuffle
- `game/src/duel-state.js` — duel rules: lanes, clashes, effects, turns, screenshot presets
- `game/src/opponent-ai.js` — the Warden's telegraphed intent heuristics
- `game/src/combos.js` — Resonance and Chain rules
- `game/src/render-table.js` — table, HUD, title/victory/defeat screens
- `game/src/render-cards.js` — card faces, suit shapes, cost pips
- `game/src/effects.js` — floating numbers, particles, banners, confetti
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio synth (no audio files)
- `game/src/main.js` — entry point and game loop
- `main.ts` / `vendor/makefun-game.ts` — make.fun hand-in and dossier library

## License

MIT — see [LICENSE](LICENSE).

Built for the make.fun "Make the best card game" competition. New to make.fun?
Join with my referral: https://make.fun/r/71apvwr5
