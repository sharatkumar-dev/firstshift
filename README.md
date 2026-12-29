# FirstShift

> **Your first day shouldn't be your first practice.**

A voice-first, multilingual AI workplace communication simulator helping India's first-time job seekers practise real-world retail conversations in English, with personalized coaching in **Kannada (ಕನ್ನಡ)** and **English**.

Built for the **[Sarvam Year-End Hackathon 2026](https://www.sarvam.ai/year-end-hackathon)** — *Learn a New Skill* track.

**Live Demo:** [firstshift-sk.vercel.app](https://firstshift-sk.vercel.app) · **Demo Video:** [Watch on YouTube (~2 min)](https://youtu.be/9F3gM4KcTNY)

![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-14213D?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-2B52E0?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-0F172A?style=flat-square&logo=tailwindcss)
![Sarvam AI](https://img.shields.io/badge/Powered%20by-Sarvam%20AI-FF7058?style=flat-square)
![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-64748B?style=flat-square)

---

## Why FirstShift?

First-time frontline workers in India often have the qualifications for a role, yet little opportunity to rehearse real workplace conversations without the pressure of making mistakes in front of customers or supervisors. Learners from regional-language backgrounds face an extra hurdle when responding spontaneously in English.

**FirstShift** bridges that gap with short, repeatable simulations grounded in real job goals—not accent grading, grammar policing, or generic chat.

> *Practise in the language your job requires. Learn in the language you understand.*

---

## Core Learning Loop

1. **Prepare** — Pick one of three retail scenarios, read the role and fixed facts in English or Kannada, and review four clear communication objectives.
2. **Practise** — Hear the character's opening line and reply by **voice** (editable transcript via `saaras:v4`) or **text** across up to 6 turns with an adaptive character (`sarvam-105b-conversations`).
3. **Evaluate** — Receive objective-level coaching (`0 / 1 / 2` per objective) backed by exact verbatim quotes from your submitted replies, with explanations and playable audio in Kannada or English (`bulbul:v4-flash`).
4. **Retry & Compare** — Rehearse the same scenario under the identical rubric version and track exact unrounded percentage-point improvement locally in your browser.

---

## MVP Scenarios

| Scenario | Difficulty | Setting & Character | Fixed Facts & Policy |
|---|---|---|---|
| **Helping a customer** | Beginner (`3–5 min`) | Electronics retail store · **Rohan** | ₹500 budget, everyday wired earphones, compatible ₹399 option. No invented inventory or warranties. |
| **Handling an unhappy customer** | Intermediate (`4–5 min`) | Returns counter · **Ananya** | Faulty item bought yesterday with receipt. **Supervisor authorization required** for any refund or exchange. |
| **Communicating with a supervisor** | Advanced (`4–5 min`) | Store floor pre-rush · **Meera** | Empty product shelf, backroom stock not yet verified. Do not invent stock counts; supervisor decides next action. |

---

## Sarvam AI Integration

All Sarvam API calls run **strictly server-side** inside Next.js Node.js Route Handlers using `api-subscription-key`. No credentials or raw upstream payloads ever reach the browser.

| Capability | Model | Endpoint | Purpose | Smoke-Test Latency* |
|---|---|---|---|---|
| Speech-to-Text | `saaras:v4` | `POST /speech-to-text` | Transcribe learner audio (`mode=codemix`, `language_code=unknown`) into editable text | `251 ms` |
| Roleplay Dialogue | `sarvam-105b-conversations` | `POST /v2/chat/completions` | Concise, in-character English responses with reasoning disabled | `445 ms` |
| Evaluation & Coaching | `sarvam-105b` | `POST /v2/chat/completions` | Structured `json_object` evaluation (`reasoning_effort: "none"`) with Kannada/English coaching & strict local Zod/quote validation | `1,312–1,976 ms` |
| Text-to-Speech | `bulbul:v4-flash` | `POST /text-to-speech` | Natural `en-IN` character voice and `kn-IN` / `en-IN` coaching playback (`mp3`) | `487–569 ms` |

\* *Measured from live smoke and end-to-end verification tests (`npm run smoke:sarvam` and `npm run verify:live`) on 25–27 December 2026 (< ₹1.00 total estimated cost). Live testing confirmed `json_object` with `reasoning_effort: "none"` produces reliable, grounded Kannada and English JSON evaluations (`finish_reason: "stop"`), whereas strict `json_schema` triggered whitespace truncation loops on Kannada output. Not an SLA guarantee.*

---

## System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (Mobile-First 390px & Desktop 1440px)"]
        UI["7 Next.js App Router Screens"]
        REC["MediaRecorder + CachedAudioPlayer"]
        LS["localStorage (prefs + up to 30 attempts)"]
    end

    subgraph Server["Next.js Node.js API Routes"]
        API["/api/sessions/* (same-origin + HttpOnly cookie)"]
        GUARD["Quota, Rate Limit & Budget Circuit Breaker"]
        STORE["SessionStore (Upstash Redis / Dev Memory)"]
        EVAL["Evidence Validator & Deterministic Scorer"]
        SARVAM["SarvamAdapter (live REST / mock dev mode)"]
    end

    UI <-->|HTTPS| API
    UI --- REC
    UI --- LS
    API --> GUARD
    GUARD --> STORE
    API --> SARVAM
    API --> EVAL
```

### Key Technical Decisions
- **Guest-first, zero mandatory auth:** Opaque `HttpOnly` cookie binds anonymous sessions server-side; completed history stays local in `localStorage`.
- **Deterministic scoring outside the LLM:** The model returns per-objective scores (`0 | 1 | 2`) with verbatim learner-only `turnId` quotes. The server rejects fabricated quotes, character-only citations, missing/duplicate objectives, or non-zero scores without evidence—and computes `totalPoints / 8 × 100` in TypeScript.
- **Credit protection & budget ledger:**
  - `SARVAM_MODE=mock` is the default for development (0 credits spent; displays a clear *"Simulated mode"* banner).
  - Pre-call quota reservation: evaluation, STT, roleplay, and TTS attempt counters are persisted **before** contacting Sarvam so failed/invalid responses cannot reset allowances.
  - Cookie-reset resistant rate limiting: independent IP-level (`starts:ip:*`) and browser-level (`starts:guest:*`) hourly caps plus a per-IP burst limiter (`burst:ip:*`) across all mutating endpoints.
  - Atomic global attempt cap (`global:totalAttempts`), spend circuit breaker (`DEMO_BUDGET_LIMIT_INR`), and `DEMO_ENABLED` kill switch.
  - Client-side in-memory audio blob caching ensures replaying audio never triggers a duplicate TTS call.
- **Audio & STT compatibility:** Strips `;codecs=...` parameters from `MediaRecorder` blobs (e.g. `audio/webm;codecs=opus` → `audio/webm`) and verifies container magic bytes so uploads satisfy Sarvam's strict bare-MIME allowlist.
- **Accessibility:** Skip-to-main-content link, modal `Escape` dismissal with focus trapping/restoration, `≥44px` mobile touch targets, `16px` mobile `<textarea>` font (prevents iOS auto-zoom), `scroll-padding-top` clearance for sticky headers, and `lang="kn"` + `Noto Sans Kannada` on all Kannada coaching explanations.
- **Security headers & production fail-closed checks:** `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy: microphone=(self)`. Ownership checks run before idempotency cache lookups. Live production mode refuses missing Redis credentials or weak/default `RATE_LIMIT_HASH_SECRET`.

---

## Screens & Routes

| Route | Screen | Highlights |
|---|---|---|
| `/` | Landing & Onboarding | Product promise, Kannada/English selector, privacy notice, 4-step loop |
| `/scenarios` | Scenario Library | First-time / returning banner, 3 retail scenario cards with local status |
| `/scenarios/[scenarioId]` | Scenario Briefing | Bilingual context, character portrait, 4 objectives, microphone notice |
| `/practice/[scenarioId]` | Immersive Practice Room | Voice recording (25s cap) & editable transcript, text fallback, audio replay/stop, abandon dialog |
| `/reports/[attemptId]` | Coaching Report | Score summary, 4 objective evidence cards, Kannada/English audio coaching, transcript review, AI disclaimer |
| `/compare/[attemptId]` | Retry Comparison | Same-scenario/rubric before-after scores, exact signed delta (`pp`), objective diffs |
| `/progress` | Progress & Settings | Latest/best scores, history + empty state, synced language switch, `Clear Local History` |

---

## Local Setup

### Prerequisites
- Node.js `>= 20` (tested on Node `24.13.1`)
- npm `>= 10`
- A Sarvam AI API key (only needed for `SARVAM_MODE=live`)

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your SARVAM_API_KEY inside .env (never commit .env or use NEXT_PUBLIC_)

# 3. Start locally in mock mode (0 Sarvam credits spent)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `SARVAM_API_KEY` | *(required for live)* | Server-side Sarvam API subscription key |
| `SARVAM_MODE` | `mock` | `mock` (0 credits, badged in UI) or `live` |
| `SARVAM_STT_MODEL` | `saaras:v4` | Speech-to-text model |
| `SARVAM_ROLEPLAY_MODEL` | `sarvam-105b-conversations` | Conversational roleplay model |
| `SARVAM_EVALUATOR_MODEL` | `sarvam-105b` | Structured evaluation model |
| `SARVAM_TTS_MODEL` | `bulbul:v4-flash` | Text-to-speech model |
| `SARVAM_EN_VOICE` | `simran_en_customer` | Verified v4 English character persona |
| `SARVAM_KN_VOICE` | `shubh_enhi_ads` | Verified v4 Kannada coaching persona |
| `STORE_MODE` | `memory` (dev/mock) / `upstash` (prod live) | Expiring session & quota store |
| `UPSTASH_REDIS_REST_URL` | — | Upstash Redis REST URL (required for prod live) |
| `UPSTASH_REDIS_REST_TOKEN` | — | Upstash Redis REST token (required for prod live) |
| `RATE_LIMIT_HASH_SECRET` | dev fallback | Random HMAC secret for hashed rate-limit keys |
| `DEMO_ENABLED` | `true` | Kill switch to pause public sessions |
| `DEMO_TOTAL_ATTEMPTS` | `120` | Global funded-attempt cap |
| `DEMO_BUDGET_LIMIT_INR` | `600` | Estimated INR spend circuit breaker |
| `DEMO_STARTS_PER_HOUR` | `6` | Hourly session-start cap per anonymous browser |
| `DEMO_STARTS_PER_HOUR_IP` | `10` | Independent IP-level hourly cap (blocks cookie resets) |
| `DEMO_BURST_PER_MIN_IP` | `45` | Per-IP burst limit across mutating API endpoints |

---

## Deploying to Vercel + Upstash Redis

1. **Provision Upstash Redis** (free tier works for the hackathon) and copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
2. **Import `sharatkumar-dev/firstshift` into Vercel** (Next.js preset, default build/output settings).
3. **Configure server-only environment variables** in Vercel (*Production*):
   - `SARVAM_API_KEY`
   - `SARVAM_MODE=live`
   - `STORE_MODE=upstash`
   - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` *(paste **unquoted**—remove any surrounding `"` characters from Upstash's `.env` snippet)*
   - `RATE_LIMIT_HASH_SECRET` (generate a random 32+ character string)
   - `DEMO_ENABLED=true`, `DEMO_TOTAL_ATTEMPTS=120`, `DEMO_BUDGET_LIMIT_INR=600`
4. **Verify after deploy:**
   - Open `https://<your-domain>/api/health` and confirm `ok: true`, `mode: "live"`, `storeMode: "upstash"`.
   - If health returns HTTP 503 with `CONFIG_UNAVAILABLE`, check the server-side Sarvam key and production rate-limit secret. For `STORE_UNAVAILABLE`, check the Upstash REST URL, token and connectivity. Redeploy after updating environment variables.
   - A healthy live check confirms the key is present and the usage ledger is readable. It does not authenticate with Sarvam or test Redis writes. Complete a short practice session to verify both.
   - Test microphone recording & playback on physical **Android Chrome over HTTPS**.
   - Verify Model API data-retention & training opt-out settings in the Sarvam dashboard before live learner trials.

---

## Verification

```bash
npm run typecheck      # TypeScript strict check
npm run test           # Vitest unit tests (scoring, evidence validator, quota caps)
npm run build          # Production Next.js build
npm run smoke:sarvam   # Live 5-call Sarvam API verification (< ₹0.30)
npm run verify:live    # Live Scenario B Kannada/English eval + TTS + STT (< ₹0.70)
```

**Current status:**
- `tsc --noEmit`: 0 errors
- `vitest run`: 28 / 28 unit tests passing (`scoring`, `quota`, `security`, `health`, `audio`)
- `next build`: Clean Next.js 16.5.3 (Turbopack) production build
- `npm audit --omit=dev`: **0 production vulnerabilities** (Next.js `16.5.3`, Zod `4.6.7`); 3 remaining advisories in full `npm audit` are strictly `devDependencies` (`vitest` / `@vitest/mocker` / `tinypool`)
- Live deployment verification (`https://firstshift-sk.vercel.app`, 27 Dec 2026): Verified `GET /api/health` (`200`, `live`, `upstash`), `POST /api/sessions` (`201`), `POST /turns` (`200`), `POST /evaluate` (`200`, `88%` / `7/8 pts`, grounded Kannada coaching), `POST /speech` (`200`, `kn-IN` `audio/mpeg`), reload persistence, and `DELETE` cleanup (`200`)
- Live Sarvam STT check (`29 Dec 2026`): Verified bare `audio/webm` returns `200 OK` while `audio/webm;codecs=opus` returns `400`
- Client bundle & repo secret scan: 0 occurrences of `SARVAM_API_KEY`
- Browser QA & accessibility pass (mock mode): All 7 screens verified at `1440×900` and `390×844` — skip link, modal focus trap + `Escape` restore, `≥44px` mobile targets, `16px` textarea font, `Noto Sans Kannada` on `/compare`, 0 app console errors, 0 hydration warnings, 0 failed requests

---

## Privacy, Safety & Limitations

- Raw audio is transient—never stored by FirstShift in Redis or `localStorage`.
- Learners receive a clear notice before first voice capture and are reminded not to share personal contact details or IDs.
- AI coaching scores are **practice estimates**, not accent tests, certifications, or hiring assessments. Automated transcription and evaluation can occasionally make mistakes; transcripts stay editable and reviewable.
- Local progress is stored in the browser and does not sync across devices.
- Production public deployment requires Upstash Redis credentials and verifying Model API retention settings in your Sarvam workspace.

---

## Project Documents

- [FirstShift-PRD-v1.0.md](./FirstShift-PRD-v1.0.md) — Product requirements, scenarios, rubric, and acceptance criteria
- [FirstShift-System-Architecture-v1.0.md](./FirstShift-System-Architecture-v1.0.md) — Architecture, Sarvam API contracts, security, and cost estimates

---

## License

Copyright (c) 2026 Sharatkumar Naik. **All Rights Reserved.** See [LICENSE](./LICENSE) for details.
