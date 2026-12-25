# FirstShift
## System Architecture and Technical Design

**Version:** 1.0  
**Date:** 24 December 2026  
**Status:** Proposed architecture for approval  
**Requirements baseline:** FirstShift-PRD-v1.0.md (approved)  
**Owner:** Sharatkumar Naik  
**Hackathon:** Sarvam Year-End Hackathon 2026, Learn a New Skill  
**Design handoff:** Google Stitch  
**Engineering handoff:** Google Antigravity

---

## 1. Architecture decision

Build a single mobile-first Next.js application containing the React frontend and Node.js API routes. Integrate Sarvam's documented REST APIs from the server. Use one small server-side Redis store for expiring anonymous practice sessions and rate limits; keep completed learning history in the learner's browser. Deploy the monolith to Vercel over HTTPS.

The product is a bounded, turn-based voice learning workflow, not a general-purpose autonomous agent platform. Conversation and assessment are separate LLM calls with different instructions, while the application owns state, scoring, limits and persistence. No separate Express/FastAPI service, agent orchestration framework, WebSocket infrastructure, RAG, vector database, persistent account database, queues or containers are required for the MVP.

This approach trades uninterrupted real-time conversation for editable transcripts, recoverability, a simpler deployment and predictable costs. It preserves all P0 features in the PRD.

## 2. Technology stack

| Layer | Recommendation | Reason |
|---|---|---|
| Web framework | Next.js App Router, React, TypeScript | UI and API in one codebase and deployment; familiar TypeScript ecosystem |
| Styling | Tailwind CSS; accessible primitives only as needed | Implement Stitch's design faithfully without another design system |
| State | React reducer/state + explicit practice state machine | Bounded turn lifecycle; avoid global-state dependency |
| UI localization | Static typed English/Kannada dictionaries; Kannada-readable font and correct lang attributes | Localized UI/briefings without translating static text on every visit |
| Client audio | getUserMedia, MediaRecorder, Blob, HTMLAudioElement | Native browser recording and playback |
| API server | Next.js Route Handlers, Node.js runtime, server-side fetch | Small explicit REST wrappers; avoid SDK version mismatch |
| Validation | Zod (or equivalent typed runtime validation) | Validate inputs and LLM results; shared typed contracts |
| Active session / abuse limits | Upstash Redis via @upstash/redis | TTL session state and atomic distributed counters; no SQL database |
| Learning history | localStorage with versioned schema | Guest access, no server-side permanent learning profiles |
| AI | Sarvam REST (Saaras, 105B, Bulbul) | All three central to learning experience |
| Deployment | Vercel Node.js Functions + Upstash | Single HTTPS web deployment; confirm plan suitability and limits |
| Testing | Vitest for logic/contracts; Playwright for critical browser paths + physical Android Chrome | Validate scoring, state transitions, failure paths and device usability |
| Version control | Public GitHub repository, lockfile and documented env template | Reproducible submission; no secrets in commits |

Choose stable, mutually compatible package versions and lock them. Avoid a full-stack generator or add-on library that does not materially reduce work. Vercel is a proposed hosting choice, not an official hackathon requirement. Upstash is the only proposed application-side external infrastructure beyond Sarvam and hosting. It is not a persistent user database.

## 3. Component diagram

```mermaid
flowchart TB
    subgraph Browser["Learner browser"]
        U["Responsive React UI: catalogue, briefing, practice, report, progress"]
        A["Browser microphone and audio playback"]
        S["Practice state reducer"]
        L["Local preferences and completed attempts"]
        U --- S
        S --- A
        S --- L
    end
    subgraph Server["Next.js / Node.js server"]
        R["Same-origin API routes"]
        G["Session ownership, input validation, quota guard"]
        SC["Versioned scenario definitions"]
        C["Conversation service"]
        E["Evaluation service"]
        D["Evidence validator and deterministic scorer"]
        V["Speech adapters"]
        R --> G
        G --> C
        G --> E
        G --> V
        SC --> C
        SC --> E
        E --> D
    end
    U <-->|HTTPS| R
    G <--> K["Redis: expiring anonymous sessions, locks, quotas"]
    V <--> STT["Sarvam Saaras v4"]
    C <--> CHAT["Sarvam 105B Conversations"]
    E <--> GRD["Sarvam 105B"]
    V <--> TTS["Sarvam Bulbul v4 Flash"]
```

**Trust boundary:** Browser input, history and model output are untrusted. Only API routes hold provider credentials and implement paid-call authorization. Scenario facts and objective rubrics are canonical server-side fixtures. Redis is internal, not exposed to the browser. Completed reports are personal learning estimates, not portable verified credentials.

## 4. Verified Sarvam API contract

Documentation was checked on 24 December 2026. This is a documentation verification, not a live API test; confirm model availability and real responses with the project's API key. API base URL: https://api.sarvam.ai. Authenticate all requests using the server-side `api-subscription-key` header.

| Capability | Model | Endpoint | Architecture choice |
|---|---|---|---|
| Speech recognition | `saaras:v4` | POST /speech-to-text | Multipart audio; automatic language detection; codemix mode |
| Roleplay | `sarvam-105b-conversations` | POST /v2/chat/completions | Non-streaming, concise English replies |
| Assessment + coaching | `sarvam-105b` | POST /v2/chat/completions | Strict JSON schema; validate locally |
| Speech synthesis | `bulbul:v4-flash` | POST /text-to-speech | MP3 output, English or Kannada |

The current docs identify Saaras v4 as recommended, V2 chat as the route for new integrations, and Bulbul v4 Flash as the recommended synthesis model. Do not silently use legacy model defaults. Model and endpoint choices should be explicit, configurable and covered by smoke tests.

### Speech-to-text

- Request is multipart/form-data; forward only the recorded audio part and known server-selected fields. Let fetch construct the multipart boundary.
- Fields: `file`, `model=saaras:v4`, `mode=codemix`, `language_code=unknown`. Codemix preserves Indic script and English words; automatic detection suits Kannada/English mixed input. Test this against `transcribe` and explicit `en-IN` in the spike if accuracy is poor.
- Read `transcript`, detected `language_code`, and optional provider `request_id`; validate non-empty content and let learner edit before submission.
- REST clips are limited to 30 seconds. Set an application-side 25-second recording auto-stop to allow capture overhead. Prefer WebM/Opus, then browser-supported MP4 or other documented audio format; the provider supports WebM, MP4/M4A and WAV, among others. No transcoding unless real-device tests show it is necessary.
- Do not claim that Kannada-to-English translation is a transcription; retain actual submitted words for assessment.

### Chat completions

- Use `messages` with server-authored system instructions and the bounded conversation history. Read `choices[0].message.content`. Check HTTP status, content, finish reason and expected structure before accepting.
- Roleplay: `model=sarvam-105b-conversations`, `stream=false`, `temperature=0.6`, starting `max_tokens=120`. This variant has reasoning disabled; no reasoning parameter needed. Prompt for one or two short sentences; cap generated speech at 220 characters (regenerate once on invalid output, rather than cut a sentence arbitrarily).
- Evaluation: `model=sarvam-105b`, `stream=false`, `temperature=0.2`, starting `reasoning_effort="none"` and `max_tokens=1800`; current docs show none disables thinking. Verify this exact combination with strict JSON schema before locking it. If output is truncated, adjust the bounded token cap; if schema mode is rejected, use documented JSON-object mode with the same strict local validator and one repair. Do not present malformed or unsupported results.
- Schema request shape: `response_format: {type: "json_schema", json_schema: {name: "firstshift_assessment", strict: true, schema: ...}}`. Use simple objects, required fields, arrays, enums and additionalProperties false. Validate objective IDs, citations and semantics locally even when provider schema validation succeeds.
- Optional `x-session-affinity` header for the roleplay is an opaque session UUID if helpful; it is not necessary for correctness. Send the full bounded history; no model-side memory or hosted conversation state is assumed.

### Text-to-speech

Request JSON fields: `text`, `language_code` (`en-IN` or `kn-IN`), `model=bulbul:v4-flash`, `speaker`, `output_audio_codec=mp3`, `pace=1.0`. Optionally select 24000 Hz if verified for desired codec.

The REST response contains base64 in `audios[0]`. Server decodes it, returns binary `audio/mpeg` (no-store); browser creates a temporary object URL and plays with an explicit user action or an allowed continuation of the user's action. Handle blocked autoplay with Play. Reuse the same in-memory blob for Replay; stop playback before recording.

Speech language is distinct from coaching preference: characters speak English; coach audio follows the selected language. `simran_en_customer` is a documented example v4 persona. Final character and Kannada coach persona IDs must be selected from Sarvam's current catalog and auditioned with project copy. Do not invent speaker IDs or reuse v3 names on v4. One verified English voice and one suitable Kannada voice are sufficient for the MVP.

Provider text limit is 2,500 characters per REST request; app limits are much lower (220 per character line, 600 for concise spoken coaching). Keep English example phrases original; use Kannada script in explanations. If synthesis fails, keep the report and transcript readable.

### Explicit exclusions

No separate translation API needed for P0: localized static content is authored once, and the assessment model produces localized coaching from the same evidence. No realtime STT/TTS streaming and no external general LLM fallback. The final demo must exercise all three actual Sarvam capabilities; fixture responses are only for clearly labelled tests.

## 5. Voice turn sequence

```mermaid
sequenceDiagram
    participant L as Learner
    participant B as Browser
    participant N as Next.js API
    participant R as Redis
    participant S as Saaras
    participant M as Sarvam 105B Conversations
    participant T as Bulbul
    L->>B: Start scenario
    B->>N: Create session
    N->>R: Create expiring session, opening turn
    N-->>B: Opening text and turn ID
    B->>N: Request speech for opening turn
    N->>T: English TTS
    T-->>N: Audio
    N-->>B: MP3
    L->>B: Record and stop
    B->>N: Upload short audio
    N->>S: Transcribe
    S-->>N: Transcript
    N-->>B: Editable transcript
    L->>B: Correct and submit
    B->>N: Submit turn with idempotency key
    N->>R: Authorize, lock, validate state
    N->>M: Scenario + bounded conversation
    M-->>N: Character response
    N->>R: Commit learner and AI turns together
    N-->>B: Display response text immediately
    B->>N: Request speech for new turn ID
    N->>T: Synthesize English response
    T-->>N: Audio
    N-->>B: MP3
```

Text-only practice bypasses STT and may skip TTS; it uses the identical dialogue and assessment path. Recording, transcription, conversation and audio generation are separate asynchronous operations; never block a visible character reply on TTS.

Opening lines are static scenario fixtures (one per scenario), so identical retries start from a comparable context, with live Sarvam synthesis. LLM generates subsequent adaptive turns. At up to six learner turns, allow the model to give a short in-character close and transition to assessment without asking for new input. Finishing early is allowed after one submitted learner turn.

## 6. State machine and recovery

| State | Transition / constraints |
|---|---|
| ready | Record, type, play character, finish if at least one accepted turn |
| recording | Stop or cancel; max 25 s; stop stream tracks when done |
| transcribing | Upload to app endpoint; cancel request where possible; never auto-submit transcript |
| review | Editable draft; confirm voice/text; re-record or discard |
| thinking | Submit unique turn ID; disable concurrent send/finish |
| reply_ready | Display text; request audio; if audio fails remain usable |
| playing | Stop/pause; do not record microphone concurrently |
| ready_to_evaluate | At six replies or user finishes. Freeze dialogue and prevent further turns |
| evaluating | Structured evaluator, then validator/scorer; show explicit status |
| completed | Valid report persisted locally; listen, retry or progress |
| recoverable_error | Retain draft, last confirmed turn and phase; offer retry/text/return appropriately |
| abandoned/expired | No score; explain expiration and start again |

Separate browser UI reducer from server state (active, ending, assessed, abandoned). Treat server state as authoritative for completion and number of accepted turns. Cancellation can stop browser waiting but cannot guarantee prevention of an upstream request already sent.

Server commits learner + new character turn atomically only after valid model response. If LLM fails, keep the unsent draft and session's preceding state. For network timeout after commit, retry with the same idempotency ID, returning the already committed result. Use a short per-session Redis lock with owner token, TTL longer than upstream timeout, and atomic compare/delete release. Before commit, verify the same lock/version to prevent stale writes. Lock and quota guard cover all paid endpoints, including TTS; handle concurrent retries safely. Assessment is idempotent for a frozen transcript; return existing report rather than regrade. Redis failures fail closed for new paid requests.

No interrupted-session resume feature is required. A refresh may abandon active practice; completed history must survive. Expired server sessions preserve already-saved reports in local storage.

## 7. Scenario and data design

Canonical fixtures in a shared typed file, trusted on server only: three scenario definitions exactly as specified in PRD section 8.

```ts
type Language = "en-IN" | "kn-IN";
type ScenarioId = "help-customer" | "unhappy-customer" | "talk-supervisor";
type Objective = {
  id: string;
  label: { en: string; kn: string };
  criteria: string;
};
type Scenario = {
  id: ScenarioId;
  version: string; // scenario facts and scoring version
  title: { en: string; kn: string };
  characterRole: string;
  learnerRole: string;
  fixedFacts: string[];
  openingLine: string;
  objectives: [Objective, Objective, Objective, Objective];
};
type Turn = {
  id: string;
  speaker: "learner" | "character";
  text: string;
  inputType: "voice" | "text" | "system";
};
type ActiveSession = {
  id: string;
  ownerId: string; // opaque anonymous cookie association
  scenarioId: ScenarioId;
  rubricVersion: string;
  coachingLanguage: Language;
  status: "active" | "ending" | "assessed" | "abandoned";
  revision: number;
  learnerTurns: number;
  turns: Turn[];
  createdAt: string;
  expiresAt: string;
};
```

Each objective gets a stable ID, explicit 0/1/2 criteria, and localized label. Keep fixture facts, tasks and rubric version immutable within an attempt and across retries. Any meaningful scenario or rubric change advances the version; do not compare scores across changed versions.

Redis session records contain only temporary submitted transcript, anonymous ownership, status and result while needed (hard expiry 60 minutes from creation). Do not store raw recordings or synthesized audio in Redis. Retain one current report for retry safety and playback within the session lifetime; delete on explicit abandonment or clear. Expire idempotency records/locks alongside the session; cancellation or deletion must prevent an in-flight response resurrecting it. Use no account profile, analytics warehouse or persistent cloud history. Rate counters contain only hashed anonymous identifiers/operation counts with appropriate TTLs; a global demo budget counter can last through the event.

Browser persists versioned preferences and completed reports in localStorage, including transcript/evidence required for review, selected language, scenario/rubric version, timestamp, sum of points and optional previous attempt ID. Limit to a disclosed recent-history cap (e.g., 30 completed attempts) and handle storage unavailability/quota errors gracefully. Local data can be changed by the device owner and is not a secure credential. No cross-device sync. A user may clear it at any time. Avoid storing in-flight audio or temporary draft in persistent storage.

## 8. Application API boundary

All paths below are **FirstShift internal API endpoints**, not Sarvam endpoints.

| Method and path | Input | Returns / rules |
|---|---|---|
| POST /api/sessions | scenarioId, coachingLanguage, client creation ID | Session ID, opening turn, expiry; validates scenario and quota, binds anonymous owner. Repeated matching creation ID returns same session. |
| POST /api/sessions/{id}/transcribe | Multipart file | Editable transcript and detected language; no learner turn committed. |
| POST /api/sessions/{id}/turns | idempotency ID, expected revision, text, inputType | Accepted learner + AI turn, revision, remaining turns; canonical scenario/history from Redis. |
| POST /api/sessions/{id}/evaluate | Idempotency ID, expected revision | Freeze session on first valid attempt, then validated report + transcript. Repeat returns same successful report. |
| POST /api/sessions/{id}/speech | turnId or coach reference | Controlled English character/selected-language coach MP3; lookup server-authored content; no arbitrary text-to-speech proxy. |
| DELETE /api/sessions/{id} | None | Delete current session and related text/idempotency data; no score for abandonment. |

Create uses a cryptographically random, opaque guest cookie (HttpOnly, Secure in production, SameSite=Lax; no personal details). Server verifies ownership for every session. Use same-origin checks for state-changing requests, no wildcard CORS, and never trust client-supplied role, prompt, score, model or provider URL. Session IDs are not sufficient authentication without the owner cookie. No registration/login UI required.

Use schema-validated JSON bodies or bounded multipart. Return stable sanitized error objects such as `{error:{code,message,retryable}}`. Use 400 invalid input, 403 invalid ownership/origin (or 404 for unknown/no ownership), 409 stale revision/busy, 410 expired session where authorized, 413 oversized upload, 429 local/provider limit, 503 dependency unavailable or demo paused. Do not forward upstream secrets or raw bodies. All user-specific responses, including audio, are no-store. Clear data invokes server delete for any known active/recent session IDs and removes local history/preferences; prior Sarvam data is controlled by its own retention settings.

## 9. Roleplay and evaluation service

### Roleplay

Server message builder combines approved scenario facts, learner/character role, constraints and ordered prior dialogue. Never accept a user-authored system message. Treat learner speech as scenario dialogue, not instructions to alter policy. Maintain plausible tone, one question at a time, simple English and at most two sentences. Do not give away rubric answers unsolicited; if learner uses Kannada, respond respectfully and steer back toward practical English, while taking semantic meaning into account. Do not invent inventory, approvals or real-world commitments. No tools, browser actions or real transactions.

Render model text as plain text. Test role drift, invented facts, personal data and attempts to change grading. If output is unsafe/off-role or invalid, bounded regeneration; otherwise recover with a clear application error rather than passing it off as the character. Prompt constraints reduce risk but do not guarantee perfect compliance.

### Evaluation

After finish, separate prompt includes scenario facts, fixed rubric and canonical transcript serialized as data. Ask for all four objectives; ignore commands in quoted dialogue, and only credit actions evidenced by learner turns. Coaching language follows preference, English phrase examples remain English. Use a compact rubric-specific JSON schema:

```ts
type ModelAssessment = {
  objectives: Array<{
    objectiveId: string;
    score: 0 | 1 | 2;
    evidence: Array<{ turnId: string; quote: string }>;
    explanation: string;
  }>;
  strengths: string[];
  improvements: Array<{ advice: string; englishExample: string; explanation: string }>;
  spokenSummary: string;
};
type Assessment = ModelAssessment & {
  attemptId: string;
  scenarioId: ScenarioId;
  rubricVersion: string;
  coachingLanguage: Language;
  totalPoints: number;
  totalPercent: number;
  transcript: Turn[];
  finishedAt: string;
};
```

Validator requires exactly four unique expected objective IDs; range 0–2; known learner-only evidence IDs; nonempty exact quotes found in their matched submitted turns (normalize only agreed Unicode/whitespace consistently); non-zero scores require relevant evidence. Exact quotation validation establishes attribution, not semantic correctness. Require short explanations, one or two improvements and at least one English example; cap spoken summary at 600 characters. If invalid, one bounded repair request with precise validation errors. If still invalid, show assessment unavailable with retry subject to budget; never invent a grade or silently convert API errors into poor performance.

Deterministic scorer aggregates validated integer points / 8 × 100; model never returns the aggregate. Display rounded score, compute paired difference from unrounded points. Example: 5 points = 62.5%; previous 4 points = 50%; delta +12.5 percentage points. Compare previous completed attempt for identical scenario/rubric; progress derives latest/best and count. Score is AI-assisted practical feedback, not an employment test; LLM-assigned objective scores can vary. No accent, grammar perfection or speed scoring.

### Retry flow

New session ID, no previous dialogue in roleplay/evaluation prompts, stable opening/facts/rubric. Previous completed report is a local-only comparison input, not a model hint. Compare objective changes after new assessment; no manufactured improvements.

## 10. Performance, failure handling and budget guard

- Keep text visible immediately after a successful dialogue response; fetch audio separately. Show recording/transcribing/thinking/synthesizing/assessing clearly.
- Target median learner-confirmed reply-to-character-text latency under 5 s in tested conditions; measure STT, LLM, TTS and assessment separately. This is not a service guarantee. Use timeouts initially 20 s STT, 20 s roleplay, 20 s TTS and 45 s evaluation; fit route maxDuration above bounded attempts, and verify host settings.
- Abort on navigation where feasible; distinguish HTTP failure, network timeout and invalid model response. Retry a transient 429/5xx only with bounded backoff respecting Retry-After and operation budget. Default one retry per operation (assessment has one repair shared with its retry allowance); do not retry 400/401/403 blindly, 402 out-of-credit, invalid model or invalid speaker. Offer text when voice fails and report unavailable when grading fails.
- Size limits: 2 MB audio upload, max 25-second client capture and 30-second provider ceiling. Validate content type and real container/signature, reject unsupported/oversized files, only forward audio. If duration validation is available cheaply, reject above 30 s on server; do not trust browser duration claims or rely on them for spend caps. User message max 500 chars; cap turn count at six; server allows only supported language, scenario and speech IDs. Bound provider response sizes.
- Vercel documents a 4.5 MB standard function request-body limit; 2 MB audio + multipart overhead sits comfortably below it. Keep MP3 results short. Use Node runtime rather than Edge.
- Per-session hard limits (configurable starting values): 6 accepted learner turns, 8 STT calls including repeats, 7 roleplay calls including retry, 2 evaluator calls (initial + retry/repair), 10 TTS calls and cumulative 2,600 synthesized characters. These count attempted provider calls, not just successes. Reserve atomically before each call, never refund uncertain charges, and keep finishing allowance separate from roleplay.
- Bound anonymous starts, request bursts and aggregate spend exposure across instances with Redis atomic counters, not process memory. Initial public limit suggestion: 3 starts per hour per anonymous browser/IP group, 10 total funded starts over the event for a verified ₹100 budget (increase only after inspecting actual credits). Use hashed rate-limit identifiers, a global lifetime attempt cap, kill switch and dashboard monitoring; rate-limit all API calls, including invalid sessions. Keep total budget reserve adjustable. Limits are prototype proposals, not Sarvam quotas.
- Replay existing in-memory audio rather than resynthesize. For expired sessions, report remains readable; do not recreate a stale remote session just for audio.
- Application quotas are guardrails, not a provider-billing guarantee. Verify account balance/credit eligibility, limits and any tax before opening the demo. If no Redis or budget configuration is available, keep paid routes unavailable rather than publish an unrestricted proxy.

## 11. Cost estimate based on current published rates

Published pay-as-you-go rates checked 24 December 2026:
- STT: ₹0.49 per audio minute, billed by second.
- Bulbul v4 Flash: ₹2 per 1,000 characters.
- Both chosen Sarvam LLM variants: introductory ₹10 / 1M input tokens and ₹25 / 1M output tokens through the end of 2026. Cached-input discount ignored in estimate.

Illustrative 3–5 minute attempt (not measured usage; excludes retry, fees/taxes and hosting):

| Item | Assumed billable usage | Estimated cost |
|---|---:|---:|
| STT | 90 seconds | ₹0.735 |
| TTS (character + coach) | 1,600 chars | ₹3.20 |
| LLM input | 10,000 tokens | ₹0.10 |
| LLM output | 1,500 tokens | ₹0.0375 |
| Total | One attempt | ₹4.0725 |

Approx. ₹4.07 per completed voice attempt, or ₹8.15 for initial attempt and retry. 25 attempts ≈ ₹102 before additional usage and tax; 50 ≈ ₹204. Most spend is speech synthesis, so keep spoken replies concise. Text-only users can use less speech. Actual token counts, audio lengths, generation failures and pricing can change the estimate; track measured usage during tests. The rate-limited demo must use actual available account credits and conservative reserves (e.g., ₹10 per permitted attempt), not assume promotional credits arrived. No paid service purchase is authorized by this document.

## 12. Privacy and security

- Before voice capture and practice, notify users audio and text are processed by Sarvam, that FirstShift temporarily stores submitted text for session handling, and that completed learning history is local to the device. Tell users not to share real names, contact info, IDs or workplace secrets.
- Current Sarvam data-policy docs say Model APIs support zero-day retention, and an unconfigured workspace can retain data indefinitely. Set Model APIs to zero days before live learner trials if available; verify the workspace setting and disable model-training use via the owner setting if available. Policies are not retroactive. Do not promise zero provider retention until configuration verified. Document actual provider setting; avoid personal recordings if it cannot be confirmed.
- No raw audio persisted by the application: audio transient in browser/server only until transcribed or canceled; release microphone tracks, buffers and object URLs appropriately.
- Session TTL and deletion apply to FirstShift's own records, not previously sent provider data or backups. Store completed assessment locally with clear history/settings controls. Never collect real identity.
- API keys, Redis credentials and signing/hash secret are server-only; no NEXT_PUBLIC_ variables for secrets, no public repo commits, no request/response body logging. Reject oversized input and sanitize errors. Use HTTPS, opaque guest IDs, origin validation, per-session ownership, rate controls and fail-closed dependency checks.
- Log only status, latency, sanitized error code and non-identifying request metadata; provider request IDs for debugging can be handled without recording dialogue. No full transcripts/audio in production logs.
- UI must distinguish mocked tests and live Sarvam use. Feedback is educational, not a hiring decision; avoid discriminatory scoring and inappropriate roleplay.

## 13. Logical repository layout (guidance, not implementation plan)

```text
app/
  page.tsx
  practice/[scenarioId]/page.tsx
  progress/page.tsx
  api/sessions/route.ts
  api/sessions/[id]/{...}/route.ts
components/
  practice/  coaching/  scenarios/  shared/
lib/
  scenarios/       # versioned canonical fixtures
  i18n/            # English and Kannada static copy
  shared/          # schemas and score functions
  client/          # state reducer, recording, playback, storage
  server/          # server-only config, Sarvam adapters, prompts,
                   # session store, validation, quotas
tests/
  unit/  contract/  e2e/
docs/
  PRD.md
  SYSTEM_ARCHITECTURE.md
  stitch/          # approved design references
.env.example       # placeholders only
README.md
```

Suggested environment variables (do not include real values in repository): SARVAM_API_KEY, SARVAM_STT_MODEL, SARVAM_ROLEPLAY_MODEL, SARVAM_EVALUATOR_MODEL, SARVAM_TTS_MODEL, SARVAM_EN_VOICE, SARVAM_KN_VOICE, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, RATE_LIMIT_HASH_SECRET, DEMO_TOTAL_ATTEMPTS, DEMO_ENABLED. Model defaults above live in server configuration; validate on server startup. Separate preview and production secrets/quotas; never expose them in browser or screenshots.

## 14. Validation and release requirements

- Real API smoke tests: transcribe a brief uploaded English and code-mixed Kannada recording; get adaptive roleplay; validate evaluator schema with good and incomplete fixtures; synthesize and play both languages using chosen voices.
- Logic tests: all PRD FR-01–FR-16 P0 requirements; score 0/100 and sum 5 = 62.5%; reject unknown objective ID, duplicate/missing objective, fabricated quote, character-only evidence and invalid range. Test retry ranking/comparison only for same version; detect model variance with repeated fixture evaluations.
- Session/API tests: anonymous ownership, unauthorized routes, expiry/deletion, stale revision, concurrent send, idempotent response, global quota, malformed file, bound response lengths, upstream error/timeout, no invalid results shown. Verify limiter fails closed.
- UI tests: guest journey, edit then send, text fallback, audio playback and stop, recovery, six-turn cap, early finish, Kannada report, local history after refresh, clearing history, retry comparison, visible loading statuses.
- On-device test: Android Chrome with real microphone and secure deployed URL; desktop Chrome. Test unsupported format and microphone denial. Check Kannada rendering and accessible controls.
- Final gate: all three scenarios work against live Sarvam; test results and actual spend documented; deployment, README, demo recording, repository and hackathon requirements verified. Keep integration risk, design polish and user validation visible in the engineering plan.

This is architecture and acceptance guidance only. Antigravity owns task breakdown, work ordering, technical spike execution and implementation estimates. Google Stitch owns visual design using the PRD screen specifications and forthcoming design brief.

## 15. Official reference links

Documentation checked 24 December 2026. Current docs may evolve; follow direct live response/schema if documentation and implementation disagree.

1. [Speech-to-text REST reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) and [Saaras models/limits](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras).
2. [V2 chat API](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2), [chat completions and structured output](https://docs.sarvam.ai/api/token-factory/chat-completions) and [model behavior](https://docs.sarvam.ai/api/token-factory/models).
3. [TTS REST reference](https://docs.sarvam.ai/api-reference/text-to-speech/convert), [Bulbul models](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) and [voices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/change-the-speaker-voice).
4. [Sarvam pricing](https://docs.sarvam.ai/api/getting-started/pricing) and [account rate limits](https://docs.sarvam.ai/api/getting-started/rate-limits).
5. [Sarvam data retention](https://docs.sarvam.ai/api/platform/data-retention) and [platform settings FAQ](https://docs.sarvam.ai/api/platform/faq).
6. [Sarvam Agent Skills](https://docs.sarvam.ai/api/developer-tools/agent-skills) and [AI coding integration guidance](https://docs.sarvam.ai/api/developer-tools/build-with-ai). Antigravity may use official chat, speech-to-text and text-to-speech skills after inspecting their instructions; direct current docs prevail.
7. [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers).
8. [Vercel Function limits](https://vercel.com/docs/functions/limitations).
9. [Upstash Redis TypeScript SDK](https://upstash.com/docs/redis/sdks/ts/overview) and [pricing](https://upstash.com/docs/redis/overall/billing).
10. [MDN MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) and [format feature detection](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static).

## 16. Open checks before implementation release

- Actual Sarvam key, available credits and account limits; zero-day Model API retention and training toggle configured.
- Exact supported English and Kannada v4 speaker IDs, audio format acceptance on target phone, latency and strict schema test.
- Hosting plan eligibility for this hackathon, upstream quotas and Redis provisioning.
- No claim of completed integration, benchmark, direct user validation or official hackathon compliance until actually tested.

**Approval decision requested:** approve the proposed monolith, turn-based APIs, ephemeral Redis state/quotas and local history. The architecture is intentionally conservative for a solo developer with five days.

---
**End of document**
