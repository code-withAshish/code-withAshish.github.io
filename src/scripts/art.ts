// Draws the generative picture on every <canvas data-art="..."> in the theme's colours.
type Colours = { fg: string; accent: string };
type Painter = (c: CanvasRenderingContext2D, w: number, h: number, col: Colours) => void;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const art: Record<string, Painter> = {
  waves(c, w, h, col) {
    const lines = 9;
    for (let i = 0; i < lines; i++) {
      c.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * (0.18 + i * 0.09) + Math.sin(x / (w * 0.115) + i * 0.7) * (h * 0.04 + i * h * 0.009);
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.strokeStyle = i === 5 ? col.accent : col.fg;
      c.globalAlpha = i === 5 ? 1 : 0.45;
      c.lineWidth = (i === 5 ? 2.5 : 1.5) * (h / 150);
      c.stroke();
    }
  },
  bars(c, w, h, col) {
    const r = rng(7);
    const n = 11;
    const bw = w / (n * 1.6);
    for (let i = 0; i < n; i++) {
      const bh = h * (0.2 + r() * 0.65);
      const x = w * 0.08 + i * ((w * 0.84) / n);
      c.fillStyle = i === n - 3 ? col.accent : col.fg;
      c.globalAlpha = i === n - 3 ? 1 : 0.4;
      c.fillRect(x, h * 0.88 - bh, bw, bh);
    }
  },
  dots(c, w, h, col) {
    const cols = Math.round(w / 16);
    const rows = Math.round(h / 16);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = ((i + 0.5) * w) / cols;
        const y = ((j + 0.5) * h) / rows;
        const d = Math.hypot(x - w * 0.68, y - h * 0.34) / w;
        const rad = Math.max(1, (h / 150) * (7 - d * 15));
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fillStyle = d < 0.09 ? col.accent : col.fg;
        c.globalAlpha = d < 0.09 ? 1 : 0.5;
        c.fill();
      }
  },
  steps(c, w, h, col) {
    const pts = [[0.12, 0.78], [0.3, 0.78], [0.3, 0.5], [0.55, 0.5], [0.55, 0.24], [0.86, 0.24]];
    const s = h / 150;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h)));
    c.strokeStyle = col.fg;
    c.globalAlpha = 0.45;
    c.lineWidth = 1.5 * s;
    c.stroke();
    pts.forEach((p, i) => {
      c.globalAlpha = 1;
      c.fillStyle = i === pts.length - 1 ? col.accent : col.fg;
      c.fillRect(p[0] * w - 5 * s, p[1] * h - 5 * s, 10 * s, 10 * s);
    });
  },
  rings(c, w, h, col) {
    const s = h / 150;
    for (let i = 1; i <= 6; i++) {
      c.beginPath();
      c.arc(w / 2, h / 2, i * h * 0.075, 0, Math.PI * 2);
      c.strokeStyle = col.fg;
      c.globalAlpha = 0.4;
      c.lineWidth = 1.5 * s;
      c.stroke();
    }
    c.beginPath();
    c.arc(w / 2, h / 2, 4 * h * 0.075, -1.2, 0.9);
    c.strokeStyle = col.accent;
    c.globalAlpha = 1;
    c.lineWidth = 4 * s;
    c.stroke();
  },
};

function drawAll() {
  const cs = getComputedStyle(document.documentElement);
  const col = { fg: cs.getPropertyValue('--fg').trim(), accent: cs.getPropertyValue('--accent').trim() };
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-art]').forEach((cv) => {
    const c = cv.getContext('2d');
    const paint = art[cv.dataset.art ?? ''];
    if (!c || !paint) return;
    c.clearRect(0, 0, cv.width, cv.height);
    c.globalAlpha = 1;
    paint(c, cv.width, cv.height, col);
  });
}

drawAll();
document.addEventListener('themechange', drawAll);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawAll);
