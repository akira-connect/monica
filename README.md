<div align="center">

<img src="public/icon.png" width="80" alt="Monica icon" />

# Monica

Zero-effort AI product photography with agentic prompt engineering and captions, social media and marketplace-ready sizes, image access control, and frontier model auto-routing.

### Pick your vibes. Set the mood. Share product photos instantly.

<br />

[![Website](https://custom-icon-badges.demolab.com/badge/live-website-CE55F6?style=for-the-badge&logo=monica1)](https://monica.babysea.live)
[![Demo](https://custom-icon-badges.demolab.com/badge/video-demo-FF0000?style=for-the-badge&logo=youtube2)](https://youtu.be)
[![Blog](https://custom-icon-badges.demolab.com/badge/builder-blog-000000?style=for-the-badge&logo=aws&logoColor=white)](https://builder.aws.com/content/3NgBnvx1KcEs3tcEyjSdkXSw86l/monica-zero-effort-ai-product-photography)
[![Launch](https://custom-icon-badges.demolab.com/badge/product_hunt-launch-FF6154?style=for-the-badge&logo=producthunt&logoColor=white)](https://www.producthunt.com/products/monica-6)
[![License](https://custom-icon-badges.demolab.com/badge/license-apache_2.0-059669?style=for-the-badge&logo=apache&logoColor=white)](LICENSE)

<br/>

<strong>Checks</strong>

[![AWS Amplify](https://custom-icon-badges.demolab.com/website?url=https%3A%2F%2Fmonica.amplify.app&style=for-the-badge&label=aws%20amplify&logo=aws-amplify&color=E02F36)](https://monica.amplify.app)
[![GitLab](https://img.shields.io/endpoint?url=https://monica.babysea.live/api/badges/gitlab&style=for-the-badge&label=gitlab&logo=gitlab&logoColor=white&color=FC6D26)](https://gitlab.com/ariesrandy-labs2/monica/-/pipelines?ref=main)

<br/>

<img src="public/assets/dashboard-studio.png" alt="Monica Studio dashboard" />

**Studio** → pick vibes, moods, purpose, and size; generate up to 4 variations from text or an uploaded product photo.

<br/>

<img src="public/assets/dashboard-production.png" alt="Monica Production dashboard" />

**Production** → gallery of all generated images with lock/unlock sharing, AI captions, favorites, notes, and one-click social media export.

<br/>

<img src="public/assets/dashboard-statistics.png" alt="Monica Statistics dashboard" />

**Statistics** → generation counts, platform breakdown, vibe and mood usage, click tracking, and reference image analytics.

<br/>

<img src="public/assets/dashboard-profile.png" alt="Monica Profile dashboard" />

**Profile** → editable name and photo with real-time sidebar sync, Google account status, quota usage, and GDPR data export.

<br/>

<img src="public/assets/dashboard-about.png" alt="Monica About dashboard" />

**About** → seven AWS services architecture overview, tech stack, and generation reliability pipeline explained.

<br/>

<img src="public/assets/sharing-page.png" alt="Monica public share page" />

**Share page** → public OG-ready link with platform badges, generation metadata, and permanent image proxy that never expires.

</div>

<br />

---

## Contents

- [A. Overview](#a-overview)
- [B. Quickstart](#b-quickstart)
- [C. Architecture](#c-architecture)
- [D. Database](#d-database)
- [E. Storage](#e-storage)
- [F. Image Generation](#f-image-generation)
- [G. Generation Reliability](#g-generation-reliability)
- [H. Image Sharing and Security](#h-image-sharing-and-security)
- [I. Social Media Sizes](#i-social-media-sizes)
- [J. Deployment](#j-deployment)
- [K. Scripts](#k-scripts)
- [L. Security](#l-security)
- [M. Community](#m-community)
- [N. Changelog](#n-changelog)
- [O. License](#o-license)

---

<br/>

## A. Overview

Monica turns product photos into scroll-stopping social media content:

1. Upload: a product photo or describe what you want
2. Pick a vibe: minimal, cozy, bold, luxe, playful, and 35 more
3. Pick a mood: warm, cool, energetic, calm, dramatic, and 25 more
4. Choose a size: Instagram, TikTok, YouTube, Facebook, LinkedIn, Pinterest, X, plus 29 marketplace platforms (75 sizes total)
5. Get results: up to 4 variations, ratio and resolution handled automatically
6. Share: one-click sharing to X, Facebook, LinkedIn, Pinterest, or download + paste for Instagram, TikTok, Snapchat, YouTube

Monica picks the best frontier model, sets the correct ratio and resolution for each platform, stores every generated image in S3 for permanent access, and creates shareable links with Open Graph meta tags for rich social media previews.

### Why Monica?

Every AI image tool asks you to pick a model, set a ratio, and configure parameters. Monica removes all of that with a single workflow.

| Feature                                | Monica | Canva | Photoroom | ChatGPT |
| :------------------------------------- | :----: | :---: | :-------: | :-----: |
| Zero model selection                   |   ✅   |  ❌   |    ❌     |   ❌    |
| Agentic prompt engineering             |   ✅   |  ❌   |    ❌     |   ❌    |
| 40 social media + 35 marketplace sizes |   ✅   |  ✅   |    ⚠️     |   ❌    |
| Multi-platform export                  |   ✅   |  ✅   |    ⚠️     |   ❌    |
| Up to 4 restyle variations             |   ✅   |  ❌   |    ❌     |   ⚠️    |
| Text-to-image + Image-to-image         |   ✅   |  ⚠️   |    ⚠️     |   ✅    |
| Lock/Unlock public sharing             |   ✅   |  ❌   |    ❌     |   ❌    |
| AI captions per platform               |   ✅   |  ❌   |    ❌     |   ❌    |
| Generation analytics                   |   ✅   |  ❌   |    ❌     |   ❌    |
| GDPR compliant with data export        |   ✅   |  ⚠️   |    ⚠️     |   ❌    |
| Open source + self-hostable            |   ✅   |  ❌   |    ❌     |   ❌    |
| AWS native infrastructure              |   ✅   |  ❌   |    ❌     |   ❌    |

## B. Quickstart

### Prerequisites

- Node.js 22+ (24 recommended)
- pnpm 11.7+ (`corepack enable && corepack prepare pnpm@11.7.0 --activate`)
- AWS CLI v2 with `aws amplifygen3` support
- Docker (for local Amplify backend stack, optional)

### 1. Clone and install

```bash
git clone https://github.com/akira-connect/monica.git
cd monica
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local` (see `.env.example` for full legend):

| Variable                          | Amplify CLI     | Description                                                    |
| --------------------------------- | --------------- | -------------------------------------------------------------- |
| `BEDROCK_MODEL_ID`                | `[plain]`       | e.g. `us.amazon.nova-lite-v1:0`                                |
| `BEDROCK_TOKEN`                   | `[secret]`      | Bedrock Mantle API key (base64-encoded)                        |
| `RUNWAYML_API_SECRET`             | `[secret]`      | Runway ML API key                                              |
| `GOOGLE_CLIENT_SECRET`            | `[backend]`     | Google OAuth client secret (`--scope BACKEND`)                 |
| `AMPLIFY_BACKEND_URL`             | `[auto]`        | Injected by Amplify after backend is provisioned               |
| `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | `[auto]`        | Injected by Amplify after backend is provisioned               |
| `BUCKET_REGION`                   | `[plain]`       | S3 bucket region (e.g. `us-east-1`)                            |
| `BUCKET_NAME`                     | `[plain]`       | S3 bucket name                                                 |
| `GITLAB_BADGE_TOKEN`              | `[secret]`      | GitLab personal access token for CI badge API (optional)       |
| `CRON_SECRET`                     | `[secret]`      | Shared secret for cron + SQS endpoints (optional)              |
| `SQS_QUEUE_URL`                   | `[integration]` | SQS FIFO queue URL - via Amplify custom integration (optional) |

### 3. Run locally

```bash
pnpm dev
```

Open [http://localhost:3099](http://localhost:3099).

> Note: Auth and database features require the Amplify backend. Without it, the app runs in guest mode (no sign-in, no persistence). To run with the full backend locally, use `aws amplifygen3 local run`.

### 4. Verify

```bash
pnpm lint        # ESLint
pnpm format      # Prettier check
pnpm build       # Production build
```

## C. Architecture

```
User → /cloud (Google Sign-in via Cognito)
         │
         ▼
   Studio: pick vibes, moods, purpose, size → POST /api/generate
         │
         ├─ Step 1: Amazon Nova 2 Lite (Bedrock) → optimized image prompt
         ├─ Step 2: Runway → kick off task (returns taskId immediately)
         ├─ Step 3: INSERT generations row (status='pending', task_id saved)
         ├─ Step 4: Enqueue to SQS (optional, best-effort)
         └─ Return generation IDs to client
         │
         ▼
   Five advancement paths poll Runway → save to S3 → mark succeeded:
         │
         ├─ Path 1: Client poll (GET /api/generate/poll every 3s)
         ├─ Path 2: Tab visibility resume (immediate on focus)
         ├─ Path 3: Queue kicker (POST /api/generate/process every 10s)
         ├─ Path 4: EventBridge cron (Lambda → /api/cron every 1 min)
         └─ Path 5: SQS → Lambda → /api/queue/process-generation
         │
         ▼
   Production page reads from DB, serves images from S3
         │
         ▼
   Share → POST /api/share → creates private share token → /share/{token}
   Unlock → PUT /api/share → creates public share token → /api/image/{id} serves 200
```

### Tech stack

| Layer    | Technology                                                                 |
| -------- | -------------------------------------------------------------------------- |
| Frontend | Next.js 15.5 (App Router), React 19, Tailwind CSS 4, Shadcn UI             |
| Hosting  | AWS Amplify Gen 3 - Hosting · Auth · Database                              |
| Auth     | AWS Amplify Gen 3 (Cognito, Google OAuth)                                  |
| Database | Amplify Managed Postgres 17 (profiles, generations, references)            |
| LLM      | Amazon Bedrock - Nova 2 Lite · Prompts · Captions                          |
| Image    | Runway - Frontier Image Generation (nano_banana_3, gpt_image_2_6_sunburst) |
| Storage  | Amazon S3 - Permanent Image Storage                                        |
| Queue    | Amazon SQS - FIFO Task Queue + DLQ                                         |
| Workers  | AWS Lambda - Background Workers                                            |
| Cron     | Amazon EventBridge - 1-min Cron Safety Net                                 |
| IaC      | AWS CloudFormation - Infrastructure as Code                                |
| Sharing  | Web Share API, platform share URLs, OG meta tags for rich previews         |
| CI/CD    | GitLab CI (SAST, dependency scanning, secret detection, Gitleaks)          |

## D. Database

Four tables with owner-only RLS policies:

| Table                      | Purpose                                       | Key columns                                                                                                      |
| -------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `profiles`                 | User profile (upserted at sign-in)            | id, name, email, avatar_url, plan                                                                                |
| `generations`              | Every generated image + metadata              | owner_id, vibes[], moods[], purpose, platform, format, s3_key, task_id, status, claimed_at, attempts, deleted_at |
| `references`               | Uploaded product photos                       | owner_id, name, s3_key, content_type, size_bytes                                                                 |
| `admin_account_tombstones` | GDPR-compliant deletion stats (no FK, no PII) | user_id (dead ref), deleted_at, stats (JSONB)                                                                    |

Migrations are in `migrations/` and applied automatically on deploy.

## E. Storage

### S3 layout

```
bucket/
  input/{user_id}/{reference_id}/{filename}  ← uploaded product photos
  output/{user_id}/{generation_id}.png       ← generated images
  profile-photo/{user_id}/avatar.{ext}       ← profile photos
```

### Project structure

```
monica/
├── amplify.jsonc              # Amplify Gen 3 configuration
├── infra/
│   └── generation-queue.yml   # SQS, Lambda, and EventBridge resources
├── migrations/                # Postgres schema and data migrations
├── public/                    # Static assets
└── src/
  ├── app/
  │   ├── api/
  │   │   ├── badges/
  │   │   ├── caption/
  │   │   ├── cron/
  │   │   ├── generate/      # Generation, polling, processing, and status routes
  │   │   ├── image/
  │   │   ├── profile/       # Profile, photo, and data-export routes
  │   │   ├── queue/
  │   │   ├── references/
  │   │   └── share/
  │   ├── cloud/             # Managed-cloud sign-in and callback
  │   ├── dashboard/         # Studio, Production, References, Statistics, Profile, About
  │   ├── share/[token]/     # Public image-sharing page
  │   ├── globals.css
  │   ├── layout.tsx
  │   └── page.tsx           # Homepage
  ├── components/
  │   ├── icons/
  │   ├── landing/
  │   ├── ui/
  │   ├── auth-provider.tsx
  │   ├── delete-dialog.tsx
  │   ├── image-with-loader.tsx
  │   ├── page-header.tsx
  │   ├── share-modal.tsx
  │   └── sidebar.tsx
  └── lib/
    ├── authentication/
    ├── credits/
    ├── database/
    ├── generation/
    ├── generative-media/
    ├── llms/
    ├── prompt-engineering/
    ├── queue/
    ├── sizes/
    ├── storage/
    ├── tools/
    └── utils.ts
```

### Auth flow

```
/cloud → "Continue with Google" → Google consent
  → Backend callback (/auth/callback/google)
  → Redirect to/with amplifygen3_resume token
  → AuthCodeExchanger exchanges token, sets session cookie
  → Redirect to /dashboard/studio
```

The session is stored as a cookie (`sessionStore: 'cookie'`) so both browser code and server components can read it. `next.config.mjs` inlines `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` at build time, no `NEXT_PUBLIC_` vars needed.

### AWS Agent Toolkit

This project was built using the AWS Agent Toolkit with the following skills:

- `aws-amplify` (v3) - Amplify Gen 3 deployment, hosting, backend, auth, database, integrations
- `amazon-bedrock` (v10) - Nova 2 Lite integration for prompt engineering

Skills are installed in `.aws-skills/` and the MCP server is configured in `.mcp.json`.

## F. Image Generation

Monica uses a two-step generation pipeline. The user never selects a model, ratio, or resolution; these are determined automatically by the selected social media size template.

### Pipeline

| Step                    | Service                      | What it does                                                                                            |
| :---------------------- | :--------------------------- | :------------------------------------------------------------------------------------------------------ |
| 1. Prompt engineering   | Amazon Nova 2 Lite (Bedrock) | Translates vibes + moods + purpose + user prompt into an optimized photography prompt per platform size |
| 2. Image generation     | Runway                       | Generates the image using the best available frontier model (auto-routed)                               |
| 3. Permanent storage    | Amazon S3                    | Copies the generated image from Runway CDN to S3 under `output/{userId}/{generationId}.png`             |
| 4. Metadata persistence | Amplify Managed Postgres     | Saves all generation metadata (vibes, moods, purpose, platform, format, ratio, s3_key, model, etc.)     |

### Generation modes

| Mode           | Description                                                                   |
| :------------- | :---------------------------------------------------------------------------- |
| Text-to-image  | User describes a product or scene → Monica generates it in the selected size  |
| Image-to-image | User uploads a product photo → Monica restyles it with the selected vibe/mood |

### Variations

Users can generate up to 4 variations per generation. Each variation uses the same vibes, moods, purpose, and size but produces a different creative interpretation. The Studio results panel shows only the latest batch.

### Prompt engineering

Amazon Nova 2 Lite analyzes the product context (uploaded image or text description), combines it with the selected vibes, moods, and purpose, and produces an optimized photography prompt for each platform size. The prompt includes:

- Product-aware scene composition
- Vibe-specific aesthetic direction (lighting, textures, color palette)
- Mood-driven emotional tone
- Platform-aware framing (safe zones, aspect ratio considerations)

## G. Generation Reliability

Monica uses an enterprise-grade generation pipeline with five independent advancement paths. If any one path fails, the others pick up the work. No credits are wasted, no images are lost.

### The problem with client-only polling

Most AI image tools poll from the browser. If the user navigates away, refreshes, or closes the tab, the polling stops and the generation is lost - even though the AI provider completed the work and billed for it.

### How Monica solves it

Every generation is **persisted to the database before polling begins**. The Runway task ID is saved as a `status='pending'` row in Postgres the moment the task is created. Five independent systems then race to advance the generation:

| #   | Path                  | Trigger                                              | Latency | Survives                 |
| --- | --------------------- | ---------------------------------------------------- | ------- | ------------------------ |
| 1   | **Client poll**       | Browser `GET /api/generate/poll` every 3s            | 3s      | Tab open                 |
| 2   | **Visibility resume** | Tab regains focus → re-check pending rows            | 0s      | Tab switch               |
| 3   | **Queue kicker**      | Browser `POST /api/generate/process` every 10s       | 10s     | Tab open                 |
| 4   | **EventBridge cron**  | Lambda → `/api/cron/process-generations` every 1 min | 60s     | Everything               |
| 5   | **SQS → Lambda**      | Message dispatched at task creation                  | ~1-5s   | Tab close, deploy, crash |

All five paths call the same shared worker (`src/lib/generation/worker.ts`), which is **idempotent** - processing a succeeded row just returns the cached result.

### Worker state machine

```
pending → processing → succeeded
                    → failed
                    → cancelled

pending ← processing  (transient error: release claim, don't burn attempt)
```

Each generation row tracks:

- **`task_id`** - Runway task ID, written at creation time
- **`status`** - `pending` → `processing` → `succeeded`/`failed`/`cancelled`
- **`claimed_at`** - Worker lease timestamp (expires after 2 min)
- **`attempts`** - Processing tries (max 3 before permanent failure)
- **`error`** - Machine-readable error info for debugging

### Concurrency safety

- **Leased claims**: `claimed_at` prevents two workers from processing the same row. If a worker crashes, the lease expires after 2 minutes, and the cron or queue kicker reclaims it.
- **Transient tolerance**: Network errors, rate limits, and Runway 5xx responses don't burn attempts. The row is released back to `pending` for retry.
- **Absolute timeout**: Generations pending > 10 minutes are permanently failed.
- **Dead letter queue**: SQS messages that fail 3 times land in the DLQ for investigation.

### Graceful degradation

SQS and EventBridge are **optional**. Without them (`SQS_QUEUE_URL` and `CRON_SECRET` not set), Monica still works via:

- Client polling (every 3s while on the page)
- Visibility resume (immediate on tab focus)
- Queue kicker (every 10s while generating)
- Page-load recovery (checks for pending rows on mount)

This covers all scenarios except "user closes the browser entirely and never returns." To cover that, deploy the CloudFormation stack.

### Deploy the infrastructure (optional)

```bash
aws cloudformation deploy \
  --template-file infra/generation-queue.yml \
  --stack-name monica-generation \
  --parameter-overrides \
    AppUrl=https://monica.amplify.app \
    CronSecret=$(openssl rand -hex 32) \
  --capabilities CAPABILITY_IAM
```

Then connect SQS as an Amplify custom integration and set the cron secret:

```bash
# Get the queue URL and ARN from CloudFormation outputs
SQS_URL=$(aws cloudformation describe-stacks --stack-name monica-generation \
  --query 'Stacks[0].Outputs[?OutputKey==`QueueUrl`].OutputValue' --output text)
SQS_ARN=$(aws cloudformation describe-stacks --stack-name monica-generation \
  --query 'Stacks[0].Outputs[?OutputKey==`QueueArn`].OutputValue' --output text)

# Switch to full role-permissions mode (required for custom integrations)
aws amplifygen3 env edit -e production --role-permissions-mode full

# Connect SQS as a custom integration - grants the Amplify execution role sqs:SendMessage
aws amplifygen3 integration connect custom --name generation_queue \
  --arn "$SQS_ARN" \
  --integ-env-var SQS_QUEUE_URL="$SQS_URL" \
  -e production

# Set cron secret
printf '%s' '<your-cron-secret>' | aws amplifygen3 var set CRON_SECRET --secret -e preview -e production

# Redeploy to apply
aws amplifygen3 deploy -e production
```

## H. Image Sharing and Security

Monica provides two independent link types. Each has its own lifecycle - locking the public link does **not** affect the private link, and vice versa.

### Link types

| Type         | URL pattern                 | DB column             | Lifecycle                                                              | Access control                                               |
| :----------- | :-------------------------- | :-------------------- | :--------------------------------------------------------------------- | :----------------------------------------------------------- |
| Private link | `/share/{token}`            | `private_share_token` | Created once on first share. Stable unless user clicks **Regenerate**. | Only accessible with a valid token                           |
| Public link  | `/api/image/{generationId}` | `share_token`         | URL never changes. Access toggled by **Lock/Unlock** button.           | Controlled by lock/unlock - streams from S3 via server proxy |

### Lock/Unlock system (public link only)

Every generated image defaults to locked. The user must explicitly unlock an image to make the public link accessible. **Locking does not affect the private link.**

| State       | `share_token` column | `/api/image/{id}`                          | Social media sharing                 |
| :---------- | :------------------- | :----------------------------------------- | :----------------------------------- |
| 🔒 Locked   | `NULL`               | Returns 403 Forbidden                      | Disabled (platforms grayed out)      |
| 🔓 Unlocked | Token value          | Streams image with `Cache-Control: public` | Enabled (one-click share + download) |

### How it works

1. **Private link** (created once): Opening the share modal calls `POST /api/share` → creates `private_share_token` if none exists → returns `/share/{token}`. This token is **stable** - it survives lock/unlock cycles.
2. **Regenerate** (user-initiated): User clicks Regenerate → `POST /api/share/regenerate` → creates a new `private_share_token` → old private URL stops working permanently.
3. **Lock** (default): `share_token = NULL` → public proxy returns 403 → social media one-click icons disabled.
4. **Unlock**: User clicks Unlock → `PUT /api/share` creates a `share_token` → public proxy starts serving → social media icons become clickable.
5. **Re-lock**: User clicks Lock → `DELETE /api/share` removes `share_token` → public proxy returns 403 again. Private link is unaffected.

### Social media sharing

| Method           | Platforms                            | How it works                                                                              |
| :--------------- | :----------------------------------- | :---------------------------------------------------------------------------------------- |
| One-Click Share  | Facebook, X, LinkedIn, Pinterest     | Opens the platform's share dialog with the permanent public link and AI-generated caption |
| Download + Paste | Instagram, TikTok, Snapchat, YouTube | Downloads the image and copies the AI caption to clipboard, user opens the app and pastes |

### AI captions

When the share dialog opens, Amazon Nova 2 Lite generates a platform-appropriate caption with:

- Purpose-driven CTAs
- 3 hashtags derived from the generation purpose
- Random seed + temperature 1.0 for uniqueness across identical inputs

### OG meta tags

The `/share/{token}` page renders Open Graph meta tags pointing to the permanent public proxy URL (`/api/image/{generationId}`). Social media crawlers fetch this URL to generate rich link previews. Because the proxy URL never expires, shared posts display correctly indefinitely, as long as the image remains unlocked.

## I. Social Media Sizes

Monica supports 75 sizes across social media and marketplace platforms. Each size auto-sets the correct ratio and resolution.

### Social media (40 sizes)

| Platform  | Sizes |
| :-------- | ----- |
| Facebook  | 9     |
| Instagram | 7     |
| LinkedIn  | 7     |
| Pinterest | 4     |
| Snapchat  | 1     |
| TikTok    | 3     |
| X         | 6     |
| YouTube   | 3     |

### Marketplace (35 sizes)

Alibaba/1688, Allegro, Alza, Amazon, Bol.com, Cdiscount, Coupang, Depop, eBay, eMAG, Etsy, Facebook & Instagram Shops, Facebook Marketplace, Flipkart, Google Merchant Center, Heureka, Kaufland, Lazada, Mercari, OTTO Market, Poshmark, Rakuten, Shopee, Shopify, TikTok Shop, Tokopedia, Vinted, Walmart, and Zalando.

### Ratio map

18 unique ratios including `1:1`, `4:5`, `9:16`, `16:9`, `1.91:1`, `2:3`, `3:2`, `4:3`, `69:100`, `1:2`, and marketplace-specific formats.

## J. Deployment

### Deploy to AWS Amplify

### Step 1: Create the app

```bash
aws amplifygen3 create --name monica
```

This detects Next.js and writes `amplify.jsonc` (already included in the repo).

### Step 2: Create the S3 bucket

```bash
aws s3api create-bucket --bucket monica-<ACCOUNT_ID>-us-east-1 --region us-east-1
```

Set CORS for browser uploads:

```bash
aws s3api put-bucket-cors --bucket monica-<ACCOUNT_ID>-us-east-1 --cors-configuration '{
  "CORSRules": [{
    "AllowedOrigins": ["https://monica.amplify.app", "http://localhost:3099"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }]
}'
```

### Step 3: Connect S3 integration

```bash
aws amplifygen3 integration connect s3 \
  --name monica_storage \
  --id monica-<ACCOUNT_ID>-us-east-1 \
  -e preview -e production \
  --region us-east-1
```

This auto-injects `BUCKET_NAME` and `BUCKET_REGION` into the app.

### Step 4: Set environment variables

```bash
# [plain] variables
aws amplifygen3 var set BEDROCK_MODEL_ID us.amazon.nova-lite-v1:0 \
  -e preview -e production --region us-east-1
aws amplifygen3 var set BUCKET_REGION us-east-1 \
  -e preview -e production --region us-east-1
aws amplifygen3 var set BUCKET_NAME monica-<ACCOUNT_ID>-us-east-1 \
  -e preview -e production --region us-east-1

# [secret] variables
printf '%s' "$BEDROCK_TOKEN" | aws amplifygen3 var set BEDROCK_TOKEN --secret \
  -e preview -e production --region us-east-1

printf '%s' "$RUNWAYML_API_SECRET" | aws amplifygen3 var set RUNWAYML_API_SECRET --secret \
  -e preview -e production --region us-east-1

printf '%s' "$GITLAB_BADGE_TOKEN" | aws amplifygen3 var set GITLAB_BADGE_TOKEN --secret \
  -e preview -e production --region us-east-1

# [backend] secret (Google OAuth - not exposed to browser)
printf '%s' "$GOOGLE_CLIENT_SECRET" | aws amplifygen3 var set GOOGLE_CLIENT_SECRET \
  --secret --scope BACKEND -e preview -e production --region us-east-1

# ── Enterprise generation infrastructure (optional) ──────
# Only needed if deploying infra/generation-queue.yml CloudFormation stack.
# Without these, Monica still works via client polling + page-load recovery.

# [secret] Cron + SQS endpoint shared secret
printf '%s' "$CRON_SECRET" | aws amplifygen3 var set CRON_SECRET --secret \
  -e preview -e production --region us-east-1

# [integration] SQS FIFO queue URL - connect via custom integration (see Section G)
# aws amplifygen3 env edit -e production --role-permissions-mode full
# aws amplifygen3 integration connect custom --name generation_queue \
#   --arn <queue-arn> --integ-env-var SQS_QUEUE_URL=<queue-url> -e production
```

### Step 5: Configure Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create an OAuth 2.0 Client ID (Web application type)
3. Set Authorized JavaScript origins:
   - `https://monica.amplify.app`
   - `http://localhost:3099`
4. Set Authorized redirect URI:
   - `https://monica.backend.amplify.app/auth/callback/google`
5. Copy the Client ID into `amplify.jsonc` → `backend.auth.socialProviders.google.clientId`

### Step 6: Deploy

```bash
# Preview first (recommended)
aws amplifygen3 deploy --region us-east-1

# Production (after verifying preview)
aws amplifygen3 deploy -e production --region us-east-1
```

The deploy:

- Builds the Next.js app with the Amplify adapter
- Creates the managed Postgres backend (first deploy only)
- Runs the consolidated migration (profiles, generations, references, admin_account_tombstones)
- Applies auth config (email/password + Google OAuth)
- Prints the live URL

### Step 7: Connect Git for auto-deploy (optional)

```bash
aws amplifygen3 app edit --git https://github.com/akira-connect --git-branch main --region us-east-1
```

Every push to `main` deploys to production automatically.

### Step 8: Deploy generation infrastructure (optional)

Deploy the SQS queue, Lambda consumers, and EventBridge cron for enterprise-grade generation reliability. Without this, Monica still works via client polling - this adds server-side advancement for the "user closes the browser" scenario.

```bash
aws cloudformation deploy \
  --template-file infra/generation-queue.yml \
  --stack-name monica-generation \
  --parameter-overrides \
    AppUrl=https://monica.amplify.app \
    CronSecret=$(openssl rand -hex 32) \
  --capabilities CAPABILITY_IAM
```

Set the outputs:

```bash
SQS_URL=$(aws cloudformation describe-stacks --stack-name monica-generation \
  --query 'Stacks[0].Outputs[?OutputKey==`QueueUrl`].OutputValue' --output text)
SQS_ARN=$(aws cloudformation describe-stacks --stack-name monica-generation \
  --query 'Stacks[0].Outputs[?OutputKey==`QueueArn`].OutputValue' --output text)

# Connect SQS as a custom integration (requires full mode)
aws amplifygen3 env edit -e production --role-permissions-mode full
aws amplifygen3 integration connect custom --name generation_queue \
  --arn "$SQS_ARN" --integ-env-var SQS_QUEUE_URL="$SQS_URL" -e production
aws amplifygen3 deploy -e production
```

See [G. Generation Reliability](#g-generation-reliability) for full details.

## K. Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `pnpm dev`        | Start dev server (port 3099) |
| `pnpm build`      | Production build             |
| `pnpm start`      | Start production server      |
| `pnpm lint`       | ESLint check                 |
| `pnpm lint:fix`   | ESLint auto-fix              |
| `pnpm format`     | Prettier check               |
| `pnpm format:fix` | Prettier auto-fix            |

## L. Security

Monica keeps its runtime safeguards in code:

- Server-side credentials only. Runway API keys, Bedrock tokens, Google OAuth secrets, and S3/database credentials stay inside the deployment environment. They are never exposed to the browser or included in client bundles.
- Row-Level Security (RLS). Every database table enforces owner-only access via Postgres RLS policies. Users can only read, create, and update their own data. No manual auth checks are needed, RLS enforces it at the database level.
- Presigned URLs for private access. Reference images and profile photos are served via time-limited presigned S3 URLs (1-hour TTL). No S3 bucket is publicly readable.
- **Authenticated image proxy**. The image proxy (`/api/image?key=`) requires a session cookie and verifies the authenticated user's ID matches the userId segment in the S3 key path (`output/{userId}/...`, `input/{userId}/...`, `profile-photo/{userId}/...`). Unauthorized requests return 403. All error responses include `Cache-Control: no-store` to prevent CloudFront from caching auth failures.
- Edge-cached image delivery. Generated images (`output/*`) are streamed through the server with `Cache-Control: public, max-age=3600, s-maxage=86400, immutable`. Amplify's CloudFront caches at edge locations worldwide for 24 hours. Repeat loads hit the nearest edge PoP (~20ms) instead of round-tripping to S3 in us-east-1 (~200ms+). Reference images and profile photos use presigned URL redirects (mutable content, less frequent).
- Lock/Unlock for public access. Public image URLs (`/api/image/{id}`) only serve content when the user has explicitly unlocked the image by creating a `share_token`. Locking removes the token and returns 403 immediately. The private link (`/share/{token}`) uses a separate `private_share_token` column - locking the public link does not affect it.
- Avatar URL validation. Profile photo uploads are validated to only accept `profile-photo/` S3 key prefixes, preventing SSRF or stored XSS via arbitrary URLs.
- Cookie-based sessions. Auth sessions use `sessionStore: 'cookie'` via Amplify Gen 3 Cognito. No `NEXT_PUBLIC_` environment variables are used, backend URLs are inlined at build time via `next.config.ts`.
- **Content Security Policy (CSP)**. Static CSP applied via `next.config.ts` headers (`src/lib/security/csp.ts`). Restricts `script-src`, `connect-src`, `img-src`, `frame-ancestors`, and `object-src` to explicit allowlists. `img-src` and `media-src` use `https://*.cloudfront.net` to allow Runway CDN fallback images (random CloudFront distributions) while blocking arbitrary HTTPS domains. `connect-src` includes `blob:` for Studio's client-side image-to-base64 conversion. S3 bucket domains are derived dynamically from `BUCKET_NAME`/`BUCKET_REGION` env vars at build time. `script-src` includes `'unsafe-inline'` as a documented limitation required by Next.js hydration without nonce middleware. Includes `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (disables camera, microphone, geolocation, browsing-topics), and `Strict-Transport-Security` with `preload` in production. API routes receive `Cache-Control: no-store` headers (except `/api/image`, which sets its own cache-friendly headers for CloudFront edge caching).
- CI/CD security scanning. GitLab CI runs SAST, dependency scanning, secret detection, and Gitleaks on every push.
- Click tracking excludes owner. The public image proxy only increments `click_count` when the viewer is not the image owner, preventing self-inflation of analytics.
- **Generation quota**. Free tier limits each user to 20 successful image generations (`status='succeeded'`). Both `/api/generate` and `/api/caption` check the count before allowing new operations and return `429` when exceeded. The Studio Generate button is disabled client-side when the quota is reached. The share modal caption section shows a quota message instead of calling Bedrock. Fail-closed on DB errors - returns `503` instead of allowing the request, preventing unlimited free generations during database hiccups.
- **Per-user rate limiting**. In-memory sliding-window rate limiter protects credit-burning routes: `/api/generate` (5 req/min per user) and `/api/caption` (10 req/min per user). Returns `429` with `Retry-After` header. Zero external dependencies - designed for Lambda-backed Next.js where the DB quota gate is the ultimate backstop.
- **SSRF prevention**. The legacy `/api/generate/save` route validates `imageUrl` against an allowlist of Runway CDN domains (`*.cloudfront.net`) before server-side fetch. Blocks internal IPs, localhost, and arbitrary domains.
- **Column-scoped anon grants**. The anon role's UPDATE grant on `generations` is scoped to only the columns the cron/SQS worker needs (`status`, `claimed_at`, `attempts`, `error`, `s3_key`, `image_url`, `task_id`). Data columns like `owner_id`, `llm_prompt`, and `user_prompt` cannot be modified by unauthenticated callers.
- **Generation task persistence**. Runway task IDs are saved to the database immediately on creation (`status='pending'`). If the user navigates away, closes the tab, or the server crashes, the task is recoverable. Five independent advancement paths (client poll, visibility resume, queue kicker, cron, SQS) ensure no generation is lost.
- **Body size validation**. The `/api/generate` endpoint validates `imageDataUrl` size server-side (10 MB limit, matching the client's 5 MB upload limit with base64 overhead). Returns 413 for oversized payloads.
- **Profile name sanitization**. Display name input is stripped of HTML tags and control characters before storage. Defense-in-depth against stored XSS.
- **GDPR-compliant account deletion**. User data is wiped via FK CASCADE. S3 objects (generated images, reference uploads, profile photos) are deleted before the DB cascade. Only aggregate platform-side numbers (generation counts, click totals, platform/vibe/mood breakdowns) are preserved in a standalone tombstone table with no foreign keys and no PII. Tombstone `account_created_at` reads from the profiles table (not the oldest generation).
- **Cron endpoint authentication**. The `/api/cron/process-generations` and `/api/queue/process-generation` endpoints require a `CRON_SECRET` Bearer token header verified with `crypto.timingSafeEqual()`. Query string auth is intentionally not supported - secrets in URLs leak into HTTP logs and CDN logs.
- **Clean logging**. All API routes use `console.warn` or `console.error` only - no `console.log` in production. Operational logs (cron stats, S3 cleanup counts) use `warn` level for CloudWatch visibility without verbose noise.
- **Worker lease protection**. Each generation row has a `claimed_at` timestamp. Only one worker can process a row at a time, enforced by a CAS (Compare-And-Swap) UPDATE with `WHERE status IN ('pending','processing') AND (claimed_at IS NULL OR claimed_at < staleThreshold)`. Stale leases (>2 min) are reclaimed by the cron. Processing attempts are capped at 3 to prevent infinite loops. Transient errors and still-running tasks do not burn attempts.
- **SQS dead letter queue**. Messages that fail 3 times are moved to a dead letter queue for investigation. No infinite retry loops, no silent data loss.
- **Anon share access control**. Anonymous users can only see generations where `share_token IS NOT NULL` or `private_share_token IS NOT NULL` via a narrow RLS policy. Private (locked) images are invisible to the public proxy (403). No enumeration possible. A separate narrow anon policy grants `SELECT` and `UPDATE` on rows where `status IN ('pending', 'processing')` so the cron safety net can find and advance pending generations server-side. Both SELECT and UPDATE grants are column-scoped - private columns like `notes`, `deleted_at`, and caption token usage are excluded from anon visibility.
- **GDPR data export**. `GET /api/profile/export` returns all personal data (profile, generations, references) as a downloadable JSON file. Share tokens are redacted. Includes `deleted_at` timestamps so users can see which images they soft-deleted. Uses the user's authenticated session so RLS scopes all queries.
- **Domain redirect**. Next.js middleware 301-redirects `monica.amplify.app` to `monica.babysea.live`, preserving path and query string. The default Amplify domain cannot be removed via the Amplify domain system.
- **Beta Test Agreement**. The `/terms` page displays the full Beta Test Agreement (BabySea, Inc. as Company, Monica as Service). By signing in, the user accepts the terms. The login page links to `/terms` from the “terms of service” text.

## M. Community

Issues, pull requests, design discussion, and security reports should follow [`CONTRIBUTING.md`](CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), and [`SECURITY.md`](SECURITY.md).

## N. Changelog

See [`CHANGELOG.md`](CHANGELOG.md) to track releases and public contract changes.

## O. License

[Apache License 2.0](LICENSE).
