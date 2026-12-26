# Official Pricing Sources

Last verified: **2026-12-23**

All rates below are USD per **1,000,000 tokens** matching `src/lib/model-catalogue.ts`.

| Provider | Model ID | Display Name | Input / 1M | Output / 1M | Cache Read / 1M | Cache Write / 1M | Batch Discount | Stacks w/ Cache? | Source URL |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :---: | :---: | :--- |
| OpenAI | `gpt-4o` | GPT-4o | $2.50 | $10.00 | $1.25 | — | 50% | No | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4.1` | GPT-4.1 | $2.00 | $8.00 | $0.50 | — | 50% | No | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4.1-mini` | GPT-4.1 mini | $0.40 | $1.60 | $0.10 | — | 50% | No | https://openai.com/api/pricing/ |
| OpenAI | `gpt-5-mini` | GPT-5 mini | $0.25 | $2.00 | $0.025 | — | 50% | No | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4o-mini` | GPT-4o mini | $0.15 | $0.60 | — | — | 50% | No | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4.1-nano` | GPT-4.1 nano | $0.10 | $0.40 | $0.025 | — | 50% | No | https://openai.com/api/pricing/ |
| OpenAI | `gpt-5-nano` | GPT-5 nano | $0.05 | $0.40 | $0.005 | — | 50% | No | https://openai.com/api/pricing/ |
| Anthropic | `claude-opus-5-5` | Claude Opus | $4.00 | $20.00 | $0.20 | $5.00 | 50% | Yes | https://docs.anthropic.com/en/docs/pricing |
| Anthropic | `claude-sonnet-5-5` | Claude Sonnet | $2.00 | $10.00 | $0.10 | $2.50 | 50% | Yes | https://docs.anthropic.com/en/docs/pricing |
| Anthropic | `claude-haiku-5-5` | Claude Haiku | $0.10 | $0.50 | $0.01 | $0.125 | 50% | Yes | https://docs.anthropic.com/en/docs/pricing |
| Google Gemini | `gemini-2.5-pro` | Gemini 2.5 Pro | $1.25 | $10.00 | $0.0625 | — | 50% | No | https://ai.google.dev/gemini-api/docs/pricing |
| Google Gemini | `gemini-2.5-flash` | Gemini 2.5 Flash | $0.30 | $2.50 | $0.015 | — | 50% | No | https://ai.google.dev/gemini-api/docs/pricing |
| Google Gemini | `gemini-2.5-flash-lite` | Gemini 2.5 Flash-Lite | $0.10 | $0.40 | $0.005 | — | 50% | No | https://ai.google.dev/gemini-api/docs/pricing |
| Mistral | `mistral-medium-3.5` | Mistral Medium 3.5 | $1.50 | $7.50 | $0.15 | — | 50% | No | https://mistral.ai/pricing |
| Mistral | `codestral-latest` | Codestral | $0.30 | $0.90 | $0.03 | — | 50% | No | https://mistral.ai/pricing |
| Mistral | `mistral-small-4` | Mistral Small 4 | $0.15 | $0.60 | $0.015 | — | 50% | No | https://mistral.ai/pricing |
| Mistral | `ministral-3b` | Ministral 3B | $0.10 | $0.10 | — | — | — | No | https://mistral.ai/pricing |
| DeepSeek | `deepseek-v4-pro` | DeepSeek V4 Pro | $1.32 | $3.96 | $0.044 | — | — | No | https://api-docs.deepseek.com/quick_start/pricing |
| DeepSeek | `deepseek-flash` | DeepSeek V4.1 Flash | $0.30 | $1.20 | $0.006 | — | — | No | https://api-docs.deepseek.com/quick_start/pricing |
| Together AI | `together-llama-3.3-70b` | Llama 3.3 70B Instruct | $1.04 | $1.04 | — | — | — | No | https://www.together.ai/pricing |
| Groq LPU | `groq-gpt-oss-120b` | GPT-OSS 120B (Groq) | $0.15 | $0.60 | $0.075 | — | 50% | No | https://console.groq.com/docs/models |
| Groq LPU | `groq-gpt-oss-20b` | GPT-OSS 20B (Groq) | $0.075 | $0.30 | $0.0375 | — | 50% | No | https://console.groq.com/docs/models |
| Together AI | `together-llama-3.1-8b-turbo` | Llama 3.1 8B Turbo | $0.18 | $0.18 | — | — | — | No | https://www.together.ai/pricing |

## Pricing Notes & Caveats

- **DeepSeek**: Peak standard rates are used as a conservative baseline. Off-peak rates are 50% lower.
- **Anthropic**: Haiku rates reflect the `<=100K` prompt tier. Cache write uses the 5-minute TTL rate (`1.25×` base input), amortized over 20 reads inside the cost engine.
- **Google Gemini**: `gemini-2.5-pro` uses the `<=200K` input tier. Output includes thinking tokens; explicit context cache storage is billed hourly and not included in per-token math.
- **Groq**: Batch API (50% off) does not stack with prompt caching.
