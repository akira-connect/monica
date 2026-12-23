# Changelog

All notable changes will be documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

- Added for new features.
- Changed for changes in existing functionality.
- Deprecated for soon-to-be removed features.
- Removed for now removed features.
- Fixed for any bug fixes.
- Security in case of vulnerabilities.

---

## [Unreleased]

## Decouple Private Link from Public Lock/Unlock

### Changed

- **Independent private share link** (`share-modal.tsx`, `/api/share`): The
  private link (`/share/{token}`) now uses its own `private_share_token` DB
  column, completely independent of the public link's `share_token`
  lock/unlock. Locking the public link no longer kills the private link.
  The private link is created once on first share and stays stable across
  lock/unlock cycles.
- **Regenerate button** (`share-modal.tsx`): The private link section now has
  a Regenerate button (↻ icon). Clicking it calls `POST /api/share/regenerate`
  to create a new `private_share_token`, permanently invalidating the old
  private URL. Works like rotating an API key.
- **Lock/unlock uses PUT/DELETE** (`production/page.tsx`): Unlock now calls
  `PUT /api/share` (creates `share_token` for public link). Lock still calls
  `DELETE /api/share` (nulls `share_token`). Previously both used
  `POST`/`DELETE` on the same token that also powered the private link.

### Added

- **Migration** (`20261223400000_add_private_share_token.sql`): Adds
  `private_share_token` column with unique index. Migrates existing
  `share_token` values to `private_share_token` so current shared images
  keep their `/share/{token}` URLs working. Updates anon SELECT grant to
  include the new column. Updates anon RLS policy to allow access where
  either token is non-null.
- **Regenerate API** (`/api/share/regenerate/route.ts`): New endpoint that
  generates a fresh `private_share_token`, invalidating the previous one.
- **Token utility** (`src/lib/sharing/token.ts`): Extracted `generateToken()`
  to a shared module. Next.js route files cannot export non-handler functions.

---

## Security Hardening Pre-Stripe

### Added

- **In-memory rate limiting** (`rate-limit.ts`): Sliding-window per-user rate
  limiter with LRU eviction and periodic cleanup. Zero external dependencies -
  no Redis, no Upstash, no DynamoDB. Designed for AWS Amplify Gen 3
  Lambda-backed Next.js (per-instance limiting; DB quota is the ultimate
  backstop). `/api/generate` allows 5 requests per 60 seconds per user.
  `/api/caption` allows 10 requests per 60 seconds per user. Returns `429`
  with `Retry-After: 60` header when exceeded.
- **SSRF domain allowlist** (`generate/save/route.ts`): The deprecated
  `/api/generate/save` route now validates `imageUrl` against an allowlist
  before passing it to `copyUrlToS3()`. Only `https://` URLs from
  `*.cloudfront.net` (Runway CDN) are accepted. Blocks internal IPs
  (`169.254.169.254`), `localhost`, `http://`, and arbitrary domains. Returns
  `400` for invalid domains.

### Changed

- **Quota gate fail-closed** (`generate/route.ts`, `caption/route.ts`): When
  the DB quota check errors (network issue, DB restart), both routes now return
  `503 QUOTA_CHECK_FAILED` instead of silently allowing the request. With real
  Bedrock + Runway costs behind every call, a DB hiccup must not grant
  unlimited free generations. Previously fail-open by design for MVP; now
  fail-closed for Stripe readiness.

### Security

- **Column-scoped anon UPDATE grant** (`20261223100000_scope_anon_update_grant.sql`):
  Revoked the table-level `GRANT UPDATE ON generations TO anon` and re-granted
  on only the columns the cron/SQS worker needs: `status`, `claimed_at`,
  `attempts`, `error`, `s3_key`, `image_url`, `task_id`. Previously the anon
  role could update any column on pending/processing rows - including
  `owner_id`, `llm_prompt`, `user_prompt`. Per AWS Amplify Gen 3 best
  practice: "Grant only what a policy covers."
  (`backend-auth-grants-rls.md`).
- **Column-scoped anon SELECT grant** (`20261223200000_scope_anon_select_grant.sql`):
  Revoked the table-level `GRANT SELECT ON generations TO anon` and re-granted
  on specific columns, excluding `notes` (private user annotations),
  `deleted_at` (internal soft-delete state), and caption token columns
  (internal billing data). Anon RLS policies still control which rows are
  visible; column grants now control which columns are readable.
- **Timing-safe CRON_SECRET comparison** (`cron/route.ts`, `queue/route.ts`):
  Replaced direct string comparison (`!==`) with `crypto.timingSafeEqual()`
  for the `CRON_SECRET` Bearer token check. Prevents timing-based secret
  extraction attacks. Length check added before comparison to avoid
  `timingSafeEqual` throwing on mismatched buffer sizes.
- **CSP tightened** (`csp.ts`): Replaced blanket `img-src https:` and
  `media-src https:` with `https://*.cloudfront.net`. Runway CDN images use
  random CloudFront distributions - the wildcard covers all of them while
  blocking arbitrary HTTPS domains. `script-src 'unsafe-inline'` retained
  as a documented limitation (required by Next.js hydration without nonce
  middleware).

### Fixed

- **GDPR export includes `deleted_at`** (`profile/export/route.ts`): The data
  export now includes the `deleted_at` timestamp for each generation, so
  users can see which images they soft-deleted. Previously the field was
  omitted despite soft-deleted rows being included in the export.
- **Domain redirect middleware** (`middleware.ts`): Added Next.js middleware
  that 301-redirects `monica.amplify.app` traffic to `monica.babysea.live`,
  preserving path and query string. The default Amplify domain cannot be
  removed or redirected via the Amplify domain system - middleware is the
  only approach.
- **Tombstone `account_created_at`** (`profile/route.ts`): Now reads
  `created_at` from the `profiles` table instead of using the oldest
  generation's `created_at`. Users with zero generations no longer get
  `null` for their account creation date in the tombstone.
- **`console.log` → `console.warn`** (`generate/save/route.ts`,
  `cron/route.ts`, `profile/route.ts`): Replaced 4 `console.log` statements
  in production API routes with `console.warn`. Avoids verbose-level noise
  in CloudWatch/Lambda logs while still recording operational information.

## Studio UX, Footer, Dependencies, and AI Discoverability

### Added

- **Pixel block loader** (`pixel-loader.tsx`): Minecraft-style canvas animation
  that plays in the results area while image generation is in progress. Blocks
  build from bottom-up with elastic pop-in, 3D highlights, and breathing
  opacity using Monica brand colors. Lightweight (canvas 2D, zero deps).
- **Studio form persistence** (`studio/page.tsx`): All form state (prompt,
  vibes, moods, purpose, template, reference image, variations, variation mode,
  accordion open states) saved to `sessionStorage`. Survives page refresh and
  navigation. Reference images converted from blob URLs to data URLs for
  storage. Cleared on tab close.
- **Typecheck script** (`package.json`): Added `pnpm typecheck` (`tsc --noEmit`).
- **Agent Capability Manifest** (`public/agent-capabilities.json`): Machine-
  readable JSON describing Monica's models (Nova 2 Lite, Nano Banana 3,
  GPT Image 2.6 Sunburst), features (zero-choice UX, agentic prompt
  engineering, AI captions, 75 sizes, five-path reliability, lock/unlock
  security, GDPR compliance), cost breakdown, and security model.
- **HTML link tags** (`layout.tsx`): `<link rel="alternate">` for `llms.txt`
  and `agent-capabilities.json` discovery by AI crawlers.

### Changed

- **Footer reorganized** (`tech-cta-footer.tsx`): Four columns - Product
  (About, Managed Cloud, Demo), Project (README, Changelog, Apache-2.0
  license, License inventory), Community (Contributing, Issues, Pull
  requests), Legal (Terms, Code of conduct, Security policy).
- **ESLint upgraded** to 10.17.0 (`pnpm-workspace.yaml`): From deprecated
  9.28.0. Also `@eslint/js` 10.0.1, `typescript-eslint` 8.77.0.
- **better-auth override** (`pnpm-workspace.yaml`): `>=1.7.16` to fix
  GHSA-q747-mqgr-4gh7 (phone number claim before verification). Transitive
  dep from `@aws-amplifygen3/auth-js`, does not affect Monica (Cognito auth).
- **AWS SDK deps moved to catalog** (`package.json`, `pnpm-workspace.yaml`):
  `@aws-sdk/client-scheduler` and `@aws-sdk/client-sqs` pinned at 3.1194.0.
- **robots.txt**: Added `Allow: /agent-capabilities.json` directive.
- **llms.txt**: Added `agent-capabilities.json` link. Aligned description
  with README canonical text.
- **llms-full.txt**: Added `agent-capabilities.json` link in Links section.
  Aligned description with README canonical text.
- **manifest.json**: Updated description to match README canonical text.

### Fixed

- **Quota persistence via soft-delete** (`20261223000000_add_soft_delete.sql`,
  `production/page.tsx`, `studio/page.tsx`, `statistics/page.tsx`,
  `share/[token]/page.tsx`): Generation quota is now monotonic - deleting an
  image no longer reduces the count. Images are soft-deleted (`deleted_at`
  timestamp) instead of hard-deleted. Quota checks count all ever-succeeded
  rows (including soft-deleted). Display queries filter `deleted_at IS NULL`.
  Share links to deleted images return 404. GDPR export includes all data.
  Account deletion still hard-deletes everything via FK cascade.
- **Reference image persistence** (`studio/page.tsx`): Uploaded images are now
  converted to data URLs immediately on upload (file picker) and on selection
  (references picker via `/api/image` proxy). Previously, blob URLs were lost
  on page refresh and S3 presigned URLs expired.
- **Reference image proxy** (`api/image/route.ts`): `input/` keys now stream
  directly from S3 instead of redirecting to presigned URL. Avoids CORS issues
  when converting references to data URLs in the Studio picker.
- **Broken reference handling** (`api/references/route.ts`, `aws-s3.ts`):
  Added `objectExists` (HeadObject) check. References with missing S3 files
  return empty `downloadUrl`. Studio picker filters these out. References page
  shows "Image unavailable" with always-visible delete button for broken refs.
- **Production delete button** (`production/page.tsx`): Delete button now only
  shows on failed/cancelled generations, not on pending ones.
- **Upload preview not right-clickable** (`studio/page.tsx`): Reference image
  preview in Studio is now `pointer-events-none` with context menu disabled.
- **Reference picker loading state** (`studio/page.tsx`): Shows spinner with
  "Loading image…" while converting reference to data URL via proxy.
- **No auto-save to references** (`studio/page.tsx`): Manual file uploads in
  Studio no longer auto-save to the References page.
- **Profile page layout** (`profile/page.tsx`): Removed `min-h-full` and
  `flex-1` from profile card to prevent unnecessary vertical stretching.

## Login Page Redesign and Terms of Service

### Added

- **Beta Test Agreement page** (`/terms`) - Legal terms page with 7-clause agreement covering license grant, confidentiality, IP, warranty disclaimer, liability limitation, and governing law. BabySea, Inc. as Company, Monica as Service, You the User as Recipient. Signature block with Geist Mono placeholders (Google account, sign-in acceptance, date). Source of truth: `src/terms/beta-test-agreement.md`.
- **Goo canvas background** (`cloud/page.tsx`) - Login page now uses the BabySea Goo WebGL canvas (`cdn.babysea.live`) behind the auth card, matching Marsha’s login pattern.
- **CSP update** (`csp.ts`) - Added `https://cdn.babysea.live` to `script-src` for the Goo canvas script.

### Changed

- **Login page redesigned** (`cloud/page.tsx`) - Replaced plain border card with shadcn `Card` components (`CardHeader`, `CardContent`, `CardFooter`). Cloud icon centered, Google sign-in + “or” separator + Back to Home button layout. Solid dark card (`bg-background`). Terms of service link points to `/terms`.

## Security Hardening and Generation Pipeline Fixes

Comprehensive security audit and bug fix pass across the generation pipeline, image serving, quota enforcement, and account lifecycle. 15 findings identified and resolved.

### Changed

- **Quota counting** (`generate/route.ts`, `caption/route.ts`, `studio/page.tsx`, `profile/page.tsx`) - Changed from `.neq('s3_key', '')` to `.eq('status', 'succeeded')` across all 5 quota check locations. Generations that succeeded but had S3 copy failures now correctly count toward the 20-image quota. Added `console.warn` to fail-open catch blocks for observability.
- **Backend client documentation** (`backend.ts`) - Added documentation explaining the module-level singleton lifecycle: safe for serverless, Amplify client handles reconnection internally for persistent servers.

### Removed

- **Legacy `generateImage()` function** (`runway.ts`) - Removed the blocking `waitForTaskOutput()` function (~85 lines) that could cause 30-60s serverless timeouts if accidentally imported. Also removed the unused `RunwayResult` interface and `TaskFailedError` import.

### Fixed

- **Legacy status treated as succeeded** (`worker.ts`) - Rows with empty `status` (pre-migration) and no image data were silently reported as "succeeded" with broken URLs. Now: empty-status rows without `s3_key` or `image_url` are marked `failed` in the database to prevent repeated cron re-processing.
- **Attempt counter double-counted** (`worker.ts`, `queue/route.ts`) - Callers (cron, SQS) incremented `attempts` before calling `advanceGeneration()`, which checked `attempts >= MAX_ATTEMPTS`. A generation that failed transiently twice was killed on the third pickup without actually retrying. Fix: only `advanceGeneration()` owns the attempt increment; callers just claim the row. Transient errors and still-running Runway tasks roll back the increment.
- **S3 orphans after account deletion** (`profile/route.ts`) - `DELETE /api/profile` cascaded DB rows but never deleted S3 objects. Output images, reference uploads, and profile photos remained in S3 forever. Added Phase 1.5: collects all S3 keys from generations, references, and the actual `profiles.avatar_url`, then deletes in parallel batches before the DB cascade. Best-effort - does not block deletion if S3 is unreachable.
- **Poll endpoint error field** (`poll/route.ts`) - Failed generations returned `row.image_url` as the error message instead of `row.error`. A partially-processed row (got an image URL then failed) would show a URL as the error. Fixed to read the `error` column. Added `error` to `GenerationRow` interface and all `GEN_COLUMNS` SELECT strings.

### Security

- **Image proxy authentication** (`image/route.ts`) - `/api/image?key=` previously had no auth, relying solely on UUID unguessability. Now requires a session cookie and verifies the authenticated user's ID matches the userId segment in the S3 key path (`output/{userId}/...`, `input/{userId}/...`, `profile-photo/{userId}/...`). All error responses include `Cache-Control: no-store` to prevent CloudFront from caching 401/403/404 errors.
- **Cron secret query string removed** (`cron/route.ts`, `infra/generation-queue.yml`) - The cron endpoint accepted `?secret=xxx` as a query parameter, which leaks into HTTP access logs and CDN logs. Now only accepts `Authorization: Bearer <CRON_SECRET>` header. The cron Lambda in the CloudFormation template was updated from `url.searchParams.set('secret', ...)` + `mod.get()` to `Authorization: Bearer` header + `mod.request()` to match.
- **CAS guard on worker claims** (`worker.ts`, `poll/route.ts`, `queue/route.ts`) - Worker claim updates were blind UPDATEs with no WHERE guard on current status. Two workers could race and both claim the same row. Added `claimRow()` helper with `WHERE status IN ('pending','processing') AND (claimed_at IS NULL OR claimed_at < staleThreshold)` and `.select('id')` to verify the claim succeeded. All three callers (cron, poll, SQS) skip processing if the claim fails.
- **Share token collision retry** (`share/route.ts`) - On the astronomically unlikely unique constraint collision (128-bit token), the UPDATE would fail with a 500. Now retries once with a fresh token on Postgres error code `23505`.
- **Dashboard auth gate** (`dashboard/layout.tsx`) - Unauthenticated users could access the dashboard shell when `AMPLIFY_BACKEND_URL` or `AMPLIFY_BACKEND_PUBLISHABLE_KEY` was not set (broken deployment). Now redirects to `/cloud` whenever `getServerSession()` returns null, regardless of env var state.
- **Profile name sanitization** (`profile/route.ts`) - Added HTML tag stripping and control character removal before storing display names. Defense-in-depth against future `dangerouslySetInnerHTML` usage.
- **Body size validation** (`generate/route.ts`) - The `/api/generate` endpoint accepted unbounded base64 `imageDataUrl` in the POST body. Added server-side 10 MB limit (client enforces 5 MB). Returns 413 with user-friendly message.

## GDPR Data Export, Prompt Engineering, and Profile Layout

### Changed

- `src/app/api/profile/export/route.ts` - Added missing fields to GDPR data export: `avatar_url` and `updated_at` on account; `prompt_input_tokens`, `prompt_output_tokens`, `caption_input_tokens`, `caption_output_tokens`, `task_id`, `status`, and `error` on generations. Export now includes all user-attributable data across all tables. Internal processing state (`claimed_at`, `attempts`) intentionally excluded.
- `src/app/dashboard/profile/page.tsx` - Delete account and Download data buttons stacked vertically with explanation text. Delete: explains permanent deletion with tombstone retention. Download: explains the JSON export contents and GDPR data access rights.
- `src/lib/prompt-engineering/prompt-builder.ts` - Free Explore variation mode rewritten: directions now include people wearing, holding, and using the product (e.g., shoes being worn mid-stride, bags being carried). Product Focus unchanged (strict position, background-only changes). Archived as v3; previous versions in `library/v2-prompt-builder.ts.ref`.
- `src/lib/prompt-engineering/caption-builder.ts` - Reduced `maxTokens` from 256 to 128. Output is 25-30 words + 3 hashtags (~50 tokens); 128 gives 2.5× headroom while halving token budget. Caption quality unchanged.
- `src/lib/credits/quota.ts` - Updated token estimates to match actual system prompt sizes: prompt input 1,350 → 2,000 tokens, prompt output 120 → 150 tokens, caption input 750 → 1,000 tokens. Caption output unchanged at 50. Added doc comments explaining each estimate.

## Profile Sidebar Flicker on Navigation

### Changed

- `src/app/dashboard/layout.tsx` - The dashboard layout now queries the `profiles` table server-side and passes DB-backed `initialProfile` (name, avatar) to `AuthProvider`. Previously, the layout only passed Google OAuth session data, so the sidebar always rendered the original Google name and photo on first frame.
- `src/components/auth-provider.tsx` - `AuthProvider` accepts an optional `initialProfile` prop. The `profile` state now initializes from `initialProfile` instead of `{}`. On first render, `useProfile()` immediately merges DB values, eliminating the flash of Google OAuth defaults.

### Fixed

- Navigating between dashboard pages caused the sidebar username and avatar to briefly flash back to the original Google OAuth values before settling on the user-edited values from the database. Root cause: `DashboardLayout` is a Server Component that re-runs on every navigation, passing `getServerSession()` data (which always contains Google OAuth defaults) to `AuthProvider`. The `ProfileContext` state initialized to `{}` on mount, so `useProfile()` fell back to session defaults until the Profile page's client-side `useEffect` fetched DB data and patched the context. The fix moves the DB profile query into the layout server component so the first render already has correct data.

## Cron RLS Access for Server-Side Generation Advancement

### Changed

- `migrations/20261220000000_fix_cron_rls_access.sql` - Grants `UPDATE` to anon role, adds `SELECT` and `UPDATE` policies for rows where `status IN ('pending', 'processing')`. The cron can now find, claim, and advance pending generations. Once a row transitions to `succeeded`, anon loses visibility - only the authenticated owner can see it.

#### Root Cause

The five-path generation architecture (added in the previous release) assumed the cron's anon client could read and update pending rows. However, the RLS policies only granted anon access to rows with `share_token IS NOT NULL` (the share page fix). Pending rows have `share_token = NULL`, making them invisible to the cron. CloudWatch logs confirmed: every cron invocation logged `Processed 0 generations: 0 succeeded, 0 failed`.

### Fixed

- The cron safety net (EventBridge → Lambda → `/api/cron/process-generations`) and SQS consumer both use `createClientFromEnv()` without a user token, operating as the `anon` database role. The existing anon RLS policy on `generations` only allowed `SELECT` where `share_token IS NOT NULL` (for public sharing). Pending generations always have `share_token = NULL`, so the cron could never find them - `processAllPending()` always returned 0 rows. Generations were never advanced server-side, appearing stuck in loading state forever once the client stopped polling.

## Delete Button for Failed Generations

### Changed

- `src/app/dashboard/production/page.tsx` - `ProductionImage` component now accepts `hasImage` and `status` props. When no image exists: failed/cancelled generations show a red ✕ icon with "Generation failed" text and a visible Delete button; pending generations show a spinner with "Generating…" and a visible Delete button. Added `status` and `error` fields to the `Generation` interface. Added `X` to lucide imports.

### Fixed

- Failed or cancelled generations in the Production page showed an empty image area with no way to delete them. The image overlay buttons (Open, Download, Delete) only appeared on hover after the image loaded - but failed generations have no image, so the overlay never appeared.

## Edge-Cached Image Serving via CloudFront

### Changed

- Generated images were served via 302 redirect to presigned S3 URLs. The global `API_SECURITY_HEADERS` applied `Cache-Control: no-store` to all `/api/*` routes, preventing Amplify's CloudFront from caching anything. Every image load went: browser → CloudFront → Lambda → S3 presigned URL → S3 (us-east-1). For users outside the US (e.g., Indonesia), this meant ~200ms+ latency per image.
- `src/app/api/image/route.ts` - Generated images (`output/*`) are now streamed directly through the server with `Cache-Control: public, max-age=3600, s-maxage=86400, immutable, stale-while-revalidate=86400`. Amplify's CloudFront caches at edge for 24 hours; browser caches for 1 hour. `immutable` flag tells browsers to never revalidate (UUID-based keys never change). Reference images (`input/*`) and profile photos (`profile-photo/*`) still use presigned URL redirects. Also added `profile-photo/` to the allowed key prefixes.
- `next.config.ts` - Changed API header rule from `/api/:path*` to `/api/((?!image).*)` so the image proxy route is exempt from `no-store` headers and can set its own cache-friendly headers.

#### Performance Impact

| Scenario                   | Before                                  | After                                   |
| -------------------------- | --------------------------------------- | --------------------------------------- |
| First load (cold)          | ~200ms (Lambda → S3 presigned redirect) | ~200ms (Lambda → S3 stream)             |
| Repeat load (same edge)    | ~200ms (no caching, same round-trip)    | ~20ms (CloudFront edge hit)             |
| Production page, 20 images | ~4s total (20 × Lambda → S3)            | ~400ms (20 × edge hit after first load) |

## CSP Blocking Image-to-Image Generation

### Changed

- `connect-src` + `blob:` - Unblocks `blobToDataUrl()` in Studio. Image-to-image generation works again.
- `img-src` + `https:` wildcard - Allows Runway CDN fallback images to render when S3 copy is pending. Same pattern as Marsha's CSP (inference provider CDN domains are unpredictable).
- `media-src` + `https:` wildcard - Future-proofs for video generation previews from inference CDNs.
- Dynamic S3 bucket domains - Replaced hardcoded `monica-772217230793-us-east-1` with `${BUCKET_NAME}.s3.${BUCKET_REGION}.amazonaws.com` derived from env vars at build time. Presigned URL uploads (profile photo, references, share-modal download) now work for any bucket configuration.
- Doc comment updated - `next.config.mjs` reference corrected to `next.config.ts`.

#### Root Cause

The original CSP was written with server-side-only Runway/Bedrock calls in mind. The browser-side `fetch(blob:...)` path in Studio's upload flow and the client-side `<img src={image_url}>` fallback in Production/Studio were missed.

### Fixed

- After adding the Content Security Policy in the previous release, image-to-image generation in Studio was silently broken. The CSP `connect-src` directive did not include `blob:`, which blocked `blobToDataUrl()` from calling `fetch(blob:...)` to convert uploaded images to base64 for the Runway API. Text-to-image generation still worked because it never fetches blob URLs.
- Additionally, `img-src` used an explicit domain allowlist that could not cover Runway's CDN fallback URLs (random CloudFront distributions like `dnf8butk8bbsy.cloudfront.net`). When S3 copy hadn't completed, Production and Studio pages rendered raw `image_url` directly in `<img>` tags, which the CSP blocked.

## Responsive Homepage and Dashboard

### Changed

- Homepage mobile layout: Reduced phone-sized heading and section spacing, made hero actions full-width, adapted the statistics and transformation sections, and contained wide decorative backgrounds. The comparison table scrolls horizontally within its own area.
- Dashboard mobile layout: Added a compact horizontally scrollable navigation bar for phones while preserving the desktop sidebar. Studio, Profile, About, and Production layouts now stack at narrow widths; References and Statistics grids adapt to smaller screens. These changes affect presentation only.

## Enterprise Generation Architecture

### Added

A complete rewrite of the generation pipeline from "fire-and-pray" (task IDs only in browser memory) to enterprise-grade reliability with five advancement paths. Inspired by Marsha's chain_run state machine (Aurora + cron leases) and Sherin's generation worker (optimistic locking + queue kicker + stage tracking).

#### Problem Solved

When a user navigated away during generation, all in-flight Runway task IDs were lost (held only in React component state). The generation completed on Runway's servers, credits were burned, but the user got nothing. No recovery was possible.

#### New Files

- `src/lib/generation/worker.ts` - Shared state machine for Runway task processing. `advanceGeneration()` polls Runway, copies to S3, updates DB. `processAllPending()` sweeps all claimable rows. Called from all five advancement paths. Features: leased claims (`claimed_at`), retry budget (`attempts`, max 3), absolute timeout (10 min), transient error tolerance (network errors don't burn attempts).
- `src/lib/queue/sqs.ts` - SQS FIFO queue client. `enqueueGeneration()` sends a message after DB persist. Optional - without `SQS_QUEUE_URL`, the system falls back to polling + cron. FIFO guarantees ordered processing per user and deduplication by generation ID.
- `src/app/api/generate/poll/route.ts` - Unified poll-and-advance endpoint (path #2). Every client poll also drives the run forward (Marsha's "GET also advances" pattern). Checks for stale leases before claiming.
- `src/app/api/generate/process/route.ts` - Queue kicker endpoint (path #3, Sherin's `GenerationQueueKicker` pattern). Called by the client every 10s while generating. Runs with user auth, processes via RLS.
- `src/app/api/cron/process-generations/route.ts` - Cron safety net (path #4, Marsha's cron pattern). Sweeps all pending/stale rows for all users. Protected by `CRON_SECRET`. Uses anon/service client.
- `src/app/api/queue/process-generation/route.ts` - SQS consumer endpoint (path #5). Called by Lambda when a message arrives from the queue. Protected by `CRON_SECRET`.
- `infra/generation-queue.yml` - CloudFormation template: SQS FIFO queue + dead letter queue + Lambda SQS consumer + Lambda cron + EventBridge Scheduler (1-min rate). One-command deploy.
- `migrations/20261219000000_add_task_tracking.sql` - Adds `task_id`, `status` (pending → processing → succeeded/failed/cancelled), `claimed_at` (worker lease), `attempts` (retry budget), `error` (debugging) columns to `generations` table. Partial indexes for fast pending lookup.

#### Five Advancement Paths

| #   | Path              | Trigger                                              | Latency | Survives                 |
| --- | ----------------- | ---------------------------------------------------- | ------- | ------------------------ |
| 1   | Client poll       | Browser `GET /api/generate/poll` every 3s            | 3s      | Tab open                 |
| 2   | Visibility resume | Tab regains focus → re-check pending                 | 0s      | Tab switch               |
| 3   | Queue kicker      | Browser `POST /api/generate/process` every 10s       | 10s     | Tab open                 |
| 4   | EventBridge cron  | Lambda → `/api/cron/process-generations` every 1 min | 60s     | Everything               |
| 5   | SQS → Lambda      | Message dispatched at task creation                  | ~1-5s   | Tab close, deploy, crash |

#### Enterprise Properties

- Database-first: Row persisted with `status='pending'` before any polling begins. Task is recoverable from moment of creation (Marsha's "the run is safe in Aurora either way").
- Leased processing: `claimed_at` timestamp prevents duplicate workers. Lease expires after 2 min. Stale leases are reclaimed by cron or queue kicker (Marsha's `processing_claimed_at`).
- Retry budget: `attempts` column, max 3. Transient errors (network, rate limit) don't burn attempts - the row is released back to `pending` for retry (Sherin's transient tolerance).
- Dead letter queue: SQS DLQ captures messages that fail 3 times for investigation.
- Absolute timeout: Generations pending > 10 min are permanently failed.
- Idempotent advancement: Re-processing a succeeded row returns the cached result instantly. All five paths can safely race.
- Graceful degradation: SQS is optional. Without it, client polling + cron still provide full recovery. With it, you get sub-5s server-side advancement.

#### Quota Enforcement

- Caption quota gate: `POST /api/caption` now checks generation count before calling Bedrock. Returns `429 QUOTA_EXCEEDED` when at limit - no Bedrock tokens burned.
- Studio Generate button disabled at quota: Client-side quota check on mount. When 20/20 reached, button shows "Quota reached (20/20)" and is disabled. Amber message below: "Free tier limit reached."
- Share modal caption blocked at quota: When `/api/caption` returns 429, the caption section shows "Free tier limit reached... Upgrade to unlock AI captions" in amber. Copy button hidden.
- Anon share access fix: `migrations/20261219000001_fix_anon_share_access.sql` - adds `GRANT SELECT TO anon` + narrow RLS policy (`share_token IS NOT NULL`). Fixes `/share/{token}` and `/api/image/{id}` returning 404 for unlocked images.

#### Share Page Improvements

- Share page text sizing: Increased all text sizes - title `text-xl`, prompt `text-sm`, section headers `text-xs`, badges `text-xs`, footer `text-xs`.
- Share page image buttons removed: Removed hover overlay with ExternalLink + Download buttons from the share page image. Clean image display.

#### Landing Page Improvements

- Infrastructure section expanded: Added Amazon SQS, AWS Lambda, and Amazon EventBridge icon cards (row 2). CloudFormation centered on row 3. Updated description to "Seven AWS services".
- Brand button shadow: All brand-colored buttons (`bg-brand`) now have `shadow-lg shadow-brand/25` - hero, navbar, pricing, CTA, and share page "Try Monica Free" button.
- Hero pill redesign: Square dot (`size-2 bg-brand`) before text. Arrow in a tinted box (`bg-brand/10`) flush with pill right edge. More spacing below pill (`mb-14`).
- New AWS icon components: `InlineAmazonSQS`, `InlineAWSLambda`, `InlineAmazonEventBridge` added to `inline-stacks.tsx`.

#### Modified Files

- `src/app/api/generate/route.ts` - After creating Runway tasks, INSERT `generations` rows with `status='pending'`, `task_id`, `claimed_at=null`, `attempts=0`. Enqueues to SQS (best-effort). Returns `generations` array with DB IDs instead of raw `tasks` array.
- `src/app/api/generate/status/route.ts` - Marked `@deprecated`. Kept for backward compatibility.
- `src/app/api/generate/save/route.ts` - Marked `@deprecated`. Kept for backward compatibility.
- `src/app/dashboard/studio/page.tsx` - On mount: checks DB for `status IN ('pending', 'processing')` → resumes polling. Queue kicker fires every 10s during generation. Visibility change handler re-checks on tab focus. `handleGenerate` uses new `generations` response shape and polls via `/api/generate/poll`.
- `.env.example` - Added `CRON_SECRET` and `SQS_QUEUE_URL` (both optional).

---

## Initial Implementation

### Added

- Image loading states: `src/components/image-with-loader.tsx` - shared component with centered spinner and "Loading…"/"Generating…" labels. Used in Studio results (shows "Generating…" while polling Runway), Production (`ProductionImage` sub-component), and References (`ReferenceCard` sub-component). Hover overlay buttons (Open, Download, Delete) are hidden until the image has loaded, preventing users from interacting with blank placeholders.- Production actions disabled while generating: Share, Status-Locked, Favorite, Download, and Open buttons in the Production Actions column are disabled with 40% opacity when the image doesn't exist yet (`s3_key` and `image_url` both empty). Buttons become interactive once the image is saved to S3. Prevents users from clicking actions on pending generations.- SQS custom integration: `SQS_QUEUE_URL` is now provided by an Amplify Gen 3 custom integration (`generation_queue`) instead of a plain `var set`. The integration connects the SQS FIFO queue ARN and grants the Amplify execution role `sqs:SendMessage` permission. Requires `full` role-permissions mode on the environment.
- Shared DeleteDialog component: `src/components/delete-dialog.tsx` - reusable confirmation dialog with AlertTriangle icon, description text, Cancel/Delete buttons, and loading state. Used by Profile (delete account), Production (delete image), and References (delete reference).
- Favorite button in Studio results: Heart icon in the results prompt metadata row. Toggles `favorite` boolean on the generation in DB. State loaded from DB on mount, reset on new generation.
- `has_reference` tracking: New `boolean` column on `generations` table (migration `20261218000001_add_has_reference.sql`). Set to `true` when a reference image is sent to Runway for image-to-image generation. Used by Statistics page for accurate "References Used" count.
- Quota system: Free tier limit of 20 successful image generations per user. `src/lib/credits/quota.ts` defines constants and token estimation functions. Profile page displays quota usage in a 2-column layout.
- Generation quota gate: `POST /api/generate` counts successful generations (`s3_key != ''`) before allowing new ones. Returns `429` with `code: 'QUOTA_EXCEEDED'` when at limit. Fail-open on DB errors.
- Profile 2-column layout: Profile page split into Profile (left 50%) and Quota (right 50%) columns matching Studio layout pattern. Quota panel shows Success Images (count/max), Prompt Tokens Used (estimated), and Caption Tokens Used (estimated).
- Download my data (GDPR/DSAR): `GET /api/profile/export` returns all user data (profile, generations, references) as a downloadable JSON file. Blue "Download my data" button on Profile page. Share tokens are redacted in export.
- Content Security Policy: `src/lib/security/csp.ts` - static CSP applied via `next.config.ts` headers. Restricts `script-src`, `connect-src`, `img-src`, `frame-ancestors` (`'none'`), and `object-src` (`'none'`) to explicit allowlists. Security headers include `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` with `preload` in production. API routes get `Cache-Control: no-store`. Allowlisted domains: Amplify backend, S3 presigned URLs, Google profile photos.
- Social media sharing: Share generated images directly to 8 platforms from Studio results and Production page.
  - X, Facebook, LinkedIn, Pinterest: One-click sharing via platform share URLs - opens the platform's compose/share dialog with pre-filled caption and image link.
  - Instagram, TikTok, Snapchat, YouTube: Download image + copy caption to clipboard - for platforms that require native apps.
  - Web Share API: Native share sheet on mobile devices when available.
- Share API: `POST /api/share` creates a unique share token for a generation, `DELETE /api/share` revokes it. Ownership-verified - users can only share their own images.
- Public share page: `/share/{token}` with Open Graph and Twitter Card meta tags for rich social media previews (title, description, image dimensions). Server-rendered with ISR (`revalidate: 3600`) to keep presigned S3 URLs fresh.
- ShareModal component: Reusable modal with 8 platform buttons, share link with copy, caption preview with copy, download button, and native share support. Used in both Studio and Production.
- Share button on Studio results: Each generated image has a share icon in the hover overlay and a "Share" link in the metadata footer. Requires the image to be saved to DB first (tracked via generation IDs).
- Share button on Production page: Replaced 8 non-functional social media icon buttons with a single working "Share to Social Media" button that opens the ShareModal.
- Connection page revamp: Complete rewrite - now explains how sharing works across platforms, categorized into "One-Click Sharing" (web share URLs) and "Download + Paste" (native app required), with platform descriptions and share link documentation.
- Migration: `20261217100000_add_share_token.sql` - adds `share_token` column (unique, partial index) to `generations` table.
- Profile page: Editable profile with real-time sidebar sync.
  - Profile photo upload: Upload to S3 at `profile-photo/{userId}/avatar.{ext}` via presigned URL. Camera button overlay, loading spinner, instant preview.
  - Display name editing: Always-open input with Save button, persists to `profiles` table via `PATCH /api/profile`.
  - Google account status: InlineGoogle icon with email and "Connected" badge.
  - Real-time sidebar sync: ProfileContext in `auth-provider.tsx` - name and photo changes reflect in sidebar instantly without page reload.
- Profile API: `GET /api/profile` returns profile with fresh presigned avatar URL (S3 key → presigned URL resolution). `PATCH /api/profile` upserts name and avatar with validation.
- Profile photo API: `POST /api/profile/photo` returns presigned S3 PUT URL for direct browser upload under `profile-photo/{userId}/avatar.{ext}`.
- Lock/Unlock image system: Two-link architecture for generated images.
  - Private link: `/share/{token}` with presigned S3 URL (auto-expires 24 hours). For preview only.
  - Public link: `/api/image/{generationId}` - permanent server-side proxy that streams from S3. Controlled by `share_token`: locked (NULL) returns 403, unlocked streams with `Cache-Control: public, max-age=86400`.
  - Lock/Unlock button: In Production page actions and ShareModal. Default state is locked (green). Unlock (blue) creates share token, Lock revokes it.
- Public image proxy: `GET /api/image/[id]` - streams images from S3 via IAM auth. Checks `share_token` for access control. Returns proper `Content-Type` and cache headers. Falls back to `image_url` redirect if no `s3_key`.
- Statistics page icons: Replaced 11 custom SVG icons with Lucide icons (BadgeCheck, HeartPlus, Shapes, MousePointerClick, Blend, ChartLine, MessagesSquare, PencilRuler, Rocket, StarHalf, Crosshair). Removed 11 icon files from `src/components/icons/`.
- Studio results batch loading: On mount, loads only the last generation batch (same minute timestamp) instead of hardcoded last 4. If you generated 1 image, shows 1; if 3, shows 3.
- Click tracking: `GET /api/image/[id]` increments `click_count` on each external view. Owner views are excluded (checks session user ID ≠ generation owner_id). Atomic increment via `increment_click_count` Postgres function (security definer, bypasses RLS).
- Migration: `20261217300000_add_click_count.sql` - adds `click_count` column and `increment_click_count(uuid)` function to `generations` table.
- Delete account: Button on Profile page with confirmation dialog. Two-phase GDPR-compliant deletion: (1) snapshot aggregate stats to `admin_account_tombstones`, (2) delete profile row (FK CASCADE wipes generations + references).
- GDPR tombstone table: `admin_account_tombstones` - standalone table with NO foreign keys. Stores only user UUID (dead reference after deletion), deletion timestamp, and aggregate stats JSONB (generation counts, click totals, platform/vibe/mood breakdowns). No PII, no prompts, no images. RLS enabled with no policies (admin-only reads).
- Migration: `20261217400000_admin_account_tombstones.sql` - creates tombstone table with indexes.
- Dashboard error boundary: `src/app/dashboard/error.tsx` - catches page crashes, shows "Something went wrong" with retry button.
- Global error boundary: `src/app/global-error.tsx` - catches root-level crashes.
- Toast notification system: `src/components/toast.tsx` - ToastProvider context with 4 types (success, error, warning, info). Auto-dismiss after 3s. Used in Profile page for save/upload/delete feedback.
- Fire-and-poll generation: 3-phase architecture - `/api/generate` (prompt + create task), `/api/generate/status` (poll task), `/api/generate/save` (persist to DB + S3). Eliminates the 60s Amplify function timeout.
- References page: Real upload with presigned S3 URLs (browser-direct, bypasses 6MB body cap), photo grid with thumbnails, source badges (Upload/Studio), download, delete, stats bar.
- References API: `POST /api/references` (presigned upload URL + DB row), `GET /api/references` (list with download URLs), `DELETE /api/references?id=` (DB + S3 cleanup).
- Pick from References in Studio: Browse and select reference images from the user's library for image-to-image generation.
- Studio auto-save to References: Product photos uploaded in Studio automatically save to References with "Studio" source badge.
- Studio results persistence: Latest generations load from DB on page reload - no blank results panel after refresh.
- Note dialog on Production page: 10 note slots per generation, stored as JSON in the `notes` text column. Click to open dialog with textarea, Save/Cancel/Delete buttons. Backward-compatible with legacy single-text notes.
- CSS type declaration: `src/types/css.d.ts` for `*.css` module imports.

### Changed

- Lock/Unlock colors: Locked state now uses green (`v-green`), Unlocked uses blue (`v-blue`). Previously Locked had no color (muted gray) and Unlocked was green. Applied in both Production Actions column and ShareModal lock/unlock button.
- Tooltip z-index fix: Added `z-[9999]` to `BaseTooltip.Positioner` in `src/components/ui/tooltip.tsx`. Tooltips inside dialogs (ShareModal) were rendering behind the dialog overlay because only the inner Popup had z-index, not the outer Positioner.
- Product Focus mode (i2i): Rewritten prompt engineering for `product` variation mode. Now instructs Nova to keep the product in its EXACT current position and angle, clean and enhance the product surface (remove dust, scratches, blemishes), and only replace the background. Previously the prompt allowed repositioning the product in different scenes.
- Free Explore mode (i2i): Rewritten prompt engineering for `explore` variation mode. Now instructs Nova to keep the SAME product from the reference photo but reposition it creatively in different scenes and angles. Previously it told Nova to "invent a completely different product" (headphones, perfume, etc.), which ignored the uploaded reference image entirely.
- Profile sidebar flicker fix: Added `userEditedRef` guard in profile page. When the user saves name or uploads photo, the mount `useEffect` DB fetch no longer overwrites the optimistic context update. Previously, navigating away and back would flash the old value before settling on the new one.
- next.config renamed: `next.config.mjs` → `next.config.ts` for TypeScript import support (required for CSP headers import).
- Toast position: Moved from bottom-right to top-center of screen (`fixed top-4 left-1/2 -translate-x-1/2`). Animation changed from `slide-in-from-right` to `slide-in-from-top`. Z-index raised to `9999` to always appear above dialogs.
- Toast for download+paste: "Image downloaded & caption copied" notification moved out of ShareModal dialog into the global toast system. No longer causes dialog content shift.
- Share dialog stability: Public link URL container uses `w-0 flex-1` truncation pattern + `overflow-hidden` on row and dialog content. Prevents dialog from widening when URL appears on unlock.
- Share buttons consolidated: Removed share buttons from Studio image overlay, Studio prompt metadata, and Production image overlay. Sharing is now exclusively via "Share to Social Media" button in Production Actions column.
- Favorite buttons consolidated: Removed favorite button from Production image overlay. Favorite is now via Actions column (Production) and prompt metadata row (Studio).
- Delete confirmation dialogs: Replaced inline 2-click confirm pattern (Production) and direct delete (References) with proper confirmation dialogs matching the account deletion dialog style. All three pages now use the shared `DeleteDialog` component.
- Lock/Unlock button text: Changed from "Lock"/"Unlock" to "Status-Locked"/"Status-Unlocked" for clarity in Production Actions column.
- Notes/Captions color: Filled note slots changed from `v-blue` to `v-teal` (`#0ac5b3`) to visually distinguish from the Unlock button.
- Notes dialog textarea: Increased from 6 rows to 12 rows. Replaced `Textarea` component with plain `<textarea>` using `border-border bg-background` to fix double-border issue.
- Platform · Format display: Changed separator from middle dot (`·`) to em dash (`-`) in Production Image Data section.
- Profile page layout: Compact redesign - photo reduced from 160px to 128px. Google account row moved inline below name input (removed separate bordered section). Both name and email fields use identical `border-border bg-background` containers.
- Profile Save button: Icon-only (`Save` icon, `size={16}`), always active (not disabled when name matches saved), solid primary color (`bg-primary text-primary-foreground`).
- Profile ShieldCheck indicator: Icon-only box (`size={16}`), solid green (`bg-v-green text-primary-foreground`), non-interactive.
- Quota panel icons: `ImagePlay` (green) for Success Images, `BotMessageSquare` (purple) for Prompt Tokens, `Bot` (teal) for Caption Tokens. Icons sized at 28px to match title + description height.
- Studio favorite button: Changed from text label ("Favorite"/"Favorited") to icon-only heart button in results prompt metadata row.
- Loading states standardized: Production, Statistics (loading + empty), and References loading spinners changed from `py-20`/`py-16` padding to `min-h-[50vh]` for proper vertical centering. All use `Loader2 size={24} animate-spin text-primary`.
- Statistics "References Used": Now counts successful generations with `has_reference=true` and `s3_key` present (image saved to S3), instead of counting `references` table rows with `source='studio'`. Accurately reflects images that used a reference in Runway.
- Theme: Replaced default Next.js styling with Vercel Dark Ghostty color scheme. Sharp 0px border radius on all components.
- Social media sharing: Share modal platforms use Vercel semantic colors on hover (`v-blue` for Facebook/LinkedIn, `v-red` for Pinterest/YouTube, `v-amber` for Snapchat, `v-purple` for Instagram/TikTok, `v-bright-black` for X).
- Generation parallelism: Nova variation calls now use `Promise.all()` instead of sequential Bedrock calls - reduces 4-variation generation from 8-20s to 2-5s.
- Studio skeleton: Loading skeleton shown in Studio while `loadLatestGenerations()` runs on mount, instead of blank results panel.
- Share page OG image: URL is now absolute (`https://host/api/image/{id}`) using request headers, ensuring social media crawlers can resolve rich previews.
- Landing page: Corrected "13 social sizes" → "75 social media sizes" everywhere.
- ShareModal layout: Compact 2-column platform grid (One-Click Share + Download + Paste side by side, icons only with tooltips). Private Link section with "Auto expired 24 hours" note. Public Link section with copy + lock/unlock icon buttons (fixed 32×32, no text - prevents dialog sway). Share button always visible (disabled when locked).
- ShareModal link flow: One-Click Share platforms now use the permanent public link (`/api/image/{id}`) instead of presigned share page URL. Social media OG embeds never expire.
- Share page OG tags: Point to `/api/image/{generationId}` (permanent proxy) instead of presigned S3 URL. Removed `revalidate: 3600` - URLs are permanent.
- Production page colors: Lock (green `#33cc66`), Unlock (blue `#33aaff`), Favorite (yellow `#eab308`), Share (brand purple `#ce55f6`). Notes/Captions filled uses blue `#33aaff`.
- Studio results image sizing: Fixed `w-[20%] h-full object-cover` matching Production page - all images same size regardless of ratio.
- Studio lock/unlock: ShareModal in Studio now has working lock/unlock with `shareTokens` state array, loaded from DB on mount.
- Sidebar profile: Uses `useProfile()` hook instead of static `useAuth()`. Shows email instead of "Free Plan". Photo and name update in real-time when changed on Profile page.
- Profile box: Compact layout - photo (80×80) left + name input right, Google section below with InlineGoogle icon + email + "Connected" badge. Removed "About Monica" section.
- Profile avatar storage: Stores S3 key (not presigned URL) in `profiles.avatar_url`. `GET /api/profile` resolves to fresh presigned URL on each request - avatars never expire in DB.

### Removed

- ShareModal from Studio: Studio no longer has its own ShareModal, `shareIndex`, `shareTokens`, or `toggleLock`. Sharing is production-only.
- Unused imports cleaned: Removed `Share2` from Studio, `AlertTriangle` from Production/References/Profile (moved to shared component), `Button` from References, `Input` from Profile, `Textarea` from Production.
- Vercel Dark Ghostty theme: Full design system overhaul - exact palette (#000000 bg, #EDEDED fg, #1A1A1A cards, #2E2E2E borders), brand color `#FF9CE9` replaces default blue everywhere.
- Vercel semantic color palette: 16 custom Tailwind colors as CSS variables (`v-red`, `v-green`, `v-amber`, `v-blue`, `v-purple`, `v-teal` + bright variants). Social media hover colors use Vercel palette.
- Geist font family: Geist Sans + Geist Mono loaded via `geist` npm package with `next/font` integration. Applied globally via CSS variables.
- PWA manifest: `public/manifest.json` with 192px + 512px icons, theme color, background color, standalone display mode.
- Favicon set: Complete favicon suite - `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`.
- robots.txt: Allows all crawlers, points to sitemap (SEO for public share pages).
- Loading states: 5 route-level `loading.tsx` files for Studio, Production, References, Statistics, and Profile - centered spinner with `Loader2` animation.
- Dashboard error boundary: `src/app/dashboard/error.tsx` with shadcn Button for retry.
- Global error boundary: `src/app/global-error.tsx` catches root-level crashes.
- Accessibility: 20+ `aria-label` attributes added to icon-only buttons across sidebar, studio, production, share modal, and share page.
- Studio results image sizing: Fixed `w-[30%]` width with `min-h-[280px]` for consistent result cards regardless of image aspect ratio. Meta section shows resolution, prompt uses 10px font, Share button aligned right on same line.
- Share modal improvements: Wider `max-w-lg`, stacked platform sections, `pr-8` header clearance for close button, scroll overflow for long content.
- Delete confirmation: 2-click delete confirmation on Production page - first click reveals "Confirm?" state, second click executes deletion.
- Radix UI: Fully removed - Dialog and Tooltip use Base UI (`@base-ui/react`), remaining components are plain HTML + shadcn/ui.
- Dead code: 4 unused variable lint warnings removed (dead imports and unused parameters).

### Fixed

- Notes deletion not persisting: Deleting a note in Production appeared to work in the UI but the note reappeared after page reload. Root cause: `saveNotes()` read from stale React state closure (pre-update `items` array) via a 50ms setTimeout hack. Fixed by returning the computed notes string directly from `updateNotes()` and passing it to `saveNotesToDb()` - no stale closure, no setTimeout.
- Gateway Timeout error: Root cause was Amplify's 60s Lambda timeout. Replaced single JSON response with fire-and-poll pattern - each request completes in <15s.
- DB permission denied (42501): `createClientFromEnv()` runs as `anon` - has no grants. Fixed by using `webTokenProvider: () => accessToken` to create a per-request client that runs as `authenticated`.
- Missing DB grants: Added migration `20261216140000_fix_grants.sql` to grant CRUD on all tables to `authenticated` role (original migrations were applied before grants were added).
- Google OAuth `invalid_client`: `${env:}` reference for `clientId` not supported - reverted to hardcoded value.

### Security

- Lock/Unlock access control: Public image proxy (`/api/image/[id]`) checks `share_token` existence before serving. Locked images return 403.
- Avatar URL validation: `PATCH /api/profile` only accepts `avatar_url` values starting with `profile-photo/` - prevents SSRF and stored XSS via arbitrary URLs.
- Profile upsert: Uses Postgres `UPSERT` (on conflict) instead of SELECT → INSERT race condition pattern.
- Blob URL cleanup: `URL.revokeObjectURL()` called after profile photo upload completes - prevents memory leaks.
- AbortController on fetch: Profile page data fetch uses `AbortController` with cleanup on unmount - prevents state updates on unmounted components.
- Share API ownership verification: All share token create/delete operations verify `owner_id` matches the authenticated user - prevents users from sharing or revoking other users' images.
- Share token entropy: 128-bit cryptographically random tokens via `crypto.randomBytes(16).toString('base64url')` - 22 chars, URL-safe.
- Share page column restriction: Public share page queries only the columns needed for display (platform, format, ratio, dimensions, prompt, vibes, moods, purpose) - does not expose `owner_id`, `notes`, `s3_key`, or other internal fields.
- No anonymous RLS policy: Share page uses server-side backend client (service role) - no anon SELECT policy on `generations` table, preventing enumeration of shared images.
- Auth on `/api/generate`: Returns 401 if not signed in - prevents unauthenticated credit burn on Bedrock + Runway.
- Path validation on `/api/image`: Only allows `output/` and `input/` prefixes, blocks path traversal (`..`, `//`).
- Path validation on `/api/image/[id]`: Blocks `..` in generation ID parameter.
- GDPR tombstone: Account deletion snapshots aggregate stats (numbers only, no PII) into `admin_account_tombstones` before FK CASCADE wipes user data. Tombstone table has NO foreign keys - survives all cascades. Following BabySea's tombstone pattern.
- Click tracking excludes owner: `increment_click_count` only fires when viewer session user ID differs from generation `owner_id`. Prevents self-inflation of click counts.

---

## [0.1.0] - 2026-12-16

### Added

- Studio page: Upload a product photo or describe a scene, pick vibes (up to 2), moods (up to 2), purpose, and social media size, then generate up to 4 variations
- Prompt engineering: Amazon Nova 2 Lite via Bedrock Converse API translates vibe/mood/purpose into optimized generation prompts (`src/lib/llms/bedrock.ts`, `src/lib/prompt-engineering/prompt-builder.ts`)
- Image generation: Runway integration with frontier model auto-routing (`src/lib/generative-media/runway.ts`)
- Social media templates: 13 platform sizes with auto-set ratio and resolution: Instagram (Post, Story, Landscape), TikTok, YouTube (Thumbnail, Shorts), Facebook (Post, Story, Cover), Pinterest, X, LinkedIn, Marketplace
- Vibes system: 10 preset aesthetic styles: Minimal, Cozy, Bold, Luxe, Playful, Natural, Editorial, Retro, Neon, Clean
- Moods system: 8 emotional tones: Warm, Cool, Energetic, Calm, Dramatic, Dreamy, Fresh, Moody
- Purposes system: 6 content purposes: Product Launch, Sale, Seasonal, Lifestyle, Behind the Scenes, Announcement
- Variation modes: Product (consistent styling) and Explore (diverse interpretations), 1-4 variations
- Dashboard layout: Sidebar navigation with Studio, Production, References, Connection, Profile pages
- Production page: Gallery view with masonry layout for generated images
- References page: Uploaded product photo library
- Connection page: Social media connection management (placeholder)
- Profile page: User profile settings (placeholder)
- Collapsible prompt input: Optional text prompt, hidden by default
- Collapsible image upload: Optional product photo upload with drag-and-drop, hidden by default
- Copy prompt: Copy generated prompts to clipboard from results panel
- Download: Direct download of generated images
- AWS Amplify Gen 3: `amplify.jsonc` config, `.amplifyignore`, pnpm install command for Amplify build service
- GitLab CI/CD: Full pipeline: format, lint, build, SAST, dependency scanning, secret detection, Gitleaks
- SAST ruleset: Custom `.gitlab/sast-ruleset.toml` to disable false-positive SSRF taint rule on client-side fetch
- AWS Agent Toolkit: `.mcp.json` with AWS MCP server, `aws-amplify` (v3) and `amazon-bedrock` (v10) skills installed in `.aws-skills/`
- Prettier: Code formatting with `singleQuote` + `trailingComma: "all"`
- pnpm workspace: `pnpm-workspace.yaml` with catalog pinned dependencies
