import { lampState } from './cursor';

// The hero is a toy. Each letter of the name is a loose object on a spring:
//  - they drop in on load and settle into the name,
//  - they shy away from the cursor and swing back,
//  - a mouse can grab one and fling it; a tap pokes it,
//  - the cursor lamp throws one shared long shadow from the whole name.
const hero = document.getElementById('hero');
const nameEl = document.getElementById('name');
const glow = document.getElementById('glow');
const bulb = document.getElementById('bulb');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const LAYERS = 20;

interface Letter {
  el: HTMLElement;
  hx: number; hy: number; // home centre, page coordinates
  x: number; y: number; vx: number; vy: number; // offset from home
  r: number; vr: number; // rotation, radians
  startAt: number; started: boolean;
  mix: string; // shadow colour for this letter
}

const letters: Letter[] = [...document.querySelectorAll<HTMLElement>('.ch')].map((el, i, all) => {
  const t = all.length > 1 ? i / (all.length - 1) : 0;
  return {
    el, hx: 0, hy: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0,
    startAt: 0, started: false,
    mix: `color-mix(in srgb, var(--shadow-1) ${Math.round((1 - t) * 100)}%, var(--shadow-2))`,
  };
});

let fs = 200;

function place(l: Letter) {
  l.el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0) rotate(${l.r.toFixed(3)}rad)`;
}

function measure() {
  if (!nameEl) return;
  for (const l of letters) l.el.style.transform = 'none';
  for (const l of letters) {
    const b = l.el.getBoundingClientRect();
    l.hx = b.left + b.width / 2 + scrollX;
    l.hy = b.top + b.height / 2 + scrollY;
  }
  fs = parseFloat(getComputedStyle(nameEl).fontSize);
  for (const l of letters) place(l);
}

function dropIn(now: number) {
  letters.forEach((l, i) => {
    l.x = (Math.random() - 0.5) * fs * 0.5;
    l.y = -(fs * 0.7 + Math.random() * fs * 0.7);
    l.r = (Math.random() - 0.5) * 1.6;
    l.vx = l.vy = l.vr = 0;
    l.startAt = now + 250 + i * 80;
    l.started = false;
    l.el.style.opacity = '0';
  });
}

// ---------- pointer (page coordinates) ----------
const px = () => lampState.x + scrollX;
const py = () => lampState.y + scrollY;
let dragged: Letter | null = null;
let grab = { x: 0, y: 0 };

for (const l of letters) {
  l.el.addEventListener('pointerdown', (e) => {
    if (reduce) return;
    if (e.pointerType === 'touch') {
      // Taps poke a letter; scrolling is left alone.
      l.vy -= 700 + Math.random() * 300;
      l.vr += (Math.random() - 0.5) * 14;
      return;
    }
    dragged = l;
    grab = { x: e.clientX + scrollX - (l.hx + l.x), y: e.clientY + scrollY - (l.hy + l.y) };
    l.el.setPointerCapture(e.pointerId);
    l.el.classList.add('held');
    e.preventDefault();
  });
  const release = () => {
    if (dragged === l) dragged = null;
    l.el.classList.remove('held');
  };
  l.el.addEventListener('pointerup', release);
  l.el.addEventListener('pointercancel', release);
}

// ---------- physics ----------
const K = 70; // spring back to home
const C = 8.5; // damping (under-damped, so letters overshoot a little)
const KR = 60;
const CR = 7;
const PUSH = 5200; // how hard the cursor shoves a letter
const SPIN = 18;

function step(l: Letter, dt: number, now: number) {
  if (!l.started) {
    if (now < l.startAt) return;
    l.started = true;
    l.el.style.opacity = '1';
  }
  let ax: number;
  let ay: number;
  if (dragged === l) {
    ax = (px() - grab.x - l.hx - l.x) * 420 - l.vx * 30;
    ay = (py() - grab.y - l.hy - l.y) * 420 - l.vy * 30;
    l.vr += (-l.r * KR - l.vr * CR + l.vx * 0.004) * dt;
  } else {
    ax = -l.x * K - l.vx * C;
    ay = -l.y * K - l.vy * C;
    let ar = -l.r * KR - l.vr * CR;
    if (fine && lampState.seen && !dragged) {
      const dx = l.hx + l.x - px();
      const dy = l.hy + l.y - py();
      const d = Math.hypot(dx, dy) || 1;
      const R = fs * 0.8;
      if (d < R) {
        const f = (1 - d / R) ** 2;
        ax += (dx / d) * f * PUSH;
        ay += (dy / d) * f * PUSH;
        ar += (dx / d) * f * SPIN;
      }
    }
    l.vr += ar * dt;
  }
  l.vx += ax * dt;
  l.vy += ay * dt;
  l.x += l.vx * dt;
  l.y += l.vy * dt;
  l.r += l.vr * dt;
}

// ---------- lamp ----------
type Pt = { x: number; y: number };
let drift: Pt | null = null;

/** Where the light is, in page coordinates. The cursor when there is one, a slow drift otherwise. */
function lampPage(t: number, h: DOMRect): Pt {
  if (lampState.seen) return { x: lampState.lx + scrollX, y: lampState.ly + scrollY };
  const target = reduce
    ? { x: h.left + scrollX + h.width * 0.75, y: h.top + scrollY + h.height * 0.1 }
    : {
        x: h.left + scrollX + h.width * (0.5 + 0.46 * Math.sin(t / 4800)),
        y: h.top + scrollY + h.height * (0.5 + 0.45 * Math.sin(t / 3300 + 1.3)),
      };
  if (!drift) drift = { ...target };
  const k = reduce ? 1 : 0.07;
  drift.x += (target.x - drift.x) * k;
  drift.y += (target.y - drift.y) * k;
  return drift;
}

function shadows(L: Pt) {
  if (!nameEl) return;
  const r = nameEl.getBoundingClientRect();
  const cx = r.left + scrollX + r.width / 2;
  const cy = r.top + scrollY + r.height / 2;
  const vx = cx - L.x;
  const vy = cy - L.y;
  const dist = Math.hypot(vx, vy) || 1;
  // One direction for the whole name, so the shadows stay parallel at any angle. The length
  // grows smoothly with distance and tops out well short of the next letter.
  const len = fs * 0.3 * (dist / (dist + innerWidth * 0.2));
  const wx = (vx / dist) * len;
  const wy = (vy / dist) * len;
  for (const l of letters) {
    // text-shadow turns with the letter, so rotate the offset back into the letter's own space.
    const c = Math.cos(-l.r);
    const s = Math.sin(-l.r);
    const lx = wx * c - wy * s;
    const ly = wx * s + wy * c;
    const parts: string[] = [];
    for (let i = 1; i <= LAYERS; i++) {
      const f = i / LAYERS;
      const pct = Math.round(70 - f * 40);
      parts.push(`${(lx * f).toFixed(1)}px ${(ly * f).toFixed(1)}px 0 color-mix(in srgb, ${l.mix} ${pct}%, transparent)`);
    }
    l.el.style.textShadow = parts.join(',');
  }
}

let prev = 0;
function frame(t: number) {
  if (!hero) return;
  const h = hero.getBoundingClientRect();
  const nearScreen = h.bottom > -300 && h.top < innerHeight + 300;
  const dt = Math.min(0.033, (t - prev) / 1000 || 0.016);
  prev = t;

  if (nearScreen) {
    if (!reduce) for (let n = 0; n < 2; n++) for (const l of letters) step(l, dt / 2, t);
    for (const l of letters) if (l.started || reduce) place(l);
    const L = lampPage(t, h);
    shadows(L);
    // Without a mouse there is no cursor lamp, so the hero draws its own.
    const own = !lampState.seen;
    const vx = L.x - scrollX;
    const vy = L.y - scrollY;
    glow?.style.setProperty('--vx', `${vx.toFixed(0)}px`);
    glow?.style.setProperty('--vy', `${vy.toFixed(0)}px`);
    if (bulb) bulb.style.transform = `translate(${vx.toFixed(0)}px, ${vy.toFixed(0)}px)`;
    const onScreen = h.bottom > 0 && h.top < innerHeight;
    if (glow) glow.style.opacity = own && onScreen ? '1' : '0';
    if (bulb) bulb.style.opacity = own && onScreen && !reduce ? '1' : '0';
  }
  if (!reduce) requestAnimationFrame(frame);
}

function start() {
  measure();
  if (!reduce) dropIn(performance.now());
  requestAnimationFrame(frame);
  if (reduce) {
    for (const ev of ['pointermove', 'scroll'] as const) {
      addEventListener(ev, () => requestAnimationFrame(frame), { passive: true });
    }
  }
}

addEventListener('resize', measure);
if (document.fonts?.ready) document.fonts.ready.then(start);
else start();
