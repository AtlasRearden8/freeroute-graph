// Footer wordmark, as on asdaledynamics.com: letters near the pointer lift, fill pink and glow;
// the rest bob gently. Runs only while the footer is on screen, and holds still for reduced motion.

export function wordmark(el: HTMLElement) {
  const text = el.textContent ?? '';
  el.replaceChildren();
  const letters = [...text].map((ch) => {
    const s = document.createElement('span');
    s.textContent = ch;
    if (ch === ' ') s.style.width = '0.22em';
    el.append(s);
    return { el: s, y: 0, f: 0 };
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, seen: false };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!mouse.seen) { mouse.seen = true; mouse.sx = mouse.x; mouse.sy = mouse.y; }
  }, { passive: true });

  let raf = 0;
  const tick = (ms: number) => {
    const t = ms / 1000;
    mouse.sx = lerp(mouse.sx, mouse.x, 0.14);
    mouse.sy = lerp(mouse.sy, mouse.y, 0.14);
    letters.forEach((l, i) => {
      const r = l.el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mouse.sx);
      const near = mouse.seen && Math.abs(mouse.sy - (r.top + r.height / 2)) < r.height ? Math.max(0, 1 - d / (innerWidth * 0.16)) : 0;
      l.f = lerp(l.f, near, 0.12);
      l.y = lerp(l.y, -near * 26 + Math.sin(t * 1.6 + i * 0.5) * 4, 0.12);
      l.el.style.transform = `translateY(${l.y.toFixed(2)}px)`;
      l.el.style.color = `rgb(255 63 164 / ${l.f.toFixed(3)})`;
      l.el.style.textShadow = l.f > 0.05 ? `0 0 ${Math.round(l.f * 60)}px rgb(255 63 164 / ${(l.f * 0.8).toFixed(2)})` : '';
    });
    raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(tick);
  }).observe(el);
}
