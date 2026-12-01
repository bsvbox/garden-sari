// Sari's Garden — the garden grid: what a click on a plot does.
// Every action returns true when it did something, so the caller can play
// the right sound and refresh the save.

import { CROPS, WATER_USE, CAN_CAPACITY } from './config.js';
import { bumpQuest, levelFor } from './state.js';

export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.66) return 2;
  if (plot.growth >= 0.3) return 1;
  return 0;
}

export function plantSeed(state, idx, cropId) {
  const plot = state.plots[idx];
  if (!plot || plot.crop || plot.weed) return false;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    state.message = `No ${CROPS[cropId].name} seeds left — buy more in the Shop`;
    state.messageAt = Date.now();
    return false;
  }
  state.seeds[cropId]--;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = Math.max(plot.water, 45);
  plot.pest = false;
  state.totalPlanted++;
  bumpQuest(state, 'plant', null, 1);
  state.message = `Planted a ${CROPS[cropId].name} seed`;
  state.messageAt = Date.now();
  return true;
}

export function waterPlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return false;
  if (state.canWater < WATER_USE) {
    state.message = 'The can is empty — click the pond to refill it';
    state.messageAt = Date.now();
    return false;
  }
  if (plot.water >= 100) return false;
  state.canWater -= WATER_USE;
  plot.water = Math.min(100, plot.water + 45);
  state.totalWatered++;
  bumpQuest(state, 'water', null, 1);
  return true;
}

export function harvestPlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop || plot.growth < 1) return false;
  const cropId = plot.crop;
  let yieldN = 1;
  if (plot.pest) yieldN = 0; // aphids ate it: nothing left to pick
  state.harvest[cropId] = (state.harvest[cropId] ?? 0) + yieldN;
  state.totalHarvested += yieldN;
  state.xpHarvests += 1;
  const newLevel = levelFor(state.xpHarvests);
  if (newLevel > state.level) {
    state.level = newLevel;
    state.message = `Level ${newLevel}! New crops unlocked — check the Shop`;
  } else if (yieldN === 0) {
    state.message = 'Aphids ate this crop! Spray pests before they spread';
  } else {
    state.message = `Harvested a ${CROPS[cropId].name} (+1 basket)`;
  }
  state.messageAt = Date.now();
  bumpQuest(state, 'harvest', cropId, yieldN);
  state.plots[idx] = { crop: null, growth: 0, water: 40, weed: false, pest: false, fed: 0 };
  return true;
}

export function pullWeed(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  state.message = 'Weed pulled — the plot is clear to plant';
  state.messageAt = Date.now();
  return true;
}

export function sprayPest(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  state.message = 'Aphids shooed away — the crop is safe';
  state.messageAt = Date.now();
  return true;
}

export function feedPlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return false;
  if (state.fertilizer <= 0) {
    state.message = 'No fertilizer left — buy some in the Shop';
    state.messageAt = Date.now();
    return false;
  }
  if (plot.fed > 0) return false;
  state.fertilizer--;
  plot.fed = 2;
  state.message = 'Fertilizer spread — this crop grows 50% faster for 2 days';
  state.messageAt = Date.now();
  return true;
}

export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) return false;
  state.canWater = CAN_CAPACITY;
  state.message = 'Watering can refilled at the pond';
  state.messageAt = Date.now();
  return true;
}
