// Renders query results (with a source link beside every row) and a small graph view.
import type { Envelope } from './relate';

const LINK_COLUMNS = new Set(['source', 'link', 'recheck_here']);
const OFFER_COLUMNS = new Set(['offer', 'offers']);
const MODEL_COLUMNS = new Set(['model', 'fallback']);

export interface TableHandlers {
  onOffer(name: string): void;
  onModel(name: string): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function pretty(col: string): string {
  return col.replace(/_/g, ' ');
}

function chip(text: string, onClick?: () => void): HTMLElement {
  const c = el(onClick ? 'button' : 'span', 'chip', text);
  if (onClick) {
    (c as HTMLButtonElement).type = 'button';
    c.addEventListener('click', onClick);
  }
  return c;
}

function linkCell(url: string): HTMLElement {
  const a = el('a', 'src', new URL(url).hostname.replace(/^www\./, ''));
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = url;
  return a;
}

function renderValue(col: string, value: unknown, h: TableHandlers): Node {
  if (value === null || value === undefined) return el('span', 'muted', '—');
  if (Array.isArray(value)) {
    const wrap = el('div', 'chips');
    if (value.length === 0) wrap.append(el('span', 'muted', 'none'));
    for (const v of value) {
      const s = String(v);
      if (OFFER_COLUMNS.has(col)) wrap.append(chip(s, () => h.onOffer(s)));
      else wrap.append(chip(s));
    }
    return wrap;
  }
  const s = String(value);
  if (LINK_COLUMNS.has(col) && /^https?:\/\//.test(s)) return linkCell(s);
  if (OFFER_COLUMNS.has(col)) return chip(s, () => h.onOffer(s));
  if (MODEL_COLUMNS.has(col)) return chip(s, () => h.onModel(s));
  if (typeof value === 'boolean') return el('span', value ? 'yes' : 'no', value ? 'yes' : 'no');
  if (typeof value === 'number') return el('span', 'num', value.toLocaleString());
  return document.createTextNode(s);
}

export function renderTable(target: HTMLElement, env: Envelope, h: TableHandlers): void {
  target.replaceChildren();
  if (env.error) {
    target.append(el('p', 'error', `Relate returned an error: ${env.error}`));
    return;
  }
  if (env.rows.length === 0) {
    target.append(el('p', 'empty', 'No rows. Relate found nothing that matches, which is an answer too.'));
    return;
  }
  const table = el('table');
  const head = el('tr');
  for (const c of env.columns) head.append(el('th', LINK_COLUMNS.has(c) ? 'srccol' : '', pretty(c)));
  table.append(el('thead'));
  table.tHead!.append(head);
  const body = el('tbody');
  for (const row of env.rows) {
    const tr = el('tr');
    for (const c of env.columns) {
      const td = el('td');
      td.dataset.label = pretty(c);
      td.append(renderValue(c, row[c], h));
      tr.append(td);
    }
    body.append(tr);
  }
  table.append(body);
  const scroller = el('div', 'table-scroll');
  scroller.append(table);
  target.append(scroller);
}

// ---------- Graph view ----------

export interface Edge {
  a: string;
  al: string;
  t: string;
  b: string;
  bl: string;
}

const COLUMN: Record<string, number> = { Capability: 0, Model: 1, Offer: 2, Provider: 3, Requirement: 3, Limit: 3 };
const ORDER: Record<string, number> = { Provider: 0, Requirement: 1, Limit: 2 };

export function renderGraph(
  svg: SVGSVGElement,
  edges: Edge[],
  focus: string,
  payOffers: Set<string>,
  h: TableHandlers,
): void {
  const NS = 'http://www.w3.org/2000/svg';
  svg.replaceChildren();
  const nodes = new Map<string, { name: string; label: string; x: number; y: number }>();
  const key = (label: string, name: string) => `${label}:${name}`;
  for (const e of edges) {
    nodes.set(key(e.al, e.a), { name: e.a, label: e.al, x: 0, y: 0 });
    nodes.set(key(e.bl, e.b), { name: e.b, label: e.bl, x: 0, y: 0 });
  }
  if (nodes.size === 0) {
    svg.setAttribute('viewBox', '0 0 600 60');
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', '300');
    t.setAttribute('y', '35');
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'g-empty');
    t.textContent = 'Pick a model or offer to see its neighbourhood.';
    svg.append(t);
    return;
  }
  const cols: { name: string; label: string; x: number; y: number }[][] = [[], [], [], []];
  for (const n of nodes.values()) cols[COLUMN[n.label] ?? 3].push(n);
  for (const c of cols)
    c.sort((p, q) => (ORDER[p.label] ?? 0) - (ORDER[q.label] ?? 0) || p.name.localeCompare(q.name));
  const W = 230, BOX_W = 196, BOX_H = 30, GAP = 12, PAD = 16;
  const used = cols.map((c) => c.length);
  const rows = Math.max(...used, 1);
  const height = PAD * 2 + rows * (BOX_H + GAP);
  const activeCols = cols.map((c, i) => (c.length ? i : -1)).filter((i) => i >= 0);
  const width = PAD * 2 + activeCols.length * W - (W - BOX_W);
  activeCols.forEach((ci, slot) => {
    const c = cols[ci];
    const offset = (height - c.length * (BOX_H + GAP) + GAP) / 2;
    c.forEach((n, i) => {
      n.x = PAD + slot * W;
      n.y = offset + i * (BOX_H + GAP);
    });
  });
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.style.aspectRatio = `${width} / ${height}`;

  const edgeLayer = document.createElementNS(NS, 'g');
  const nodeLayer = document.createElementNS(NS, 'g');
  svg.append(edgeLayer, nodeLayer);
  for (const e of edges) {
    const A = nodes.get(key(e.al, e.a))!;
    const B = nodes.get(key(e.bl, e.b))!;
    const [L, R] = A.x <= B.x ? [A, B] : [B, A];
    const x1 = L.x + BOX_W, y1 = L.y + BOX_H / 2, x2 = R.x, y2 = R.y + BOX_H / 2;
    const mx = (x1 + x2) / 2;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
    p.setAttribute('class', `g-edge g-${e.t.toLowerCase()}`);
    const title = document.createElementNS(NS, 'title');
    title.textContent = `${e.a} ${e.t} ${e.b}`;
    p.append(title);
    edgeLayer.append(p);
  }
  for (const n of nodes.values()) {
    const g = document.createElementNS(NS, 'g');
    const pays = n.label === 'Offer' && payOffers.has(n.name);
    const needsPay = n.label === 'Requirement' && /card|paid_plan|prepaid/.test(n.name);
    g.setAttribute(
      'class',
      `g-node g-${n.label.toLowerCase()}${n.name === focus ? ' g-focus' : ''}${pays || needsPay ? ' g-pay' : ''}`,
    );
    g.setAttribute('transform', `translate(${n.x},${n.y})`);
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('width', String(BOX_W));
    r.setAttribute('height', String(BOX_H));
    r.setAttribute('rx', '8');
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', '10');
    t.setAttribute('y', String(BOX_H / 2 + 4));
    const shown = n.name.length > 26 ? n.name.slice(0, 25) + '…' : n.name;
    t.textContent = shown;
    const title = document.createElementNS(NS, 'title');
    title.textContent = `${n.label}: ${n.name}`;
    g.append(r, t, title);
    if (n.label === 'Offer' || n.label === 'Model') {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      const go = () => (n.label === 'Offer' ? h.onOffer(n.name) : h.onModel(n.name));
      g.addEventListener('click', go);
      g.addEventListener('keydown', (ev) => {
        if ((ev as KeyboardEvent).key === 'Enter') go();
      });
    }
    nodeLayer.append(g);
  }
}
