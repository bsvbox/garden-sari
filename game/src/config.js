// Sari's Garden — configuration: crops, seasons, tools, economy.
// All tuning lives here so the rest of the game reads data, not magic numbers.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Garden grid: 6 beds across, 5 plots down = 30 plots.
export const GRID_COLS = 6;
export const GRID_ROWS = 5;
export const PLOT = 96; // plot square size in px
export const PLOT_GAP = 10;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const SEASON_COLORS = {
  Spring: '#7ec850',
  Summer: '#f2b705',
  Autumn: '#e07b39',
  Winter: '#7fb3d5',
};

// Crops: days = days to mature at full water in a good season.
// seasonFit: 1.0 good, 0.55 neutral, 0.25 bad. Winter is hard for everything.
export const CROPS = {
  carrot:     { name: 'Carrot',     seed: 5,  sell: 12, days: 2, unlock: 1, fit: { Spring: 1, Summer: 1, Autumn: 1, Winter: 0.25 }, color: '#e8722a', leaf: '#4d9b3a' },
  lettuce:    { name: 'Lettuce',    seed: 6,  sell: 15, days: 2, unlock: 1, fit: { Spring: 1, Summer: 0.55, Autumn: 1, Winter: 0.25 }, color: '#8fce4d', leaf: '#5da53a' },
  tomato:     { name: 'Tomato',     seed: 10, sell: 28, days: 3, unlock: 1, fit: { Spring: 1, Summer: 1, Autumn: 0.55, Winter: 0.25 }, color: '#d9382b', leaf: '#3f8f37' },
  strawberry: { name: 'Strawberry', seed: 14, sell: 40, days: 4, unlock: 2, fit: { Spring: 1, Summer: 1, Autumn: 0.55, Winter: 0.25 }, color: '#e23b5e', leaf: '#3f8f37' },
  chili:      { name: 'Chili',      seed: 12, sell: 36, days: 3, unlock: 2, fit: { Spring: 0.55, Summer: 1, Autumn: 1, Winter: 0.25 }, color: '#c22e1f', leaf: '#4d9b3a' },
  sunflower:  { name: 'Sunflower',  seed: 8,  sell: 24, days: 3, unlock: 2, fit: { Spring: 0.55, Summer: 1, Autumn: 0.55, Winter: 0.25 }, color: '#f7c948', leaf: '#4d9b3a' },
  corn:       { name: 'Corn',       seed: 12, sell: 34, days: 4, unlock: 3, fit: { Spring: 0.55, Summer: 1, Autumn: 0.55, Winter: 0.25 }, color: '#f2d13d', leaf: '#5da53a' },
  pumpkin:    { name: 'Pumpkin',    seed: 18, sell: 55, days: 5, unlock: 4, fit: { Spring: 0.25, Summer: 0.55, Autumn: 1, Winter: 0.25 }, color: '#e07b1f', leaf: '#3f8f37' },
};
export const CROP_IDS = Object.keys(CROPS);

// Growth: a fully watered plot gains this much progress per day (1.0 = mature).
// Water below 30 halves growth; weeds block growth entirely.
export const GROWTH_PER_DAY = 1.0;
export const WATER_PER_DAY = 25; // soil dries this much overnight
export const WATER_USE = 12; // can water spent per watering
export const CAN_CAPACITY = 100;
export const RAIN_WATER = 45;

export const TOOLS = {
  hand:      { name: 'Hand',      key: '1', hint: 'Plant seeds, harvest ripe crops' },
  can:       { name: 'Watering can', key: '2', hint: 'Water a plot (hold to sprinkle)' },
  trowel:    { name: 'Trowel',    key: '3', hint: 'Pull weeds out of a plot' },
  spray:     { name: 'Bug spray', key: '4', hint: 'Shoo aphids off a crop' },
  fertilizer:{ name: 'Fertilizer', key: '5', hint: 'Feed a plot: +50% growth for 2 days' },
};
export const TOOL_IDS = Object.keys(TOOLS);

export const FERTILIZER_PRICE = 15;
export const FERTILIZER_BOOST = 1.5;
export const FERTILIZER_DAYS = 2;

export const WEED_SPAWN_PER_DAY = 2; // weeds that appear overnight (on empty plots)
export const PEST_CHANCE_PER_DAY = 0.12; // per mature crop

// Level thresholds: harvests needed to reach each level.
export const LEVEL_HARVESTS = { 2: 10, 3: 25, 4: 45, 5: 75 };
export const MAX_LEVEL = 5;

export const START_COINS = 200;
export const START_SEEDS = { carrot: 5, lettuce: 3, tomato: 2 };

// Quest templates: picked fresh each morning, three at a time.
export const QUESTS = [
  { kind: 'harvest', crop: 'tomato', n: 5, reward: 40 },
  { kind: 'harvest', crop: 'carrot', n: 8, reward: 35 },
  { kind: 'harvest', crop: 'lettuce', n: 6, reward: 30 },
  { kind: 'harvest', crop: 'strawberry', n: 4, reward: 50 },
  { kind: 'harvest', crop: 'pumpkin', n: 3, reward: 60 },
  { kind: 'water', n: 10, reward: 20 },
  { kind: 'water', n: 15, reward: 30 },
  { kind: 'earn', n: 100, reward: 25 },
  { kind: 'earn', n: 200, reward: 45 },
  { kind: 'plant', n: 8, reward: 20 },
];
