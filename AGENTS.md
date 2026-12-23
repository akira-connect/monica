# Monica Agent Guide

Monica is a standalone Next.js 15.5 product-photography app. It uses Amazon Bedrock (Nova 2 Lite) for agentic prompt and caption generation, Runway for image generation, AWS Amplify Gen 3 for auth/backend/hosting, Amplify Managed Postgres 17 for metadata, Amazon S3 for persistent media, and Amazon SQS + Lambda + EventBridge for enterprise-grade generation recovery.

Use this guide for repository changes. [`README.md`](README.md) is the setup and architecture source of truth.

## Working Rules

- State assumptions before changing auth, generation, storage, sharing, database, quota, queue, or deployment behavior.
- Start with the route or shared service that owns the behavior, then trace database, provider, storage, and UI dependencies.
- Keep changes surgical. Preserve existing API shapes, RLS boundaries, environment variable names, and migration compatibility.
- Use RLS as the normal authorization boundary. Use server-side backend/admin access only for deliberate privileged operations.
- Keep Bedrock tokens, Runway secrets, Google OAuth secrets, SQS secrets, cron secrets, and S3/database credentials out of client code.
- Update docs, environment examples, deployment configuration, migrations, or security guidance only when the change directly requires it.
- Verify narrowly first, then run the relevant project-wide format, lint, and build checks.

## AWS Agent Toolkit

This project uses the **AWS Agent Toolkit** with two installed skills. When working on Amplify deployment, database, auth, or Bedrock integration tasks, **load the relevant skill first** before making changes.

### Installed Skills

| Skill            | Version | Path                          | Use for                                                                                       |
| ---------------- | ------- | ----------------------------- | --------------------------------------------------------------------------------------------- |
| `aws-amplify`    | v3      | `.aws-skills/aws-amplify/`    | Deployment, hosting, `amplify.jsonc`, env vars, secrets, database, auth, integrations, Git    |
| `amazon-bedrock` | v10     | `.aws-skills/amazon-bedrock/` | Nova 2 Lite integration, Converse API, model invocation, prompt engineering, quota/throttling |

### MCP Server

Configured in `.mcp.json`:

```json
{
  "mcpServers": {
    "aws-mcp": {
      "type": "stdio",
      "command": "uvx",
      "args": [
        "mcp-proxy-for-aws-cli@latest",
        "https://aws-mcp.us-east-1.api.aws/mcp",
        "--metadata",
        "AWS_REGION=us-east-1"
      ]
    }
  }
}
```

### When to Load Skills

- **Amplify skill** (`aws-amplify`): Before any `aws amplifygen3` command, deployment change, `amplify.jsonc` edit, migration, auth config, environment variable, secret, integration, domain, or Git connection change. Read `.aws-skills/aws-amplify/SKILL.md` first. This project uses **Gen 3** (`amplify.jsonc` present), never use Gen 2 commands (`npx ampx`).
- **Bedrock skill** (`amazon-bedrock`): Before any change to `src/lib/llms/bedrock.ts`, prompt engineering logic, model selection, Converse API usage, or Bedrock quota/throttling investigation. Read `.aws-skills/amazon-bedrock/SKILL.md` first.
- **Other AWS skills** (SQS, Lambda, EventBridge, S3, CloudFormation): Available via the AWS MCP server's `retrieve_skill` tool if needed. The queue infrastructure is in `infra/generation-queue.yml`.

### Critical Amplify Gen 3 Rules

- This project has `amplify.jsonc` → it is Gen 3. Use `aws amplifygen3` CLI only.
- Never mix Gen 2 (`npx ampx`) and Gen 3 CLIs.
- Schema changes require new files in `migrations/`. Never edit an applied migration.
- Tables go in `public` schema; `amplify` and `auth` schemas are platform-owned.
- Every migration must grant permissions, enable RLS, and add policies.
- The publishable key is for clients; anything that bypasses RLS stays server-side.
- Wait for explicit user confirmation before `deploy -e production`, destructive operations, or IAM changes.

## Layout

| Path                                     | Responsibility                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `amplify.jsonc`                          | Amplify Gen 3 configuration (deploy, backend, auth, social providers)                                        |
| `src/app/page.tsx`                       | Public landing page                                                                                          |
| `src/app/cloud/`                         | Cognito/Google sign-in entry and callback                                                                    |
| `src/app/dashboard/`                     | Studio, production, references, statistics, profile, and about surfaces                                      |
| `src/app/share/[token]/`                 | Public share page and Open Graph metadata                                                                    |
| `src/app/api/generate/`                  | Generation submission, polling, processing, status, and save (5 sub-routes)                                  |
| `src/app/api/cron/`                      | Scheduled generation recovery endpoint (requires `CRON_SECRET`)                                              |
| `src/app/api/queue/`                     | SQS generation recovery endpoint (requires `CRON_SECRET`)                                                    |
| `src/app/api/image/`                     | Edge-cached image streaming (output/) and presigned redirect (input/, profile-photo/)                        |
| `src/app/api/share/`                     | Private link creation (`POST`), public link lock (`DELETE`) / unlock (`PUT`), and regenerate (`/regenerate`) |
| `src/app/api/references/`                | Product-reference metadata and uploads                                                                       |
| `src/app/api/profile/`                   | Profile updates, avatar, and GDPR export                                                                     |
| `src/app/api/caption/`                   | Platform-specific AI caption generation (Nova 2 Lite)                                                        |
| `src/app/api/badges/`                    | GitLab CI and Sentry badge proxies                                                                           |
| `src/components/`                        | Dashboard, landing, sharing, authentication, and reusable UI components                                      |
| `src/components/auth-code-exchanger.tsx` | Amplify auth token exchange after Google OAuth callback                                                      |
| `src/components/toast.tsx`               | Toast notification component                                                                                 |
| `src/lib/llms/bedrock.ts`                | Amazon Nova 2 Lite via Bedrock Converse API (Bearer token auth, not SigV4)                                   |
| `src/lib/generative-media/runway.ts`     | Runway task submission and status adapter (two models: nano_banana_3, gpt_image_2_6_sunburst)                |
| `src/lib/generation/worker.ts`           | Shared generation state machine and leased recovery                                                          |
| `src/lib/prompt-engineering/`            | Prompt builder (vibes + moods → image prompt) and caption builder (platform-specific AI captions)            |
| `src/lib/sizes/`                         | Social (40) and marketplace (35) size catalog with per-platform modules                                      |
| `src/lib/storage/`                       | S3 upload, download, copy, presigned URL helpers (`aws-s3.ts`, `download.ts`)                                |
| `src/lib/queue/sqs.ts`                   | SQS FIFO dispatch helpers (optional, best-effort)                                                            |
| `src/lib/security/csp.ts`                | CSP and security header configuration (see Content Security Policy section)                                  |
| `src/lib/security/rate-limit.ts`         | In-memory sliding-window per-user rate limiter for credit-burning routes                                     |
| `src/middleware.ts`                      | Domain redirect: 301 `monica.amplify.app` → `monica.babysea.live`                                            |
| `src/lib/authentication/auth.ts`         | Amplify Gen 3 session and auth utilities                                                                     |
| `src/lib/database/backend.ts`            | Amplify Managed Postgres client and query helpers                                                            |
| `src/lib/credits/quota.ts`               | Free-tier generation quota enforcement (20 images)                                                           |
| `src/lib/tools/`                         | Shared utilities: `presets.ts`, `ratio-map.ts`, `gitlab-badges.ts`                                           |
| `src/lib/utils.ts`                       | General utilities (cn, etc.)                                                                                 |
| `migrations/`                            | Amplify Managed Postgres schema and incremental changes                                                      |
| `infra/generation-queue.yml`             | CloudFormation template: SQS FIFO + DLQ, Lambda, EventBridge Scheduler                                       |
| `next.config.ts`                         | Next.js config: inlines `AMPLIFY_BACKEND_URL`/`AMPLIFY_BACKEND_PUBLISHABLE_KEY`, security headers            |
| `docs/`                                  | Model schemas and social media size documentation                                                            |

## Generation Invariants

- Monica has a two-stage pipeline: Bedrock builds platform-aware creative prompts; Runway creates the image.
- Persist the Runway `task_id` and a `pending` generation row before recovery or polling begins.
- The user-facing size selection determines ratio and resolution. Do not silently add provider/model selection to the Studio contract.
- Reuse `src/lib/generation/worker.ts` for client poll, queue kick, cron, SQS, and inline recovery. Do not create route-specific state machines.
- Generation terminal states are `succeeded`, `failed`, and `cancelled`. Preserve idempotent terminal-result handling.
- Use leased claims through `claimed_at`; stale claims may be reclaimed after 2 minutes.
- Network, throttling, and 5xx-style polling failures are transient. Release the claim and return to `pending` without immediately burning the retry budget.
- Permanent processing attempts are capped at 3. Generations older than 10 minutes fail through the absolute timeout.
- S3 copy failures must not turn a completed Runway generation into a permanent failure; preserve the Runway URL as fallback when S3 is unavailable.
- Enqueue SQS work best-effort only when queue configuration exists. SQS, cron, and client recovery must remain independently safe.

## Quota and Credits

- Free tier allows 20 successful image generations per user. Both `/api/generate` and `/api/caption` check the count before allowing new operations.
- Return `429` when quota is exceeded. The Studio Generate button is disabled client-side when the quota is reached.
- The share modal caption section shows a quota message instead of calling Bedrock when exceeded.
- Fail-closed on DB errors - returns `503 QUOTA_CHECK_FAILED` instead of allowing the request. With real Bedrock + Runway costs, a DB hiccup must not grant unlimited free generations.
- Per-user rate limiting protects credit-burning routes: `/api/generate` (5 req/min) and `/api/caption` (10 req/min). Rate limiter is in `src/lib/security/rate-limit.ts`.
- Quota logic lives in `src/lib/credits/quota.ts`. Do not duplicate counting logic elsewhere.
- Quota counting is lifetime-monotonic: soft-deleted generations (`deleted_at IS NOT NULL`) still count toward the quota. Display queries filter `deleted_at IS NULL`; quota gates do not.

## Auth, Database, and Sharing

- Amplify Gen 3 cookie sessions protect dashboard and server routes. Do not switch auth assumptions or add `NEXT_PUBLIC_` secrets.
- The profile, generations, and references tables are owner-scoped. Preserve RLS policies and `owner_id` ownership checks.
- **Two independent share links**: `share_token` controls the public link (`/api/image/{id}`) lock/unlock. `private_share_token` controls the private link (`/share/{token}`). They are decoupled - locking the public link does NOT affect the private link.
- Public sharing is opt-in. `share_token` must be non-null for `/api/image/{generationId}` and unlocked sharing behavior.
- Private link is stable once created. It only changes when the user explicitly regenerates it via `/api/share/regenerate`.
- Locked images return 403 on the public link. Locking only nulls `share_token`, not `private_share_token`.
- Public image delivery must preserve cache behavior and avoid exposing private S3 keys or signed URLs.
- Click tracking excludes owner views. Do not alter the narrow public RLS or click-counting function without reviewing the access contract.
- GDPR export must include all personal data owned by the user and redact share tokens (both `share_token` and `private_share_token`). Account deletion must preserve only aggregate tombstone data with no PII.
- Database changes belong in `migrations/`. Prefer additive, backward-compatible migrations and never reset or discard user generation/reference data for local fixes.

## Database Schema

Four tables in `public` schema, all with owner-only RLS:

| Table                      | Purpose                                       | Key columns                                                                                                                                        |
| -------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`                 | User profile (upserted at sign-in)            | id, name, email, avatar_url, plan                                                                                                                  |
| `generations`              | Every generated image + metadata              | owner_id, vibes[], moods[], purpose, platform, format, s3_key, task_id, status, claimed_at, attempts, deleted_at, share_token, private_share_token |
| `references`               | Uploaded product photos                       | owner_id, name, s3_key, content_type, size_bytes                                                                                                   |
| `admin_account_tombstones` | GDPR-compliant deletion stats (no FK, no PII) | user_id (dead ref), deleted_at, stats (JSONB)                                                                                                      |

Migrations in `migrations/` (applied automatically on deploy):

| File                                            | Description                                                  |
| ----------------------------------------------- | ------------------------------------------------------------ |
| `20261218000000_consolidated_schema.sql`        | Base schema (all four tables)                                |
| `20261218000001_add_has_reference.sql`          | Add has_reference column                                     |
| `20261218000002_add_token_columns.sql`          | Add share token columns                                      |
| `20261219000000_add_task_tracking.sql`          | Add task_id, claimed_at, attempts                            |
| `20261219000001_fix_anon_share_access.sql`      | Fix anonymous share RLS                                      |
| `20261220000000_fix_cron_rls_access.sql`        | Grant anon SELECT+UPDATE on pending/processing rows for cron |
| `20261223000000_add_soft_delete.sql`            | Add `deleted_at` column for monotonic quota counting         |
| `20261223100000_scope_anon_update_grant.sql`    | Scope anon UPDATE to cron worker columns only                |
| `20261223200000_scope_anon_select_grant.sql`    | Scope anon SELECT to exclude private columns                 |
| `20261223300000_fix_anon_select_deleted_at.sql` | Fix anon SELECT to include deleted_at                        |
| `20261223400000_add_private_share_token.sql`    | Decouple private link from public lock/unlock                |

## Storage and Provider Safety

- Use S3 key layouts:
  - `input/{userId}/{referenceId}/{filename}`
  - `output/{userId}/{generationId}.png`
  - `profile-photo/{userId}/avatar.{ext}`
- Validate server-side upload content and owner-scoped S3 keys. Do not trust browser-provided URLs or keys.
- Bedrock and Runway inputs may contain user-controlled prompts or media metadata. Escape or validate data at API boundaries and redact secrets/private prompts from logs.
- Keep provider SDK calls and credential access in server-side modules/routes.
- Preserve provider timeout and retry behavior; distinguish transient provider failures from provider-reported terminal failures.
- Use `src/lib/sizes/` as the source for platform ratios and dimensions. Do not duplicate these contracts in UI or route code.

## Content Security Policy

The CSP is in `src/lib/security/csp.ts`, applied as static headers via `next.config.ts`.

### Architecture

- **Static CSP via `next.config.ts` headers**. No nonces. The CSP applies to HTML page responses only. API routes under `/api/*` receive `Cache-Control: no-store` except `/api/image`, which sets its own cache-friendly headers for CloudFront edge caching (`public, max-age=3600, s-maxage=86400, immutable`). Note: `src/middleware.ts` exists for domain redirect only (not CSP nonces).
- **All AI inference is server-side only**. Bedrock and Runway calls happen in route handlers. Their domains are **not** in CSP and must never be added to `connect-src`.
- **Browser-side connections** are limited to: `'self'`, Amplify backend (`AMPLIFY_BACKEND_URL`), S3 presigned URLs (`BUCKET_NAME`-derived domains), Google OAuth (`accounts.google.com`), and `blob:` URLs.

### Directive Decisions

| Directive         | Key sources                                                                         | Why                                                                                                                                                                                                |
| ----------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `connect-src`     | `'self'`, `blob:`, AWS_DOMAINS, AMPLIFY_BACKEND_URL                                 | `blob:` required for Studio's `blobToDataUrl()` - converts uploaded image to base64 via `fetch(blob:...)` before sending to `/api/generate`. Without it, image-to-image generation silently fails. |
| `img-src`         | `'self'`, `data:`, `blob:`, `https://*.cloudfront.net`, AWS_DOMAINS, GOOGLE_DOMAINS | `*.cloudfront.net` allows Runway CDN fallback URLs (random CloudFront distributions) when S3 copy hasn't completed. Blocks arbitrary HTTPS domains.                                                |
| `media-src`       | `'self'`, `data:`, `blob:`, `https://*.cloudfront.net`                              | Runway video CDN distributions. Blocks arbitrary HTTPS domains.                                                                                                                                    |
| `script-src`      | `'self'`, `'unsafe-inline'`, + `'unsafe-eval'` in dev                               | No external scripts loaded. `unsafe-inline` is a documented limitation required by Next.js hydration without nonce middleware. `unsafe-eval` is dev-only for React's callstack reconstruction.     |
| `frame-ancestors` | `'none'`                                                                            | App must not be embedded. Also enforced by `X-Frame-Options: DENY`.                                                                                                                                |

### Rules for CSP Changes

- **Never add inference provider domains to `connect-src`**. Bedrock and Runway are server-side only. If a new feature needs browser-to-provider calls, route through a server-side API proxy.
- **S3 bucket domains are dynamic**. Derived from `BUCKET_NAME` and `BUCKET_REGION` env vars at build time. Do not hardcode bucket names - different deployments use different buckets.
- **Adding a new browser-side external service** requires updating CSP. Trace the fetch/image/script/frame path and add only the needed directive. Test by checking the browser console for CSP violation errors.
- **`img-src` uses `https://*.cloudfront.net`**. Runway output images come from random CloudFront distributions. The wildcard covers all of them while blocking arbitrary HTTPS domains. Do not replace with an explicit domain list (distributions change) or blanket `https:` (too broad).
- **Test CSP after any change to `csp.ts`**. Run the app locally (`pnpm dev`), open the browser console, and exercise: (1) text-to-image generation, (2) image-to-image generation with file upload, (3) profile photo upload, (4) reference image upload, (5) production page image display, (6) share modal image download. Any CSP violation appears as `Refused to ...` in the console.

## Deployment and Verification

- Follow the README and `amplify.jsonc` for AWS Amplify setup.
- Configure environment variables through Amplify variable/secret tooling; never document real credentials or private endpoints.
- The local app runs on port `3099` with `pnpm dev`.
- Useful checks:
  - `pnpm lint`
  - `pnpm format`
  - `pnpm build`
- There is no test script currently declared in `package.json`. Test specific route, worker, provider, storage, and migration behavior by the smallest available script or direct runtime check; report provider credentials or external infrastructure that could not be exercised locally.

### Seven AWS Services

| #   | Service                | Role in Monica                                           | Config location              |
| --- | ---------------------- | -------------------------------------------------------- | ---------------------------- |
| 1   | **AWS Amplify Gen 3**  | Hosting, auth (Cognito + Google OAuth), Managed Postgres | `amplify.jsonc`              |
| 2   | **Amazon Bedrock**     | Nova 2 Lite prompt engineering + AI captions             | `src/lib/llms/bedrock.ts`    |
| 3   | **Amazon S3**          | Permanent image storage (input, output, profile-photo)   | `src/lib/storage/aws-s3.ts`  |
| 4   | **Amazon SQS**         | FIFO queue for generation task dispatch                  | `src/lib/queue/sqs.ts`       |
| 5   | **AWS Lambda**         | SQS consumer + cron worker                               | `infra/generation-queue.yml` |
| 6   | **Amazon EventBridge** | 1-minute safety net cron scheduler                       | `infra/generation-queue.yml` |
| 7   | **AWS CloudFormation** | Infrastructure-as-code for the queue stack               | `infra/generation-queue.yml` |

### CI/CD

GitLab CI (`.gitlab-ci.yml`) runs on every push:

- SAST (Static Application Security Testing)
- Dependency scanning
- Secret detection
- Gitleaks

### Environment Variables

| Variable                          | Type            | Required | Description                                |
| --------------------------------- | --------------- | -------- | ------------------------------------------ |
| `BEDROCK_MODEL_ID`                | `[plain]`       | Yes      | e.g. `us.amazon.nova-lite-v1:0`            |
| `BEDROCK_TOKEN`                   | `[secret]`      | Yes      | Bedrock Mantle API key (base64-encoded)    |
| `RUNWAYML_API_SECRET`             | `[secret]`      | Yes      | Runway ML API key                          |
| `GOOGLE_CLIENT_SECRET`            | `[backend]`     | Yes      | Google OAuth client secret (scope BACKEND) |
| `AMPLIFY_BACKEND_URL`             | `[auto]`        | Auto     | Injected by Amplify after provisioning     |
| `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | `[auto]`        | Auto     | Injected by Amplify after provisioning     |
| `BUCKET_REGION`                   | `[plain]`       | Yes      | S3 bucket region                           |
| `BUCKET_NAME`                     | `[plain]`       | Yes      | S3 bucket name                             |
| `CRON_SECRET`                     | `[secret]`      | Optional | Shared secret for cron + SQS endpoints     |
| `SQS_QUEUE_URL`                   | `[integration]` | Optional | SQS FIFO queue URL via Amplify integration |
| `GITLAB_BADGE_TOKEN`              | `[secret]`      | Optional | GitLab personal access token for CI badges |
