import { $, $$, clamp, lerp, span, ease, still, track, seen, fit } from './util.js';
import { lockup } from './logo.js';

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes; uniform float uT, uR; uniform vec3 uM; uniform sampler2D uN;
// smooth value noise from one small random texture: a single fetch per octave, and near-instant to compile
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return texture2D(uN,(i+f+.5)/64.).r*1.5-.75;}
float f3(vec2 p){return n(p)+.5*n(p*2.1+7.)+.22*n(p*4.3+3.);}
float tri(float x){return abs(fract(x)-.5)*2.;}
float cut(float v){float w=max(fwidth(v),1e-4);return smoothstep(-w,w,v);}
void main(){
 vec2 q=gl_FragCoord.xy/min(uRes.x,uRes.y), m=uM.xy/min(uRes.x,uRes.y), d=q-m;
 q+=d*uM.z*.55*exp(-dot(d,d)*14.);
 // painted slashes, like the yellow one across the front of the gym
 float v=dot(q,vec2(.86,.5))*1.5+.13*f3(q*1.25+vec2(uT*.05,3.))-uT*.035;
 float late=smoothstep(0.,.6,uR), early=smoothstep(.05,1.,uR);
 vec4 col=vec4(1.,.898,0.,1.)*cut(tri(v)-mix(-.12,1.08,early));
 col=mix(col,vec4(.894,.627,.02,1.),cut(tri(v+.27)-mix(.62,1.08,late)));
 col=mix(col,vec4(1.,1.,.96,1.),cut(tri(v+.44)-mix(.86,1.08,late)));
 gl_FragColor=col;
}`;

function slashes(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  const par = gl.getExtension('KHR_parallel_shader_compile'); let U = null;
  const setup = () => {
  gl.useProgram(pr);
  let seed = 11; const px = Uint8Array.from({ length: 4096 }, () => { seed = (seed * 48271) % 2147483647; return seed >> 8 & 255; });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, px);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (k) => gl.getUniformLocation(pr, k), keys = { r: u('uRes'), t: u('uT'), R: u('uR'), m: u('uM') };
  U = keys;
  };
  // waits for the driver to finish compiling instead of freezing the page
  const ready = () => { if (!U && (!par || gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR))) setup(); return !!U; };
  const draw = (t, rev, m, q) => {
    fit(canvas, q); const k = canvas.width / canvas.clientWidth;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.r, canvas.width, canvas.height); gl.uniform1f(U.t, t); gl.uniform1f(U.R, rev);
    gl.uniform3f(U.m, m.x * k, canvas.height - m.y * k, m.f);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { draw, ready };
}

const TAG = 'ACHIEVE THE IMPOSSIBLE';

export function hero() {
  const root = $('.hero'), cv = $('.hero-paint'), mk = $('.hero-mask'), x = mk.getContext('2d');
  const photo = $('.hero-photo'), blurb = $('.hero-blurb'), quote = $('.hero-quote'), lines = $$('.hero-quote span'), by = $('.hero-quote footer');
  const paint = slashes(cv), draw = paint?.draw;
  if (!draw) cv.style.background = '#ffe500';
  const marks = [lockup(false), lockup(true)].map((m) => ({ ...m, letters: m.letters.map((l) => ({ ...l, p: new Path2D(l.d) })) }));
  const m = { x: -999, y: -999, f: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { m.tx = e.clientX; m.ty = e.clientY; m.f = Math.min(1, m.f + 0.12); if (m.x < -900) { m.x = m.tx; m.y = m.ty; } }, { passive: true });
  let q = Math.min(1.5, devicePixelRatio || 1), last = 0, avg = 16, t0 = 0, gone = false;

  return (now) => {
    if (paint && !paint.ready()) return;
    if (!t0) { t0 = now; mk.style.background = 'none'; }
    if (!seen(root)) { last = 0; return; }
    // slow phone or laptop: lower only the pattern's resolution, a step at a time
    if (last && now - t0 > 1500) { avg = lerp(avg, Math.min(80, now - last), 0.06); if (avg > 23 && q > 0.55) { q *= 0.75; avg = 16; } } last = now;
    const p = track(root), t = (now - t0) / 1000, W = innerWidth, H = $('.stage', root).clientHeight;
    const zoom = still ? +(p > 0.45) : span(p, 0.02, 0.44), rev = span(p, 0.38, 0.76);
    m.x = lerp(m.x, m.tx, 0.09); m.y = lerp(m.y, m.ty, 0.09); m.f *= 0.985;

    cv.style.visibility = rev >= 1 ? 'hidden' : '';
    if (draw && rev < 1) draw(still ? 4 : t + 4, rev, m, q);

    // black sheet with the letters punched out of it
    if (zoom < 1) {
      gone = false; fit(mk, 2); const k = mk.width / mk.clientWidth;
      const tall = W < 821, top = tall ? 84 : 78, room = H - top - (tall ? 215 : 104);
      const mark = marks[+tall], s = Math.min((W - (tall ? 40 : W * 0.09)) / mark.w, room / mark.h);
      const x0 = (W - mark.w * s) / 2, y0 = top + Math.max(0, (room - mark.h * s) / 2) * (tall ? 0.75 : 1), U = mark.letters[0];
      // the point we fly into: middle of the U's left upright
      const cx = x0 + (U.x + 16 * U.k) * s, cy = y0 + (U.y + 46 * U.k) * s, S = Math.pow(tall ? 34 : 30, Math.pow(zoom, 1.35));
      const fx = lerp(cx, W / 2, ease(zoom)), fy = lerp(cy, H / 2, ease(zoom));
      let shake = 0;
      const base = () => { x.setTransform(k, 0, 0, k, 0, 0); x.translate(fx, fy + shake); x.scale(S, S); x.translate(-cx, -cy); };
      x.setTransform(k, 0, 0, k, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#0b1211'; x.clearRect(0, 0, W, H); x.fillRect(0, 0, W, H);
      const put = mark.letters.map((l, i) => {
        const at = 0.15 + i * 0.14, q = still ? 1 : span(t, at, at + 0.36), land = t - at - 0.36;
        if (!still && land > 0 && land < 0.25) shake += Math.sin(land * 90) * (0.25 - land) * (i ? 26 : 52);
        return [l, (1 - q * q * q) * H * 1.1];
      });
      const place = ([l, up]) => { base(); x.translate(x0 + l.x * s, y0 + l.y * s - up); x.scale(s * l.k, s * l.k); };
      x.globalCompositeOperation = 'destination-out'; put.forEach((a) => { place(a); x.fill(a[0].p, 'evenodd'); });
      const g = mark.tag; base(); x.translate(x0 + g.x * s, y0 + g.y * s); x.font = '800 20px Saira, sans-serif'; const tw = x.measureText(TAG).width; x.scale(g.w * s / tw, g.w * s / tw);
      x.globalAlpha = still ? 1 : span(t, 1, 1.5); x.fillText(TAG, 0, 0); x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#ffe500'; put.forEach((a) => { place(a); x.lineWidth = 1.1 / a[0].k; x.stroke(a[0].p); });
    } else if (!gone) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, mk.width, mk.height); gone = true; }

    blurb.style.opacity = (1 - span(p, 0.01, 0.08)); blurb.style.visibility = p > 0.09 ? 'hidden' : '';
    photo.style.transform = `scale(${still ? 1 : lerp(1.3, 1.02, ease(span(p, 0.38, 1)))})`;
    quote.style.visibility = p > 0.52 ? 'visible' : 'hidden';
    lines.forEach((l, j) => { const q = still ? 1 : ease(span(p, 0.56 + j * 0.07, 0.7 + j * 0.07)); l.style.clipPath = `inset(-5% ${100 - q * 105}% -12% 0)`; l.style.transform = `translateX(${(1 - q) * -4}vw)`; });
    by.style.opacity = span(p, 0.82, 0.88);
  };
}
