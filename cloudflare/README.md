# Speaker AI — Cloudflare edition

This directory contains a separate browser-based implementation of Speaker AI. The original Streamlit application remains untouched in the repository root and on `main`.

## Architecture

- **Cloudflare Workers + Static Assets:** serves the new responsive interface and the API routes. There is no Streamlit process to sleep.
- **Supabase Auth + Database:** retains email/password and Google sign-in, account sessions, message balance, CEFR level, progress, and the `erros` notebook table.
- **Groq API:** called only from the Worker. The Groq key is never sent to the browser.
- **Browser audio:** MediaRecorder captures student speech; the Worker sends it to Whisper. Groq Orpheus generates tutor audio, with browser speech synthesis as fallback.

## Configure before deploying

1. In `public/app.js`, replace:
   - `https://YOUR_PROJECT.supabase.co` with the existing Supabase Project URL.
   - `YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY` with the project's publishable/anon key.
2. In `wrangler.toml`, replace `https://YOUR_PROJECT.supabase.co` in `SUPABASE_URL`.
3. Install Wrangler and authenticate:
   ```bash
   npm install --save-dev wrangler
   npx wrangler login
   ```
4. Add the server-side secrets (never commit these values):
   ```bash
   npx wrangler secret put GROQ_API_KEY
   npx wrangler secret put SUPABASE_ANON_KEY
   ```
   Use the existing Groq key and the same Supabase publishable/anon key configured in `app.js`.
5. Deploy from this directory:
   ```bash
   npx wrangler deploy
   ```
   Cloudflare will publish the app at the Worker's `workers.dev` address. Custom domains can be attached in the Cloudflare dashboard.

## Supabase and Google OAuth settings

In Supabase **Authentication → URL Configuration**, add the final Cloudflare URL to the allowed Redirect URLs and set it as the Site URL when appropriate.

Keep the Google provider callback configured as:
`https://YOUR_PROJECT.supabase.co/auth/v1/callback`

In Google Cloud Console, the authorized redirect URI remains the Supabase callback above. The Cloudflare app URL is the redirect destination registered in Supabase's allow-list.

## Existing database requirements

This client intentionally reuses the existing Supabase schema and RPCs from the Streamlit app:

- RPCs: `saldo_hoje`, `consumir_mensagem`, `resumo_progresso`, `registrar_revisao`, `salvar_nivel`, `meu_nivel`.
- Table: `erros`, including its existing row-level security policies and columns used by the Streamlit app (`id`, `nivel`, `frase`, `dica`, `aprendido`, `revisoes`, `proxima_revisao`, `criado_em`).

Do not disable RLS. The Worker validates the Supabase access token before serving AI endpoints. Supabase database requests from the browser use the user's authenticated session and remain subject to the existing RLS policies.

## API routes

- `GET /api/health`
- `POST /api/chat` — streamed Groq chat response; consumes one daily message through the existing `consumir_mensagem` RPC.
- `POST /api/transcribe` — audio transcription; consumes one daily message. The subsequent chat request is marked `consume: false` to avoid double billing.
- `POST /api/tts` — tutor speech generation.
- `POST /api/level` — short writing sample assessment for the placement test.

## Free-plan note

Cloudflare's Workers Free plan currently lists 100,000 Worker requests per day and 10 ms CPU time per invocation; static asset requests are free and unlimited. The application does not run a continuously active server: Cloudflare serves static assets at the edge and starts the API Worker on requests. This avoids the idle-sleep behavior of Streamlit Community Cloud, but the free plan has quotas and is not an uptime SLA. Review current Cloudflare limits before inviting a large class.

## Test checklist before switching students

- Email sign-up, sign-in, sign-out, and password recovery.
- Google OAuth redirect.
- Daily balance and quota enforcement (including audio: exactly one message consumed).
- Chat streaming, each CEFR level, and guided role-play.
- Whisper recording on desktop and mobile HTTPS.
- Orpheus playback and browser speech fallback.
- Saving, marking, deleting, and reviewing Golden Tips.
- Level test and saved level.
- Progress strip, streak, and daily goal.

The Streamlit app in the repository root remains the rollback version. Do not point students to the Cloudflare URL until the checklist passes with the real Supabase project and production secrets.
