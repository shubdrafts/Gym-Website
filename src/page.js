import { $, $$, clamp, lerp, track, still } from './util.js';

export function floor() {
  const root = $('.floor'), reel = $('.reel'), figs = $$('.reel figure'); let far = 0, last = 0, sk = 0, wide = true;
  const size = () => { wide = innerWidth > 820; reel.style.transform = ''; far = wide ? Math.max(0, reel.scrollWidth - innerWidth) : 0; root.style.height = wide ? `${far + innerHeight}px` : ''; };
  size(); addEventListener('resize', size); addEventListener('load', size); document.fonts.ready.then(size);
  // keyboard: bring a focused link inside the reel into view
  reel.addEventListener('focusin', (e) => { if (wide && e.target !== reel) scrollTo(0, root.offsetTop + clamp(e.target.getBoundingClientRect().left - reel.getBoundingClientRect().left - innerWidth / 2, 0, far)); });
  return () => {
    const r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (wide) { const x = track(root) * far; sk = lerp(sk, still ? 0 : clamp((x - last) * 0.16, -7, 7), 0.12); last = x; reel.style.transform = `translate3d(${-x}px,0,0)`; reel.style.setProperty('--sk', `${-sk.toFixed(2)}deg`); }
    for (const f of figs) { const b = f.getBoundingClientRect(), c = (b.left + b.right) / 2 / innerWidth; f.classList.toggle('lit', c > 0.22 && c < 0.78); }
  };
}

// opening hours in IST, Monday first: [opens, closes] or null
const HOURS = [...Array(5).fill([5.5, 22.5]), [5.5, 21], null], A = 5.5, Z = 22.5;
const say = (h) => `${(Math.floor(h) + 11) % 12 + 1}${h % 1 ? ':30' : ''} ${h < 12 ? 'am' : 'pm'}`;
export function week() {
  const ol = $('.week'), h = $('.state'), days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  ol.innerHTML = days.map((d, i) => { const o = HOURS[i]; return `<li${o ? '' : ' class="shut"'} style="--i:${i};--w:${o ? ((o[1] - o[0]) / (Z - A)) * 100 : 100}%"><span><span class="full">${d}</span><span class="short">${d.slice(0, 3)}</span></span><span class="lane"></span><span>${o ? `${say(o[0])} to ${say(o[1])}` : 'Rest day'}</span></li>`; }).join('');
  const tick = () => {
    const ist = new Date(Date.now() + 330 * 60000), d = (ist.getUTCDay() + 6) % 7, hr = ist.getUTCHours() + ist.getUTCMinutes() / 60, o = HOURS[d];
    $$('.now', ol).forEach((n) => n.remove()); $$('li', ol).forEach((l, i) => l.classList.toggle('today', i === d));
    const open = o && hr >= o[0] && hr < o[1];
    if (open) { const n = document.createElement('i'); n.className = 'now'; n.style.left = `${((hr - o[0]) / (o[1] - o[0])) * 94 + 3}%`; $$('.lane', ol)[d].append(n); }
    h.innerHTML = open ? 'Doors are<br>open now' : !o || (d === 5 && hr >= o[1]) ? 'Back Monday<br>at 5:30 am' : hr < o[0] ? 'Open today<br>at 5:30 am' : 'Open again<br>at 5:30 am';
  };
  tick(); setInterval(tick, 30000);
  if (!still) { ol.classList.add('wait'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { ol.classList.remove('wait'); o.disconnect(); } }, { threshold: 0.3 }).observe(ol); }
}

// U CAN Classic: counts down to 6 February 2027 in IST, then takes itself off the page
export function classic() {
  const root = $('.classic'), n = $('.togo'), day = Math.floor((Date.now() + 330 * 60000) / 864e5), left = Date.UTC(2027, 1, 6) / 864e5 - day;
  if (left < 0) { root.remove(); $('#menu a[href="#classic"]').remove(); return () => {}; }
  n.innerHTML = left > 1 ? `<b>${left}</b> days to go` : left ? '<b>1</b> day to go' : '<b>Today</b>';
  return () => { const r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; root.style.setProperty('--p', still ? 1 : clamp((innerHeight - r.top) / Math.min(r.height, innerHeight)).toFixed(3)); };
}

export function nav(lenis) {
  const n = $('.nav'), b = $('.nav-toggle'), secs = $$('main>section');
  const set = (o) => { n.classList.toggle('open', o); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Close' : 'Menu'; if (lenis) o ? lenis.stop() : lenis.start(); };
  b.addEventListener('click', () => set(!n.classList.contains('open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && n.classList.contains('open')) { set(false); b.focus(); } });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; set(false); const t = $(a.getAttribute('href')); if (lenis && t) { e.preventDefault(); lenis.scrollTo(a.hash === '#top' ? 0 : t, { duration: 1.4, force: true }); history.replaceState(null, '', a.hash); } });
  let y = scrollY, away = false;
  return () => {
    let cur = secs[0]; for (const s of secs) if (s.getBoundingClientRect().top <= 36) cur = s;
    if (n.dataset.tone !== cur.dataset.tone) n.dataset.tone = cur.dataset.tone;
    // steps aside while you scroll down or while the slashes fill the screen, returns when you scroll up
    if (Math.abs(scrollY - y) > 6) { away = scrollY > y; y = scrollY; }
    const p = cur === secs[0] ? track(cur) : 0;
    n.classList.toggle('away', (away && scrollY > 80) || (p > 0.08 && p < 0.72));
    n.classList.toggle('solid', 'solid' in cur.dataset);
    n.classList.toggle('on-yellow', cur.id === 'classic');
    n.classList.toggle('past', scrollY > innerHeight * 0.9);
  };
}
