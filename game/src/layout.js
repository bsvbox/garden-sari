// Sari's Garden — screen layout: every panel's rectangle, in the 1280x720
// logical canvas. render.js draws these rects; input.js hit-tests them.

import { CANVAS_W, CANVAS_H, GRID_COLS, GRID_ROWS, PLOT, PLOT_GAP } from './config.js';

export const TOP_BAR = { x: 0, y: 0, w: CANVAS_W, h: 56 };
export const LEFT_BAR = { x: 8, y: 64, w: 220, h: CANVAS_H - 72 };
export const RIGHT_BAR = { x: 1044, y: 64, w: 228, h: CANVAS_H - 72 };
export const GARDEN = { x: 236, y: 64, w: 800, h: 576 };

// The 30-plot grid, centered inside GARDEN.
export const GRID_W = GRID_COLS * PLOT + (GRID_COLS - 1) * PLOT_GAP;
export const GRID_H = GRID_ROWS * PLOT + (GRID_ROWS - 1) * PLOT_GAP;
export const GRID_X = GARDEN.x + Math.floor((GARDEN.w - GRID_W) / 2);
export const GRID_Y = GARDEN.y + 24;

export function plotRect(col, row) {
  return {
    x: GRID_X + col * (PLOT + PLOT_GAP),
    y: GRID_Y + row * (PLOT + PLOT_GAP),
    w: PLOT,
    h: PLOT,
  };
}

export function plotAt(px, py) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const r = plotRect(col, row);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) {
        return row * GRID_COLS + col;
      }
    }
  }
  return -1;
}

export const POND = { x: GARDEN.x + 16, y: GRID_Y + GRID_H + 8, w: 170, h: 52 };
export const MESSAGE_BAR = { x: GARDEN.x + 200, y: GRID_Y + GRID_H + 8, w: 470, h: 52 };

// Tool buttons: five rows in the left bar.
export function toolRect(i) {
  return { x: LEFT_BAR.x + 8, y: 150 + i * 46, w: LEFT_BAR.w - 16, h: 40 };
}
// Seed rows in the left bar (inventory list, 8 rows max).
export function seedRowRect(i) {
  return { x: LEFT_BAR.x + 8, y: 400 + i * 30, w: LEFT_BAR.w - 16, h: 26 };
}
// Right bar buttons.
export const SHOP_BTN = { x: RIGHT_BAR.x + 8, y: 560, w: RIGHT_BAR.w - 16, h: 42 };
export const END_DAY_BTN = { x: RIGHT_BAR.x + 8, y: 610, w: RIGHT_BAR.w - 16, h: 42 };
export const SOUND_BTN = { x: RIGHT_BAR.x + 8, y: 660, w: RIGHT_BAR.w - 16, h: 40 };

// Shop modal (centered) and its parts.
export const SHOP = { x: 360, y: 110, w: 560, h: 500 };
export const SHOP_CLOSE = { x: SHOP.x + SHOP.w - 42, y: SHOP.y + 10, w: 32, h: 32 };
export function shopTabRect(i) {
  return { x: SHOP.x + 20 + i * 120, y: SHOP.y + 56, w: 112, h: 34 };
}
export function shopRowRect(i) {
  return { x: SHOP.x + 20, y: SHOP.y + 110 + i * 44, w: SHOP.w - 40, h: 38 };
}
export function shopBuyRect(i) {
  return { x: SHOP.x + SHOP.w - 150, y: SHOP.y + 116 + i * 44, w: 60, h: 28 };
}
export function shopBuy5Rect(i) {
  return { x: SHOP.x + SHOP.w - 84, y: SHOP.y + 116 + i * 44, w: 60, h: 28 };
}

// Day-end summary modal.
export const SUMMARY = { x: 390, y: 150, w: 500, h: 420 };
export const SUMMARY_OK = { x: SUMMARY.x + 180, y: SUMMARY.y + SUMMARY.h - 60, w: 140, h: 40 };

export function inRect(r, px, py) {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}
