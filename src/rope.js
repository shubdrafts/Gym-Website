import { $, $$, clamp, seen, fit, still } from './util.js';

const ROOMS = [
  'The long aisle. Machines down both sides and light strips the whole way along.',
  'The cardio deck. Treadmills on a warm wood floor, by the windows.',
  'The studio. Mirrors, open floor and room to stretch.',
  'The cable bay. You are holding one of these right now.',
];
export function rope() {
  const root = $('.house'), cv = $('.rope'), x = cv.getContext('2d'), btn = $('.pull'), imgs = $$('.rooms img'), rooms = $('.rooms'), label = $('.room');
  let room = 0; label.textContent = ROOMS[0];
  const next = () => {
    room = (room + 1) % ROOMS.length; imgs.forEach((im, i) => im.classList.toggle('on', i === room)); label.textContent = ROOMS[room];
    rooms.classList.remove('flick'); void rooms.offsetWidth; rooms.classList.add('flick');
  };
  const N = 20; let clock = 0, quiet = 0, pts = [], W = 0, H = 0, seg = 0, ax = 0, held = null, armed = true, moved = 0;
  const reset = () => {
    W = root.clientWidth; H = root.clientHeight; const tall = W < 821; ax = tall ? W * 0.8 : W * 0.42; seg = (tall ? H * 0.4 : H * 0.56) / (N - 1);
    pts = Array.from({ length: N }, (_, i) => ({ x: ax + (still ? 0 : i * 2.2), y: i * seg, px: ax, py: i * seg }));
  };
  reset(); addEventListener('resize', () => { if (root.clientWidth !== W || Math.abs(root.clientHeight - H) > 120) reset(); });
  const at = (e) => { const r = root.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  btn.addEventListener('pointerdown', (e) => { btn.setPointerCapture(e.pointerId); held = at(e); held.y0 = held.y; moved = 0; armed = true; });
  btn.addEventListener('pointermove', (e) => { if (!held) return; const q = at(e); moved = Math.max(moved, Math.hypot(q.x - held.x, q.y - held.y0)); held.x = q.x; held.y = q.y; if (armed && q.y - held.y0 > 70) { armed = false; next(); } });
  const drop = () => { held = null; }; btn.addEventListener('pointerup', drop); btn.addEventListener('pointercancel', drop);
  btn.addEventListener('click', () => { if (moved < 8) { pts[N - 1].y += 60; next(); } moved = 0; });
  root.addEventListener('pointermove', (e) => { if (held || still) return; const q = at(e); for (const p of pts) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 60) p.x += clamp(e.movementX, -14, 14) * 0.22 * (1 - d / 60); } }, { passive: true });

  const step = () => {
    for (let i = 1; i < N; i++) { const p = pts[i], vx = (p.x - p.px) * 0.972, vy = (p.y - p.py) * 0.95; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 0.55; }
    for (let it = 0; it < 24; it++) {
      pts[0].x = ax; pts[0].y = -6; const l = pts[N - 1];
      if (held) { const dx = held.x - ax, dy = held.y, d = Math.hypot(dx, dy), mx = seg * (N - 1) + 110, f = d > mx ? mx / d : 1; l.x = ax + dx * f; l.y = dy * f; }
      const give = held ? 0.55 : 1;
      for (let i = 1; i < N; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = ((d - seg) / d) * 0.5 * give; a.x += dx * o; a.y += dy * o; b.x -= dx * o; b.y -= dy * o; }
    }
  };
  // fixed 60 Hz physics, so the cable swings the same on a 120 Hz phone
  return (now) => {
    const gap = now - clock; if (!seen(root)) { clock = now; return; }
    let n = Math.min(4, Math.floor(gap / 16)); if (!n) return; clock = gap > 80 ? now : clock + n * 16;
    const l = pts[N - 1], ox = l.x, oy = l.y; while (n--) step();
    quiet = Math.hypot(l.x - ox, l.y - oy) < 0.04 ? quiet + 1 : 0;
    if (quiet > 30 && !held && cv.dataset.w === String(W)) { for (const p of pts) { p.px = p.x; p.py = p.y; } if (Math.abs(l.x - ox) < 0.04) { l.x = ox; l.y = oy; } return; }
    cv.dataset.w = W; btn.style.transform = `translate(${l.x}px,${l.y}px)`;
    fit(cv, 2); const k = cv.width / cv.clientWidth; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    const line = () => { x.beginPath(); x.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < N - 1; i++) x.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2); x.lineTo(l.x, l.y); };
    x.lineCap = 'round'; x.lineJoin = 'round';
    // steel cable
    x.strokeStyle = '#0b1211'; x.lineWidth = 10; line(); x.stroke(); x.strokeStyle = '#aeb6b6'; x.lineWidth = 6; line(); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; line(); x.stroke();
    // rubber stop, clip and stirrup handle, hanging in line with the cable
    const n2 = pts[N - 3], turn = Math.atan2(l.y - n2.y, l.x - n2.x) - Math.PI / 2;
    x.save(); x.translate(l.x, l.y); x.rotate(turn);
    x.fillStyle = '#0b1211'; x.beginPath(); x.arc(0, -34, 17, 0, 7); x.fill(); x.fillStyle = '#39423f'; x.beginPath(); x.arc(-5, -40, 5, 0, 7); x.fill();
    x.strokeStyle = '#0b1211'; x.lineWidth = 11; const tri = () => { x.beginPath(); x.moveTo(-44, 26); x.lineTo(0, -14); x.lineTo(44, 26); x.stroke(); }; tri(); x.strokeStyle = '#d5dada'; x.lineWidth = 6; tri();
    x.fillStyle = '#0b1211'; x.beginPath(); x.roundRect(-52, 15, 104, 26, 13); x.fill(); x.fillStyle = '#ffe500'; x.beginPath(); x.roundRect(-46, 18, 92, 20, 10); x.fill();
    x.fillStyle = '#0b1211'; for (let i = -32; i <= 32; i += 8) x.fillRect(i - 1, 18, 2, 20);
    x.restore();
  };
}
