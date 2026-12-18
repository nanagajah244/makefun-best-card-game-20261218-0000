// Card rendering: huge numeral, huge suit shape in suit colour, lantern cost
// pips in the top corner and a 2-4 word effect line — legible at thumbnail size.
// Suits differ by colour AND shape: Ember triangle, Tide droplet, Thorn leaf,
// Star diamond. All art is drawn in code; there are no image files.
import { suitOf, effectOf } from './cards.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSuitShape(ctx, shape, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(20,10,4,0.55)';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.beginPath();
  if (shape === 'triangle') { // Ember
    ctx.moveTo(cx, cy - size * 0.62);
    ctx.lineTo(cx + size * 0.58, cy + size * 0.5);
    ctx.lineTo(cx - size * 0.58, cy + size * 0.5);
    ctx.closePath();
  } else if (shape === 'droplet') { // Tide
    ctx.moveTo(cx, cy - size * 0.66);
    ctx.bezierCurveTo(cx + size * 0.52, cy - size * 0.05, cx + size * 0.5, cy + size * 0.34, cx, cy + size * 0.58);
    ctx.bezierCurveTo(cx - size * 0.5, cy + size * 0.34, cx - size * 0.52, cy - size * 0.05, cx, cy - size * 0.66);
  } else if (shape === 'leaf') { // Thorn
    ctx.moveTo(cx - size * 0.5, cy + size * 0.55);
    ctx.bezierCurveTo(cx - size * 0.55, cy - size * 0.3, cx + size * 0.1, cy - size * 0.62, cx + size * 0.55, cy - size * 0.55);
    ctx.bezierCurveTo(cx + size * 0.5, cy + size * 0.25, cx - size * 0.05, cy + size * 0.55, cx - size * 0.5, cy + size * 0.55);
  } else { // Star diamond
    ctx.moveTo(cx, cy - size * 0.68);
    ctx.lineTo(cx + size * 0.44, cy);
    ctx.lineTo(cx, cy + size * 0.68);
    ctx.lineTo(cx - size * 0.44, cy);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  // Inner highlight so the shape reads as a lit lantern glyph.
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - size * 0.14, cy - size * 0.16, size * 0.13, size * 0.2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCostPips(ctx, card, x, y, w) {
  // Lantern pips: filled = cost. A 0-cost card shows one hollow pip.
  const r = 7;
  const total = Math.max(1, card.cost);
  for (let i = 0; i < total; i++) {
    const px = x + w - 14 - i * 17;
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, y + 15, r, 0, Math.PI * 2);
    if (card.cost === 0) {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const grad = ctx.createRadialGradient(px - 2, y + 12, 1, px, y + 15, r + 3);
      grad.addColorStop(0, '#fff3c4');
      grad.addColorStop(0.6, '#ffb03c');
      grad.addColorStop(1, '#c25e10');
      ctx.fillStyle = grad;
      ctx.shadowColor = '#ffb03c';
      ctx.shadowBlur = 8;
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(card.cost === 0 ? 'FREE' : `${card.cost}`, x + w - 8, y + 36);
  ctx.restore();
}

// opts: { selected, playable, dim, telegraph, laneCard, tilt, lift, time }
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = suitOf(card);
  const effect = effectOf(card);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 + (opts.lift || 0));
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.translate(-w / 2, -h / 2);

  // Shadow + selection/telegraph glow.
  ctx.shadowColor = opts.selected ? '#ffd98a' : opts.telegraph ? '#ff5e4d' : 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = opts.selected || opts.telegraph ? 26 : 14;
  ctx.shadowOffsetY = 6;

  // Cream face with a suit-coloured frame.
  const face = ctx.createLinearGradient(0, 0, 0, h);
  face.addColorStop(0, '#fdf3da');
  face.addColorStop(0.55, '#f7e3ba');
  face.addColorStop(1, '#ecd3a0');
  roundRectPath(ctx, 0, 0, w, h, 12);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected || opts.telegraph ? 4 : 3;
  ctx.strokeStyle = opts.telegraph ? '#ff5e4d' : suit.color;
  ctx.stroke();
  roundRectPath(ctx, 5, 5, w - 10, h - 10, 9);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(90,55,20,0.45)';
  ctx.stroke();

  // Header band in the suit's deep colour.
  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, 12);
  ctx.clip();
  const band = ctx.createLinearGradient(0, 0, w, 0);
  band.addColorStop(0, suit.deep);
  band.addColorStop(1, suit.color);
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, w, h * 0.3);
  ctx.restore();

  // Huge value numeral, top-left, white on the band.
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(h * 0.27)}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 3;
  ctx.fillText(String(card.value), 9, h * 0.155);
  ctx.shadowBlur = 0;
  drawCostPips(ctx, card, 0, 0, w);

  // Huge suit shape in the middle.
  const shapeSize = h * 0.3;
  ctx.save();
  ctx.shadowColor = suit.glow;
  ctx.shadowBlur = opts.selected ? 22 : 10;
  drawSuitShape(ctx, suit.shape, w / 2, h * 0.52, shapeSize, suit.color);
  ctx.restore();

  // Suit name + card name.
  ctx.textAlign = 'center';
  ctx.fillStyle = suit.deep;
  ctx.font = `800 ${Math.max(11, Math.round(h * 0.085))}px Georgia, serif`;
  ctx.fillText(suit.name.toUpperCase(), w / 2, h * 0.745);
  ctx.fillStyle = '#4a2f14';
  ctx.font = `italic 700 ${Math.max(9, Math.round(h * (w < 84 ? 0.068 : 0.078)))}px Georgia, serif`;
  ctx.fillText(card.name, w / 2, h * 0.82);

  // Effect pill along the bottom.
  const pillH = Math.max(19, h * 0.13);
  roundRectPath(ctx, 7, h - pillH - 7, w - 14, pillH, pillH / 2);
  ctx.fillStyle = suit.deep;
  ctx.fill();
  ctx.fillStyle = '#ffeec9';
  ctx.font = `800 ${Math.max(10.5, Math.round(h * 0.082))}px Georgia, serif`;
  ctx.fillText(w < 84 ? effect.label : effect.line, w / 2, h - pillH / 2 - 6);

  if (opts.dim) {
    roundRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = 'rgba(24,16,30,0.52)';
    ctx.fill();
  }

  // Lane health badge: remaining HP after clashes, heart-red.
  if (opts.laneCard) {
    const bx = w - 4;
    const by = h * 0.34;
    ctx.beginPath();
    ctx.arc(bx, by, 15, 0, Math.PI * 2);
    ctx.fillStyle = card.hp <= 2 ? '#c22e2e' : '#8c2b3a';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffe9bd';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, card.hp)), bx, by + 1);
    ctx.font = '700 8px Georgia, serif';
    ctx.fillText('HP', bx, by + 24);
  }

  if (card.frozen) {
    roundRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = 'rgba(120,200,255,0.34)';
    ctx.fill();
    ctx.fillStyle = '#eaf7ff';
    ctx.font = `900 ${Math.max(13, Math.round(h * 0.11))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = '#2b7fb8';
    ctx.shadowBlur = 6;
    ctx.fillText('❄ FROZEN', w / 2, h * 0.44);
    ctx.shadowBlur = 0;
  }

  if (opts.telegraph) {
    // Red NEXT pill stamped under the header band, clear of numeral and pips.
    roundRectPath(ctx, w / 2 - 31, h * 0.285, 62, 21, 10);
    ctx.fillStyle = '#c22e2e';
    ctx.shadowColor = '#ff5e4d';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼ NEXT', w / 2, h * 0.285 + 11);
  }
  ctx.restore();
}

// Face-down card back (deck piles): lantern sigil on deep indigo.
export function drawCardBack(ctx, x, y, w, h, count = null) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#2b1c4d');
  grad.addColorStop(1, '#170f2e');
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#c792ff';
  ctx.stroke();
  roundRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 8);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,217,138,0.65)';
  ctx.stroke();
  // Lantern sigil.
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.shadowColor = '#ffb03c';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(w, h) * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb03c';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.22, cy - h * 0.3);
  ctx.lineTo(cx + w * 0.22, cy - h * 0.3);
  ctx.moveTo(cx - w * 0.22, cy + h * 0.3);
  ctx.lineTo(cx + w * 0.22, cy + h * 0.3);
  ctx.stroke();
  if (count !== null) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText(String(count), cx, cy + 1);
  }
  ctx.restore();
}
