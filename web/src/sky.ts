// The hero background: every node and relationship in the Relate graph, laid out with a small
// force simulation and left to drift. The chosen model's neighbourhood lights up, with names,
// and sparks run outward along its relationships (pink where money is needed).

export interface SkyEdge { al: string; a: string; t: string; bl: string; b: string }

interface Node { key: string; label: string; name: string; x: number; y: number; vx: number; vy: number; ph: number; pay: boolean;
  /** where it is drawn now, and where it is heading (unit space) */ cx: number; cy: number; tx: number; ty: number }

const RADIUS: Record<string, number> = { Provider: 5.5, Offer: 4.2, Model: 3.6, Capability: 4.6, Requirement: 3.4, Limit: 2.2 };
const PINK = '255,63,164', VIOLET = '176,107,255', TEXT = '247,239,244';
const MAX_PULSES = 70;

/** A spark of light running along one relationship. */
interface Pulse { from: Node; to: Node; t0: number; dur: number; pay: boolean; lit: boolean }
/** A lit relationship, oriented away from the chosen model, with the time of its next spark. */
interface Route { from: Node; to: Node; pay: boolean; next: number }

export class Sky {
  private nodes: Node[] = [];
  private edges: [Node, Node, string][] = [];
  private lit = new Set<Node>();
  private litAt = 0;
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private raf = 0;
  private visible = true;
  private mx = 0;
  private my = 0;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private moving = false;
  private last = 0;
  private focus: Node | undefined;
  private routes: Route[] = [];
  private pulses: Pulse[] = [];
  private nextAmbient = 0;

  constructor(private canvas: HTMLCanvasElement, rows: SkyEdge[], payOffers: Set<string>) {
    this.ctx = canvas.getContext('2d')!;
    const byKey = new Map<string, Node>();
    const node = (label: string, name: string) => {
      const key = `${label}:${name}`;
      let n = byKey.get(key);
      if (!n) {
        const pay = (label === 'Offer' && payOffers.has(name)) || (label === 'Requirement' && /card|paid_plan|prepaid/.test(name));
        n = { key, label, name, x: Math.random() - 0.5, y: Math.random() - 0.5, vx: 0, vy: 0, ph: Math.random() * Math.PI * 2, pay, cx: 0, cy: 0, tx: 0, ty: 0 };
        byKey.set(key, n);
        this.nodes.push(n);
      }
      return n;
    };
    for (const r of rows) this.edges.push([node(r.al, r.a), node(r.bl, r.b), r.t]);
    this.settle();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => { this.mx = e.clientX / innerWidth - 0.5; this.my = e.clientY / innerHeight - 0.5; });
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.loop(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.loop());
  }

  /** Force layout in unit space, run once up front. */
  private settle() {
    const N = this.nodes;
    for (let it = 0; it < 420; it++) {
      const k = 1 - it / 420;
      for (let i = 0; i < N.length; i++) {
        for (let j = i + 1; j < N.length; j++) {
          const a = N[i], b = N[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy + 1e-4;
          const f = 0.0009 / d2;
          dx *= f; dy *= f;
          a.vx += dx; a.vy += dy; b.vx -= dx; b.vy -= dy;
        }
      }
      for (const [a, b] of this.edges) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) + 1e-6;
        const f = (d - 0.09) * 0.06;
        a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
      }
      for (const n of N) {
        n.vx -= n.x * 0.012; n.vy -= n.y * 0.012;
        n.x += n.vx * k; n.y += n.vy * k;
        n.vx *= 0.6; n.vy *= 0.6;
      }
    }
    // Normalise to fill a -1..1 box.
    const mx = Math.max(...N.map((n) => Math.abs(n.x))), my = Math.max(...N.map((n) => Math.abs(n.y)));
    for (const n of N) { n.x /= mx || 1; n.y /= my || 1; n.cx = n.tx = n.x; n.cy = n.ty = n.y; }
  }

  private resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw(performance.now());
  }

  /** Light up one model and what hangs off it. */
  focusModel(model: string) {
    const lit = new Set<Node>();
    const m = this.nodes.find((n) => n.label === 'Model' && n.name === model);
    if (m) {
      lit.add(m);
      const offers = new Set<Node>();
      for (const [a, b, t] of this.edges) {
        if (a === m && t === 'CAN') lit.add(b);
        if (b === m && t === 'COVERS') { lit.add(a); offers.add(a); }
        if (a === m && t === 'SERVES') lit.add(b);
        if (b === m && t === 'SERVES') lit.add(a);
      }
      for (const [a, b, t] of this.edges) if (offers.has(a) && (t === 'FROM' || t === 'REQUIRES')) lit.add(b);
    }
    this.lit = lit;
    this.litAt = performance.now();
    this.focus = m;
    // Depth from the model: tasks, offers and providers are 1 hop; an offer's provider and requirements 2.
    const depth = new Map<Node, number>();
    if (m) {
      depth.set(m, 0);
      for (const [a, b] of this.edges) { if (a === m && lit.has(b)) depth.set(b, 1); if (b === m && lit.has(a)) depth.set(a, 1); }
      for (const n of lit) if (!depth.has(n)) depth.set(n, 2);
    }
    // Sparks run outward from the model, one ring of hops after another.
    this.routes = [];
    this.pulses = this.pulses.filter((p) => !p.lit);
    for (const [a, b] of this.edges) {
      if (!lit.has(a) || !lit.has(b)) continue;
      const da = depth.get(a)!, db = depth.get(b)!;
      const [from, to] = db < da ? [b, a] : [a, b];
      this.routes.push({ from, to, pay: a.pay || b.pay, next: this.litAt + 120 + (Math.max(da, db) - 1) * 420 + Math.random() * 140 });
    }
    // Lit nodes line up in columns: tasks, the model, its offers, then providers and requirements.
    const col = (n: Node) => (n.label === 'Capability' ? 0 : n.label === 'Model' ? 1 : n.label === 'Offer' ? 2 : 3);
    const X = [-0.72, -0.26, 0.16, 0.8];
    const cols: Node[][] = [[], [], [], []];
    for (const n of lit) cols[col(n)].push(n);
    for (const n of this.nodes) { n.tx = n.x * 1.08; n.ty = n.y * 1.08; }
    cols.forEach((c, i) => {
      c.sort((a, b) => Number(a.pay) - Number(b.pay) || a.name.localeCompare(b.name));
      const gap = Math.min(0.28, 1.3 / Math.max(c.length, 1));
      c.forEach((n, j) => { n.tx = X[i]; n.ty = (j - (c.length - 1) / 2) * gap; });
    });
    if (this.still) for (const n of this.nodes) { n.cx = n.tx; n.cy = n.ty; }
    this.moving = true;
    this.loop();
  }

  private pos(n: Node, t: number) {
    const wide = this.w > 900;
    const cx = this.w * (wide ? 0.7 : 0.5), cy = this.h * 0.5;
    const sx = this.w * (wide ? 0.27 : 0.46), sy = this.h * 0.4;
    const drift = this.still ? 0 : 1;
    return {
      x: cx + n.cx * sx + Math.sin(t / 2600 + n.ph) * 6 * drift - this.mx * 18 * drift,
      y: cy + n.cy * sy + Math.cos(t / 3100 + n.ph) * 6 * drift - this.my * 14 * drift,
    };
  }

  private draw(t: number) {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    let moving = false;
    const dt = Math.max(0, Math.min(100, this.last ? t - this.last : 16));
    this.last = t;
    const k = 1 - Math.exp(-dt / 170);
    for (const n of this.nodes) {
      const dx = n.tx - n.cx, dy = n.ty - n.cy;
      if (Math.abs(dx) + Math.abs(dy) > 0.0005) moving = true;
      n.cx += dx * k; n.cy += dy * k;
    }
    this.moving = moving;
    const fade = Math.min(1, (t - this.litAt) / 700);
    const P = new Map(this.nodes.map((n) => [n, this.pos(n, t)]));
    const anyLit = this.lit.size > 0;

    for (const [a, b] of this.edges) {
      const on = this.lit.has(a) && this.lit.has(b);
      const pa = P.get(a)!, pb = P.get(b)!;
      const pay = on && (a.pay || b.pay);
      c.strokeStyle = on ? `rgba(${pay ? PINK : TEXT},${0.15 + 0.45 * fade})` : `rgba(${TEXT},${anyLit ? 0.05 : 0.11})`;
      c.lineWidth = on ? 1.3 : 1;
      c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
    }
    if (!this.still) this.drawPulses(P, t);
    for (const n of this.nodes) {
      const p = P.get(n)!;
      const on = this.lit.has(n);
      const rgb = n.pay ? PINK : n.label === 'Capability' ? VIOLET : TEXT;
      const r = (RADIUS[n.label] ?? 3) * (on ? 1 + 0.35 * fade : 1);
      if (on && (n.pay || n.label === 'Model')) {
        c.shadowColor = `rgba(${n.label === 'Model' ? TEXT : PINK},0.9)`;
        c.shadowBlur = 16 * fade;
      }
      c.fillStyle = `rgba(${rgb},${on ? 0.55 + 0.45 * fade : anyLit ? 0.22 : 0.5})`;
      c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0;
    }
    if (anyLit && this.w > 760) {
      c.font = '500 13px "Hanken Grotesk", system-ui, sans-serif';
      c.textBaseline = 'middle';
      for (const n of this.lit) {
        const p = P.get(n)!;
        const rgb = n.pay ? '255,140,198' : n.label === 'Capability' ? '205,170,255' : n.label === 'Model' ? TEXT : '207,191,201';
        c.fillStyle = `rgba(${rgb},${0.85 * fade})`;
        const label = n.label === 'Requirement' ? n.name.replace(/_/g, ' ') : n.name;
        const left = n.label === 'Capability';
        c.textAlign = left ? 'right' : 'left';
        if (n.label === 'Model') { c.font = '700 17px "Bluu Next", Georgia, serif'; c.textAlign = 'center'; }
        c.fillText(label.length > 30 ? label.slice(0, 29) + '…' : label, p.x + (left ? -10 : n.label === 'Model' ? 0 : 10), n.label === 'Model' ? p.y - 18 : p.y);
        c.font = '500 13px "Hanken Grotesk", system-ui, sans-serif';
      }
    }
  }

  /** Sparks along lit routes, a few faint ones elsewhere, and a ring when a model is picked. */
  private drawPulses(P: Map<Node, { x: number; y: number }>, t: number) {
    const c = this.ctx;
    for (const r of this.routes) {
      if (t < r.next || this.pulses.length >= MAX_PULSES) continue;
      this.pulses.push({ from: r.from, to: r.to, t0: t, dur: 900 + Math.random() * 500, pay: r.pay, lit: true });
      r.next = t + 1800 + Math.random() * 2600;
    }
    if (t >= this.nextAmbient && this.pulses.length < MAX_PULSES && this.edges.length) {
      const [a, b] = this.edges[Math.floor(Math.random() * this.edges.length)];
      if (!(this.lit.has(a) && this.lit.has(b))) {
        const fwd = Math.random() < 0.5;
        this.pulses.push({ from: fwd ? a : b, to: fwd ? b : a, t0: t, dur: 1500 + Math.random() * 900, pay: a.pay || b.pay, lit: false });
      }
      this.nextAmbient = t + 280 + Math.random() * 420;
    }

    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    this.pulses = this.pulses.filter((p) => {
      const u = (t - p.t0) / p.dur;
      if (u >= 1) return false;
      if (u < 0) return true;
      const a = P.get(p.from)!, b = P.get(p.to)!;
      const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      const s = Math.max(0, e - 0.18);
      const hx = a.x + (b.x - a.x) * e, hy = a.y + (b.y - a.y) * e;
      const tx = a.x + (b.x - a.x) * s, ty = a.y + (b.y - a.y) * s;
      const rgb = p.pay ? PINK : TEXT;
      const alpha = (p.lit ? 1 : 0.4) * Math.sin(Math.PI * u) ** 0.5;
      const g = c.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(1, `rgba(${rgb},${0.75 * alpha})`);
      c.strokeStyle = g;
      c.lineWidth = p.lit ? 2 : 1.2;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke();
      c.fillStyle = `rgba(${rgb},${0.16 * alpha})`;
      c.beginPath(); c.arc(hx, hy, p.lit ? 7 : 4, 0, Math.PI * 2); c.fill();
      c.fillStyle = `rgba(${rgb},${alpha})`;
      c.beginPath(); c.arc(hx, hy, p.lit ? 1.9 : 1.2, 0, Math.PI * 2); c.fill();
      return true;
    });
    const since = t - this.litAt;
    if (this.focus && since < 900) {
      const p = P.get(this.focus)!, k = since / 900;
      c.strokeStyle = `rgba(${TEXT},${0.5 * (1 - k)})`;
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(p.x, p.y, 6 + 46 * (1 - (1 - k) ** 3), 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  private loop() {
    cancelAnimationFrame(this.raf);
    if (!this.visible || document.hidden) return;
    const tick = (t: number) => {
      this.draw(t);
      const settling = t - this.litAt < 800 || this.moving;
      if (!this.still || settling) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}
