// Sari's Garden — game state: what a save holds, the economy, levels,
// quests and the day/season calendar. No drawing here, only rules.

import {
  CROPS, CROP_IDS, DAYS_PER_SEASON, SEASONS, START_COINS, START_SEEDS,
  LEVEL_HARVESTS, MAX_LEVEL, QUESTS, WEED_SPAWN_PER_DAY, PEST_CHANCE_PER_DAY,
  WATER_PER_DAY, RAIN_WATER, FERTILIZER_DAYS,
} from './config.js';
import { makeRng, pick, chance } from './rng.js';

export const SAVE_KEY = 'saris-garden-save-v1';

export function newPlot() {
  return { crop: null, growth: 0, water: 40, weed: false, pest: false, fed: 0 };
}

export function newState(seed) {
  const plots = [];
  for (let i = 0; i < 30; i++) plots.push(newPlot());
  return {
    seed: seed ?? Math.floor(Math.random() * 1e9),
    day: 1, // absolute day number, 1 = Spring day 1
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {}, // crop id -> count in the basket
    plots,
    canWater: 100,
    fertilizer: 2,
    level: 1,
    xpHarvests: 0, // lifetime harvests, drives level
    totalEarned: 0,
    totalHarvested: 0,
    totalWatered: 0,
    totalPlanted: 0,
    weather: 'sunny', // sunny | cloudy | rain | snow (snow in Winter)
    quests: [],
    questProgress: {},
    message: 'Welcome to Sari\'s Garden! Plant a seed, water it, harvest it.',
    messageAt: 0,
    dayLog: null, // summary shown at the end of a day
  };
}

export function seasonOf(day) {
  const idx = Math.floor((day - 1) / DAYS_PER_SEASON) % 4;
  return SEASONS[idx];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function yearOf(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * 4)) + 1;
}

export function levelFor(harvests) {
  let lvl = 1;
  for (let l = 2; l <= MAX_LEVEL; l++) {
    if (harvests >= LEVEL_HARVESTS[l]) lvl = l;
  }
  return lvl;
}

export function unlockedCrops(level) {
  return CROP_IDS.filter((id) => CROPS[id].unlock <= level);
}

export function rollWeather(state) {
  const rng = makeRng(state.seed + state.day * 7919);
  const season = seasonOf(state.day);
  const r = rng();
  if (season === 'Winter') {
    state.weather = r < 0.3 ? 'snow' : r < 0.6 ? 'cloudy' : 'sunny';
  } else if (r < 0.2) {
    state.weather = 'rain';
  } else if (r < 0.45) {
    state.weather = 'cloudy';
  } else {
    state.weather = 'sunny';
  }
}

export function newQuests(state) {
  const rng = makeRng(state.seed + state.day * 104729 + 13);
  const pool = QUESTS.filter((q) => {
    if (q.kind !== 'harvest') return true;
    return CROPS[q.crop].unlock <= state.level;
  });
  const picked = [];
  const used = new Set();
  while (picked.length < 3 && used.size < pool.length) {
    const q = pick(rng, pool);
    const key = q.kind + ':' + (q.crop ?? '') + ':' + q.n;
    if (used.has(key)) continue;
    used.add(key);
    picked.push({ ...q, done: false, claimed: false });
  }
  state.quests = picked;
  state.questProgress = {};
  for (const q of picked) state.questProgress[questKey(q)] = 0;
}

export function questKey(q) {
  return q.kind + ':' + (q.crop ?? '') + ':' + q.n;
}

export function questLabel(q) {
  if (q.kind === 'harvest') return `Harvest ${q.n} ${CROPS[q.crop].name}s`;
  if (q.kind === 'water') return `Water ${q.n} plots`;
  if (q.kind === 'earn') return `Earn ${q.n} coins from sales`;
  if (q.kind === 'plant') return `Plant ${q.n} seeds`;
  return 'Garden quest';
}

export function bumpQuest(state, kind, crop, amount) {
  for (const q of state.quests) {
    if (q.done) continue;
    if (q.kind !== kind) continue;
    if (crop && q.crop && q.crop !== crop) continue;
    const key = questKey(q);
    state.questProgress[key] = (state.questProgress[key] ?? 0) + amount;
    if (state.questProgress[key] >= q.n) {
      q.done = true;
      state.coins += q.reward;
      state.totalEarned += q.reward;
      state.message = `Quest done: ${questLabel(q)} (+${q.reward} coins)`;
      state.messageAt = Date.now();
    }
  }
}

export function buySeed(state, cropId, n) {
  const crop = CROPS[cropId];
  if (!crop || crop.unlock > state.level) return false;
  const cost = crop.seed * n;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + n;
  state.message = `Bought ${n} ${crop.name} seed${n > 1 ? 's' : ''} (-${cost} coins)`;
  state.messageAt = Date.now();
  return true;
}

export function sellHarvest(state, cropId, n) {
  const have = state.harvest[cropId] ?? 0;
  const sell = Math.min(n, have);
  if (sell <= 0) return 0;
  const gain = CROPS[cropId].sell * sell;
  state.harvest[cropId] = have - sell;
  state.coins += gain;
  state.totalEarned += gain;
  bumpQuest(state, 'earn', null, gain);
  state.message = `Sold ${sell} ${CROPS[cropId].name}${sell > 1 ? 's' : ''} (+${gain} coins)`;
  state.messageAt = Date.now();
  return gain;
}

export function buyFertilizer(state, n) {
  const cost = 15 * n;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.fertilizer += n;
  state.message = `Bought ${n} fertilizer (-${cost} coins)`;
  state.messageAt = Date.now();
  return true;
}

// Advance one night: grow crops, dry soil, spawn weeds/pests, roll weather,
// hand out fresh quests. Returns a summary for the day-end panel.
export function endDay(state) {
  const rng = makeRng(state.seed + state.day * 31 + 7);
  const season = seasonOf(state.day);
  let grew = 0;
  let withered = 0;
  let rained = state.weather === 'rain';
  for (const p of state.plots) {
    if (p.weed) continue; // weeds choke the plot
    if (!p.crop) continue;
    const crop = CROPS[p.crop];
    const fit = crop.fit[season];
    let rate = fit * (p.water >= 30 ? 1 : 0.5);
    if (p.fed > 0) rate *= 1.5;
    const before = p.growth;
    p.growth = Math.min(1, p.growth + (rate / crop.days));
    if (p.growth > before) grew++;
    if (p.fed > 0) p.fed--;
    // dry soil overnight; rain already watered during the day
    p.water = Math.max(0, p.water - WATER_PER_DAY);
  }
  // weeds on empty plots
  let weeds = 0;
  const empty = state.plots.map((p, i) => (p.crop === null && !p.weed ? i : -1)).filter((i) => i >= 0);
  for (let k = 0; k < WEED_SPAWN_PER_DAY && empty.length > 0; k++) {
    const idx = empty.splice(Math.floor(rng() * empty.length), 1)[0];
    state.plots[idx].weed = true;
    weeds++;
  }
  // aphids on mature crops
  let pests = 0;
  for (const p of state.plots) {
    if (p.crop && p.growth >= 1 && !p.pest && chance(rng, PEST_CHANCE_PER_DAY)) {
      p.pest = true;
      pests++;
    }
  }
  state.day++;
  rollWeather(state);
  if (state.weather === 'rain') {
    for (const p of state.plots) p.water = Math.min(100, p.water + RAIN_WATER);
    rained = true;
  }
  newQuests(state);
  state.dayLog = {
    day: state.day - 1,
    grew,
    weeds,
    pests,
    rained,
    season: seasonOf(state.day),
    weather: state.weather,
  };
  return state.dayLog;
}

export function score(state) {
  return state.totalEarned + state.totalHarvested * 10 + state.level * 100;
}

export function save(state) {
  try {
    const { message, messageAt, dayLog, ...rest } = state;
    localStorage.setItem(SAVE_KEY, JSON.stringify(rest));
  } catch {
    // storage may be unavailable; the game still plays
  }
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots) || data.plots.length !== 30) return null;
    const s = newState(data.seed);
    Object.assign(s, data);
    s.message = 'Welcome back to Sari\'s Garden!';
    s.messageAt = Date.now();
    return s;
  } catch {
    return null;
  }
}
