(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('glass'), page = $('page');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const P = { ior: 1.33, disp: 0.35, rain: reduced ? 0 : 0.10, loupe: true };
const root = document.documentElement;
let themeDirty = true, dead = false, picked = null;
function isDark(){
  const t = root.getAttribute('data-theme');
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
}
// No HTML-in-Canvas here, or the graphics stopped: lift the page out of the canvas and run it as plain HTML.
function dry(able){
  if (root.classList.contains('dry')) return;
  root.classList.add('dry'); P.loupe = false;
  canvas.before(page); canvas.remove();
  $('nowater').hidden = false;
  if (able) { $('nowater').firstChild.textContent = 'The graphics stopped, so the water is off. Everything else works. '; $('rewet').hidden = false; $('rewet').addEventListener('click', () => location.reload()); }
  for (const e of document.querySelectorAll('#ior,#disp,#rain,.presets button,#loupe,#splash,#wipe')) e.disabled = true;
}

/* ---------------------------------------------------------------- page wiring */
syncDark();
$('dark').addEventListener('change', e => { root.setAttribute('data-theme', e.target.checked ? 'dark' : 'light'); themeDirty = true; });

new MutationObserver(() => { syncDark(); themeDirty = true; }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { syncDark(); themeDirty = true; });

const MATERIALS = [[1.00,'air'],[1.31,'ice'],[1.33,'water'],[1.47,'glycerol'],[1.52,'crown glass'],[1.77,'sapphire'],[2.42,'diamond']];
function fill(el){ el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
function syncIor(){
  const el = $('ior'); P.ior = el.value / 100; fill(el);
  const m = MATERIALS.find(m => Math.abs(m[0] - P.ior) < 0.006);
  $('ior-out').textContent = 'n = ' + P.ior.toFixed(2) + (m ? ' · ' + m[1] : '');
  document.querySelectorAll('.presets button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === +el.value)));
}
function syncDisp(){ const el = $('disp'); P.disp = el.value / 100; fill(el); $('disp-out').textContent = el.value + '%'; }
function syncRain(){
  const el = $('rain'); P.rain = el.value / 100; fill(el);
  $('rain-out').textContent = el.value == 0 ? 'dry' : el.value < 30 ? 'drizzle' : el.value < 65 ? 'shower' : 'downpour';
}
$('ior').addEventListener('input', syncIor); $('disp').addEventListener('input', syncDisp); $('rain').addEventListener('input', syncRain);
if (reduced) $('rain').value = 0;
syncIor(); syncDisp(); syncRain();
document.querySelectorAll('.presets button').forEach(b => b.addEventListener('click', () => { $('ior').value = b.dataset.n; syncIor(); }));
document.querySelectorAll('input[name=accent]').forEach(r => r.addEventListener('change', () => { page.style.setProperty('--accent', r.value); page.style.setProperty('--on-accent', '#fff'); $('accent-hex').textContent = r.value.toUpperCase(); }));
$('loupe').addEventListener('change', e => { P.loupe = e.target.checked; });

/* colour card: every patch and grey step shows its hex and copies it */
const COLOURS = [['Red','#E5484D'],['Orange','#F76B15'],['Amber','#FFC53D'],['Grass','#46A758'],['Teal','#12A594'],['Blue','#0090FF'],['Violet','#6E56CF'],['Pink','#E93D82']];
const GREYS = ['#000000','#1C1C1C','#383838','#555555','#717171','#8E8E8E','#AAAAAA','#C6C6C6','#E3E3E3','#FFFFFF'];
$('patches').innerHTML = COLOURS.map(([n, h]) => `<button type="button" style="--c:${h}" data-hex="${h}" data-name="${n}" aria-label="${n} ${h}">${h}</button>`).join('');
$('wedge').innerHTML = GREYS.map((h, i) => `<button type="button" style="--c:${h}" data-hex="${h}" data-name="Grey ${i + 1} of 10" aria-label="Grey ${i + 1} of 10, ${h}"></button>`).join('');
const REST = $('picked').textContent; let restT = 0;
const say = s => { $('picked').textContent = s; clearTimeout(restT); restT = setTimeout(() => { $('picked').textContent = REST; }, 2600); };
async function copy(name, hex){
  try { await navigator.clipboard.writeText(hex); say('Copied ' + hex); }
  catch { say(name + ' ' + hex); }
}
for (const b of document.querySelectorAll('[data-hex]')) {
  b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') === 'true') undye(); else { dye(b); copy(b.dataset.name, b.dataset.hex); } });
  b.addEventListener('pointerenter', () => say(b.dataset.name + ' ' + b.dataset.hex));
}
// Picking a colour dyes the whole page. Greys become the paper itself, so ink flips to white on the dark ones.
const inkBox = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const toHex = c => { inkBox.fillStyle = '#000'; inkBox.fillStyle = c; inkBox.fillRect(0, 0, 1, 1); return '#' + [...inkBox.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); };
const GREY = ['--paper','--panel','--ink','--ink-soft','--accent','--on-accent','--rule','--grid','--grid-major'];
let dyeT = 0;
function setPicked(b){
  picked = b;
  for (const e of document.querySelectorAll('[data-hex]')) e.setAttribute('aria-pressed', String(e === b));
  $('undye').hidden = !b;
  page.style.removeProperty('--accent'); page.style.removeProperty('--on-accent');
  for (const k of GREY) root.style.removeProperty(k);
  root.classList.remove('dyed');
  page.classList.add('dyeing'); clearTimeout(dyeT); dyeT = setTimeout(() => { page.classList.remove('dyeing'); themeDirty = true; }, 800);
}
function dye(b){
  setPicked(b);
  const hex = b.dataset.hex;
  if (b.closest('#wedge')) {
    const v = parseInt(hex.slice(1, 3), 16), lit = v < 130, mix = (c, p) => `color-mix(in srgb,${hex},${c} ${p}%)`, ink = lit ? '#FFFFFF' : '#000000';
    const val = [hex, lit ? mix('#000', 22) : mix('#fff', 45), ink, lit ? (v < 60 ? '#C4C4C4' : '#FFFFFF') : (v > 180 ? '#3A3A3A' : '#000000'), ink, lit ? '#000000' : '#FFFFFF', mix(ink, 38), mix(ink, 12), mix(ink, 24)];
    GREY.forEach((k, i) => root.style.setProperty(k, val[i]));
  } else { root.style.setProperty('--pick', hex); root.classList.add('dyed'); }
  for (const r of document.querySelectorAll('input[name=accent]')) r.checked = false;
  $('accent-hex').textContent = toHex(getComputedStyle($('work').querySelector('a')).color);
  const q = b.getBoundingClientRect();
  if (!dead) { impulse(q.left + q.width / 2, q.top + q.height / 2, 30, 4); if (!reduced) splash(q.left + q.width / 2, q.top + q.height / 2); }
}
function undye(){ setPicked(null); $('ac1').checked = true; $('accent-hex').textContent = $('ac1').value.toUpperCase(); $('picked').textContent = REST; }
$('undye').addEventListener('click', () => { undye(); $('patches').firstChild.focus({ preventScroll: true }); });
function syncDark(){
  const d = isDark(); $('dark').checked = d; root.classList.toggle('night', d);
  if (!picked) return;
  if (picked.closest('#wedge')) undye(); else $('accent-hex').textContent = toHex(getComputedStyle($('work').querySelector('a')).color);
}

$('accent-hex').addEventListener('click', e => copy('Accent', e.currentTarget.textContent));

// keep the whole panel in view while the work scrolls, even when it is taller than the window
const sideTop = () => page.style.setProperty('--side-top', Math.min(16, innerHeight - $('side').offsetHeight - 16) + 'px');
const sideRO = new ResizeObserver(sideTop); sideRO.observe($('side')); addEventListener('resize', sideTop);
// section links scroll the page inside the canvas
for (const a of page.querySelectorAll('a[href^="#"]')) a.addEventListener('click', e => { e.preventDefault(); $(a.hash.slice(1)).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); });

/* GitHub activity: live from a public contributions API when the browser may reach it, otherwise the saved snapshot */
const SNAP = { start: '2025-12-14', taken: 'Dec 18, 2026', counts: [0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,1,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,16,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,14,34,1,2,0,0] };
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ymd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function heat(days, total, note){
  const max = Math.max(1, ...days.map(d => d.n));
  const lvl = n => n === 0 ? 0 : Math.min(4, Math.ceil(n / max * 4));
  const pad = days[0].d.getDay(), S = 12, top = 18, cols = Math.ceil((days.length + pad) / 7);
  let cells = '', months = '', lastM = days[0].d.getMonth();
  days.forEach((d, i) => {
    const k = i + pad, x = Math.floor(k / 7) * S, y = top + (k % 7) * S;
    if (k % 7 === 0 && d.d.getMonth() !== lastM && x < (cols - 2) * S) { months += `<text x="${x}" y="11">${MON[d.d.getMonth()]}</text>`; lastM = d.d.getMonth(); }
    const when = `${MON[d.d.getMonth()]} ${d.d.getDate()}, ${d.d.getFullYear()}`;
    cells += `<rect x="${x}" y="${y}" width="10" height="10" rx="2" data-l="${lvl(d.n)}"><title>${d.n ? d.n + (d.n > 1 ? ' contributions' : ' contribution') : 'No contributions'} on ${when}</title></rect>`;
  });
  const w = cols * S - 2, h = top + 7 * S - 2;
  $('heat').innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${months}${cells}</svg>`;
  $('heat-total').textContent = `${total} contributions in the last year` + (note ? ` · ${note}` : '');
}
// open on the latest weeks, also after the page moves out of the canvas or the panel resizes
const heatRO = new ResizeObserver(() => { $('heat').scrollLeft = $('heat').scrollWidth; }); heatRO.observe($('heat'));
{
  const d0 = ymd(SNAP.start);
  heat(SNAP.counts.map((n, i) => ({ d: new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), n })), SNAP.counts.reduce((a, b) => a + b, 0), 'as of ' + SNAP.taken);
  fetch('https://github-contributions-api.jogruber.de/v4/theomeme?y=last').then(r => r.ok ? r.json() : Promise.reject()).then(j => {
    const c = (j.contributions || []).filter(x => x && x.date).map(x => ({ d: ymd(x.date), n: +x.count || 0 })).sort((a, b) => a.d - b.d);
    if (c.length > 300) heat(c, j.total && Number.isFinite(+j.total.lastYear) ? +j.total.lastYear : c.reduce((a, b) => a + b.n, 0), '');
  }).catch(() => {});
}

function tick(){ const d = new Date(); $('clock').textContent = d.toLocaleTimeString('en-GB'); }
tick(); setInterval(tick, 1000);

const stats = { uploads: 0, frames: 0, fps: 0, ups: 0, mode: 'none' };
setInterval(() => { stats.fps = stats.frames; stats.ups = stats.uploads; stats.frames = stats.uploads = 0; }, 1000);

/* ---------------------------------------------------------------- feature detection */
let gl = null;
function detect(){
  if (typeof canvas.requestPaint !== 'function') return 'none';
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return 'nogl';
  if (typeof gl.texElementSubImage2D === 'function') return 'new';
  if (typeof gl.texElementImage2D === 'function') return 'old';
  return 'none';
}
const mode = detect();
stats.mode = (mode === 'new' || mode === 'old') ? mode : 'none';
const diag = { mode, ua: (navigator.userAgent.match(/Chrome\/[\d.]+/) || ['?'])[0] };
// The glass checks its own output. If the graphics path misbehaves, stop drawing and offer a reload.
function demote(why){
  if (dead) return;
  dead = true;
  console.warn('[liquid-glass] ' + why + ' [' + Object.entries(diag).map(([k, v]) => k + '=' + (typeof v === 'string' ? v : JSON.stringify(v))).join('; ') + ']');
  dry(stats.mode !== 'none' && !/[#&]dry\b/.test(location.hash));
}
if (stats.mode === 'none' || /[#&]dry\b/.test(location.hash)) { demote('WebGL 2 with float render targets is not available.'); return; }

/* ---------------------------------------------------------------- shaders */
const VS_FULL = `#version 300 es
out vec2 vUv;
void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); vUv = p; gl_Position = vec4(p*2.0-1.0,0.0,1.0); }`;

// Shallow-water ripples: a damped wave equation on a small float texture.
const FS_RIPPLE = `#version 300 es
precision highp float;
uniform sampler2D uPrev; uniform vec2 uTexel; uniform vec2 uRes;
uniform vec4 uImp[8]; uniform int uN;
in vec2 vUv; out vec4 o;
void main(){
  vec4 c = texture(uPrev, vUv);
  float h = c.r, v = c.g;
  float a = texture(uPrev, vUv+vec2(uTexel.x,0.)).r + texture(uPrev, vUv-vec2(uTexel.x,0.)).r
          + texture(uPrev, vUv+vec2(0.,uTexel.y)).r + texture(uPrev, vUv-vec2(0.,uTexel.y)).r;
  float d = texture(uPrev, vUv+uTexel).r + texture(uPrev, vUv-uTexel).r
          + texture(uPrev, vUv+vec2(uTexel.x,-uTexel.y)).r + texture(uPrev, vUv+vec2(-uTexel.x,uTexel.y)).r;
  float lap = a*0.2 + d*0.05 - h;
  v += lap*1.45;
  v *= 0.9925;
  h += v;
  h *= 0.9992;
  vec2 p = vec2(vUv.x*uRes.x, (1.0-vUv.y)*uRes.y);
  for(int i=0;i<8;i++){ if(i>=uN) break;
    vec2 q = p - uImp[i].xy; float r = uImp[i].z;
    h -= uImp[i].w * exp(-dot(q,q)/(r*r));
  }
  if(!(abs(h)<40.0) || !(abs(v)<40.0)){ h = 0.; v = 0.; }
  o = vec4(h, v, 0., 1.);
}`;

// Droplets: every bead adds a smooth kernel to a metaball field (r), its radius (g) and the field gradient (b,a).
const VS_FIELD = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec3 aDrop; layout(location=2) in vec2 aStretch;
uniform vec2 uRes;
out vec2 vD; flat out float vR; flat out vec2 vS;
void main(){
  float ext = aDrop.z*1.5*(1.0+length(aStretch))+1.0;
  vD = aQ*ext; vR = aDrop.z; vS = aStretch;
  vec2 p = (aDrop.xy + vD)/uRes;
  gl_Position = vec4(p.x*2.0-1.0, 1.0-p.y*2.0, 0.0, 1.0);
}`;
const FS_FIELD = `#version 300 es
precision highp float;
in vec2 vD; flat in float vR; flat in vec2 vS; out vec4 o;
void main(){
  float a = length(vS); vec2 u = a>1e-4 ? vS/a : vec2(1.,0.); vec2 w = vec2(-u.y,u.x);
  float al = dot(vD,u), pe = dot(vD,w);
  float ka = 1.0/(1.0+a), kp = 1.0+a*0.45;
  float q2 = (al*al*ka*ka + pe*pe*kp*kp)/(vR*vR);
  float t = 1.0 - q2/2.25;
  if(t<=0.) discard;
  vec2 g = -(4.0/2.25)*t*(al*ka*ka*u + pe*kp*kp*w)/(vR*vR);
  o = vec4(t*t, t*t*vR, g);
}`;

// The glass: one pass that refracts the DOM texture through ripples and beads, then lights the water.
const FS_GLASS = `#version 300 es
precision highp float;
uniform sampler2D uUI; uniform sampler2D uField; uniform sampler2D uRip;
uniform vec2 uRes; uniform vec2 uRipTexel;
uniform float uDpr, uIor, uDisp, uDark, uFlipY, uRipPx;
uniform vec3 uHero; uniform float uSafe;
out vec4 o;
const float T = 0.308642;
const vec2 L = vec2(-0.5547,-0.8321);

vec2 fuv(vec2 p){ return vec2(p.x/uRes.x, 1.0-p.y/uRes.y); }
vec3 ui(vec2 p){ vec2 uv = p/uRes; if(uFlipY>0.5) uv.y = 1.0-uv.y; return texture(uUI, uv).rgb; }

// A studio above the page: a four-pane window toward the light, a soft sky at grazing angles, one warm bounce.
float hash(vec2 v){ return fract(sin(dot(v, vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 v){ vec2 i = floor(v), u = fract(v); u = u*u*(3.0-2.0*u); return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x), u.y); }
vec3 env(vec3 r, float dark, float big, float small){
  vec2 q = r.xy/(1.0+max(r.z,-0.9));
  vec2 w = q - L*0.40;
  vec2 wb = abs(vec2(0.955*w.x-0.296*w.y, 0.296*w.x+0.955*w.y)) - vec2(0.10,0.14);
  float box = exp(-dot(w,w)/mix(0.0007,0.009,small))*mix(1.3,1.6,small) + (1.0-smoothstep(-0.05,0.05,max(wb.x,wb.y)))*0.16*big, mull = 1.0;
  float ql = length(q);
  float hor = smoothstep(mix(0.55,0.42,dark),1.25,ql);
  float az = dot(q/max(ql,1e-4), L);
  vec3 sky = mix(vec3(0.93,0.95,0.98),vec3(0.72,0.84,1.0)*1.5,dark)*hor*mix(0.90+0.10*smoothstep(-0.6,1.0,az), 0.32+0.68*smoothstep(-0.5,1.0,az), dark);
  vec2 w2 = q + L*0.62; float l2 = exp(-dot(w2,w2)/0.02);
  return vec3(1.0,0.99,0.97)*34.0*box*mull + sky + vec3(0.85,0.92,1.0)*mix(3.0,5.0,dark)*l2;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y)/uDpr;
  vec2 uv = fuv(p);

  // ripples
  float hc = texture(uRip, uv).r;
  float hE = texture(uRip, uv+vec2(uRipTexel.x,0.)).r, hW = texture(uRip, uv-vec2(uRipTexel.x,0.)).r;
  float hN = texture(uRip, uv+vec2(0.,uRipTexel.y)).r, hS = texture(uRip, uv-vec2(0.,uRipTexel.y)).r;
  vec2 gr = vec2(hE-hW, hS-hN)/(2.0*uRipPx);
  float lap = (hE+hW+hN+hS-4.0*hc)/(uRipPx*uRipPx);

  // beads
  vec4 F = texture(uField, uv);
  float f = F.r; float R = F.g/max(f,1e-4);
  // a big drop never holds a perfect circle: its edge wanders a little, and the wander travels with it
  float wob = smoothstep(26.,90.,R)*0.34*(vnoise((p-uHero.xy)/max(uHero.z,1.0)*1.7+7.3)-0.5);
  f *= 1.0+wob; F.ba *= 1.0+wob;
  vec2 gf = F.ba; float gl = length(gf);
  float m = clamp((f-T)/max(gl,1e-5)*uDpr+0.5, 0., 1.);
  float sf = sqrt(clamp(f,1e-4,1.7));
  float cap2 = 1.0 - 2.25*(1.0-sf);
  float cap = sqrt(max(cap2,0.));
  float big = smoothstep(26.,90.,R);
  float c = mix(0.74,0.45,smoothstep(20.,70.,R));
  float ex = mix(0.76,0.56,big);
  float h = R*c*pow(max(cap2,0.),ex)*m;
  vec2 g = R*c*ex*pow(max(cap2,0.006),ex-1.0)*(1.125/sf)*gf*m;
  float rimz = 1.0-smoothstep(0.0,0.30,cap2);


  vec3 n = normalize(vec3(-(g+gr*2.0), 1.0));
  // the big drop is a magnifying lens whose pull fades to nothing at its edge, so the page runs unbroken into it
  float depth = (h*1.35 + R*0.50*m)*(0.20+0.80*smoothstep(0.0,0.6,cap2))*big;
  // a bead of any size holds a little upside-down copy of whatever surrounds it; the smallest only magnify
  vec2 dirO = -gf/max(gl,1e-5);
  vec2 beadOff = -dirO*sqrt(clamp(1.0-cap2,0.,1.))*R*mix(0.28,mix(2.2,4.0,smoothstep(9.,16.,R)),smoothstep(8.4,9.4,R))*(1.0-big)*m;
  float dE = uDisp*mix(1.0,0.5*(0.15+0.85*(1.0-smoothstep(0.0,0.5,cap2)))*smoothstep(0.0,0.14,cap2),big);
  vec2 offR = -gr*150.0;

  vec3 col;
  if(m>0.001 || dot(gr,gr)>1e-8){
    col = vec3(0.);
    for(int i=0;i<5;i++){
      float t = float(i)*0.25;
      float ior = max(1.0001, uIor*(1.0+(t-0.5)*dE*0.11));
      vec3 r = refract(vec3(0.,0.,-1.), n, 1.0/ior);
      vec2 off = r.xy/max(-r.z,0.3)*depth + beadOff*(1.0+(t-0.5)*dE*0.07) + offR*(1.0+(t-0.5)*uDisp*0.6);
      vec3 s = ui(p+off);
      vec3 w = i==0 ? vec3(1.,0.,0.) : i==1 ? vec3(.5,.5,0.) : i==2 ? vec3(0.,1.,0.) : i==3 ? vec3(0.,.5,.5) : vec3(0.,0.,1.);
      col += s*w;
    }
    col /= vec3(1.5,2.0,1.5);
  } else col = ui(p);

  // light focused and scattered by the ripples
  float face = dot(-gr, L);
  col *= 1.0 - clamp(-face*2.4, 0., 0.14) - clamp(lap*3.0, 0., 0.05);
  col += vec3(0.95,0.97,1.0)*pow(clamp(face*13.0,0.,1.),3.0)*mix(0.60,0.60,uDark)*(1.0-m);

  // every body of water shades the page the same way: a tight contact shadow away from the light,
  // light gathered into a crescent beyond the far edge, darker toward the lamp, brighter away from it
  float sh = 0.0, cau = 0.0;
  if(f>0.0 && m<0.999){
    vec4 Fa = texture(uField, fuv(p+L*2.0));
    float Ra = Fa.g/max(Fa.r,1e-4);
    vec4 Fb = texture(uField, fuv(p+L*(2.0+0.06*min(Ra,30.0))));
    sh = smoothstep(T*mix(0.78,0.90,smoothstep(20.,90.,Ra)),T*1.0,Fb.r);
    vec4 Fc = texture(uField, fuv(p+L*0.55*min(Ra,34.0)));
    cau = smoothstep(T*1.3,T*2.1,Fc.r)*smoothstep(T*0.3,T*0.9,f)*(1.0-m);
    sh *= (1.0-0.85*cau)*(1.0-m);
  }
  col *= mix(vec3(1.0), mix(vec3(0.66,0.72,0.86),vec3(0.75),uDark), sh);
  col += cau*mix(vec3(0.05), vec3(0.10,0.15,0.26), uDark);
  float side = dot(n.xy, L);
  float sideN = dot(n.xy/max(length(n.xy),1e-4), L);
  col *= 1.0 - m*0.15*smoothstep(0.05,0.8,side)*(1.0-0.8*big);
  float ca = m*smoothstep(0.2,0.9,-side)*(1.0-big);
  col = mix(col, col*1.14+vec3(0.21), ca*uDark);
  col += m*uDark*(1.0-big)*vec3(0.020,0.026,0.036);
  col *= 1.0 - big*m*0.13*(1.0-smoothstep(0.0,0.05,cap2));
  col *= 1.0 - big*m*0.18*rimz*smoothstep(0.0,0.7,sideN)*(1.0-uDark);
  // on dark paper water is drawn by light: a lit rim toward the lamp and a glow gathered on the far side
  float rb = 1.0-smoothstep(0.0,0.40,cap2);
  col += m*uDark*(rb*(0.18+0.46*smoothstep(-0.2,1.0,sideN))*vec3(0.78,0.88,1.0) + smoothstep(0.1,1.0,-sideN)*(1.0-cap2)*0.20*vec3(0.85,0.92,1.0)*(1.0-big));
  col += big*m*rimz*smoothstep(0.1,0.8,-sideN)*vec3(0.07+0.06*uDark);
  col *= 1.0 - m*(1.0-smoothstep(0.0,0.22,cap))*0.18*smoothstep(0.0,0.8,side)*(1.0-uDark);
  col *= mix(vec3(1.0), vec3(0.74,0.79,0.90), m*(1.0-uDark)*(1.0-big)*(1.0-smoothstep(0.0,0.09,cap2)));
  col *= mix(vec3(1.0), vec3(0.965,0.975,0.985), m*(1.0-uDark));

  // reflection of the room, Fresnel weighted
  float wet = max(m, smoothstep(0.0,0.02,length(gr)));
  float fr = 0.02 + 0.98*pow(1.0-clamp(n.z,0.,1.), 5.0);
  col = mix(col, env(reflect(vec3(0.,0.,-1.), n), uDark, big, (1.0-big)*(1.0-smoothstep(8.,26.,R))), clamp(fr,0.,1.)*wet);

  if(uSafe>0.5 || !(col.r>=0.0) || !(col.g>=0.0) || !(col.b>=0.0)) col = ui(p);
  o = vec4(clamp(col,0.0,1.0), 1.0);
}`;

function compile(type, src){
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { diag.shader = String(gl.getShaderInfoLog(s)).slice(0, 300); console.error(gl.getShaderInfoLog(s)); }
  return s;
}
function program(vs, fs){
  const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { diag.link = String(gl.getProgramInfoLog(p)).slice(0, 200); console.error(gl.getProgramInfoLog(p)); }
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const name = info.name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}
let progRipple, progField, progGlass, vaoFull, vaoField, instBuf, uiTex;

const MAXD = 1700;
const inst = new Float32Array(MAXD * 5);
function floatTex(w, h){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { t, fb, w, h };
}
function initGL(){
progRipple = program(VS_FULL, FS_RIPPLE); progField = program(VS_FIELD, FS_FIELD); progGlass = program(VS_FULL, FS_GLASS);
gl.getExtension('EXT_color_buffer_float');
vaoFull = gl.createVertexArray();
vaoField = gl.createVertexArray();
gl.bindVertexArray(vaoField);
const quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
instBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(1, 1);
gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 20, 12); gl.vertexAttribDivisor(2, 1);
gl.bindVertexArray(null);
uiTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, uiTex);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
initGL();

let W = 1, H = 1, dpr = 1, rip = null, field = null, uiReady = false, uiW = 0, uiH = 0, needUpload = true;
function dispose(o){ if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); } }
// The picture is drawn at full sharpness and steps down only if this machine cannot keep up.
let geomN = 0;
let quality = 1, lastPw = 0, lastPh = 0, slow = 0, seen = 0, lastPaint = 0;
function pace(now){
  const gap = now - lastPaint; lastPaint = now;
  if (!(gap > 0 && gap < 100) || document.visibilityState !== 'visible') return;
  seen++; slow += (gap - slow) * 0.05;
  if (seen > 90 && slow > 24 && canvas.width > W * 1.02) { quality *= 0.8; seen = 0; resize(lastPw, lastPh); }
}
function resize(pw, ph){
  W = Math.max(1, canvas.clientWidth); H = Math.max(1, canvas.clientHeight);
  pw = Math.max(1, Math.round(pw || W * devicePixelRatio)); ph = Math.max(1, Math.round(ph || H * devicePixelRatio));
  lastPw = pw; lastPh = ph;
  const cap = Math.min(1, 4096 / pw) * Math.max(quality, Math.min(1, W / pw));
  canvas.width = Math.round(pw * cap); canvas.height = Math.round(ph * cap);
  dpr = canvas.width / W;
  if (rip) { dispose(rip[0]); dispose(rip[1]); } dispose(field);
  const s = 2; const rw = Math.max(16, Math.round(W / s)), rh = Math.max(16, Math.round(H / s));
  rip = [floatTex(rw, rh), floatTex(rw, rh)];
  field = floatTex(canvas.width, canvas.height);
  needUpload = true;
  if (canvas.updateElementGeometry) { try { canvas.updateElementGeometry(page, { canvasTransform: new DOMMatrix() }); canvas.parentNode.setAttribute('data-g', String(++geomN)); } catch (e) { console.warn(e); } }
}
new ResizeObserver(es => {
  if (dead || lost) return;
  const b = es[0].devicePixelContentBoxSize && es[0].devicePixelContentBoxSize[0];
  resize(b && b.inlineSize, b && b.blockSize);
  layoutChanged();
  canvas.requestPaint();
}).observe(canvas);

{ const ri = gl.getExtension('WEBGL_debug_renderer_info'); diag.gpu = String(ri ? gl.getParameter(ri.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 80); }
let variant = 0, texOK = false, outOK = false, safe = 0, checks = 0;
const VARIANTS = mode === 'new' ? ['sub', 'subcfg', 'storage'] : ['old3', 'old6'];
function uploadWith(v){
  gl.bindTexture(gl.TEXTURE_2D, uiTex);
  if (v === 'old3') { gl.texElementImage2D(gl.TEXTURE_2D, gl.RGBA8, page); uiW = Math.round(W * devicePixelRatio); uiH = Math.round(H * devicePixelRatio); return; }
  if (v === 'old6') { gl.texElementImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, page); uiW = Math.round(W * devicePixelRatio); uiH = Math.round(H * devicePixelRatio); return; }
  const s = canvas.getElementImageDefaultSize ? canvas.getElementImageDefaultSize(page) : { width: canvas.width, height: canvas.height };
  const w = Math.max(1, Math.round(s.width)), h = Math.max(1, Math.round(s.height));
  if (w !== uiW || h !== uiH || uploadWith.last !== v) {
    if (v === 'storage') {
      gl.deleteTexture(uiTex); uiTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, uiTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    uiW = w; uiH = h; uploadWith.last = v;
  }
  if (v === 'subcfg') gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, page, { width: w, height: h });
  else gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, page);
}
function bgColor(){ const m = parseInt(toHex(getComputedStyle(page).backgroundColor).slice(1), 16); return [m >> 16, m >> 8 & 255, m & 255]; }
const near = (px, o, bg) => Math.abs(px[o] - bg[0]) < 30 && Math.abs(px[o + 1] - bg[1]) < 30 && Math.abs(px[o + 2] - bg[2]) < 30;
let probeFb = gl.createFramebuffer(); const probePx = new Uint8Array(4);
// Does the uploaded texture really hold the page? Read a few margin pixels back and compare with the paper colour.
function textureHoldsPage(){
  const bg = bgColor(); let hit = 0; const seen = [];
  gl.bindFramebuffer(gl.FRAMEBUFFER, probeFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, uiTex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
    for (let k = 0; k < 6; k++) {
      const y = Math.min(uiH - 1, Math.round((34 + 24 * Math.floor(k * (H - 60) / 144)) * uiH / H)), x = Math.min(uiW - 1, Math.round(4 * uiW / W));
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probePx);
      if (near(probePx, 0, bg)) hit++; if (k < 2) seen.push([...probePx]);
    }
  } else seen.push('fbo incomplete');
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  diag['tex_' + VARIANTS[variant]] = seen; diag.bg = bg; diag.size = [uiW, uiH, canvas.width, canvas.height];
  return hit >= 2;
}
function canvasShowsPage(){
  const bg = bgColor(); let hit = 0; const seen = [];
  for (let k = 0; k < 6; k++) {
    const yc = 34 + 24 * Math.floor(k * (H - 60) / 144);
    gl.readPixels(Math.round(4 * dpr), canvas.height - 1 - Math.round(yc * dpr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probePx);
    if (near(probePx, 0, bg)) hit++; if (k < 2) seen.push([...probePx]);
  }
  diag[safe ? 'out_safe' : 'out'] = seen;
  return hit >= 2;
}
// Frames the browser really showed. A panel that is hidden or still opening produces none, and that is not a failure.
let live = 0, lastBeat = -1e9, lastDraw = 0, lost = false;
const onScreen = () => performance.now() - lastBeat < 400 && canvas.clientWidth > 40 && canvas.clientHeight > 40;
function giveUp(why){ if (live < 600) { variant = 0; checks = 0; safe = 0; outOK = false; needUpload = true; } else demote(why); }
function upload(){
  try {
    uploadWith(VARIANTS[variant]);
    uiReady = true; needUpload = false; stats.uploads++; stats.total = (stats.total || 0) + 1; diag.err = undefined;
    if (!texOK) {
      const e = gl.getError(); if (e) diag.glerr = e;
      if (textureHoldsPage()) texOK = true;
      else if (!onScreen()) { uiReady = false; needUpload = true; }
      else if (++checks >= 3) { checks = 0; uiReady = false; needUpload = true; if (++variant >= VARIANTS.length) giveUp('The browser handed WebGL an empty picture of the page.'); }
      else { uiReady = false; needUpload = true; }
    }
  } catch (e) {
    diag.err = String(e).slice(0, 160);
    if (!texOK && onScreen() && ++checks >= 20) { checks = 0; if (++variant >= VARIANTS.length) giveUp('Uploading the page to WebGL threw an error.'); }
  }
}

/* ---------------------------------------------------------------- water simulation */
let seed = 20261112;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const drops = [];
const hero = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, R: 90, k: 0, w: 0, wv: 0, placed: false };
let drag = null;
const impulses = [];
function impulse(x, y, r, s){ if (impulses.length < 64) impulses.push(x, y, r, s); }
function addDrop(x, y, r, vx = 0, vy = 0){
  if (drops.length >= MAXD - 40) return null;
  const d = { x, y, r, vx, vy, th: 8.5 + rnd() * 3.5, slip: 1, slipT: rnd(), trail: r * 2, dying: false, lobes: null };
  // water never sits in perfect circles: bigger beads get a few overlapping lobes
  if (r > 5.5) { d.lobes = []; for (let i = 1 + (rnd() * 2.7 | 0); i > 0; i--) d.lobes.push(rnd() * 6.283, 0.32 + rnd() * 0.42, 0.5 + rnd() * 0.34); }
  drops.push(d); return d;
}
function dropSize(){ const u = rnd(); return u < 0.80 ? 3.2 + rnd() * 2.6 : u < 0.95 ? 5.6 + rnd() * 4.5 : 10.5 + rnd() * 6.5; }
// The page opens dry. Then one sheet of water runs down it and leaves the beads behind.
const INTRO = reduced ? 0 : 1.7;
let pending = [], introT = -1, introArmed = false, front = 1e9;
function seedDrops(){
  drops.length = 0; pending.length = 0;
  const keep = [...page.querySelectorAll('.lede,.btn,.ctl,.row,.ink,.patches,.job,h2,.heat,.heatfoot,.acuity p,.live,#note,.bar,.mono')].map(e => e.getBoundingClientRect());
  const head = page.querySelector('h1').getBoundingClientRect();
  const panels = [...page.querySelectorAll('.plate,.bench')].map(e => e.getBoundingClientRect());
  const clear = (x, y, r) => !(r > 5 && panels.some(b => x > b.left - r && x < b.right + r && y > b.top - r && y < b.bottom + r)) && !(r > 9 && x > head.left - r && x < head.right + r && y > head.top - r && y < head.bottom + r) && !keep.some(b => x > b.left - r && x < b.right + r && y > b.top - r && y < b.bottom + r) && Math.hypot(x - hero.x, y - hero.y) > hero.R + r + 6;
  const area = W * H / 1296000, cl = [];
  for (let i = 0; i < 11; i++) cl.push([rnd() * W, rnd() * H, 50 + rnd() * 110]);
  const place = (r, tries, loose) => {
    for (let t = 0; t < tries; t++) {
      let x, y;
      if (rnd() < 0.8) { const c = cl[rnd() * cl.length | 0], a = rnd() * 6.283, q = Math.sqrt(-2 * Math.log(1 - rnd() * 0.98)) * c[2]; x = c[0] + Math.cos(a) * q; y = c[1] + Math.sin(a) * q; }
      else { x = rnd() * W; y = rnd() * H; }
      if (x < 4 || y < 4 || x > W - 4 || y > H - 4) continue;
      if (clear(x, y, r) || (loose && rnd() < 0.12)) { const d = addDrop(x, y, r); if (d) d.th = Math.max(r * 1.3, r + 3); return; }
    }
  };
  for (let i = 0; i < Math.round(5 * area) + 2; i++) place(17 + rnd() * rnd() * 22, 60, false);
  for (let i = 0; i < Math.round(15 * area); i++) place(7.5 + rnd() * 8, 30, false);
  for (let i = 0; i < Math.round(125 * area); i++) place(2.9 + rnd() * rnd() * 3.6, 8, false);
  if (introT < INTRO) { pending = drops.splice(0).sort((a, b) => b.y - a.y); front = -1e9; }
}
function placeHero(){
  const b = $('home').getBoundingClientRect();
  hero.R = Math.max(84, Math.min(132, Math.min(W, H) * 0.142));
  hero.x = hero.tx = Math.min(W - hero.R * 0.8, b.left + b.width * 0.5); hero.y = hero.ty = Math.max(hero.R * 0.6, Math.min(H - hero.R * 0.6, b.top + b.height * 0.42));
  hero.placed = true;
  if (!hero.moved) seedDrops();
}
function layoutChanged(){
  if (!hero.moved) hero.placed = false;
  for (const d of drops) { d.x = Math.min(d.x, W + 10); }
}
function shake(x, y, power){
  for (const d of drops) {
    const dx = d.x - x, dy = d.y - y, q = dx * dx + dy * dy;
    if (q > 170 * 170) continue;
    const l = Math.sqrt(q) + 1e-3, a = (1 - l / 170) * power;
    d.vx += dx / l * 90 * a; d.vy += dy / l * 90 * a;
    if (rnd() < a * 0.5) d.th = Math.min(d.th, d.r - 0.2);
  }
}
function splash(x, y){
  for (let i = 0; i < 54; i++) {
    const a = rnd() * 6.283, sp = 90 + rnd() * rnd() * 760, r = rnd() < 0.86 ? 2.4 + rnd() * 3.4 : 6 + rnd() * 3.5;
    addDrop(x + Math.cos(a) * 8, y + Math.sin(a) * 8, r, Math.cos(a) * sp, Math.sin(a) * sp);
  }
  impulse(x, y, 26, 2.6); shake(x, y, 1);
}
let rainAcc = 0;
const grid = new Map();
function stepDrops(dt){
  if (!hero.placed && W > 1) placeHero();
  if (introT < INTRO) {
    if (introArmed) introT = Math.max(0, introT) + dt;
    const u = Math.max(0, Math.min(1, (introT - 0.25) / (INTRO - 0.25)));
    front = introT < 0.25 ? -1e9 : u * u * (3 - 2 * u) * (H + 160) - 80;
    while (pending.length && pending[pending.length - 1].y < front - 10) drops.push(pending.pop());
    if (u > 0 && u < 1) for (let i = 0; i < 6; i++) impulse(rnd() * W, front + (rnd() - 0.5) * 14, 12, 0.5);
    if (introT >= INTRO) { front = 1e9; while (pending.length) drops.push(pending.pop()); }
  }
  if (P.rain > 0 && introT >= INTRO) {
    rainAcc += dt * (0.4 + 46 * P.rain * P.rain) * Math.min(2.2, W * H / 921600);
    while (rainAcc > 1) { rainAcc--; const r = dropSize(), x = rnd() * W, y = rnd() * H; if (addDrop(x, y, r)) impulse(x, y, 3 + r * 0.6, 0.10 + r * 0.035); }
  }
  // the big drop
  const kt = P.loupe && front > hero.y ? 1 : 0; hero.k += (kt - hero.k) * Math.min(1, dt * 7);
  if (drag) {
    hero.vx += ((hero.tx - hero.x) * 260 - hero.vx * 24) * dt; hero.vy += ((hero.ty - hero.y) * 260 - hero.vy * 24) * dt;
  } else { const fr = Math.exp(-dt * 5); hero.vx *= fr; hero.vy *= fr; }
  hero.x += hero.vx * dt; hero.y += hero.vy * dt;
  hero.wv += (-hero.w * 220 - hero.wv * 9) * dt; hero.w += hero.wv * dt;
  const hr = hero.R * hero.k * (1 + hero.w * 0.05);
  const hs = Math.hypot(hero.vx, hero.vy);
  if (hs > 30 && hero.k > 0.5 && rnd() < dt * 30) impulse(hero.x, hero.y, hr * 0.5, Math.min(0.5, hs / 2400));

  const fr = Math.exp(-dt * 4.2), crowd = drops.length > MAXD * 0.7;
  grid.clear();
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (d.dying) d.r *= Math.exp(-dt * 9);
    else if (d.r < 4.6) d.r -= dt * (crowd ? 0.5 : d.wet ? (d.age < d.hold ? 0.04 : 0.30) : 0.06);
    d.age = (d.age || 0) + dt;
    if (d.r < (d.wet ? 1.7 : 2.6) || d.y - d.r > H + 30 || d.x < -40 || d.x > W + 40) { drops[i] = drops[drops.length - 1]; drops.pop(); continue; }
    if (d.pool) d.r -= dt * 0.45;
    if (d.r > d.th && !d.pool) {
      d.slipT -= dt;
      if (d.slipT < 0) { d.slip = rnd() < 0.22 ? 0.03 : 0.3 + rnd() * 0.7; d.slipT = 0.2 + rnd() * 1.4; }
      const e = d.r - d.th * 0.55, vt = Math.min(560, e * e * 2.4 + 14) * d.slip;
      d.vy += (vt - d.vy) * Math.min(1, dt * 4);
      d.vx += ((rnd() - 0.5) * 70 - d.vx * 1.6) * dt * 3;
      d.trail -= Math.abs(d.vy) * dt;
      if (d.trail < 0 && d.r > 7.5) {
        const tr = d.r * (0.17 + rnd() * 0.14);
        const t = addDrop(d.x + (rnd() - 0.5) * d.r * 0.5, d.y - d.r * 0.85, Math.max(2.3, tr));
        if (t) t.th = 99;
        d.r = Math.cbrt(Math.max(1, d.r * d.r * d.r - tr * tr * tr * 0.9));
        d.trail = d.r * (1.3 + rnd() * 3.2);
      }
    } else { d.vx *= fr; d.vy *= fr; }
    d.fly = d.vx * d.vx + d.vy * d.vy > 2500;
    d.x += d.vx * dt; d.y += d.vy * dt;
    // water that reaches the bottom edge gathers there, then slowly dries
    if (d.y > H - d.r * 0.3) { d.y = H - d.r * 0.3; d.vy = 0; d.pool = true; }
    // swallowed by the big drop
    if (hero.k > 0.6) {
      const dx = d.x - hero.x, dy = d.y - hero.y;
      if (dx * dx + dy * dy < (hr * 0.93) * (hr * 0.93)) { hero.wv += Math.min(3, d.r * 0.22); drops[i] = drops[drops.length - 1]; drops.pop(); continue; }
    }
    const key = (d.x >> 6) + (d.y >> 6) * 4096;
    let cell = grid.get(key); if (!cell) grid.set(key, cell = []); cell.push(d);
  }
  // beads that touch become one bead
  for (const d of drops) {
    if (d.r <= 0) continue;
    const cx = d.x >> 6, cy = d.y >> 6;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cell = grid.get(cx + ox + (cy + oy) * 4096); if (!cell) continue;
      for (const e of cell) {
        if (e === d || e.r <= 0 || e.r > d.r || (e.r === d.r && e.x <= d.x) || e.fly || d.fly) continue;
        const dx = e.x - d.x, dy = e.y - d.y, rr = (d.r + e.r) * 0.82;
        if (d.wet && e.wet && (d.age < d.hold || e.age < e.hold)) continue;
        if (dx * dx + dy * dy < rr * rr) {
          const a = d.r * d.r * d.r, b = e.r * e.r * e.r, s = a + b;
          d.x = (d.x * a + e.x * b) / s; d.y = (d.y * a + e.y * b) / s;
          d.vx = (d.vx * a + e.vx * b) / s; d.vy = (d.vy * a + e.vy * b) / s;
          d.r = Math.cbrt(s); d.dying = d.dying && e.dying; e.r = 0;
        }
      }
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) if (drops[i].r <= 0) { drops[i] = drops[drops.length - 1]; drops.pop(); }
}
function fillInstances(){
  let n = 0;
  const put = (x, y, r, sx, sy) => { if (n >= MAXD) return; const o = n * 5; inst[o] = x; inst[o + 1] = y; inst[o + 2] = r; inst[o + 3] = sx; inst[o + 4] = sy; n++; };
  const hr = hero.R * hero.k * (1 + hero.w * 0.05);
  if (hr > 2) {
    const s = Math.hypot(hero.vx, hero.vy), a = Math.min(0.3, s / 2600) + Math.abs(hero.w) * 0.04;
    const sx = s > 1 ? hero.vx / s * a : a, sy = s > 1 ? hero.vy / s * a : 0;
    put(hero.x, hero.y, hr, sx, sy);
  }
  for (const d of drops) {
    const s = Math.hypot(d.vx, d.vy), a = Math.min(0.42, s / 620);
    const sx = s > 1 ? d.vx / s * a : 0, sy = s > 1 ? d.vy / s * a : 0;
    put(d.x, d.y, d.lobes ? d.r * 0.9 : d.r, sx, sy);
    if (d.lobes) for (let i = 0; i < d.lobes.length; i += 3) put(d.x + Math.cos(d.lobes[i]) * d.lobes[i + 1] * d.r, d.y + Math.sin(d.lobes[i]) * d.lobes[i + 1] * d.r, d.lobes[i + 2] * d.r, sx, sy);
    if (s > 120 && d.r > 6) put(d.x - d.vx / s * d.r * 0.95, d.y - d.vy / s * d.r * 0.95, d.r * 0.62, d.vx / s * a, d.vy / s * a);
  }
  return n;
}

/* ---------------------------------------------------------------- pointer, keyboard, controls */
const CONTROL = 'input,button,select,textarea,a,label,summary,[contenteditable]';
const overHero = (x, y) => P.loupe && Math.hypot(x - hero.x, y - hero.y) < hero.R * hero.k * 0.94;
let px = 0, py = 0, pdown = false, keyboard = false, trailAcc = 0;
addEventListener('pointerdown', e => {
  keyboard = false; pdown = true; hero.moved = true; if (introT < INTRO) { introT = INTRO; introArmed = true; front = 1e9; while (pending.length) drops.push(pending.pop()); } px = e.clientX; py = e.clientY;
  impulse(px, py, 9, 3.2); shake(px, py, 0.55);
  if (overHero(px, py) && !(e.target instanceof Element && e.target.closest(CONTROL))) {
    drag = { id: e.pointerId, ox: hero.x - px, oy: hero.y - py };
    hero.tx = hero.x; hero.ty = hero.y; hero.wv += 1.2;
    e.preventDefault();
    page.classList.add('grabbing');
  }
}, { capture: true });
addEventListener('pointermove', e => {
  const x = e.clientX, y = e.clientY, sp = Math.hypot(x - px, y - py);
  if (drag && e.pointerId === drag.id) { hero.tx = x + drag.ox; hero.ty = y + drag.oy; }
  else if (pdown) { if (sp > 3) impulse(x, y, 7, Math.min(0.5, sp * 0.03)); }
  else if (!reduced && sp > 2) {
    impulse(x, y, 6, Math.min(0.10, sp * 0.006));
    // the pointer is a wet fingertip: it leaves a line of small beads that gather and run
    if (introT >= INTRO && !(e.target instanceof Element && e.target.closest(CONTROL + ',.bench,.plate,.live,.bar')) && !overHero(x, y)) {
      const n = Math.min(24, Math.floor((trailAcc + sp) / 2.2));
      for (let i = 1; i <= n; i++) {
        const u = (i * 2.2 - trailAcc) / sp, d = addDrop(px + (x - px) * u + (rnd() - 0.5) * 1.2, py + (y - py) * u + (rnd() - 0.5) * 1.2, 1.9 + rnd() * 1.0);
        if (d) { d.wet = true; d.th = 6.4 + rnd() * 1.6; d.hold = 0.9 + rnd() * 1.3; }
      }
      trailAcc = n ? (trailAcc + sp) - n * 2.2 : trailAcc + sp;
    } else trailAcc = 0;
  }
  if (!drag) page.classList.toggle('grab', overHero(x, y) && !(e.target instanceof Element && e.target.closest(CONTROL)));
  px = x; py = y;
}, { capture: true, passive: true });
const endDrag = () => { pdown = false; if (drag) { drag = null; page.classList.remove('grabbing'); hero.wv -= 1.5; } };
addEventListener('pointerup', endDrag, { capture: true }); addEventListener('pointercancel', endDrag, { capture: true });
addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false, capture: true });
addEventListener('selectstart', e => { if (drag) e.preventDefault(); }, { capture: true });
// a press that grabs the big drop must not clear a selection the visitor made: seeing it through the drop is the point
addEventListener('mousedown', e => { if (drag) e.preventDefault(); }, { capture: true });
addEventListener('keydown', e => { if (e.key === 'Tab') keyboard = true; }, { capture: true });
page.addEventListener('focusin', e => {
  if (!keyboard) return; const b = e.target.getBoundingClientRect();
  impulse(b.left + b.width / 2, b.top + b.height / 2, Math.max(12, Math.min(40, b.height * 0.6)), 0.8);
});
const meas = document.createElement('canvas').getContext('2d');
let typedN = 0;
$('note').addEventListener('input', e => {
  const el = e.target, b = el.getBoundingClientRect(), cs = getComputedStyle(el);
  meas.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  const x = b.left + 14 + Math.min(b.width - 28, meas.measureText(el.value.slice(0, el.selectionStart || 0)).width);
  if ((!e.inputType || e.inputType.startsWith('insert')) && (typedN++ % 2 === 0)) { const d = addDrop(x - 12, b.top + b.height / 2 + 8 + (rnd() - 0.5) * 3, 2.8 + rnd() * 0.9); if (d) d.th = 5.6 + rnd(); }
  impulse(x, b.top + b.height / 2, 8, 0.55);
});
$('splash').addEventListener('click', e => { const b = e.currentTarget.getBoundingClientRect(); splash(b.left + b.width / 2, b.top + b.height / 2); });
$('wipe').addEventListener('click', () => { for (const d of drops) d.dying = true; });

/* ---------------------------------------------------------------- frame */
let last = 0, simAcc = 0, flip = 0, dark = 0, cur = 0;
const impBuf = new Float32Array(32);
function frame(now, fixed, simOnly){
  const dt = fixed || Math.max(0.001, Math.min(0.05, last ? (now - last) / 1000 : 0.016)); last = now;
  if (themeDirty) { themeDirty = false; const m = parseInt(toHex(getComputedStyle(page).backgroundColor).slice(1), 16); dark = ((m >> 16) * 0.3 + (m >> 8 & 255) * 0.6 + (m & 255) * 0.1) < 110 ? 1 : 0; }
  stepDrops(dt);

  gl.disable(gl.BLEND);
  gl.bindVertexArray(vaoFull);
  // ripples, fixed 240 Hz steps
  gl.useProgram(progRipple.p);
  gl.viewport(0, 0, rip[0].w, rip[0].h);
  gl.uniform2f(progRipple.u.uTexel, 1 / rip[0].w, 1 / rip[0].h); gl.uniform2f(progRipple.u.uRes, W, H); gl.uniform1i(progRipple.u.uPrev, 0);
  gl.activeTexture(gl.TEXTURE0);
  simAcc = Math.min(simAcc + dt * 240, 8);
  let first = true;
  while (simAcc >= 1) {
    simAcc--;
    let n = 0;
    if (first) { n = Math.min(8, impulses.length / 4); impBuf.fill(0); for (let i = 0; i < n * 4; i++) impBuf[i] = impulses[i]; impulses.splice(0, n * 4); first = impulses.length > 0; }
    gl.uniform1i(progRipple.u.uN, n); gl.uniform4fv(progRipple.u.uImp, impBuf);
    gl.bindFramebuffer(gl.FRAMEBUFFER, rip[1 - cur].fb); gl.bindTexture(gl.TEXTURE_2D, rip[cur].t);
    gl.drawArrays(gl.TRIANGLES, 0, 3); cur = 1 - cur;
  }
  // bead field
  const n = fillInstances();
  gl.bindFramebuffer(gl.FRAMEBUFFER, field.fb); gl.viewport(0, 0, field.w, field.h);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  if (n) {
    gl.useProgram(progField.p); gl.uniform2f(progField.u.uRes, W, H);
    gl.bindVertexArray(vaoField); gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.subarray(0, n * 5));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.disable(gl.BLEND);
  }
  if (simOnly) return;
  // glass
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(progGlass.p); gl.bindVertexArray(vaoFull);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, uiTex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, field.t);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rip[cur].t);
  const u = progGlass.u;
  gl.uniform1i(u.uUI, 0); gl.uniform1i(u.uField, 1); gl.uniform1i(u.uRip, 2);
  gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uRipTexel, 1 / rip[0].w, 1 / rip[0].h);
  gl.uniform3f(u.uHero, hero.x, hero.y, hero.R * hero.k * (1 + hero.w * 0.05)); gl.uniform1f(u.uRipPx, W / rip[0].w); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uIor, P.ior); gl.uniform1f(u.uDisp, P.disp); gl.uniform1f(u.uDark, dark); gl.uniform1f(u.uFlipY, flip); gl.uniform1f(u.uSafe, safe);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.activeTexture(gl.TEXTURE0);
  stats.frames++;
}

let painted = 0;
canvas.onpaint = e => {
  if (dead || lost) return;
  if (needUpload || !e.changedElements || e.changedElements.length) upload();
  if (dead) return;
  if (uiReady && !window.__lg.hold) {
    const now = performance.now(); frame(now); painted++; lastDraw = now; pace(now);
    if (!outOK && painted >= 3 && onScreen()) {
      if (canvasShowsPage()) { outOK = true; if (safe) giveUp('The water shader produced no picture on this GPU, although a plain copy of the page did.'); }
      else if (!safe) { safe = 1; }
      else giveUp('WebGL drew nothing to the screen, even for a plain copy of the page.');
    }
  }
  canvas.requestPaint();
};
function beat(now){
  if (dead) return;
  live++; lastBeat = performance.now();
  if (!lost && !window.__lg.hold && live % 30 === 0 && lastBeat - lastDraw > 500 && onScreen()) {
    if (canvas.width < 41) resize();
    needUpload = true; canvas.requestPaint();
    if (!painted && live >= 900) demote('No frame was drawn.');
  }
  requestAnimationFrame(beat);
}
requestAnimationFrame(beat);
if (diag.shader || diag.link) demote('A shader failed to compile.');
let lostT = 0;
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; lostT = setTimeout(() => demote('The graphics context was lost.'), 20000); });
canvas.addEventListener('webglcontextrestored', () => {
  if (dead) return;
  clearTimeout(lostT); lost = false; rip = field = null; uiW = uiH = 0; uploadWith.last = null; texOK = outOK = uiReady = false; variant = checks = safe = painted = cur = 0;
  initGL(); probeFb = gl.createFramebuffer(); resize(); canvas.requestPaint();
});
resize();
canvas.requestPaint();
const arm = () => { if (introArmed) return; introArmed = true; if (!hero.moved) hero.placed = false; };
document.fonts ? document.fonts.ready.then(arm) : arm();
setTimeout(arm, 1500);
window.__lg = { hold: false, diag, P, drops, hero, stats, impulse, splash, addDrop, run(n){ for (let i = 0; i < n; i++) frame(performance.now(), 1 / 60, i < n - 1); }, get flip(){ return flip; }, set flip(v){ flip = v; }, get quality(){ return quality; }, set quality(v){ quality = v; resize(lastPw, lastPh); } };
})();
