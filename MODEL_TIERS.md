# Model Quality Tiers by Task Type

Quality classifications are **editorial judgment tiers** mapped from official model documentation and size classes — not fabricated benchmark scores. Always validate any recommended model on your own evaluation set before migrating production traffic.

## Tier Definitions

| Tier | Rank | Meaning |
| :--- | :---: | :--- |
| `frontier` | 4 | Highest-capability flagship models suited to complex reasoning, high-stakes code, and ambiguous agentic tasks. |
| `strong` | 3 | Fast, cost-effective models that handle most production chat, RAG, summarisation, and structured tasks well. |
| `capable` | 2 | Lightweight models suited to extraction, classification, routing, and straightforward summaries. |
| `basic` | 1 | Smallest edge/nano models best reserved for simple classification, tagging, and triage. |

## Quality Requirement Mapping

- **Must stay frontier**: requires `frontier` (rank 4).
- **Good enough is fine**: requires `strong` or higher (rank ≥ 3).
- **Cheapest that works**: requires `capable` or higher (rank ≥ 2), or `basic` (rank ≥ 1) for `classification`.

## Official Documentation Links

- OpenAI Models: https://platform.openai.com/docs/models
- Anthropic Claude Models: https://docs.anthropic.com/en/docs/about-claude/models
- Google Gemini Models: https://ai.google.dev/gemini-api/docs/models
- Mistral Models: https://docs.mistral.ai/getting-started/models/
- DeepSeek API Docs: https://api-docs.deepseek.com/
- Groq Supported Models: https://console.groq.com/docs/models
- Together AI Serverless Models: https://docs.together.ai/docs/serverless-models

## Judgment Notes

- Small models (`gpt-4.1-mini`, `gemini-2.5-flash`, `gpt-5-mini`) are rated `frontier` specifically for `classification` because modern mid-tier models saturate simple extraction/triage tasks at a fraction of flagship pricing.
- Code-specialist `codestral-latest` is rated `strong` on `code_generation` despite lower tiers on general chat and agentic planning.
- Open-weight models (`groq-gpt-oss-120b`, `together-llama-3.3-70b`) are conservatively capped at `strong` rather than `frontier` until evaluated against a customer's specific prompt distribution.
