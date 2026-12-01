// Sari's Garden — input: mouse and keyboard. Converts screen pixels to
// logical canvas coordinates, hit-tests the layout, and applies the tools.

import { TOOLS, TOOL_IDS, CROPS } from './config.js';
import { unlockedCrops } from './state.js';
import { plantSeed, waterPlot, harvestPlot, pullWeed, sprayPest, feedPlot, refillCan, plotStage } from './world.js';
import { buySeed, sellHarvest, buyFertilizer } from './state.js';
import {
  LEFT_BAR, RIGHT_BAR, POND, SHOP, SHOP_CLOSE, SUMMARY, SUMMARY_OK,
  SHOP_BTN, END_DAY_BTN, SOUND_BTN, plotAt, inRect, toolRect, seedRowRect,
  shopTabRect, shopRowRect, shopBuyRect, shopBuy5Rect,
} from './layout.js';
import { sfx, toggleMusic, setMuted, isMuted } from './audio.js';

export function createInput(canvas, game) {
  const input = {
    mouse: { x: -1, y: -1, down: false },
    hoverPlot: -1,
  };

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (1280 / r.width),
      y: (e.clientY - r.top) * (720 / r.height),
    };
  }

  function selectSeed(cropId) {
    if (CROPS[cropId].unlock > game.state.level) return;
    game.selectedSeed = cropId;
    game.selectedTool = 'hand';
    sfx.click();
  }

  function applyToolToPlot(idx) {
    const st = game.state;
    if (idx < 0) return;
    const plot = st.plots[idx];
    let ok = false;
    if (game.selectedTool === 'hand') {
      if (plot.crop && plot.growth >= 1) {
        ok = harvestPlot(st, idx);
        if (ok) sfx.harvest();
      } else if (!plot.crop && !plot.weed) {
        ok = plantSeed(st, idx, game.selectedSeed);
        if (ok) sfx.plant();
      } else if (plot.weed) {
        game.state.message = 'A weed blocks this plot — use the Trowel (3)';
        game.state.messageAt = Date.now();
      }
    } else if (game.selectedTool === 'can') {
      ok = waterPlot(st, idx);
      if (ok) sfx.water();
    } else if (game.selectedTool === 'trowel') {
      ok = pullWeed(st, idx);
      if (ok) sfx.weed();
    } else if (game.selectedTool === 'spray') {
      ok = sprayPest(st, idx);
      if (ok) sfx.spray();
    } else if (game.selectedTool === 'fertilizer') {
      ok = feedPlot(st, idx);
      if (ok) sfx.plant();
    }
    if (!ok && game.selectedTool !== 'hand') sfx.error();
    if (ok) game.saveSoon();
  }

  function clickShopTab(tab) {
    game.shopTab = tab;
    sfx.click();
  }

  function clickShopRow(i, buy5) {
    const st = game.state;
    if (game.shopTab === 'seeds') {
      const ids = unlockedCrops(st.level);
      const id = ids[i];
      if (!id) return;
      const ok = buySeed(st, id, buy5 ? 5 : 1);
      if (ok) sfx.coin();
      else sfx.error();
    } else if (game.shopTab === 'sell') {
      const ids = Object.keys(st.harvest).filter((id) => (st.harvest[id] ?? 0) > 0);
      const id = ids[i];
      if (!id) return;
      const gain = sellHarvest(st, id, buy5 ? 99 : 1);
      if (gain > 0) sfx.coin();
      else sfx.error();
    } else {
      if (buyFertilizer(st, buy5 ? 5 : 1)) sfx.coin();
      else sfx.error();
    }
    game.saveSoon();
  }

  function onClick(p) {
    const st = game.state;
    // A modal is open: only its buttons answer.
    if (game.modal === 'shop') {
      if (inRect(SHOP_CLOSE, p.x, p.y)) { game.modal = null; sfx.click(); return; }
      for (let i = 0; i < 3; i++) {
        if (inRect(shopTabRect(i), p.x, p.y)) { clickShopTab(['seeds', 'sell', 'tools'][i]); return; }
      }
      for (let i = 0; i < 8; i++) {
        if (inRect(shopBuyRect(i), p.x, p.y)) { clickShopRow(i, false); return; }
        if (inRect(shopBuy5Rect(i), p.x, p.y)) { clickShopRow(i, true); return; }
      }
      return;
    }
    if (game.modal === 'summary') {
      if (inRect(SUMMARY_OK, p.x, p.y)) { game.modal = null; sfx.click(); }
      return;
    }
    if (game.modal === 'help') {
      game.modal = null;
      return;
    }
    // Tool buttons.
    for (let i = 0; i < TOOL_IDS.length; i++) {
      if (inRect(toolRect(i), p.x, p.y)) {
        game.selectedTool = TOOL_IDS[i];
        sfx.click();
        return;
      }
    }
    // Seed inventory rows pick the planting seed.
    const seeds = unlockedCrops(st.level);
    for (let i = 0; i < seeds.length; i++) {
      if (inRect(seedRowRect(i), p.x, p.y)) { selectSeed(seeds[i]); return; }
    }
    // Right-bar buttons.
    if (inRect(SHOP_BTN, p.x, p.y)) { game.modal = 'shop'; game.shopTab = 'seeds'; sfx.click(); return; }
    if (inRect(END_DAY_BTN, p.x, p.y)) { game.requestEndDay(); return; }
    if (inRect(SOUND_BTN, p.x, p.y)) {
      setMuted(!isMuted());
      sfx.click();
      return;
    }
    // The pond refills the watering can.
    if (inRect(POND, p.x, p.y)) {
      if (refillCan(st)) sfx.water();
      else sfx.error();
      return;
    }
    // A garden plot takes the selected tool.
    const idx = plotAt(p.x, p.y);
    if (idx >= 0) applyToolToPlot(idx);
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.hoverPlot = plotAt(p.x, p.y);
    if (input.mouse.down && game.selectedTool === 'can' && game.modal === null) {
      applyToolToPlot(input.hoverPlot);
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    onClick(p);
  });
  window.addEventListener('pointerup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { game.modal = null; return; }
    if (e.key === 'm' || e.key === 'M') { setMuted(!isMuted()); return; }
    if (game.modal) return;
    const toolIndex = ['1', '2', '3', '4', '5'].indexOf(e.key);
    if (toolIndex >= 0) {
      game.selectedTool = TOOL_IDS[toolIndex];
      sfx.click();
      return;
    }
    if (e.key === 's' || e.key === 'S') { game.modal = 'shop'; game.shopTab = 'seeds'; return; }
    if (e.key === 'e' || e.key === 'E') { game.requestEndDay(); return; }
    if (e.key === 'h' || e.key === 'H') { game.modal = 'help'; return; }
  });

  return input;
}
