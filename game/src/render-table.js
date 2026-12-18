// Table rendering: the lantern-lit duel table, both hands face-up, three lanes,
// hero panels with HP bars/status chips, deck+discard piles, the telegraph
// arrow, combo banner, and the title / victory / defeat screens.
import { drawCard, drawCardBack, drawSuitShape, roundRectPath } from './render-cards.js';
import { LANE_CENTERS, WARDEN_LANE_Y, PLAYER_LANE_Y } from './duel-state.js';
import { telegraphLabel } from './opponent-ai.js';
import { comboHints } from './combos.js';
import { makeCard, SUITS } from './cards.js';
import { isMuted } from './audio.js';

export const PLAYER_HAND = { w: 106, h: 148, y: 522, spacing: 114 };
export const WARDEN_HAND = { w: 94, h: 124, y: 56, spacing: 102 };
export const LANE_CARD = { w: 96, h: 118 };
export const END_TURN_RECT = { x: 990, y: 600, w: 254, h: 58 };
export const START_RECT = { x: 480, y: 612, w: 320, h: 58 };
export const AGAIN_RECT = { x: 480, y: 522, w: 320, h: 56 };

export function handCardRect(side, index, count) {
  const spec = side === 'player' ? PLAYER_HAND : WARDEN_HAND;
  const cx = 640 + (index - (count - 1) / 2) * spec.spacing;
  return { x: cx - spec.w / 2, y: spec.y, w: spec.w, h: spec.h, cx, cy: spec.y + spec.h / 2 };
}
export function laneRect(side, lane) {
  const cy = side === 'player' ? PLAYER_LANE_Y : WARDEN_LANE_Y;
  return { x: LANE_CENTERS[lane] - 66, y: cy - 60, w: 132, h: 120, cx: LANE_CENTERS[lane], cy };
}

function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawLantern(ctx, x, y, scale, hue, time) {
  const flicker = 0.9 + Math.sin(time * 7 + x) * 0.08;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - 34 * scale); ctx.stroke();
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 120 * scale);
  glow.addColorStop(0, `rgba(255,176,60,${0.5 * flicker})`);
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 120 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hue;
  roundRectPath(ctx, x - 20 * scale, y - 34 * scale, 40 * scale, 12 * scale, 4);
  ctx.fill();
  roundRectPath(ctx, x - 20 * scale, y + 22 * scale, 40 * scale, 12 * scale, 4);
  ctx.fill();
  const body = ctx.createRadialGradient(x, y, 2, x, y, 30 * scale);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.55, '#ffc46b');
  body.addColorStop(1, '#e07b1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, 24 * scale, 30 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,45,8,0.7)';
  ctx.lineWidth = 1.6;
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * scale, y, 7 * scale, 29 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTableBackground(ctx, state, mood = 'duel') {
  const grad = ctx.createRadialGradient(640, 340, 120, 640, 380, 900);
  if (mood === 'loss') { grad.addColorStop(0, '#232c44'); grad.addColorStop(0.6, '#141b30'); grad.addColorStop(1, '#090d1a'); }
  else if (mood === 'win') { grad.addColorStop(0, '#5a3a14'); grad.addColorStop(0.55, '#33200f'); grad.addColorStop(1, '#180d06'); }
  else { grad.addColorStop(0, '#4a2c18'); grad.addColorStop(0.5, '#2e1a24'); grad.addColorStop(1, '#140a18'); }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Wood planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let y = 60; y < 720; y += 74) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y + 8); ctx.stroke(); }
  // Central rug under the lanes.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(640, 330, 360, 176, 0, 0, Math.PI * 2);
  ctx.fillStyle = mood === 'loss' ? 'rgba(40,60,110,0.35)' : 'rgba(122,45,60,0.42)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,217,138,0.4)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, 330, 330, 152, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,217,138,0.22)';
  ctx.stroke();
  ctx.restore();
  drawLantern(ctx, 56, 120, 1, '#7a2d3a', state.time);
  drawLantern(ctx, 1224, 120, 1, '#7a2d3a', state.time + 2);
  drawLantern(ctx, 56, 620, 0.8, '#14532a', state.time + 4);
  drawLantern(ctx, 1224, 620, 0.8, '#3d1a63', state.time + 1);
  // Vignette.
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 720);
}

function statusChips(ctx, hero, x, y) {
  const chips = [];
  if (hero.shield > 0) chips.push({ label: `🛡 SHIELD ${hero.shield}`, color: '#2b6ea8' });
  if (hero.burn) chips.push({ label: `🔥 BURN ${hero.burn.amount}×${hero.burn.turns}`, color: '#b84a12' });
  if (hero.frozenTurns > 0) chips.push({ label: '❄ FROZEN', color: '#2b7fb8' });
  let cx = x;
  for (const chip of chips) {
    ctx.save();
    ctx.font = '800 14px Georgia, serif';
    const w = ctx.measureText(chip.label).width + 22;
    roundRectPath(ctx, cx, y, w, 26, 13);
    ctx.fillStyle = chip.color;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.stroke();
    text(ctx, chip.label, cx + w / 2, y + 14, '800 14px Georgia, serif', '#ffffff');
    ctx.restore();
    cx += w + 8;
  }
  return chips.length;
}

function drawHeroPanel(ctx, state, side) {
  const hero = side === 'player' ? state.player : state.warden;
  const x = 18;
  const y = side === 'player' ? 522 : 56;
  const w = 292;
  const h = side === 'player' ? 148 : 140;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(18,10,24,0.78)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = side === 'player' ? '#63e08a' : '#ff8a3c';
  ctx.stroke();
  // Portrait medallion: hooded Warden / lantern keeper.
  const px = x + 46;
  const py = y + 48;
  ctx.beginPath(); ctx.arc(px, py, 34, 0, Math.PI * 2);
  ctx.fillStyle = side === 'player' ? '#14532a' : '#4d1430';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd98a'; ctx.stroke();
  if (side === 'warden') {
    ctx.fillStyle = '#1c0f26';
    ctx.beginPath();
    ctx.moveTo(px, py - 28);
    ctx.quadraticCurveTo(px + 26, py - 6, px + 18, py + 28);
    ctx.lineTo(px - 18, py + 28);
    ctx.quadraticCurveTo(px - 26, py - 6, px, py - 28);
    ctx.fill();
    ctx.fillStyle = '#ffc46b';
    ctx.beginPath(); ctx.arc(px - 8, py - 2, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 8, py - 2, 3.4, 0, Math.PI * 2); ctx.fill();
  } else {
    drawSuitShape(ctx, 'triangle', px, py, 30, '#63e08a');
  }
  text(ctx, side === 'player' ? 'YOU — KEEPER' : 'THE WARDEN', x + 92, y + 24, '900 19px Georgia, serif', '#ffe9bd', 'left');
  // Big HP number + bar with damage ghost.
  text(ctx, `${hero.hp}`, x + 92, y + 58, '900 44px Georgia, serif', hero.hp <= 8 ? '#ff6b5e' : '#ffffff', 'left');
  text(ctx, `/ ${hero.maxHp} HP`, x + 92 + ctx.measureText('00').width + 34, y + 66, '800 17px Georgia, serif', '#d9c8a8', 'left');
  const barX = x + 18;
  const barY = y + 84;
  const barW = w - 36;
  roundRectPath(ctx, barX, barY, barW, 18, 9);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fill();
  const ghostW = barW * Math.max(0, hero.ghostHp) / hero.maxHp;
  const hpW = barW * Math.max(0, hero.hp) / hero.maxHp;
  if (ghostW > hpW) {
    roundRectPath(ctx, barX, barY, ghostW, 18, 9);
    ctx.fillStyle = 'rgba(255,220,150,0.75)';
    ctx.fill();
  }
  if (hpW > 4) {
    const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    hpGrad.addColorStop(0, hero.hp <= 8 ? '#c22e2e' : '#e05a2b');
    hpGrad.addColorStop(1, hero.hp <= 8 ? '#ff6b5e' : '#ffb03c');
    roundRectPath(ctx, barX, barY, hpW, 18, 9);
    ctx.fillStyle = hpGrad;
    ctx.fill();
  }
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255,233,189,0.7)';
  roundRectPath(ctx, barX, barY, barW, 18, 9);
  ctx.stroke();
  statusChips(ctx, hero, x + 18, y + h - 34);
  ctx.restore();
}

function drawPiles(ctx, hero, x, y, label) {
  text(ctx, label, x + 76, y - 14, '900 14px Georgia, serif', '#ffe9bd');
  drawCardBack(ctx, x, y, 68, 96, hero.deck.length);
  text(ctx, 'DECK', x + 34, y + 110, '800 12px Georgia, serif', '#d9c8a8');
  // Discard: top card face-up when there is one.
  if (hero.discard.length > 0) {
    drawCard(ctx, hero.discard[hero.discard.length - 1], x + 84, y, 68, 96, { dim: true });
    ctx.save();
    ctx.beginPath(); ctx.arc(x + 84 + 62, y + 8, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#8c2b3a'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffe9bd'; ctx.stroke();
    text(ctx, String(hero.discard.length), x + 84 + 62, y + 9, '900 15px Georgia, serif', '#ffffff');
    ctx.restore();
  } else {
    roundRectPath(ctx, x + 84, y, 68, 96, 10);
    ctx.strokeStyle = 'rgba(255,233,189,0.4)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  text(ctx, 'DISCARD', x + 84 + 34, y + 110, '800 12px Georgia, serif', '#d9c8a8');
}

function drawTelegraphPanel(ctx, state) {
  const x = 970;
  const y = 56;
  const w = 292;
  const h = 140;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(40,10,16,0.82)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ff5e4d';
  ctx.stroke();
  text(ctx, '⚠ WARDEN INTENT', x + w / 2, y + 26, '900 19px Georgia, serif', '#ffb3a8');
  const label = telegraphLabel(state);
  text(ctx, label, x + w / 2, y + 58, '800 16px Georgia, serif', '#ffffff');
  text(ctx, 'Block that lane, freeze it,', x + w / 2, y + 86, 'italic 700 15px Georgia, serif', '#f2d7c9');
  text(ctx, 'or strike before it lands.', x + w / 2, y + 108, 'italic 700 15px Georgia, serif', '#f2d7c9');
  ctx.restore();
}

function drawEnergyAndEndTurn(ctx, state) {
  const x = 970;
  const y = 522;
  ctx.save();
  roundRectPath(ctx, x, y, 292, 148, 16);
  ctx.fillStyle = 'rgba(18,10,24,0.78)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffd98a';
  ctx.stroke();
  text(ctx, 'LANTERN ENERGY', x + 146, y + 24, '900 16px Georgia, serif', '#ffe9bd');
  for (let i = 0; i < 3; i++) {
    const px = x + 86 + i * 60;
    const lit = i < state.player.energy;
    ctx.save();
    ctx.beginPath(); ctx.arc(px, y + 56, 19, 0, Math.PI * 2);
    if (lit) {
      const g = ctx.createRadialGradient(px - 5, y + 48, 2, px, y + 56, 22);
      g.addColorStop(0, '#fff3c4'); g.addColorStop(0.6, '#ffb03c'); g.addColorStop(1, '#c25e10');
      ctx.fillStyle = g;
      ctx.shadowColor = '#ffb03c'; ctx.shadowBlur = 18;
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(60,44,30,0.9)';
      ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,217,138,0.45)'; ctx.stroke();
    }
    ctx.restore();
  }
  // End turn button.
  const b = END_TURN_RECT;
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, '#e07b1e');
  grad.addColorStop(1, '#9c4410');
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd98a';
  ctx.stroke();
  text(ctx, 'END TURN  ⏎', b.x + b.w / 2, b.y + b.h / 2 + 1, '900 24px Georgia, serif', '#ffffff');
  ctx.restore();
}

function drawLanes(ctx, state) {
  const selectedCard = state.selected >= 0 ? state.player.hand[state.selected] : null;
  for (const side of ['warden', 'player']) {
    const hero = side === 'player' ? state.player : state.warden;
    for (let lane = 0; lane < 3; lane++) {
      const r = laneRect(side, lane);
      const legal = side === 'player' && selectedCard && !hero.lanes[lane] && selectedCard.cost <= state.player.energy;
      const hovered = legal && state.hoverLane === lane;
      ctx.save();
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.fillStyle = legal ? 'rgba(99,224,138,0.16)' : 'rgba(10,6,16,0.45)';
      ctx.fill();
      ctx.lineWidth = legal ? 3.5 : 2;
      ctx.strokeStyle = legal ? (hovered ? '#c2ffd2' : '#63e08a') : 'rgba(255,217,138,0.4)';
      if (!legal) ctx.setLineDash([7, 6]);
      if (legal) { ctx.shadowColor = '#63e08a'; ctx.shadowBlur = 14 + Math.sin(state.time * 5) * 6; }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      if (side === 'warden') {
        ctx.save();
        ctx.beginPath(); ctx.arc(r.cx, r.y - 2, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#2e1a24'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#ffd98a'; ctx.stroke();
        text(ctx, String(lane + 1), r.cx, r.y - 1, '900 15px Georgia, serif', '#ffd98a');
        ctx.restore();
      }
      const card = hero.lanes[lane];
      if (card) {
        const pop = Math.min(1, (card.spawnT ?? 1));
        const scale = 0.7 + 0.3 * pop;
        const w = LANE_CARD.w * scale;
        const h = LANE_CARD.h * scale;
        drawCard(ctx, card, r.cx - w / 2, r.cy - h / 2, w, h, { laneCard: true });
      } else if (legal) {
        text(ctx, 'PLAY HERE', r.cx, r.cy, '900 16px Georgia, serif', 'rgba(194,255,210,0.9)');
      }
    }
  }
  // Clash divider between the two lane rows.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 7]);
  ctx.beginPath(); ctx.moveTo(400, 321); ctx.lineTo(880, 321); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, '⚔', 640, 321, '900 18px Georgia, serif', '#ffd98a');
  ctx.restore();
}

function drawHand(ctx, state, side) {
  const hero = side === 'player' ? state.player : state.warden;
  hero.hand.forEach((card, i) => {
    const r = handCardRect(side, i, hero.hand.length);
    const isSelected = side === 'player' && state.selected === i;
    const isHover = side === 'player' && state.hover === i;
    const isTelegraph = side === 'warden' && state.telegraph && state.telegraph.handIndex === i;
    const affordable = card.cost <= hero.energy;
    let lift = isSelected ? -12 : isHover ? -7 : 0;
    let alpha = 1;
    const deal = state.anims.find((a) => a.kind === 'deal' && a.card === card);
    if (deal && side === 'player') {
      const p = Math.max(0, Math.min(1, deal.t / deal.dur));
      lift += (1 - p) * 90;
      alpha = 0.25 + 0.75 * p;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    if (side === 'player' && affordable && !isSelected) {
      roundRectPath(ctx, r.x - 3, r.y + lift - 3, r.w + 6, r.h + 6, 14);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,217,138,0.85)';
      ctx.shadowColor = '#ffd98a';
      ctx.shadowBlur = 10;
      ctx.stroke();
    }
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      selected: isSelected,
      telegraph: isTelegraph,
      dim: side === 'player' && !affordable,
      tilt: (i - (hero.hand.length - 1) / 2) * 0.028,
      lift,
    });
    if (side === 'player') {
      ctx.save();
      ctx.beginPath(); ctx.arc(r.x + 12, r.y + r.h - 6, 11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(18,10,24,0.9)'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffd98a'; ctx.stroke();
      text(ctx, String(i + 1), r.x + 12, r.y + r.h - 5, '900 13px Georgia, serif', '#ffd98a');
      ctx.restore();
    }
    ctx.restore();
  });
}

function drawTelegraphArrow(ctx, state) {
  if (!state.telegraph || state.phase !== 'duel') return;
  const from = handCardRect('warden', state.telegraph.handIndex, state.warden.hand.length);
  const to = laneRect('warden', state.telegraph.lane);
  const x1 = from.cx;
  const y1 = from.y + from.h + 16;
  const x2 = to.cx;
  const y2 = to.y - 16;
  ctx.save();
  ctx.strokeStyle = '#ff5e4d';
  ctx.fillStyle = '#ff5e4d';
  ctx.lineWidth = 4;
  ctx.setLineDash([9, 6]);
  ctx.shadowColor = '#ff5e4d';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 6, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2 + 12);
  ctx.lineTo(x2 - 10, y2 - 6);
  ctx.lineTo(x2 + 10, y2 - 6);
  ctx.closePath();
  ctx.fill();
  ctx.setLineDash([]);
  // Label pill riding the arrow so the target lane reads at a glance.
  const label = `NEXT → LANE ${state.telegraph.lane + 1}`;
  ctx.font = '900 14px Georgia, serif';
  const labelW = ctx.measureText(label).width + 24;
  const lx = (x1 + x2) / 2;
  const ly = Math.max(y1, y2) + 4;
  roundRectPath(ctx, lx - labelW / 2, ly - 12, labelW, 24, 12);
  ctx.fillStyle = '#c22e2e';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  text(ctx, label, lx, ly + 1, '900 14px Georgia, serif', '#ffffff');
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,6,18,0.82)';
  ctx.fillRect(0, 0, 1280, 50);
  ctx.fillStyle = 'rgba(255,217,138,0.5)';
  ctx.fillRect(0, 50, 1280, 2);
  text(ctx, '🔥 EMBERFALL DUELS', 22, 26, '900 24px Georgia, serif', '#ffd98a', 'left');
  const phaseText = state.phase === 'duel'
    ? `TURN ${state.turn}  •  ${state.player.energy > 0 ? 'YOUR MOVE' : 'END YOUR TURN'}`
    : state.phase.toUpperCase();
  roundRectPath(ctx, 512, 8, 256, 34, 17);
  ctx.fillStyle = '#7a2d08';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd98a';
  ctx.stroke();
  text(ctx, phaseText, 640, 26, '900 18px Georgia, serif', '#ffffff');
  text(ctx, isMuted() ? 'M: sound off' : 'M: sound on', 1258, 26, '700 15px Georgia, serif', '#d9c8a8', 'right');
  ctx.restore();
}

function drawBannerAndMessage(ctx, state) {
  const banner = state.fx.banner;
  if (banner && state.phase === 'duel') {
    const p = Math.min(1, banner.t / 0.22);
    const scale = 0.8 + 0.2 * p;
    ctx.save();
    ctx.translate(640, 478);
    ctx.scale(scale, scale);
    ctx.globalAlpha = banner.t > banner.life - 0.4 ? Math.max(0, (banner.life - banner.t) / 0.4) : 1;
    const grad = ctx.createLinearGradient(-330, 0, 330, 0);
    grad.addColorStop(0, 'rgba(122,45,8,0)');
    grad.addColorStop(0.18, '#9c4410');
    grad.addColorStop(0.5, '#e07b1e');
    grad.addColorStop(0.82, '#9c4410');
    grad.addColorStop(1, 'rgba(122,45,8,0)');
    roundRectPath(ctx, -340, -24, 680, 48, 24);
    ctx.fillStyle = grad;
    ctx.shadowColor = '#ffb03c';
    ctx.shadowBlur = 22;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffd98a';
    ctx.stroke();
    text(ctx, `✦ ${banner.text} ✦`, 0, banner.sub ? -6 : 1, '900 27px Georgia, serif', '#ffffff');
    if (banner.sub) text(ctx, banner.sub, 0, 15, 'italic 700 14px Georgia, serif', '#ffe9bd');
    ctx.restore();
  } else if (state.phase === 'duel') {
    text(ctx, state.message, 640, 478, 'italic 800 19px Georgia, serif', '#ffe9bd');
  }
  const hint = comboHints(state.playedThisTurn);
  if (hint && state.phase === 'duel' && !banner) {
    text(ctx, hint, 640, 504, '700 13px Georgia, serif', 'rgba(255,233,189,0.75)');
  }
}

function drawEffects(ctx, state) {
  const fx = state.fx;
  for (const fl of fx.flashes) {
    const p = fl.t / fl.life;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.8;
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, 26 + p * 74, 0, Math.PI * 2);
    ctx.strokeStyle = fl.color;
    ctx.lineWidth = 5 * (1 - p) + 1;
    ctx.stroke();
    ctx.restore();
  }
  for (const p of fx.particles) {
    const lifeP = p.ambient || p.confetti ? 1 : Math.max(0, 1 - p.t / p.life);
    ctx.save();
    ctx.globalAlpha = (p.ambient ? 0.55 : 0.95) * lifeP;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.confetti ? 0 : 8;
    if (p.confetti) {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin + p.t * 3);
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const f of fx.floaters) {
    const p = f.t / f.life;
    ctx.save();
    ctx.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
    ctx.font = `900 ${f.big ? 42 : 27}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(12,6,18,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawBottomHints(ctx) {
  text(ctx, 'Click card → click lane   •   1-5 select   •   Q W E lanes   •   Space end turn   •   M mute',
    640, 696, '700 15px Georgia, serif', 'rgba(255,233,189,0.8)');
}

export function drawDuel(ctx, state) {
  drawTableBackground(ctx, state, state.phase === 'loss' ? 'loss' : state.phase === 'win' ? 'win' : 'duel');
  ctx.save();
  if (state.fx.shake > 0) {
    const s = state.fx.shake;
    ctx.translate(Math.sin(state.time * 90) * s, Math.cos(state.time * 110) * s * 0.6);
  }
  drawPiles(ctx, state.warden, 34, 222, 'WARDEN PILES');
  drawPiles(ctx, state.player, 1094, 222, 'YOUR PILES');
  drawLanes(ctx, state);
  drawHeroPanel(ctx, state, 'warden');
  drawHeroPanel(ctx, state, 'player');
  drawTelegraphPanel(ctx, state);
  drawEnergyAndEndTurn(ctx, state);
  drawHand(ctx, state, 'warden');
  drawHand(ctx, state, 'player');
  drawTelegraphArrow(ctx, state);
  drawBannerAndMessage(ctx, state);
  drawEffects(ctx, state);
  ctx.restore();
  drawTopBar(ctx, state);
  drawBottomHints(ctx);
}

// ---- Title / end screens ----
const SHOWCASE = [
  () => makeCard('ember', 9, 'burn'),
  () => makeCard('tide', 7, 'shield'),
  () => makeCard('thorn', 6, 'leech'),
  () => makeCard('star', 8, 'freeze'),
];

export function drawTitle(ctx, state) {
  drawTableBackground(ctx, state, 'duel');
  text(ctx, 'EMBERFALL', 640, 78, '900 76px Georgia, serif', '#ffd98a');
  text(ctx, 'D U E L S', 640, 140, '900 44px Georgia, serif', '#ff8a3c');
  text(ctx, 'Out-read the Warden. Every enemy play is telegraphed — block it, freeze it, or strike first.',
    640, 182, 'italic 700 19px Georgia, serif', '#ffe9bd');
  SHOWCASE.forEach((make, i) => {
    const cx = 408 + i * 155;
    drawCard(ctx, make(), cx - 61, 206, 122, 170, { tilt: (i - 1.5) * 0.045 });
  });
  // How-to panel.
  const panels = [
    {
      x: 92, title: 'HOW TO DUEL',
      lines: [
        '• Play a card into your empty lane (3 lanterns/turn).',
        '• Empty opposing lane → strike the hero for its value.',
        '• Occupied lane → clash: both cards take the other\'s value.',
        '• Same suit twice = RESONANCE +2. Ascending = CHAIN +2.',
        '• Lane cards attack each turn: opposing card, else the hero.',
        '• Shield, burn, freeze, leech, heal, draw — read the pill.',
        '• First hero to 0 HP falls. You have 30, so does he.',
      ],
    },
    {
      x: 668, title: 'CONTROLS',
      lines: [
        'Mouse: click a card, then click a glowing lane.',
        'Keys: 1-5 select card • Q / W / E play into lane 1 / 2 / 3',
        'Space (or the END TURN button) ends your turn.',
        'Enter starts • R plays again • M mutes sound • Esc deselects.',
        'The red NEXT card is what the Warden will play.',
        'Combo hints appear under the banner each turn.',
      ],
    },
  ];
  for (const panel of panels) {
    ctx.save();
    roundRectPath(ctx, panel.x, 404, 520, 186, 16);
    ctx.fillStyle = 'rgba(18,10,24,0.82)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffd98a';
    ctx.stroke();
    text(ctx, panel.title, panel.x + 260, 432, '900 21px Georgia, serif', '#ffd98a');
    panel.lines.forEach((line, i) => {
      text(ctx, line, panel.x + 26, 456 + i * 20, '700 15.5px Georgia, serif', '#f7ead2', 'left');
    });
    ctx.restore();
  }
  const b = START_RECT;
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, '#e07b1e');
  grad.addColorStop(1, '#9c4410');
  ctx.save();
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.fillStyle = grad;
  ctx.shadowColor = '#ffb03c';
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd98a';
  ctx.stroke();
  text(ctx, '▶  START DUEL  (Enter)', b.x + b.w / 2, b.y + b.h / 2 + 1, '900 25px Georgia, serif', '#ffffff');
  ctx.restore();
  drawEffects(ctx, state);
}

export function drawEndScreen(ctx, state, grade) {
  drawDuel(ctx, state);
  const win = state.phase === 'win';
  ctx.save();
  ctx.fillStyle = win ? 'rgba(40,22,4,0.55)' : 'rgba(6,10,24,0.68)';
  ctx.fillRect(0, 0, 1280, 720);
  // Panel.
  roundRectPath(ctx, 340, 118, 600, 470, 24);
  ctx.fillStyle = win ? 'rgba(46,26,10,0.94)' : 'rgba(14,20,38,0.94)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = win ? '#ffd98a' : '#7fa8d9';
  ctx.shadowColor = win ? '#ffb03c' : '#2b4a7a';
  ctx.shadowBlur = 30;
  ctx.stroke();
  ctx.shadowBlur = 0;
  text(ctx, win ? '🏆 VICTORY!' : '🌑 DEFEAT', 640, 182, '900 64px Georgia, serif', win ? '#ffd98a' : '#a8c8ee');
  text(ctx, win ? 'The Warden falls. The last lantern is yours.' : 'The lanterns go dark… this time.',
    640, 232, 'italic 800 20px Georgia, serif', win ? '#ffe9bd' : '#c9d9ee');
  if (win) {
    ctx.beginPath(); ctx.arc(640, 306, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#9c4410'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffd98a'; ctx.stroke();
    text(ctx, grade, 640, 308, '900 52px Georgia, serif', '#ffffff');
    text(ctx, 'GRADE', 640, 362, '900 14px Georgia, serif', '#ffd98a');
  } else {
    // Cracked lantern, its glow nearly out.
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawLantern(ctx, 640, 310, 1.15, '#33415e', state.time);
    ctx.restore();
    ctx.strokeStyle = 'rgba(220,235,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(622, 272); ctx.lineTo(640, 300); ctx.lineTo(628, 322); ctx.lineTo(648, 348);
    ctx.stroke();
  }
  const rows = [
    ['Turns', String(state.turn)],
    ['Damage dealt', String(state.stats.damageDealt)],
    ['Damage taken', String(state.stats.damageTaken)],
    ['Combos triggered', String(state.stats.combos)],
    ['Clashes won', String(state.stats.clashesWon)],
    [win ? 'Your HP left' : 'Warden HP left', String(win ? state.player.hp : state.warden.hp)],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 460 + col * 180;
    const cy = 412 + row * 62;
    text(ctx, value, cx, cy, '900 32px Georgia, serif', '#ffffff');
    text(ctx, label.toUpperCase(), cx, cy + 26, '800 12.5px Georgia, serif', win ? '#ffd98a' : '#a8c8ee');
  });
  const b = AGAIN_RECT;
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, win ? '#e07b1e' : '#3a5a8c');
  grad.addColorStop(1, win ? '#9c4410' : '#22385c');
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = win ? '#ffd98a' : '#a8c8ee';
  ctx.stroke();
  text(ctx, '↻  PLAY AGAIN  (R)', b.x + b.w / 2, b.y + b.h / 2 + 1, '900 24px Georgia, serif', '#ffffff');
  ctx.restore();
  drawEffects(ctx, state);
}

export { SUITS };
