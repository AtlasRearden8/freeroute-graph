import './style.css';
import { Graph } from './relate';
import { PRESETS, NEED_DIMENSIONS, displayCypher, type Preset } from './queries';
import { Sky, type SkyEdge } from './sky';
import { wordmark } from './wordmark';

wordmark(document.querySelector('.wordmark') as HTMLElement);
import { renderTable, renderGraph, renderRoutes, type Edge, type Route } from './ui';
import { MODEL_NEIGHBOURHOOD, OFFER_NEIGHBOURHOOD, PAY_OFFERS, MODEL_ROUTES } from './graph-queries';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

const state = {
  preset: PRESETS[0],
  model: 'gpt-oss-120b',
  capability: 'vision',
  offer: 'Cerebras Free Trial',
  today: new Date().toISOString().slice(0, 10),
  need: new Set<string>(['chat', 'code']),
  focus: { kind: 'Model' as 'Model' | 'Offer', name: 'gpt-oss-120b' },
};

let graph: Graph;
let payOffers = new Set<string>();
let sky: Sky | undefined;

function fillSelect(sel: HTMLSelectElement, values: string[], current: string) {
  sel.replaceChildren(...values.map((v) => new Option(v, v, false, v === current)));
}

function params(p: Preset): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const i of p.inputs) {
    if (i === 'need') out.need = NEED_DIMENSIONS.map((d) => (state.need.has(d) ? 1 : 0));
    else out[i] = state[i];
  }
  return out;
}

function showInputs(p: Preset) {
  for (const node of document.querySelectorAll<HTMLElement>('[data-input]')) {
    node.hidden = !p.inputs.includes(node.dataset.input as Preset['inputs'][number]);
  }
}

// Size the headline's model picker to the chosen name, not the longest option.
// Measure with a hidden span in the select's exact font (italic, letter-spacing included).
const measure = document.createElement('span');
measure.setAttribute('aria-hidden', 'true');
measure.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0';
document.body.append(measure);
function fitSelect(sel: HTMLSelectElement, text: string) {
  const cs = getComputedStyle(sel);
  measure.style.font = cs.font;
  measure.style.letterSpacing = cs.letterSpacing;
  measure.textContent = text;
  const pad = parseFloat(cs.paddingRight) + parseFloat(cs.paddingLeft);
  sel.style.width = `${Math.ceil(measure.getBoundingClientRect().width + pad + 2)}px`;
}
window.addEventListener('resize', () => fitSelect($<HTMLSelectElement>('#hero-model'), state.model));
document.fonts?.ready.then(() => fitSelect($<HTMLSelectElement>('#hero-model'), state.model));

function setModel(name: string) {
  state.model = name;
  $<HTMLSelectElement>('#model').value = name;
  const hero = $<HTMLSelectElement>('#hero-model');
  hero.value = name;
  fitSelect(hero, name);
  const env = graph.run(MODEL_ROUTES, { name });
  const routes = env.error ? [] : (env.rows as unknown as Route[]);
  renderRoutes($('#routes'), routes, name, handlers);
  const active = routes.filter((r) => r.status === 'active');
  const free = active.filter((r) => r.pays.length === 0).length;
  const ended = routes.length - active.length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  $('#tally').textContent = routes.length
    ? `${plural(routes.length, 'offer covers', 'offers cover')} ${name}. ${
        free ? `${plural(free, 'asks', 'ask')} for no payment` : 'None is free of payment'
      }${active.length - free ? `, ${active.length - free} ${active.length - free === 1 ? 'needs' : 'need'} money` : ''}${
        ended ? `, ${ended} ended` : ''
      }.`
    : '';
  sky?.focusModel(name);
}

// Scroll something into view only when it is mostly off screen, so a click always shows its result.
function reveal(sel: string) {
  const r = $(sel).getBoundingClientRect();
  if (r.top < 0 || r.top > innerHeight * 0.6) {
    $(sel).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
}

const handlers = {
  onOffer(name: string) {
    state.offer = name;
    $<HTMLSelectElement>('#offer').value = name;
    select(PRESETS.find((p) => p.id === 'work')!);
    reveal('.graph-band');
  },
  onCapability(name: string) {
    state.capability = name;
    $<HTMLSelectElement>('#capability').value = name;
    select(PRESETS.find((p) => p.id === 'capability')!);
    reveal('#question');
  },
  onRequirement() {
    select(PRESETS.find((p) => p.id === 'avoid')!);
    reveal('#question');
  },
  onModel(name: string) {
    setModel(name);
    select(PRESETS.find((p) => p.id === 'routes')!);
  },
};

function drawGraph() {
  const q = state.focus.kind === 'Model' ? MODEL_NEIGHBOURHOOD : OFFER_NEIGHBOURHOOD;
  const env = graph.run(q, { name: state.focus.name });
  $('#graph-title').textContent = `${state.focus.kind === 'Model' ? 'Model' : 'Offer'} ${state.focus.name}.`;
  renderGraph($('#graph') as unknown as SVGSVGElement, env.error ? [] : (env.rows as unknown as Edge[]), state.focus.name, payOffers, handlers);
}

function run() {
  const p = state.preset;
  const prm = params(p);
  const env = graph.run(p.cypher, prm);
  $('#question').textContent = p.question;
  $('#cypher').textContent = displayCypher(p.cypher);
  $('#cypher-file').textContent = `queries/${p.file}`;
  $('#params').textContent = Object.keys(prm).length ? `params ${JSON.stringify(prm)}` : 'no params';
  const ms = env.execute_ms ?? env.elapsed_ms;
  $('#timing').textContent = env.error
    ? 'error'
    : `${env.rows.length} row${env.rows.length === 1 ? '' : 's'}. Relate ran it in ${ms === undefined ? '?' : ms < 0.1 ? 'under 0.1' : ms.toFixed(1)} ms.`;
  renderTable($('#results'), env, handlers);
  if (p.inputs.includes('offer')) state.focus = { kind: 'Offer', name: state.offer };
  else if (p.inputs.includes('model')) state.focus = { kind: 'Model', name: state.model };
  drawGraph();
}

function select(p: Preset) {
  state.preset = p;
  for (const b of document.querySelectorAll<HTMLButtonElement>('.preset')) {
    b.setAttribute('aria-pressed', String(b.dataset.id === p.id));
  }
  showInputs(p);
  run();
}

function runCustom() {
  const text = $<HTMLTextAreaElement>('#custom').value;
  const env = graph.run(text, {});
  renderTable($('#custom-results'), env, handlers);
}

async function main() {
  const status = $('#status');
  try {
    graph = await Graph.load();
  } catch (err) {
    status.textContent = `Could not start Relate: ${(err as Error).message}`;
    status.classList.add('error');
    return;
  }
  const counts = graph.run(
    'MATCH (n) WITH labels(n)[0] AS label, count(*) AS n RETURN collect(label + \': \' + toString(n)) AS parts',
  );
  const rels = graph.run('MATCH ()-[r]->() RETURN count(r) AS n');
  const n = Object.fromEntries(
    ((counts.rows[0]?.parts as string[] | undefined) ?? []).map((x) => x.split(': ') as [string, string]),
  );
  status.textContent = `Relate is running in this tab: ${n.Offer ?? 0} offers, ${n.Model ?? 0} models, ${
    rels.rows[0]?.n ?? 0
  } relationships, loaded in ${graph.loadMs.toFixed(0)} ms`;
  status.title = 'Relate, Neo4j\'s embedded graph database, compiled to WebAssembly. No server, no account.';
  status.classList.add('ok');

  payOffers = new Set(graph.list(PAY_OFFERS, 'name'));
  const all = graph.run(
    'MATCH (a)-[r]->(b) RETURN labels(a)[0] AS al, coalesce(a.name, a.kind, a.id) AS a, type(r) AS t, labels(b)[0] AS bl, coalesce(b.name, b.kind, b.id) AS b',
  );
  if (!all.error) sky = new Sky($<HTMLCanvasElement>('#sky'), all.rows as unknown as SkyEdge[], payOffers);
  const models = graph.list('MATCH (m:Model) RETURN m.name AS n ORDER BY toLower(n)', 'n');
  fillSelect($('#model'), models, state.model);
  fillSelect($('#hero-model'), models, state.model);
  fillSelect($('#capability'), graph.list('MATCH (c:Capability) RETURN c.name AS n ORDER BY n', 'n'), state.capability);
  fillSelect($('#offer'), graph.list('MATCH (o:Offer) RETURN o.name AS n ORDER BY toLower(n)', 'n'), state.offer);
  const today = $<HTMLInputElement>('#today');
  today.value = state.today;

  const needs = $('#need');
  for (const d of NEED_DIMENSIONS) {
    const label = document.createElement('label');
    label.className = 'need';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = state.need.has(d);
    box.addEventListener('change', () => {
      if (box.checked) state.need.add(d);
      else state.need.delete(d);
      run();
    });
    label.append(box, ' ', d.replace(/_/g, ' '));
    needs.append(label);
  }

  const bar = $('#presets');
  for (const p of PRESETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset';
    b.dataset.id = p.id;
    b.textContent = p.label;
    b.title = p.question;
    b.addEventListener('click', () => select(p));
    bar.append(b);
  }

  $('#model').addEventListener('change', (e) => { setModel((e.target as HTMLSelectElement).value); run(); });
  $('#hero-model').addEventListener('change', (e) => {
    setModel((e.target as HTMLSelectElement).value);
    state.focus = { kind: 'Model', name: state.model };
    if (state.preset.inputs.includes('model')) run();
    else drawGraph();
  });
  $('#capability').addEventListener('change', (e) => { state.capability = (e.target as HTMLSelectElement).value; run(); });
  $('#offer').addEventListener('change', (e) => { state.offer = (e.target as HTMLSelectElement).value; run(); });
  today.addEventListener('change', () => { if (today.value) { state.today = today.value; run(); } });
  $('#run-custom').addEventListener('click', runCustom);
  $('#custom').addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter' && ((e as KeyboardEvent).metaKey || (e as KeyboardEvent).ctrlKey)) runCustom();
  });

  setModel(state.model);
  select(PRESETS[0]);
  // Card glow follows the pointer, as on asdaledynamics.com.
  document.addEventListener('pointermove', (e) => {
    const card = (e.target as Element).closest?.('.route, .panel, .graph-card') as HTMLElement | null;
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
  document.body.classList.add('ready');
}

main();
