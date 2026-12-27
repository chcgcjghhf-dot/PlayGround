import { Sfx } from './audio.js';
import { Game } from './game.js';

const canvas = document.getElementById('game');
const sfx = new Sfx();
const game = new Game(canvas, sfx);
game.boot();
window.__ragdollCity = game;
