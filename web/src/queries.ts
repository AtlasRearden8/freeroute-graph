// Maps the preset buttons to the query files in queries/ and the inputs each one needs.
import q01 from '../../queries/01-no-card-routes.cypher?raw';
import q02 from '../../queries/02-no-card-by-capability.cypher?raw';
import q03 from '../../queries/03-card-required.cypher?raw';
import q04 from '../../queries/04-daily-budget.cypher?raw';
import q05 from '../../queries/05-fallback.cypher?raw';
import q06 from '../../queries/06-stale-facts.cypher?raw';
import q07 from '../../queries/07-card-only-providers.cypher?raw';
import q08 from '../../queries/08-solo-founder.cypher?raw';
import q09 from '../../queries/09-widest-offer.cypher?raw';
import q10 from '../../queries/10-show-your-work.cypher?raw';
import q11 from '../../queries/11-capability-match.cypher?raw';

export type Input = 'model' | 'capability' | 'today' | 'offer' | 'need';

export interface Preset {
  id: string;
  label: string;
  question: string;
  file: string;
  cypher: string;
  inputs: Input[];
}

export const PRESETS: Preset[] = [
  { id: 'routes', label: 'No-payment routes', question: 'Where can I run this model without paying?', file: '01-no-card-routes.cypher', cypher: q01, inputs: ['model'] },
  { id: 'capability', label: 'Free by task', question: 'Which free models can do this task?', file: '02-no-card-by-capability.cypher', cypher: q02, inputs: ['capability'] },
  { id: 'match', label: 'Match my needs', question: 'Which free models best match everything I need? (vector search + graph)', file: '11-capability-match.cypher', cypher: q11, inputs: ['need'] },
  { id: 'fallback', label: 'Fallback', question: 'If this model’s free cap runs out, what else can I use?', file: '05-fallback.cypher', cypher: q05, inputs: ['model'] },
  { id: 'budget', label: 'Daily budget', question: 'How many free requests a day can each model get?', file: '04-daily-budget.cypher', cypher: q04, inputs: [] },
  { id: 'founder', label: 'Solo founder', question: 'What can I use with no website, no VC and no money?', file: '08-solo-founder.cypher', cypher: q08, inputs: [] },
  { id: 'avoid', label: 'Needs payment', question: 'Which offers need a card, a paid plan or prepaid credits?', file: '03-card-required.cypher', cypher: q03, inputs: [] },
  { id: 'payonly', label: 'Pay-only providers', question: 'Which providers have no way in without paying?', file: '07-card-only-providers.cypher', cypher: q07, inputs: [] },
  { id: 'widest', label: 'Widest offers', question: 'Which single offer opens the most models?', file: '09-widest-offer.cypher', cypher: q09, inputs: [] },
  { id: 'stale', label: 'Stale facts', question: 'Which facts are over 30 days old and need re-checking?', file: '06-stale-facts.cypher', cypher: q06, inputs: ['today'] },
  { id: 'work', label: 'Show your work', question: 'What is every fact behind this offer, and where did it come from?', file: '10-show-your-work.cypher', cypher: q10, inputs: ['offer'] },
];

export const NEED_DIMENSIONS = ['chat', 'code', 'vision', 'embeddings', 'tool_use', 'speech_to_text'] as const;

/** Strip the leading comment block so the page shows the query itself. */
export function displayCypher(text: string): string {
  return text
    .split('\n')
    .filter((l) => !l.trim().startsWith('//'))
    .join('\n')
    .trim();
}
