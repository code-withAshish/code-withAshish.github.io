// The cursor is a lamp. The system pointer is hidden on mouse devices and replaced by a glowing
// orb; a pool of light follows it (slightly behind, like a lamp on a cord) and the rest of the
// page falls a little into shadow. Over something clickable the orb flares into a spinning star,
// a click throws sparks, and moving leaves a faint dust of light.
// The hero reads `lampState` to cast the name's shadow.
export const lampState = {
  seen: false,
  x: 0, y: 0, // pointer, viewport coordinates
  lx: 0, ly: 0, // eased light position, viewport coordinates
};

const fine = matchMedia('(pointer: fine)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (fine && !(window as any).__lamp) {
  (window as any).__lamp = true;
  const root = document.documentElement;

  const veil = document.createElement('div');
  veil.className = 'lamp-veil';
  veil.setAttribute('aria-hidden', 'true');
  const bulb = document.createElement('div');
  bulb.className = 'lamp';
  bulb.setAttribute('aria-hidden', 'true');
  bulb.innerHTML =
    '<span class="star"><svg viewBox="0 0 24 24"><path d="M12 0C12.8 8 16 11.2 24 12C16 12.8 12.8 16 12 24C11.2 16 8 12.8 0 12C8 11.2 11.2 8 12 0Z"/></svg></span><i></i>';
  document.body.append(veil, bulb);

  const INTERACTIVE = 'a, button, summary, input, select, textarea, label, .ch, [role="button"]';
  const COLOURS = ['var(--accent)', 'var(--accent-2)', 'var(--shadow-1)', 'var(--shadow-2)'];
  let raf = 0;

  // ---------- sparks ----------
  let alive = 0;
  const spark = (x: number, y: number, dx: number, dy: number, size: number, ms: number) => {
    if (reduce || alive > 60) return;
    const s = document.createElement('span');
    s.className = 'spark';
    s.style.background = COLOURS[(Math.random() * COLOURS.length) | 0];
    s.style.width = s.style.height = `${size}px`;
    s.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
    document.body.append(s);
    alive++;
    s.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
        { transform: `translate(${x + dx}px, ${y + dy}px) scale(0)`, opacity: 0 },
      ],
      { duration: ms, easing: 'cubic-bezier(.15, .7, .3, 1)', fill: 'forwards' },
    ).onfinish = () => {
      s.remove();
      alive--;
    };
  };
  const burst = (x: number, y: number) => {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 34 + Math.random() * 70;
      spark(x, y, Math.cos(a) * d, Math.sin(a) * d, 3 + Math.random() * 4, 500 + Math.random() * 450);
    }
  };
  let trailed = 0;
  let lastX = 0;
  let lastY = 0;

  // ---------- the lamp itself ----------
  const frame = () => {
    raf = 0;
    const k = reduce ? 1 : 0.2;
    lampState.lx += (lampState.x - lampState.lx) * k;
    lampState.ly += (lampState.y - lampState.ly) * k;
    bulb.style.transform = `translate(${lampState.x.toFixed(1)}px, ${lampState.y.toFixed(1)}px)`;
    veil.style.setProperty('--cx', `${lampState.lx.toFixed(1)}px`);
    veil.style.setProperty('--cy', `${lampState.ly.toFixed(1)}px`);
    if (Math.abs(lampState.x - lampState.lx) > 0.2 || Math.abs(lampState.y - lampState.ly) > 0.2) {
      raf = requestAnimationFrame(frame);
    }
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      lampState.x = e.clientX;
      lampState.y = e.clientY;
      if (!lampState.seen) {
        lampState.seen = true;
        lampState.lx = e.clientX;
        lampState.ly = e.clientY;
        lastX = e.clientX;
        lastY = e.clientY;
        root.classList.add('has-lamp');
      }
      root.classList.add('lamp-on');
      const el = e.target instanceof Element ? e.target : null;
      const hot = !!el?.closest(INTERACTIVE);
      bulb.classList.toggle('hot', hot);
      root.classList.toggle('lamp-hot', hot);

      // A dust of light behind the cursor: one mote every ~40px of travel.
      trailed += Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;
      if (trailed > 40) {
        trailed = 0;
        spark(e.clientX, e.clientY, (Math.random() - 0.5) * 18, 12 + Math.random() * 26, 2.5 + Math.random() * 2.5, 700 + Math.random() * 400);
      }
      kick();
    },
    { passive: true },
  );
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    bulb.classList.add('down');
    burst(e.clientX, e.clientY);
  });
  addEventListener('pointerup', () => bulb.classList.remove('down'));
  root.addEventListener('mouseleave', () => root.classList.remove('lamp-on', 'lamp-hot'));
  root.addEventListener('mouseenter', () => lampState.seen && root.classList.add('lamp-on'));
}
