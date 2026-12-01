// Sari's Garden — main: the game loop, the wiring, and the screenshot
// scenes. Scenes are fixed saves the game's own code renders, so a
// screenshot always shows the garden at its most complete.

import { CANVAS_W, CANVAS_H } from './config.js';
import { newState, load, save, endDay, rollWeather, newQuests, seasonOf } from './state.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { sfx, startMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const sceneName = params.get('scene');
const seedParam = Number(params.get('seed') ?? 1);

const game = {
  state: null,
  selectedTool: 'can',
  selectedSeed: 'carrot',
  shopTab: 'seeds',
  modal: null,
  saveTimer: null,
  saveSoon() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => save(this.state), 400);
  },
  requestEndDay() {
    if (this.modal) return;
    const log = endDay(this.state);
    this.modal = 'summary';
    sfx.dayend();
    if (log) this.saveSoon();
  },
};

function buildScene(name) {
  // A fixed, rich garden for screenshots: mixed growth stages, a can in
  // hand, seeds and harvest in the panels, the season calendar on screen.
  const st = newState(20261202);
  st.day = name === 'autumn' ? 18 : name === 'harvest' ? 9 : 12;
  st.coins = name === 'harvest' ? 486 : 342;
  st.level = name === 'autumn' ? 4 : 3;
  st.xpHarvests = name === 'autumn' ? 48 : 30;
  st.totalHarvested = name === 'harvest' ? 41 : 27;
  st.totalEarned = 512;
  st.canWater = 76;
  st.fertilizer = 3;
  st.seeds = { carrot: 6, lettuce: 4, tomato: 5, strawberry: 3, chili: 2, sunflower: 4, corn: 2, pumpkin: 1 };
  st.harvest = { carrot: 8, tomato: 5, lettuce: 4, strawberry: 2 };
  const season = seasonOf(st.day);
  st.weather = name === 'autumn' ? 'rain' : 'sunny';
  // Beds: every stage of growth on show.
  const plan = [
    ['tomato', 1], ['tomato', 0.45], ['tomato', 0.15], ['carrot', 1], ['carrot', 0.7], ['carrot', 0.2],
    ['lettuce', 1], ['lettuce', 0.5], ['strawberry', 1], ['strawberry', 0.6], ['strawberry', 0.25], ['chili', 1],
    ['sunflower', 1], ['sunflower', 0.55], ['corn', 1], ['corn', 0.4], ['pumpkin', 0.8], ['pumpkin', 0.35],
    [null, 0], [null, 0], ['tomato', 1], ['carrot', 1], ['lettuce', 0.8], ['chili', 0.5],
    ['sunflower', 0.9], ['corn', 0.75], ['pumpkin', 1], ['strawberry', 1], [null, 0], [null, 0],
  ];
  plan.forEach(([crop, growth], i) => {
    const p = st.plots[i];
    if (!crop) return;
    p.crop = crop;
    p.growth = growth;
    p.water = 55 + ((i * 37) % 40);
  });
  if (name === 'autumn') {
    st.plots[18].weed = true;
    st.plots[24].weed = true;
    st.plots[15].pest = true;
    st.plots[15].growth = 1;
    st.plots[19].fed = 2;
  }
  if (name === 'harvest') {
    st.dayLog = { day: 8, grew: 9, weeds: 2, pests: 1, rained: false, season, weather: 'sunny' };
  }
  rollWeather(st);
  if (name === 'autumn') st.weather = 'rain';
  else st.weather = 'sunny';
  newQuests(st);
  st.questProgress = {};
  for (const q of st.quests) {
    const key = q.kind + ':' + (q.crop ?? '') + ':' + q.n;
    st.questProgress[key] = Math.min(q.n - 1, Math.floor(q.n * 0.6));
  }
  st.message = name === 'autumn'
    ? 'Rain is watering the beds for free — pumpkins love Autumn'
    : 'Water the thirsty plots, then harvest what is ripe';
  st.messageAt = Date.now();
  return st;
}

function boot() {
  if (sceneName) {
    game.state = buildScene(sceneName);
    game.selectedTool = 'can';
    game.selectedSeed = 'tomato';
    if (sceneName === 'shop') game.modal = 'shop';
    if (sceneName === 'harvest') game.modal = 'summary';
  } else {
    game.state = load() ?? newState(seedParam * 7919 + 5);
    if (!load()) {
      rollWeather(game.state);
      newQuests(game.state);
    }
    if (game.state.quests.length === 0) newQuests(game.state);
  }
  const input = createInput(canvas, game);
  if (sceneName) {
    // Put the watering can in hand over a bed, so screenshots show it.
    input.mouse.x = 700;
    input.mouse.y = 320;
    input.hoverPlot = 14;
  }
  window.addEventListener('pointerdown', () => startMusic(), { once: true });
  window.addEventListener('keydown', () => startMusic(), { once: true });

  let last = performance.now();
  function frame(now) {
    const dt = now - last;
    last = now;
    void dt;
    render(ctx, game, input, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.title = 'Sari\'s Garden — ready';
  window.__game = game;
}

try {
  boot();
} catch (err) {
  document.title = 'Sari\'s Garden — ERROR: ' + String(err && err.message ? err.message : err);
  throw err;
}
