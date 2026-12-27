// Pre-renders the whole Maple Street illustration once into an offscreen canvas.
import { WORLD } from './constants.js';
import { drawSky, drawSkyline } from './city-sky.js';
import { drawLeftBuildings } from './city-left.js';
import { drawMidtBuildings } from './city-right-a.js';
import { drawRightBuildings } from './city-right-b.js';
import { drawSidewalk, drawRoad, drawProps, drawAtmosphere } from './city-props.js';

export function buildCityBackground(scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(WORLD.W * scale);
  canvas.height = Math.round(WORLD.H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawSky(ctx);
  drawSkyline(ctx);
  drawLeftBuildings(ctx);
  drawMidtBuildings(ctx);
  drawRightBuildings(ctx);
  drawSidewalk(ctx);
  drawRoad(ctx);
  drawProps(ctx);
  drawAtmosphere(ctx);

  return { canvas, scale };
}
