import './style.css';
import { Graph } from './relate';
import { PRESETS, NEED_DIMENSIONS, displayCypher, type Preset } from './queries';
import { renderTable, renderGraph, type Edge } from './ui';
import { MODEL_NEIGHBOURHOOD, OFFER_NEIGHBOURHOOD, PAY_OFFERS } from './graph-queries';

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

const handlers = {
  onOffer(name: string) {
    state.offer = name;
    $<HTMLSelectElement>('#offer').value = name;
    select(PRESETS.find((p) => p.id === 'work')!);
  },
  onModel(name: string) {
    state.model = name;
    $<HTMLSelectElement>('#model').value = name;
    select(PRESETS.find((p) => p.id === 'routes')!);
  },
};

function drawGraph() {
  const q = state.focus.kind === 'Model' ? MODEL_NEIGHBOURHOOD : OFFER_NEIGHBOURHOOD;
  const env = graph.run(q, { name: state.focus.name });
  $('#graph-title').textContent = `${state.focus.kind}: ${state.focus.name}`;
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
    : `${env.rows.length} row${env.rows.length === 1 ? '' : 's'} · Relate ran it in ${ms !== undefined ? ms.toFixed(1) : '?'} ms`;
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
  status.textContent = `Relate WASM loaded ${graph.statements} seed statements in ${graph.loadMs.toFixed(0)} ms · ${
    (counts.rows[0]?.parts as string[] | undefined)?.join(' · ') ?? ''
  } · ${rels.rows[0]?.n ?? 0} relationships`;
  status.classList.add('ok');

  payOffers = new Set(graph.list(PAY_OFFERS, 'name'));
  fillSelect($('#model'), graph.list('MATCH (m:Model) RETURN m.name AS n ORDER BY toLower(n)', 'n'), state.model);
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

  $('#model').addEventListener('change', (e) => { state.model = (e.target as HTMLSelectElement).value; run(); });
  $('#capability').addEventListener('change', (e) => { state.capability = (e.target as HTMLSelectElement).value; run(); });
  $('#offer').addEventListener('change', (e) => { state.offer = (e.target as HTMLSelectElement).value; run(); });
  today.addEventListener('change', () => { if (today.value) { state.today = today.value; run(); } });
  $('#run-custom').addEventListener('click', runCustom);
  $('#custom').addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter' && ((e as KeyboardEvent).metaKey || (e as KeyboardEvent).ctrlKey)) runCustom();
  });

  select(PRESETS[0]);
  document.body.classList.add('ready');
}

main();
