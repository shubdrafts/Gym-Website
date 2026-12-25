import * as T from 'three';
import { $, $$, clamp, lerp, span, ease, still, track, seen } from './util.js';

const INK = '#0b1211', YELLOW = '#ffe500';
// inside plate first: [colour, lettering]
const PLATES = [[0x4c575b, YELLOW], [0xf3f0e2, INK], [0xe08f00, INK], [0x18211f, YELLOW]];

function faceTexture(ink) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.translate(512, 512); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  const arc = (str, r, mid, size, flip) => {
    x.font = `800 ${size}px Saira, sans-serif`; const ws = [...str].map((ch) => x.measureText(ch).width + 8), tot = ws.reduce((a, b) => a + b, 0);
    let a = mid - (flip ? -1 : 1) * tot / 2 / r;
    [...str].forEach((ch, i) => { const h = ws[i] / 2 / r * (flip ? -1 : 1); a += h; x.save(); x.rotate(a); x.translate(0, flip ? r : -r); x.fillText(ch, 0, 0); x.restore(); a += h; });
  };
  arc('U CAN', 372, 0, 165, false); arc('25 KG', 372, 0, 130, true);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function bar() {
  const root = $('.lifts'), cv = $('.bar3d'), num = $('.kg b'), arts = $$('.lift-copy article'), ticks = $('.ticks');
  ticks.innerHTML = '<i></i>'.repeat(4); const tick = $$('i', ticks);
  let step = -1, shown = 20;
  const setStep = (s) => { step = s; arts.forEach((a, i) => a.classList.toggle('on', i === s)); tick.forEach((a, i) => a.classList.toggle('on', i < s)); };
  setStep(0);

  let R = null;
  try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { /* copy still works without 3D */ }
  let scene, cam, rig, plates = [], shaft, base, ends = [], shadow;
  if (R) {
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, 0.1, 200);
    scene.add(new T.HemisphereLight(0xffffff, 0x9a8a2c, 1.5)); const rim = new T.DirectionalLight(0xffffff, 1.3); rim.position.set(-12, 6, 5); scene.add(rim);
    const key = new T.DirectionalLight(0xfff8e4, 2.3); key.position.set(9, 15, 11); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 9, bottom: -9, far: 50 }); key.shadow.radius = 6; scene.add(key);
    shadow = new T.Mesh(new T.PlaneGeometry(90, 40), new T.ShadowMaterial({ opacity: 0.32, color: 0x2a2000 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.25; shadow.receiveShadow = true; scene.add(shadow);
    rig = new T.Group(); scene.add(rig);
    const steel = new T.MeshPhongMaterial({ color: 0xaab0b0, specular: 0xffffff, shininess: 70 }), worn = new T.MeshPhongMaterial({ color: 0x7b8485, specular: 0xe8eeee, shininess: 45 });
    const cyl = (r, l, mat, seg = 1) => { const g = new T.CylinderGeometry(r, r, l, 36, seg); g.rotateZ(Math.PI / 2); const o = new T.Mesh(g, mat); o.castShadow = true; return o; };
    shaft = cyl(0.14, 13.1, steel, 40); base = shaft.geometry.attributes.position.array.slice(); rig.add(shaft);
    const faces = { [INK]: faceTexture(INK), [YELLOW]: faceTexture(YELLOW) };
    for (const s of [-1, 1]) {
      const e = new T.Group(); rig.add(e); ends.push({ e, s });
      const sl = cyl(0.25, 4.2, worn); sl.position.x = 2.1 * s; e.add(sl);
      const co = cyl(0.42, 0.3, steel); e.add(co);
      PLATES.forEach(([color, ink], i) => {
        const pts = [[0.26, -0.24], [0.8, -0.24], [0.88, -0.15], [1.95, -0.15], [2.03, -0.26], [2.2, -0.26], [2.25, -0.2], [2.25, 0.2], [2.2, 0.26], [2.03, 0.26], [1.95, 0.15], [0.88, 0.15], [0.8, 0.24], [0.26, 0.24], [0.26, -0.24]].map((p) => new T.Vector2(...p));
        const g = new T.LatheGeometry(pts, 80); g.rotateZ(Math.PI / 2);
        const m = new T.Mesh(g, new T.MeshPhongMaterial({ color, specular: 0x555a58, shininess: 32, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true;
        const dg = new T.CircleGeometry(2.6, 64), dm = new T.MeshPhongMaterial({ map: faces[ink], transparent: true, alphaTest: 0.4, shininess: 8, polygonOffset: true, polygonOffsetFactor: -2 });
        const d = new T.Mesh(dg, dm); d.scale.setScalar(0.75); d.rotation.y = (s * Math.PI) / 2; d.position.x = 0.16 * s; m.add(d);
        e.add(m); plates.push({ m, i, s, t: 0, home: (0.44 + i * 0.55) * s });
      });
    }
  }
  // Compile in the background, then draw once with every plate, so nothing hitches mid-scroll
  let ready = false;
  if (R) {
    R.setSize(cv.clientWidth, cv.clientHeight, false); cam.position.set(12, 6, 30); cam.lookAt(0, 0, 0);
    plates.forEach((q) => { q.m.position.x = q.home; });
    R.compileAsync(scene, cam).catch(() => {}).then(() => { R.render(scene, cam); R.clear(); ready = true; });
  }
  const mouse = { x: 0, y: 0 }; addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  // camera: [azimuth, height, distance, look-at x]
  const wide = [[0.0, 1.2, 33, 0], [0.85, 2.2, 17, 6.4], [1.15, 1.2, 16, 7], [0.55, 4.2, 18, 6.4], [-0.75, 2.4, 19, -5.5], [0.0, -0.4, 34, 0]];
  const tall = [[0.95, 2.4, 29, 4.5], [0.95, 2.2, 23, 7.2], [1.2, 1.4, 22, 7.4], [0.7, 5, 24, 7], [-0.95, 2.6, 25, -7], [0.72, 0.4, 58, 0.8]];
  const cur = [...wide[0]]; let kick = 0, lift = 0, prev = 0, vw = 0, vh = 0;

  const frame = (now) => {
    const dt = Math.min(0.1, (now - prev) / 1000 || 0.016); prev = now;
    if (!seen(root)) return;
    const p = track(root), s = clamp(Math.floor(p * 6.0), 0, 5); if (s !== step) setStep(s);
    const target = 20 + Math.min(s, 4) * 50; shown = still || Math.abs(target - shown) < 0.6 ? target : lerp(shown, target, 1 - Math.exp(-dt * 7)); const txt = String(Math.round(shown)); if (num.textContent !== txt) num.textContent = txt;
    if (!R || !ready) return;
    const w = cv.clientWidth, h = cv.clientHeight, port = w < 821;
    if (w !== vw || h !== vh) { vw = w; vh = h; R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const k = still ? 1 : 1 - Math.exp(-dt * 3.2), view = (port ? tall : wide)[s];
    cur.forEach((v, i) => { cur[i] = lerp(v, view[i], k); });
    let load = 0;
    for (const q of plates) {
      const on = q.i < s, before = q.t; q.t = still ? +on : clamp(q.t + (on ? dt / 0.6 : -dt / 0.4)); load += q.t;
      if (on && before < 1 && q.t >= 1 && q.s === 1) kick = 1;
      const e = 1 - q.t * q.t; q.m.position.x = q.home + q.s * e * 22; q.m.rotation.x = e * 5 + q.i * 0.5; q.m.visible = q.t > 0;
    }
    kick *= Math.exp(-dt * 6); const ring = Math.sin(now * 0.055) * kick;
    lift = lerp(lift, s === 5 ? ease(span(p, 0.84, 0.97)) : 0, k * 1.6 > 1 ? 1 : k * 1.6);
    const bend = (load / 8) * (0.0012 + lift * 0.0175) + ring * 0.004, pos = shaft.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] = base[i * 3 + 1] - bend * base[i * 3] ** 2;
    pos.needsUpdate = true;
    for (const { e, s: sd } of ends) { e.position.set(6.55 * sd, -bend * 42.9, 0); e.rotation.z = -Math.atan(2 * bend * 6.55) * sd; }
    rig.position.y = lift * 3.4; rig.rotation.x = p * 9;
    const [az, hy, dist, lx] = cur, a = az + mouse.x * 0.16, fitD = port ? 1 : Math.max(1, 1.6 / cam.aspect);
    cam.position.set(lx + Math.sin(a) * dist * fitD, hy + 1.2 - mouse.y * 1.2 + ring * 0.12, Math.cos(a) * dist * fitD);
    cam.lookAt(lx, port ? -2.2 : -0.7, 0); R.render(scene, cam);
  };
  return frame;
}
