# Provider Integrations — Aivanta

Source: [`src/lib/provider-adapters.ts`](./src/lib/provider-adapters.ts) and [`src/lib/oauth-adapters.ts`](./src/lib/oauth-adapters.ts).

## Usage Data Adapters

| Provider | Usage API Support | CSV Import Support | Current Status |
| :--- | :---: | :---: | :--- |
| OpenAI | Yes (Org Admin Usage API) | Yes (Auto-detected) | Ready for server-side key / CSV live |
| Anthropic | Yes (Admin Usage API) | Yes | Ready for server-side key / CSV live |
| Google Gemini | Via GCP Billing export | Yes | CSV recommended |
| Azure OpenAI | Via Cost Management export | Yes | CSV recommended |

## Email Intelligence OAuth Adapters

- **Gmail**: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` (`gmail.metadata` read-only metadata scope).
- **Microsoft Outlook**: `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET` (`Mail.ReadBasic` scope).
- **Encryption**: Set `OAUTH_TOKEN_ENCRYPTION_KEY` (32+ random characters) in production.
