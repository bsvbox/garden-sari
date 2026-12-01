// Sari's Garden — render: everything the player sees, drawn on one canvas.
// The garden is the hero; panels stay tidy so the beds read at a glance.

import { CANVAS_W, CANVAS_H, CROPS, CROP_IDS, SEASONS, TOOLS, TOOL_IDS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS } from './config.js';
import { seasonOf, dayInSeason, yearOf, unlockedCrops, questLabel, questKey, score } from './state.js';
import { plotStage } from './world.js';
import {
  TOP_BAR, LEFT_BAR, RIGHT_BAR, GARDEN, GRID_X, GRID_Y,
  POND, MESSAGE_BAR, SHOP, SHOP_CLOSE, SUMMARY, SUMMARY_OK, SHOP_BTN,
  END_DAY_BTN, SOUND_BTN, plotRect, toolRect, seedRowRect, shopTabRect,
  shopRowRect, shopBuyRect, shopBuy5Rect, inRect,
} from './layout.js';
import { isMuted } from './audio.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, r, fill, stroke) {
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn by crop and growth stage (0 seed, 1 sprout, 2 growing, 3 ripe).
export function drawPlant(ctx, cropId, stage, cx, cy, s, t) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t / 500 + cx) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#f5e6c8';
    for (const [dx, dy] of [[-8, 4], [6, -2], [0, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx, cy + 6, s * 0.32, -0.7 + sway * 0.01, crop.leaf);
    leaf(ctx, cx, cy + 6, s * 0.32, -2.4 - sway * 0.01, crop.leaf);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(cx, cy - 4);
    ctx.stroke();
    return;
  }
  // Stages 2 and 3 share the body; stage 3 adds fruit.
  const full = stage === 3;
  if (cropId === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.quadraticCurveTo(cx + sway, cy - 6, cx + sway, cy - (full ? 30 : 18));
    ctx.stroke();
    leaf(ctx, cx, cy - 2, s * 0.3, -0.9, crop.leaf);
    if (full) {
      ctx.fillStyle = crop.color;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + sway + Math.cos(a) * 11, cy - 30 + Math.sin(a) * 11, 6, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath();
      ctx.arc(cx + sway, cy - 30, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (cropId === 'corn') {
    for (const dx of [-10, 0, 10]) {
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + 14);
      ctx.lineTo(cx + dx + sway, cy - (full ? 26 : 12));
      ctx.stroke();
    }
    if (full) {
      ctx.fillStyle = crop.color;
      for (const dx of [-10, 10]) {
        rr(ctx, cx + dx - 4 + sway, cy - 14, 8, 16, 4);
        ctx.fill();
      }
    }
    return;
  }
  if (cropId === 'pumpkin') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 10);
    ctx.quadraticCurveTo(cx, cy - 2, cx + 16, cy + 10);
    ctx.stroke();
    leaf(ctx, cx - 8, cy + 2, s * 0.28, -0.8, crop.leaf);
    leaf(ctx, cx + 8, cy + 2, s * 0.28, -2.3, crop.leaf);
    if (full) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(cx - 8, cy + 8, 13, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 10, cy + 9, 11, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a34d12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 1);
      ctx.lineTo(cx - 8, cy + 16);
      ctx.moveTo(cx + 10, cy + 1);
      ctx.lineTo(cx + 10, cy + 16);
      ctx.stroke();
    }
    return;
  }
  // Bushy crops: tomato, strawberry, chili, lettuce, carrot.
  const bushR = full ? 24 : 16;
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.arc(cx - 10 + sway, cy + 2, bushR * 0.62, 0, Math.PI * 2);
  ctx.arc(cx + 10 + sway, cy + 2, bushR * 0.62, 0, Math.PI * 2);
  ctx.arc(cx + sway, cy - 8, bushR * 0.66, 0, Math.PI * 2);
  ctx.fill();
  if (cropId === 'carrot' && full) {
    ctx.fillStyle = crop.color;
    for (const dx of [-8, 4]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5, cy + 8);
      ctx.lineTo(cx + dx + 5, cy + 8);
      ctx.lineTo(cx + dx, cy + 18);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (cropId === 'lettuce' && full) {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx + sway, cy + 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6db33f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + sway, cy + 4, 9, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  if ((cropId === 'tomato' || cropId === 'strawberry' || cropId === 'chili') && full) {
    ctx.fillStyle = crop.color;
    const spots = cropId === 'chili'
      ? [[-12, 2, 4, 9], [2, -6, 4, 9], [10, 6, 4, 9]]
      : [[-12, 0], [4, -10], [12, 4]];
    for (const [dx, dy, w, h] of spots) {
      if (cropId === 'chili') {
        ctx.save();
        ctx.translate(cx + dx + sway, cy + dy);
        ctx.rotate(0.5);
        ctx.beginPath();
        ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(cx + dx + sway, cy + dy, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (full) {
    // ripe sparkle
    ctx.fillStyle = 'rgba(255,255,200,0.9)';
    const tw = 0.5 + 0.5 * Math.sin(t / 200 + cx);
    ctx.beginPath();
    ctx.arc(cx + 18 + sway, cy - 16, 2 + tw, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeed(ctx, cx, cy, t) {
  ctx.strokeStyle = '#2f7a1e';
  ctx.lineWidth = 3;
  for (const a of [-0.6, -0.2, 0.2, 0.6]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx + Math.sin(a) * 10, cy - 4, cx + Math.sin(a) * 16, cy - 14 - Math.abs(Math.sin(t / 300)) * 2);
    ctx.stroke();
  }
  text(ctx, '!', cx, cy - 20, 16, '#c22e1f');
}

function drawPond(ctx, t) {
  panel(ctx, POND, '#7ec8e3', '#4a90b8');
  ctx.fillStyle = '#4a90b8';
  for (let i = 0; i < 3; i++) {
    const x = POND.x + 30 + i * 55 + Math.sin(t / 600 + i) * 4;
    ctx.beginPath();
    ctx.ellipse(x, POND.y + 26, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'Pond - refill can', POND.x + POND.w / 2, POND.y + 42, 12, '#123a52', 'center');
}

function drawGardener(ctx, x, y, tool, t) {
  // Sari, standing by the beds with her tool in hand.
  const bob = Math.sin(t / 700) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // body: green apron dress
  ctx.fillStyle = '#3f8f37';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.lineTo(16, 34);
  ctx.lineTo(-16, 34);
  ctx.closePath();
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -18, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.arc(0, -18, 8, Math.PI, 0);
  ctx.fill();
  // arm + tool in hand
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -2);
  ctx.lineTo(26, 8);
  ctx.stroke();
  if (tool === 'can') {
    ctx.fillStyle = '#5b8dd9';
    rr(ctx, 22, -6, 22, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#3a6bb0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(44, 0);
    ctx.lineTo(56, 10);
    ctx.stroke();
    ctx.fillStyle = '#7ec8e3';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(56 + i * 3, 16 + ((t / 40 + i * 9) % 12), 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCursor(ctx, input, tool) {
  const { x, y } = input.mouse;
  if (x < 0) return;
  ctx.save();
  if (tool === 'can') {
    ctx.fillStyle = '#5b8dd9';
    rr(ctx, x - 4, y - 18, 26, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#3a6bb0';
    ctx.fillRect(x + 20, y - 14, 12, 4);
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath();
    ctx.arc(x + 34, y + 2, 3, 0, Math.PI * 2);
    ctx.arc(x + 28, y + 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'trowel') {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12, y - 14);
    ctx.stroke();
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 14);
    ctx.lineTo(x + 22, y - 8);
    ctx.lineTo(x + 16, y - 2);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'spray') {
    ctx.fillStyle = '#7a4a9b';
    rr(ctx, x - 5, y - 12, 12, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#9b7ec2';
    ctx.fillRect(x - 2, y - 18, 6, 6);
  } else if (tool === 'fertilizer') {
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.arc(x, y - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x - 8 + i * 4, y + 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#5a3d1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + 14, y);
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x, y + 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShop(ctx, game) {
  const st = game.state;
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, SHOP, '#fff8e7', '#8a6d3b');
  text(ctx, 'Seed & Market Shop', SHOP.x + 20, SHOP.y + 28, 22, '#5a3d1e');
  text(ctx, 'X', SHOP_CLOSE.x + 16, SHOP_CLOSE.y + 17, 18, '#5a3d1e', 'center');
  const tabs = ['Seeds', 'Sell harvest', 'Tools'];
  tabs.forEach((label, i) => {
    const r = shopTabRect(i);
    const active = game.shopTab === ['seeds', 'sell', 'tools'][i];
    panel(ctx, r, active ? '#7ec850' : '#e8dcc0', active ? '#4d9b3a' : '#b8a888');
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 14, active ? '#ffffff' : '#5a3d1e', 'center');
  });
  text(ctx, `Coins: ${st.coins}`, SHOP.x + SHOP.w - 58, SHOP.y + 28, 16, '#5a3d1e', 'right');
  if (game.shopTab === 'seeds') {
    unlockedCrops(st.level).forEach((id, i) => {
      const r = shopRowRect(i);
      const c = CROPS[id];
      panel(ctx, r, '#ffffff', '#d8cbb0');
      drawPlant(ctx, id, 3, r.x + 24, r.y + 19, 30, 0);
      text(ctx, c.name, r.x + 56, r.y + 12, 15, '#3a2c14');
      text(ctx, `${c.days}d · sells ${c.sell} · ${seasonFitText(c)}`, r.x + 56, r.y + 28, 11, '#8a7a5a');
      text(ctx, `Owned: ${st.seeds[id] ?? 0}`, r.x + 300, r.y + 19, 13, '#5a3d1e');
      panel(ctx, shopBuyRect(i), '#7ec850', '#4d9b3a');
      text(ctx, `Buy ${c.seed}`, shopBuyRect(i).x + 30, shopBuyRect(i).y + 15, 12, '#fff', 'center');
      panel(ctx, shopBuy5Rect(i), '#5b8dd9', '#3a6bb0');
      text(ctx, `x5 ${c.seed * 5}`, shopBuy5Rect(i).x + 30, shopBuy5Rect(i).y + 15, 12, '#fff', 'center');
    });
    text(ctx, 'Locked crops unlock as your garden levels up.', SHOP.x + 20, SHOP.y + SHOP.h - 24, 12, '#8a7a5a');
  } else if (game.shopTab === 'sell') {
    const ids = CROP_IDS.filter((id) => (st.harvest[id] ?? 0) > 0);
    if (ids.length === 0) {
      text(ctx, 'Basket is empty — harvest ripe crops first!', SHOP.x + 20, SHOP.y + 150, 15, '#8a7a5a');
    }
    ids.forEach((id, i) => {
      const r = shopRowRect(i);
      const c = CROPS[id];
      panel(ctx, r, '#ffffff', '#d8cbb0');
      drawPlant(ctx, id, 3, r.x + 24, r.y + 19, 30, 0);
      text(ctx, c.name, r.x + 56, r.y + 12, 15, '#3a2c14');
      text(ctx, `Sells for ${c.sell} each`, r.x + 56, r.y + 28, 11, '#8a7a5a');
      text(ctx, `In basket: ${st.harvest[id]}`, r.x + 300, r.y + 19, 13, '#5a3d1e');
      panel(ctx, shopBuyRect(i), '#7ec850', '#4d9b3a');
      text(ctx, `Sell ${c.sell}`, shopBuyRect(i).x + 30, shopBuyRect(i).y + 15, 12, '#fff', 'center');
      panel(ctx, shopBuy5Rect(i), '#e07b39', '#b85a1e');
      text(ctx, 'Sell all', shopBuy5Rect(i).x + 30, shopBuy5Rect(i).y + 15, 12, '#fff', 'center');
    });
  } else {
    const r = shopRowRect(0);
    panel(ctx, r, '#ffffff', '#d8cbb0');
    text(ctx, 'Fertilizer', r.x + 20, r.y + 12, 15, '#3a2c14');
    text(ctx, '+50% growth for 2 days on one plot', r.x + 20, r.y + 28, 11, '#8a7a5a');
    text(ctx, `Owned: ${st.fertilizer}`, r.x + 300, r.y + 19, 13, '#5a3d1e');
    panel(ctx, shopBuyRect(0), '#7ec850', '#4d9b3a');
    text(ctx, 'Buy 15', shopBuyRect(0).x + 30, shopBuyRect(0).y + 15, 12, '#fff', 'center');
    panel(ctx, shopBuy5Rect(0), '#5b8dd9', '#3a6bb0');
    text(ctx, 'x5 75', shopBuy5Rect(0).x + 30, shopBuy5Rect(0).y + 15, 12, '#fff', 'center');
    text(ctx, 'Use the Fertilizer tool (5) and click a planted plot.', SHOP.x + 20, SHOP.y + 170, 13, '#8a7a5a');
  }
}

function seasonFitText(crop) {
  const good = Object.entries(crop.fit).filter(([, v]) => v >= 1).map(([s]) => s);
  return `Best: ${good.join('/')}`;
}

function drawSummary(ctx, game) {
  const log = game.state.dayLog;
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, SUMMARY, '#fff8e7', '#8a6d3b');
  text(ctx, `Day ${log.day} done - good night, gardener`, SUMMARY.x + 20, SUMMARY.y + 30, 20, '#5a3d1e');
  const lines = [
    `Crops grew a stage: ${log.grew}`,
    log.rained ? 'Rain watered every plot (+45 water)' : 'No rain — remember to water',
    `New weeds sprouted: ${log.weeds}`,
    `Aphids moved in: ${log.pests}`,
    `Tomorrow: ${log.season}, ${log.weather}`,
    `Coins: ${game.state.coins} · Score: ${score(game.state)}`,
  ];
  lines.forEach((line, i) => text(ctx, line, SUMMARY.x + 20, SUMMARY.y + 80 + i * 32, 15, '#3a2c14'));
  panel(ctx, SUMMARY_OK, '#7ec850', '#4d9b3a');
  text(ctx, 'Start the day', SUMMARY_OK.x + 70, SUMMARY_OK.y + 21, 15, '#fff', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const r = { x: 340, y: 120, w: 600, h: 480 };
  panel(ctx, r, '#fff8e7', '#8a6d3b');
  text(ctx, 'How to play', r.x + 20, r.y + 30, 22, '#5a3d1e');
  const lines = [
    '1 Pick a seed in the left panel, then click a plot to plant it.',
    '2 Water with the can (2). Dry soil grows crops half as fast.',
    '3 Harvest ripe crops with the Hand (1) — they go to your basket.',
    '4 Sell the harvest in the Shop (S) to earn coins for more seeds.',
    '5 Pull weeds with the Trowel (3); spray aphids with (4).',
    '6 Feed a plot with Fertilizer (5) for +50% growth, 2 days.',
    '7 Click the Pond to refill the watering can, free.',
    '8 End the Day (E) when done: crops grow overnight, rain helps,',
    '   weeds and aphids may appear. Seasons change every 7 days —',
    '   each crop has seasons it loves and seasons it hates.',
    '9 Level up by harvesting to unlock Chili, Sunflower, Corn',
    '   and Pumpkin. Finish daily quests for bonus coins.',
    '',
    'Press Esc to close this panel.',
  ];
  lines.forEach((line, i) => text(ctx, line, r.x + 20, r.y + 66 + i * 26, 14, '#3a2c14'));
}

export function render(ctx, game, input, t) {
  const st = game.state;
  const season = seasonOf(st.day);
  // Sky + grass background by season and weather.
  const sky = { Spring: ['#bfe8a8', '#e8f7d8'], Summer: ['#ffe9a8', '#fff6d8'], Autumn: ['#f7c98a', '#fbeed8'], Winter: ['#cfe0ee', '#eef4f8'] }[season];
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, sky[0]);
  g.addColorStop(1, sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = { Spring: '#8fce5f', Summer: '#a8c94a', Autumn: '#b98a4a', Winter: '#dfe9ee' }[season];
  ctx.fillRect(0, TOP_BAR.h, CANVAS_W, CANVAS_H - TOP_BAR.h);

  // Top bar.
  ctx.fillStyle = '#2f4a1e';
  ctx.fillRect(0, 0, CANVAS_W, TOP_BAR.h);
  text(ctx, "Sari's Garden", 16, 30, 24, '#ffe9a8');
  text(ctx, `Day ${st.day} · Year ${yearOf(st.day)}`, 250, 30, 15, '#ffffff');
  text(ctx, `${season} ${dayInSeason(st.day)}/${DAYS_PER_SEASON}`, 400, 30, 15, '#ffffff');
  text(ctx, st.weather === 'rain' ? 'Rainy' : st.weather === 'snow' ? 'Snowy' : st.weather === 'cloudy' ? 'Cloudy' : 'Sunny', 540, 30, 15, '#ffffff');
  text(ctx, `Coins ${st.coins}`, 700, 30, 16, '#ffd94d');
  text(ctx, `Level ${st.level}`, 830, 30, 15, '#ffffff');
  text(ctx, `Score ${score(st)}`, 950, 30, 15, '#ffffff');
  text(ctx, 'H = help', 1180, 30, 13, '#cfe8b8', 'right');

  // Left bar: tools + seeds + basket.
  panel(ctx, LEFT_BAR, 'rgba(255,248,231,0.94)', '#8a6d3b');
  text(ctx, 'Tools (1-5)', LEFT_BAR.x + 12, 84, 15, '#5a3d1e');
  TOOL_IDS.forEach((id, i) => {
    const r = toolRect(i);
    const active = game.selectedTool === id;
    panel(ctx, r, active ? '#7ec850' : '#ffffff', active ? '#2f7a1e' : '#d8cbb0');
    text(ctx, `${TOOLS[id].key} · ${TOOLS[id].name}`, r.x + 10, r.y + 13, 13, active ? '#fff' : '#3a2c14');
    if (id === 'can') text(ctx, `water ${st.canWater}/100`, r.x + 10, r.y + 29, 11, active ? '#e8f7d8' : '#8a7a5a');
    if (id === 'fertilizer') text(ctx, `owned ${st.fertilizer}`, r.x + 10, r.y + 29, 11, active ? '#e8f7d8' : '#8a7a5a');
  });
  text(ctx, 'Seed pouch - click to plant', LEFT_BAR.x + 12, 384, 13, '#5a3d1e');
  unlockedCrops(st.level).forEach((id, i) => {
    const r = seedRowRect(i);
    const selected = game.selectedSeed === id;
    panel(ctx, r, selected ? '#ffe9a8' : '#ffffff', selected ? '#d9a441' : '#d8cbb0');
    drawPlant(ctx, id, 0, r.x + 14, r.y + 13, 20, 0);
    text(ctx, `${CROPS[id].name} x${st.seeds[id] ?? 0}`, r.x + 28, r.y + 14, 12, '#3a2c14');
    text(ctx, `${CROPS[id].seed}c`, r.x + r.w - 8, r.y + 14, 12, '#8a7a5a', 'right');
  });
  const basketCount = Object.values(st.harvest).reduce((a, b) => a + b, 0);
  text(ctx, `Harvest basket: ${basketCount} crops`, LEFT_BAR.x + 12, 650, 13, '#5a3d1e');
  text(ctx, 'Sell them in the Shop (S)', LEFT_BAR.x + 12, 672, 11, '#8a7a5a');

  // Garden: beds.
  panel(ctx, GARDEN, 'rgba(120,90,40,0.18)', '#8a6d3b');
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const idx = row * GRID_COLS + col;
      const plot = st.plots[idx];
      const r = plotRect(col, row);
      const moist = plot.water / 100;
      const soil = plot.weed ? '#5a4a28' : `rgb(${Math.round(122 - moist * 40)},${Math.round(90 - moist * 22)},${Math.round(52 - moist * 12)})`;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = soil;
      ctx.fill();
      ctx.strokeStyle = '#6b4e26';
      ctx.lineWidth = 2;
      ctx.stroke();
      // water meter on the plot
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(r.x + 8, r.y + r.h - 10, r.w - 16, 4);
      ctx.fillStyle = '#4a90d9';
      ctx.fillRect(r.x + 8, r.y + r.h - 10, (r.w - 16) * moist, 4);
      if (plot.weed) drawWeed(ctx, r.x + r.w / 2, r.y + r.h / 2, t);
      else if (plot.crop) drawPlant(ctx, plot.crop, plotStage(plot), r.x + r.w / 2, r.y + r.h / 2 + 6, 40, t);
      if (plot.pest && plot.crop) {
        text(ctx, 'aphids!', r.x + r.w / 2, r.y + 14, 11, '#ff5a3c', 'center');
        ctx.fillStyle = '#3a2c14';
        for (const [dx, dy] of [[-14, -8], [10, -4], [0, 2]]) {
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2 + dx, r.y + 24 + dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (plot.fed > 0) {
        ctx.fillStyle = '#d9a441';
        ctx.beginPath();
        ctx.arc(r.x + r.w - 12, r.y + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (input.hoverPlot === idx) {
        rr(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }
  drawPond(ctx, t);
  drawGardener(ctx, 955, 632, game.selectedTool, t);
  // Message bar.
  panel(ctx, MESSAGE_BAR, 'rgba(255,248,231,0.94)', '#8a6d3b');
  const msg = Date.now() - st.messageAt < 9000 ? st.message : TOOLS[game.selectedTool].hint;
  text(ctx, msg, MESSAGE_BAR.x + 12, MESSAGE_BAR.y + 27, 13, '#3a2c14');
  // Weather dressing.
  if (st.weather === 'rain') {
    ctx.strokeStyle = 'rgba(90,140,200,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + t / 8) % CANVAS_W;
      const y = (i * 53 + t / 5) % CANVAS_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  }
  if (st.weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 113 + t / 20) % CANVAS_W;
      const y = (i * 71 + t / 12) % CANVAS_H;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Right bar: season calendar + quests + buttons.
  panel(ctx, RIGHT_BAR, 'rgba(255,248,231,0.94)', '#8a6d3b');
  text(ctx, 'Season calendar', RIGHT_BAR.x + 12, 84, 15, '#5a3d1e');
  SEASONS.forEach((s, si) => {
    const y = 104 + si * 40;
    text(ctx, s, RIGHT_BAR.x + 12, y + 8, 12, '#3a2c14');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const cx = RIGHT_BAR.x + 78 + d * 21;
      const isCurrent = season === s && dayInSeason(st.day) === d + 1;
      const passed = seasonOf(st.day) === s ? d + 1 < dayInSeason(st.day) : SEASONS.indexOf(seasonOf(st.day)) > si;
      rr(ctx, cx, y, 18, 18, 4);
      ctx.fillStyle = isCurrent ? '#e07b39' : passed ? '#cfe8b8' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#b8a888';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (isCurrent) text(ctx, `${d + 1}`, cx + 9, y + 10, 10, '#fff', 'center');
    }
  });
  text(ctx, 'Today\'s quests', RIGHT_BAR.x + 12, 280, 15, '#5a3d1e');
  st.quests.forEach((q, i) => {
    const y = 304 + i * 52;
    const prog = Math.min(q.n, game.state.questProgress[questKey(q)] ?? 0);
    text(ctx, (q.done ? '✓ ' : '') + questLabel(q), RIGHT_BAR.x + 12, y, 12, q.done ? '#2f7a1e' : '#3a2c14');
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(RIGHT_BAR.x + 12, y + 10, 180, 8);
    ctx.fillStyle = '#7ec850';
    ctx.fillRect(RIGHT_BAR.x + 12, y + 10, 180 * (prog / q.n), 8);
    text(ctx, `${prog}/${q.n} · +${q.reward}c`, RIGHT_BAR.x + 12, y + 32, 11, '#8a7a5a');
  });
  panel(ctx, SHOP_BTN, '#e07b39', '#b85a1e');
  text(ctx, 'Shop (S)', SHOP_BTN.x + SHOP_BTN.w / 2, SHOP_BTN.y + 22, 16, '#fff', 'center');
  panel(ctx, END_DAY_BTN, '#5b8dd9', '#3a6bb0');
  text(ctx, 'End Day (E)', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 22, 16, '#fff', 'center');
  panel(ctx, SOUND_BTN, '#ffffff', '#d8cbb0');
  text(ctx, isMuted() ? 'Sound: off (M)' : 'Sound: on (M)', SOUND_BTN.x + SOUND_BTN.w / 2, SOUND_BTN.y + 21, 13, '#3a2c14', 'center');

  if (game.modal === 'shop') drawShop(ctx, game);
  if (game.modal === 'summary') drawSummary(ctx, game);
  if (game.modal === 'help') drawHelp(ctx);

  drawCursor(ctx, input, game.selectedTool);
}
