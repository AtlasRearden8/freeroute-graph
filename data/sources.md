# Sources

Every Offer in `seed.cypher` was entered from the official pages below, read on **2026-12-01**.
Free tiers change often. Re-check a page before relying on it; query 6 (`queries/06-stale-facts.cypher`) lists anything checked more than 30 days ago.

Only public program facts are stored. No personal data, API keys or account details.

| Provider | Pages read (2026-12-01) | What the pages said | Not confirmed |
|---|---|---|---|
| NVIDIA | https://build.nvidia.com · https://docs.api.nvidia.com/nim/docs/api-quickstart · https://docs.api.nvidia.com/nim/docs/faq | Free credits for prototyping on NVIDIA-hosted endpoints; signing up joins the NVIDIA Developer Program. Models listed on the catalog home page. Quickstart and FAQ show 2026-08-06 as their update date. | Credit amount, rate limits, card policy (none stated). Model capabilities (not stated), so no `CAN` edges. |
| Google AI Studio (Gemini API) | https://ai.google.dev/gemini-api/docs/pricing · https://ai.google.dev/gemini-api/docs/rate-limits · https://ai.google.dev/gemini-api/docs/billing | Free tier lists gemini-3.5-flash, gemini-3-flash-preview and gemini-3.1-flash-lite as free of charge; the last two list text/image/video input. Billing page: new users default to the Prepay billing plan; AI Studio usage stays free unless a paid API key is linked. | Per-model free limits (shown only inside AI Studio). Gemini Embedding's free status came from a summarised part of the pricing page. Whether a new account must prepay before using the free tier. |
| OpenRouter | https://openrouter.ai/docs/api-reference/limits · https://openrouter.ai/docs/faq · https://openrouter.ai/models | Free model variants: 20 requests/minute; 50 requests/day with fewer than 10 credits purchased, 1000/day with 10 or more. Free Models Router at `openrouter/free`. | A complete list of `:free` models (the fetched list was cut off), so only the router is stored. |
| Groq | https://console.groq.com/docs/rate-limits · https://console.groq.com/docs/models · https://console.groq.com/docs/billing-faqs · model pages for openai/gpt-oss-120b, openai/gpt-oss-20b, qwen/qwen3.8-27b, whisper-large-v3 | Capabilities from each model page. Rate-limit page says its numbers are Developer plan base limits (30 RPM, 1K RPD, 200K TPD for the three LLMs; 20 RPM, 2K RPD for Whisper). Billing FAQ: upgrading to Developer needs a valid payment method. | Free plan numbers (not printed separately) and whether the Free plan needs a card (not stated). |
| Cerebras | https://inference-docs.cerebras.ai/support/rate-limits · https://www.cerebras.ai/pricing | Free Trial: one-time $5 credit after adding a verified payment method, expiring 30 days after activation; FAQ says there is no permanently free tier. Trial limits: gpt-oss-120b 5 RPM and 1M tokens/day; qwen-3.8-27b 300 RPM and accepts images. Pricing page modified 2026-10-02. | The pricing tier table did not render. |
| Mistral | https://docs.mistral.ai/deployment/laplateforme/tier/ · https://help.mistral.ai · https://mistral.ai/pricing | Free mode covers Vibe and Studio but no API usage; API calls fail with HTTP 402 until pay-as-you-go with prepaid credits is enabled. | Model capabilities on the API (not listed on these pages). |
| GitHub Models | https://docs.github.com/en/github-models/use-github-models/prototyping-with-ai-models · https://docs.github.com/en/billing/managing-billing-for-your-products/about-billing-for-github-models | Fully retired as of July 30, 2026. Stored with `status: 'retired'` so it never shows as a route. | — |
| Hugging Face | https://huggingface.co/docs/inference-providers/pricing · https://huggingface.co/pricing | Free users get no monthly Inference Providers credits; PRO ($9/month) includes $2 of credits a month. | Which models the credits cover (not named), so no `COVERS` edges. |
| Cloudflare Workers AI | https://developers.cloudflare.com/workers-ai/platform/pricing/ (updated 2026-11-18) · https://developers.cloudflare.com/workers-ai/platform/limits/ (2026-09-17) · https://developers.cloudflare.com/workers-ai/models/ (2026-08-12) | 10,000 Neurons/day free on Free and Paid Workers plans; text generation 300 RPM, embeddings 3000 RPM; limits reset daily at 00:00 UTC. Capabilities from the model descriptions. | Whether Workers Free needs a card (not stated). The four stored models are not on the page's paid-only list, but the page does not mark models as free-eligible one by one. |

## Modelling choices

- A model served by two providers is one `Model` node (for example `gpt-oss-120b` on Groq and Cerebras). The provider's own id is on the `SERVES` relationship as `model_id`.
- A `Limit` with a `model` property applies only to that model.
- "Needs payment" means a `REQUIRES` edge to a `Requirement` with `pay: true` (card, paid plan or prepaid credits).
- A capability is stored only when a page states it, and the `CAN` edge keeps that page in `source_url`.

## Relate facts used to build this project

Read on 2026-12-01 from https://relatedb.ai, https://relatedb.ai/docs/get-started/install/, https://relatedb.ai/docs/get-started/first-graph/, https://relatedb.ai/docs/reference/api/wasm/, https://relatedb.ai/docs/guides/cypher/vector-search/, https://relatedb.ai/docs/guides/serve/mcp/, https://relatedb.ai/docs/reference/cypher/differences-from-neo4j/ and the READMEs inside the `@relate/relate` and `@relate/relate-wasm` 1.5.0 npm packages.
