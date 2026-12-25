import Lenis from 'lenis';
import { still } from './util.js';
import { mountLogos } from './logo.js';
import { hero } from './hero.js';
import { bar } from './bar.js';
import { rope } from './rope.js';
import { floor, week, classic, nav } from './page.js';

if (still) document.documentElement.classList.add('still');
mountLogos(); week(); const show = classic();
const lenis = still ? null : new Lenis({ lerp: 0.12 });
document.fonts.load('800 100px Saira').catch(() => {}).then(() => {
  const run = [nav(lenis), hero(), bar(), floor(), rope(), show];
  const loop = (t) => { lenis?.raf(t); for (const f of run) f(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
