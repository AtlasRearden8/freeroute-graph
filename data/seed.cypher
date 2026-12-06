// FreeRoute Graph seed data.
// Every Offer carries source_url (the official page read) and verified_on (the day it was read).
// Capability edges carry the page that states the capability.
// See data/sources.md for what each page said and what could not be confirmed.
// One statement per block, each ending with ';' on its own line end.

// ---------- Shared nodes ----------
UNWIND ['chat','code','vision','embeddings','tool_use','speech_to_text'] AS cap
MERGE (:Capability {name: cap});

UNWIND [
  {kind:'card', pay:true, label:'Card or payment method on file'},
  {kind:'paid_plan', pay:true, label:'Paid subscription plan'},
  {kind:'prepaid_credits', pay:true, label:'Prepaid credits purchase'},
  {kind:'developer_program', pay:false, label:'Free developer program signup'},
  {kind:'website', pay:false, label:'Company website'},
  {kind:'business_email', pay:false, label:'Business email'},
  {kind:'phone', pay:false, label:'Phone verification'},
  {kind:'vc_referral', pay:false, label:'VC or partner referral'}
] AS r
MERGE (q:Requirement {kind: r.kind})
SET q.pay = r.pay, q.label = r.label;

// ---------- NVIDIA ----------
MERGE (p:Provider {name:'NVIDIA'}) SET p.url = 'https://build.nvidia.com';

MATCH (p:Provider {name:'NVIDIA'})
UNWIND [
  {name:'nemotron-3.5-super-vl-120b-a12b', family:'Nemotron', id:'nvidia/nemotron-3.5-super-vl-120b-a12b'},
  {name:'nemotron-3.5-lightning-30b-a3b', family:'Nemotron', id:'nvidia/nemotron-3.5-lightning-30b-a3b'},
  {name:'nemotron-3-ultra-550b-a55b', family:'Nemotron', id:'nvidia/nemotron-3-ultra-550b-a55b'},
  {name:'kimi-k3_1-pro', family:'Kimi', id:'moonshotai/kimi-k3_1-pro'}
] AS row
MERGE (m:Model {name: row.name}) SET m.family = row.family
MERGE (p)-[s:SERVES]->(m) SET s.model_id = row.id;

MATCH (p:Provider {name:'NVIDIA'}), (dev:Requirement {kind:'developer_program'})
MERGE (o:Offer {name:'NVIDIA API Catalog free credits'})
SET o.kind = 'credit_program', o.status = 'active',
    o.url = 'https://build.nvidia.com',
    o.source_url = 'https://docs.api.nvidia.com/nim/docs/faq',
    o.verified_on = date('2026-12-01'), o.page_updated = date('2026-08-06'),
    o.notes = 'Sign-up credits for prototyping. No credit amount, rate limit or card requirement is stated on the pages read. Signing up joins the NVIDIA Developer Program.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:REQUIRES]->(dev)
WITH o, p
MATCH (p)-[:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m);

// ---------- Google ----------
MERGE (p:Provider {name:'Google AI Studio'}) SET p.url = 'https://ai.google.dev';

MATCH (p:Provider {name:'Google AI Studio'})
UNWIND [
  {name:'gemini-3.5-flash', family:'Gemini'},
  {name:'gemini-3-flash-preview', family:'Gemini'},
  {name:'gemini-3.1-flash-lite', family:'Gemini'},
  {name:'Gemini Embedding', family:'Gemini'}
] AS row
MERGE (m:Model {name: row.name}) SET m.family = row.family
MERGE (p)-[s:SERVES]->(m) SET s.model_id = row.name;

MATCH (p:Provider {name:'Google AI Studio'})
MERGE (o:Offer {name:'Gemini API Free tier'})
SET o.kind = 'free_tier', o.status = 'active',
    o.url = 'https://aistudio.google.com',
    o.source_url = 'https://ai.google.dev/gemini-api/docs/pricing',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Pricing page lists these models as free of charge on the Free tier. Per-model limits are shown only inside AI Studio. The billing page says new users default to the Prepay billing plan, and that AI Studio usage stays free unless a paid API key is linked: check the setup flow.'
MERGE (o)-[:FROM]->(p)
WITH o, p
MATCH (p)-[:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m);

// ---------- OpenRouter ----------
MERGE (p:Provider {name:'OpenRouter'}) SET p.url = 'https://openrouter.ai';

MATCH (p:Provider {name:'OpenRouter'})
MERGE (m:Model {name:'openrouter/free'}) SET m.family = 'Free Models Router'
MERGE (p)-[s:SERVES]->(m) SET s.model_id = 'openrouter/free';

MATCH (p:Provider {name:'OpenRouter'}), (m:Model {name:'openrouter/free'})
MERGE (o:Offer {name:'OpenRouter free models'})
SET o.kind = 'free_tier', o.status = 'active',
    o.url = 'https://openrouter.ai/models',
    o.source_url = 'https://openrouter.ai/docs/api-reference/limits',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Limits for :free model variants with fewer than 10 credits purchased. No card requirement is stated for free models.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:COVERS]->(m)
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'openrouter-free-rpm', kind:'requests_per_minute', value:20, unit:'requests/minute'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'openrouter-free-rpd', kind:'requests_per_day', value:50, unit:'requests/day'});

MATCH (p:Provider {name:'OpenRouter'}), (m:Model {name:'openrouter/free'}), (r:Requirement {kind:'prepaid_credits'})
MERGE (o:Offer {name:'OpenRouter free models (10+ credits bought)'})
SET o.kind = 'free_tier', o.status = 'active',
    o.url = 'https://openrouter.ai/models',
    o.source_url = 'https://openrouter.ai/docs/api-reference/limits',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Same free models; the daily cap rises to 1000 once at least 10 credits have been purchased.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:COVERS]->(m)
MERGE (o)-[:REQUIRES]->(r)
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'openrouter-paid10-rpm', kind:'requests_per_minute', value:20, unit:'requests/minute'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'openrouter-paid10-rpd', kind:'requests_per_day', value:1000, unit:'requests/day'});

// ---------- Groq ----------
MERGE (p:Provider {name:'Groq'}) SET p.url = 'https://console.groq.com';

MATCH (p:Provider {name:'Groq'})
UNWIND [
  {name:'gpt-oss-120b', family:'gpt-oss', id:'openai/gpt-oss-120b'},
  {name:'gpt-oss-20b', family:'gpt-oss', id:'openai/gpt-oss-20b'},
  {name:'qwen3.8-27b', family:'Qwen', id:'qwen/qwen3.8-27b'},
  {name:'whisper-large-v3', family:'Whisper', id:'whisper-large-v3'}
] AS row
MERGE (m:Model {name: row.name}) SET m.family = row.family
MERGE (p)-[s:SERVES]->(m) SET s.model_id = row.id;

MATCH (p:Provider {name:'Groq'})
MERGE (o:Offer {name:'Groq Free plan'})
SET o.kind = 'free_tier', o.status = 'active',
    o.url = 'https://console.groq.com',
    o.source_url = 'https://console.groq.com/docs/rate-limits',
    o.verified_on = date('2026-12-01'),
    o.notes = 'The rate-limit page names a Free plan but prints only Developer plan base limits, so no Free plan numbers are stored. A card is needed to upgrade to Developer; the pages do not say one is needed for Free.'
MERGE (o)-[:FROM]->(p)
WITH o, p
MATCH (p)-[:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m);

MATCH (p:Provider {name:'Groq'}), (card:Requirement {kind:'card'})
MERGE (o:Offer {name:'Groq Developer plan'})
SET o.kind = 'paid_tier', o.status = 'active',
    o.url = 'https://console.groq.com',
    o.source_url = 'https://console.groq.com/docs/billing-faqs',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Base limits per model from the rate-limit page. Upgrading from Free to Developer needs a valid payment method.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:REQUIRES]->(card)
WITH o, p
MATCH (p)-[:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m);

MATCH (o:Offer {name:'Groq Developer plan'})
UNWIND ['gpt-oss-120b','gpt-oss-20b','qwen3.8-27b'] AS model
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'groq-dev-rpm-' + model, kind:'requests_per_minute', value:30, unit:'requests/minute', model:model})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'groq-dev-rpd-' + model, kind:'requests_per_day', value:1000, unit:'requests/day', model:model})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'groq-dev-tpd-' + model, kind:'tokens_per_day', value:200000, unit:'tokens/day', model:model});

MATCH (o:Offer {name:'Groq Developer plan'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'groq-dev-rpm-whisper', kind:'requests_per_minute', value:20, unit:'requests/minute', model:'whisper-large-v3'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'groq-dev-rpd-whisper', kind:'requests_per_day', value:2000, unit:'requests/day', model:'whisper-large-v3'});

// ---------- Cerebras ----------
MERGE (p:Provider {name:'Cerebras'}) SET p.url = 'https://www.cerebras.ai';

MATCH (p:Provider {name:'Cerebras'})
UNWIND [
  {name:'gpt-oss-120b', family:'gpt-oss', id:'gpt-oss-120b'},
  {name:'qwen3.8-27b', family:'Qwen', id:'qwen-3.8-27b'}
] AS row
MERGE (m:Model {name: row.name}) SET m.family = row.family
MERGE (p)-[s:SERVES]->(m) SET s.model_id = row.id;

MATCH (p:Provider {name:'Cerebras'}), (card:Requirement {kind:'card'})
MERGE (o:Offer {name:'Cerebras Free Trial'})
SET o.kind = 'trial', o.status = 'active',
    o.url = 'https://cloud.cerebras.ai',
    o.source_url = 'https://inference-docs.cerebras.ai/support/rate-limits',
    o.verified_on = date('2026-12-01'), o.page_updated = date('2026-10-02'),
    o.notes = 'One-time $5 credit after adding a verified payment method; it expires 30 days after activation. The FAQ says there is no permanently free tier.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:REQUIRES]->(card)
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'cerebras-credit', kind:'credit_usd', value:5, unit:'USD, one time, expires after 30 days'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'cerebras-rpm-gpt-oss-120b', kind:'requests_per_minute', value:5, unit:'requests/minute', model:'gpt-oss-120b'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'cerebras-tpd-gpt-oss-120b', kind:'tokens_per_day', value:1000000, unit:'tokens/day', model:'gpt-oss-120b'})
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'cerebras-rpm-qwen3.8-27b', kind:'requests_per_minute', value:300, unit:'requests/minute', model:'qwen3.8-27b'})
WITH o, p
MATCH (p)-[:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m);

// ---------- Mistral ----------
MERGE (p:Provider {name:'Mistral'}) SET p.url = 'https://mistral.ai';

MATCH (p:Provider {name:'Mistral'})
UNWIND [
  {name:'Mistral Large 4', family:'Mistral'},
  {name:'Mistral Small', family:'Mistral'}
] AS row
MERGE (m:Model {name: row.name}) SET m.family = row.family
MERGE (p)-[s:SERVES]->(m) SET s.model_id = row.name;

MATCH (p:Provider {name:'Mistral'}), (r:Requirement {kind:'prepaid_credits'})
MERGE (o:Offer {name:'Mistral API pay-as-you-go'})
SET o.kind = 'paid_tier', o.status = 'active',
    o.url = 'https://console.mistral.ai',
    o.source_url = 'https://docs.mistral.ai/deployment/laplateforme/tier/',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Free mode covers Vibe and Studio but no API usage: API calls return HTTP 402 until pay-as-you-go with prepaid credits is enabled.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:REQUIRES]->(r)
WITH o, p
MATCH (p)-[:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m);

// ---------- GitHub Models (retired) ----------
MERGE (p:Provider {name:'GitHub Models'}) SET p.url = 'https://docs.github.com/en/github-models';

MATCH (p:Provider {name:'GitHub Models'})
MERGE (o:Offer {name:'GitHub Models free prototyping'})
SET o.kind = 'retired', o.status = 'retired',
    o.url = 'https://docs.github.com/en/github-models',
    o.source_url = 'https://docs.github.com/en/github-models/use-github-models/prototyping-with-ai-models',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Fully retired as of July 30, 2026: playground, catalog, inference API and BYOK are no longer available.'
MERGE (o)-[:FROM]->(p);

// ---------- Hugging Face ----------
MERGE (p:Provider {name:'Hugging Face'}) SET p.url = 'https://huggingface.co';

MATCH (p:Provider {name:'Hugging Face'}), (r:Requirement {kind:'paid_plan'})
MERGE (o:Offer {name:'Hugging Face PRO inference credits'})
SET o.kind = 'credit_program', o.status = 'active',
    o.url = 'https://huggingface.co/pricing',
    o.source_url = 'https://huggingface.co/docs/inference-providers/pricing',
    o.verified_on = date('2026-12-01'),
    o.notes = 'Free accounts get no monthly Inference Providers credits. PRO ($9/month) includes $2 of credits a month.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:REQUIRES]->(r)
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'hf-pro-credit', kind:'credit_usd', value:2, unit:'USD per month'});

// ---------- Cloudflare ----------
MERGE (p:Provider {name:'Cloudflare Workers AI'}) SET p.url = 'https://developers.cloudflare.com/workers-ai/';

MATCH (p:Provider {name:'Cloudflare Workers AI'})
UNWIND [
  {name:'llama-3.2-1b-instruct', family:'Llama', id:'@cf/meta/llama-3.2-1b-instruct', rpm:300},
  {name:'qwen2.5-coder-32b-instruct', family:'Qwen', id:'@cf/qwen/qwen2.5-coder-32b-instruct', rpm:300},
  {name:'llama-3.2-11b-vision-instruct', family:'Llama', id:'@cf/meta/llama-3.2-11b-vision-instruct', rpm:300},
  {name:'bge-base-en-v1.5', family:'BGE', id:'@cf/baai/bge-base-en-v1.5', rpm:3000}
] AS row
MERGE (m:Model {name: row.name}) SET m.family = row.family
MERGE (p)-[s:SERVES]->(m) SET s.model_id = row.id, s.rpm = row.rpm;

MATCH (p:Provider {name:'Cloudflare Workers AI'})
MERGE (o:Offer {name:'Workers AI free allocation'})
SET o.kind = 'free_tier', o.status = 'active',
    o.url = 'https://dash.cloudflare.com',
    o.source_url = 'https://developers.cloudflare.com/workers-ai/platform/pricing/',
    o.verified_on = date('2026-12-01'), o.page_updated = date('2026-11-18'),
    o.notes = 'Included in the Free and Paid Workers plans. Usage above 10,000 Neurons a day needs Workers Paid. The pages read do not say whether a card is needed for Workers Free. Limits reset daily at 00:00 UTC.'
MERGE (o)-[:FROM]->(p)
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'cf-neurons', kind:'neurons_per_day', value:10000, unit:'Neurons/day'})
WITH o, p
MATCH (p)-[s:SERVES]->(m:Model)
MERGE (o)-[:COVERS]->(m)
MERGE (o)-[:HAS_LIMIT]->(:Limit {id:'cf-rpm-' + m.name, kind:'requests_per_minute', value:s.rpm, unit:'requests/minute', model:m.name});

// ---------- Capabilities (each edge names the page that states it) ----------
UNWIND [
  {m:'gpt-oss-120b', caps:['chat','code','tool_use'], src:'https://console.groq.com/docs/model/openai/gpt-oss-120b'},
  {m:'gpt-oss-20b', caps:['chat','code','tool_use'], src:'https://console.groq.com/docs/model/openai/gpt-oss-20b'},
  {m:'qwen3.8-27b', caps:['chat','code','tool_use','vision'], src:'https://console.groq.com/docs/model/qwen/qwen3.8-27b'},
  {m:'whisper-large-v3', caps:['speech_to_text'], src:'https://console.groq.com/docs/model/whisper-large-v3'},
  {m:'gemini-3.5-flash', caps:['chat'], src:'https://ai.google.dev/gemini-api/docs/pricing'},
  {m:'gemini-3-flash-preview', caps:['chat','vision'], src:'https://ai.google.dev/gemini-api/docs/pricing'},
  {m:'gemini-3.1-flash-lite', caps:['chat','vision'], src:'https://ai.google.dev/gemini-api/docs/pricing'},
  {m:'Gemini Embedding', caps:['embeddings'], src:'https://ai.google.dev/gemini-api/docs/pricing'},
  {m:'llama-3.2-1b-instruct', caps:['chat'], src:'https://developers.cloudflare.com/workers-ai/models/'},
  {m:'qwen2.5-coder-32b-instruct', caps:['code'], src:'https://developers.cloudflare.com/workers-ai/models/'},
  {m:'llama-3.2-11b-vision-instruct', caps:['vision'], src:'https://developers.cloudflare.com/workers-ai/models/'},
  {m:'bge-base-en-v1.5', caps:['embeddings'], src:'https://developers.cloudflare.com/workers-ai/models/'}
] AS row
MATCH (m:Model {name: row.m})
UNWIND row.caps AS cap
MATCH (c:Capability {name: cap})
MERGE (m)-[e:CAN]->(c) SET e.source_url = row.src;

// ---------- Capability vectors for hybrid search ----------
// Dimensions: chat, code, vision, embeddings, tool_use, speech_to_text
CREATE VECTOR INDEX model_caps IF NOT EXISTS
FOR (m:Model) ON (m.caps_vec)
OPTIONS {indexConfig: {`vector.dimensions`: 6, `vector.similarity_function`: 'cosine'}};

MATCH (m:Model)-[:CAN]->(c:Capability)
WITH m, collect(c.name) AS caps
SET m.caps_vec = vector([x IN ['chat','code','vision','embeddings','tool_use','speech_to_text'] |
  CASE WHEN x IN caps THEN 1.0 ELSE 0.0 END], 6, FLOAT32);
