# FirstShift
## Product Requirements Document (PRD)

**Version:** 1.0  
**Date:** 24 December 2026  
**Status:** Product baseline approved; detailed requirements proposed for review  
**Owner:** Sharatkumar Naik (solo developer)  
**Competition:** Sarvam Year-End Hackathon 2026  
**Track:** Learn a New Skill  
**Delivery window:** 25–29 December 2026, with final submission buffer subject to official rules  
**Design:** Google Stitch  
**Implementation planning and development:** Google Antigravity

> Your first day shouldn't be your first practice.

---

## 1. Executive summary

FirstShift is a mobile-first, voice-first workplace communication trainer for first-time frontline workers in India. The learner rehearses realistic English-language workplace interactions with an adaptive AI character, receives actionable coaching in Kannada or English, and retries the same scenario to observe improvement.

The product teaches workplace communication through practical tasks instead of judging the learner primarily on grammar, accent or fluency. For the hackathon, the experience is deliberately limited to one industry (retail), three scenarios and two languages.

**Value proposition:** Practise in the language your job requires. Learn in the language you understand.

**Core job to be done:** When I am preparing for my first job, help me practise situations I may encounter at work, without the pressure of making mistakes in front of other people, so I know what to say and do on my first day.

## 2. Problem and evidence

First-time job seekers may have qualifications but limited opportunities to rehearse customer interactions, complaint resolution and communication with supervisors. Learners with regional-language educational backgrounds may face an additional barrier when practising in English.

Phase 1 secondary research identified employability and communication training as relevant needs, and existing products such as Yoodli, Cuebo and Wadhwani JobReady/JobRise show that AI roleplay and workplace skills training are established categories. These observations support the problem hypothesis but do not establish product-specific demand, market exclusivity or improved employment outcomes. Validate those hypotheses with user testing rather than making unverified claims.

**Differentiation hypothesis:** Combine short first-day retail simulations, English practice, Kannada coaching, evidence-based task evaluation and a measurable retry loop. The experience must not become a generic chatbot, accent scorer or interview coach.

## 3. Target audience

| Audience | Need | Priority |
|---|---|---|
| ITI/vocational students and diploma graduates in Karnataka | Practise first-job conversations in a supportive environment | Primary |
| First-time retail workers | Rehearse customer and supervisor interactions | Primary |
| Other frontline industries and language communities | Work-specific coaching | Post-MVP |
| Training institutions and employers | Structured workplace-readiness training | Post-MVP |

Illustrative persona: Kiran, 21, an aspiring retail worker who understands basic English and prefers Kannada explanations, but struggles to respond spontaneously. This is a hypothetical design persona, not an interview participant.

## 4. Product objectives and success criteria

### Objectives
- Make realistic workplace practice accessible without requiring a tutor or employer.
- Help learners identify specific actions that make workplace conversations effective.
- Demonstrate observable improvement on a repeated scenario.
- Make Sarvam speech and language capabilities essential to the learning loop.

### Prototype validation targets (not achieved results)

| Metric | Target | Measurement |
|---|---|---|
| End-to-end completion | At least 80% of 3–5 recruited learners | Learners who complete one scenario and see feedback without facilitator intervention / learners starting |
| Practice length | Approximately 3–5 minutes | Median active session time; exclude onboarding and review |
| Retry improvement | Aim for +20 percentage points | Average paired score difference for learners completing first attempt and retry of the same scenario |
| Feedback usefulness | At least 4/5 on average | Ask learners to rate whether coaching tells them what to do differently |
| Voice experience | Complete all three scenarios with real Sarvam API calls | Manual end-to-end test with representative English/Indian-English speech |
| Reliability | Graceful recovery from common failures | Verify denied microphone, failed transcription, failed generation, failed synthesis and interrupted requests |

Use a small convenience sample if available. Report actual counts, raw paired scores and limitations. Do not treat repeat-scenario improvement as proof of long-term learning or employability. If fewer than three participants are available, report the actual sample, not invented results.

## 5. Scope and priorities

**P0 — required for submission (Must ship):**
1. Guest onboarding and preferred coaching language selection: Kannada or English.
2. Scenario catalogue with three retail situations and learning objectives.
3. Scenario preparation with optional bilingual instructions.
4. Voice-first, turn-based roleplay with a text input alternative.
5. Adaptive AI character powered by Sarvam STT, LLM and TTS.
6. End-of-session objective-based assessment with feedback and evidence.
7. Bilingual coaching, including a listen option.
8. Retry of the same scenario with consistent rubric and score comparison.
9. Local attempt history and a simple progress summary.
10. Error states, accessibility essentials, privacy notice, API key protection and a deployable public demo.

**P1 — only after P0 works:** Context-sensitive hints during practice; optional playback speed if supported; transcript review and export; extra polish, animation and onboarding improvements.

**Out of scope:** Accounts and authentication, remote user databases, payments, certificates, employer dashboards, institutional reporting, multiplayer, a full course curriculum, extra industries/languages, real-time full-duplex conversation, avatar animation/lip sync, pronunciation or accent grading, image/video generation, job recommendations, job placement and employment screening.

The first release is a free hackathon prototype. Public access is subject to API limits and safe usage controls.

## 6. Primary experience

### Learning loop
1. **Prepare:** Choose a scenario, understand the character, context and desired outcomes in the selected coaching language.
2. **Practise:** Hear the AI character's opening line; speak or type a reply. Repeat turn-by-turn.
3. **Evaluate:** End the session and receive objective-level results grounded in learner messages.
4. **Learn:** Read or listen to specific examples of how to improve, with English practice phrases explained in Kannada when selected.
5. **Retry:** Start a fresh conversation under the same scenario and rubric. Compare scores and objective outcomes against the previous attempt.

### Primary journey
Landing → language selection / scenario library → scenario briefing → microphone permission or text entry → character conversation → session finish → coaching report → retry → comparison and progress.

A returning visitor can go directly to the scenario library or local progress. Microphone permission is requested only when the learner chooses voice input. No signup is necessary.

### Language behavior
- AI character speaks English in the practice conversation.
- English speech is the default; support practical Indian English and code-switching where transcription permits.
- Learners may use Kannada when stuck; the character should clarify or guide them back toward an English response without ridicule.
- Coaching, instructions and explanations follow the user's selected language, but actual English phrases and transcript excerpts remain in their original language alongside any explanation.
- Use human-readable Kannada script, not exclusively transliterated Kannada. Essential UI controls should be understandable in both supported languages.
- Do not pretend transcription, translation or speech quality is perfect. Let the learner correct a transcript.

## 7. Functional requirements and acceptance criteria

| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| FR-01 | Guest access / coaching language | P0 | First-time visitor can select Kannada or English and reach scenario catalogue without account; can change language later without losing local progress. |
| FR-02 | Scenario catalogue | P0 | Three selectable cards show role, difficulty, estimated duration and completion status; each opens the appropriate briefing. |
| FR-03 | Scenario briefing | P0 | Shows context, character, learner role and four objectives; a learner can begin or return. Practice transcript starts empty except for opening line. |
| FR-04 | Voice turn input | P0 | Learner explicitly starts/stops recording, sees recording status and can cancel. Recording is submitted to Sarvam STT; transcript is readable and editable before sending. |
| FR-05 | Text alternative | P0 | Learner can type a reply regardless of microphone support, permissions or STT availability; text and voice turns participate equally in evaluation. |
| FR-06 | Adaptive character | P0 | Sarvam LLM responds in the role and adapts to preceding turns and scenario facts; AI cannot claim actions unsupported by the scenario. No generic motivational monologue in roleplay. |
| FR-07 | Character speech | P0 | Character replies and opening line can be played using Sarvam TTS. Playback can be stopped; text remains available if synthesis fails. |
| FR-08 | Turn state and session control | P0 | Clearly indicate ready, recording, transcribing, reviewing, AI thinking, playing, error and complete states. Prevent duplicate submissions while processing; allow cancellation where feasible. Learner can finish after at least one submitted reply or abandon without score. |
| FR-09 | Bounded session | P0 | Default maximum six learner replies; learner can finish earlier; at the limit, transition to evaluation. Target short replies and roughly 3–5 minutes without enforcing a rushed timer. |
| FR-10 | Objective assessment | P0 | Final report contains four scenario-specific objective outcomes, evidence from learner turns and a reproducibly computed total; missing or unsupported evidence cannot receive full credit. |
| FR-11 | Actionable coaching | P0 | Report shows strengths, one or two prioritized improvements and at least one usable English example phrase with explanation in preferred language. Coaching is supportive and specific to the session. |
| FR-12 | Spoken coaching | P0 | Learner can initiate playback of concise coaching in selected language using Sarvam TTS; text stays available. |
| FR-13 | Retry | P0 | Retry starts a new attempt with the same scenario, objectives and rubric, without carrying over prior dialogue; after finishing, compare with preceding completed attempt. |
| FR-14 | Progress | P0 | Completed assessments persist locally across refresh; display attempt count, latest/best score per scenario and paired change for a retry. Empty state explains how to start. |
| FR-15 | Privacy controls | P0 | Provide brief notice before first voice capture; no persistent raw audio by default; allow clearing local session history and settings with confirmation. |
| FR-16 | Recoverable failures | P0 | Provide clear error and retry action for microphone, STT, LLM and TTS failures. Keep draft/transcript during recoverable errors; preserve completed reports. Never fabricate assessment or synthesize a fake success state. |
| FR-17 | Practice hint | P1 | On request, reveal a short useful English phrase or coaching hint; do not answer the roleplay for the learner. Track if hints used when comparing attempts. |

## 8. MVP scenario specifications

Each scenario has one AI character, one explicit learner role, fixed facts and four weighted objectives. The character may adapt its wording and emotional response but must not change the core task or contradict scenario facts. These proposed scenarios are product fixtures, not real customers or workplace policies.

### Scenario A — Help a customer (Beginner)
**Setting:** Electronics retail store. **Character:** Customer seeking affordable wired earphones. **Learner:** New store assistant.

Fixed facts: The customer has a ₹500 budget, wants wired earphones for everyday use, and the simulated store has a compatible ₹399 option. Do not invent additional inventory or warranties.

**Objectives:**
1. Greet politely and invite the customer to explain the need.
2. Clarify a relevant requirement such as budget or intended use.
3. Recommend the suitable available option using the stated facts.
4. Confirm the customer's next step or offer further help.

### Scenario B — Handle an unhappy customer (Intermediate)
**Setting:** Retail returns counter. **Character:** Frustrated customer with a faulty item. **Learner:** Frontline associate.

Fixed facts: Item was purchased yesterday; customer has receipt; a supervisor must authorize refund or exchange. Do not promise unauthorized outcomes.

**Objectives:**
1. Acknowledge the issue calmly and respectfully.
2. Ask for relevant information about the item and receipt.
3. Explain an appropriate next step consistent with policy (supervisor authorization).
4. Set a reasonable expectation and confirm the customer understands.

### Scenario C — Communicate with a supervisor (Advanced)
**Setting:** Retail store floor before a busy period. **Character:** Shift supervisor. **Learner:** New employee.

Fixed facts: A product shelf is empty, remaining stock has not been verified and the supervisor must decide next action. Do not invent stock counts.

**Objectives:**
1. Clearly report the issue.
2. Explain known facts and distinguish uncertainty.
3. Suggest a sensible next step or ask for guidance.
4. Confirm the assigned action or expected follow-up.

## 9. Evaluation and learning design

### Scoring rubric
Use the same scoring scale for all four objectives within an individual scenario:
- **0 — Not demonstrated:** Missing, incorrect or contradicted by learner's actual response.
- **1 — Partly demonstrated:** Relevant attempt that is incomplete or insufficiently clear.
- **2 — Demonstrated:** Satisfies the practical objective with adequate evidence.

Each objective has equal weight. Total score (%) = sum of the four scores / 8 × 100. Display to the nearest whole percent; calculate score deltas from unrounded totals. Score is a coaching estimate, not a validated certification.

### Evaluation contract
- Evaluate only submitted learner turns; do not award credit for actions the AI character performed or suggested.
- Each objective must return: objective ID, score (0/1/2), evidence turn ID(s), short exact learner quote where applicable, and explanation.
- Validate shape and score ranges; reject nonexistent turn IDs or fabricated quotes. A score of 1 or 2 requires grounded evidence. An objective without demonstrated evidence receives 0.
- Compute the numeric total outside the LLM; never trust a model-produced aggregate.
- English grammar, accent, word count and speech speed are not independent grading factors. Minor errors are not penalized if intent and task completion are clear.
- Include a short note that transcription and AI evaluation may be imperfect; show transcript so the learner can identify misunderstandings.
- Feedback should explain what was missed, why it matters, and what the learner could say next time. Do not shame the learner or make employment decisions.

### Comparison rules
- Compare only completed attempts for the same scenario and rubric version.
- Show previous score, new score and signed difference in percentage points, with a neutral explanation for no change or decline.
- Show which objectives improved, stayed the same or need work.
- Keep the scenario facts and rubric stable between attempts; adapt dialogue naturally without changing task difficulty. On P1 hint use, label comparisons with assistance if applicable.
- Do not compare unrelated scenarios as a direct improvement metric; use best/latest scores in progress view.

## 10. Sarvam AI product integration requirements

| Capability | Product use | Failure behavior |
|---|---|---|
| Speech-to-text (Saaras) | Transcribe learner audio into editable text | Preserve recording in transient memory if needed for retry, or switch to typing. |
| Sarvam LLM | Role-conditioned conversation and structured post-session evaluation/coaching | Retry boundedly, preserve submitted turn and do not duplicate it; clearly mark unavailable evaluation. |
| Text-to-speech (Bulbul) | English character speech and Kannada/English coaching | Keep readable text and offer replay/retry. |

All three must be demonstrated using real Sarvam APIs in the final end-to-end test. API model identifiers, supported input/output formats, language codes, authentication, quotas and prices are to be verified against official documentation during architecture and implementation. Do not include an API key in client code, public repository, screenshots or logs. Mock data is allowed during development only, clearly identified and not presented as live AI in the final demo.

## 11. UI/UX handoff for Google Stitch

### Design intent
A friendly, credible mobile learning experience that feels like rehearsing a shift, not using a chat assistant or corporate LMS. Design around an approachable roleplay character, clear objectives, voice controls and constructive coaching. Visual direction and component styling will be defined in the separate Stitch brief.

### Essential screens
| Screen | Primary action | Essential content / states |
|---|---|---|
| Landing and onboarding | Start practice | Product promise, choose language, concise voice privacy notice |
| Scenario library | Select scenario | Three scenario cards, difficulty and duration, progress entry |
| Briefing | Start conversation | Role, character, context, objectives, permission explanation |
| Practice room | Record or type reply | Character, active scenario, transcript, microphone control, review/correct/send, playback, turn status, finish; recording/loading/failure/empty states |
| Coaching report | Review and retry | Score, four objective statuses, evidence, useful English phrases, coaching language and listen |
| Retry comparison | Continue practice | Before/after, objective-level change, next practice action |
| Progress / settings | Resume or change preference | Local attempt history, latest/best scores, language selection, clear data confirmation |

### Interaction and accessibility
- Mobile-first layout; desktop uses available width without making the reader scan excessively.
- Large and clearly labelled tap targets, visible focus, readable Kannada and English, sufficient contrast and keyboard operation.
- Pair audio with readable transcript and every icon-only high-impact action with an accessible label.
- Use explicit microphone permission and recording indicators. Never automatically start recording.
- Allow users to pause/stop audio and practise via text; avoid forced autoplay and instruction conveyed only by sound or color.
- No mandatory signup, decorative badges, false testimonials, placeholder enterprise metrics or distracting gamification.

Stitch should design these flows and relevant interaction states. It is not responsible for backend architecture, API integration or implementation planning.

## 12. Information and data requirements

The PRD defines logical records, not database technology:
- **Scenario:** ID, title, fixed facts, roles, difficulty, objectives, rubric version, briefing localized strings.
- **Session:** Attempt ID, scenario ID, selected coaching language, start/end time, state, turn sequence.
- **Turn:** Stable ID, speaker, submitted text, input type; audio is transient.
- **Assessment:** Attempt ID, per-objective score, evidence IDs/quotes, total computed score, coaching text, example phrases, prior attempt reference when available.
- **Preferences:** Coaching language and notice acknowledgement.
- **Progress:** Completed assessments stored locally, derived from attempt history.

Store only data necessary for the learning experience. Do not ask for name, phone, government ID, employer or other personal information. Tell users their submitted speech/text may be sent to Sarvam for processing; do not claim third-party retention policies before verification. Local history is not cross-device synced and may disappear if browser storage is cleared. Do not persist raw audio by default; do not include conversation contents in ordinary operational logs. Document verified provider-side handling separately.

## 13. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Keep learner informed during remote operations; target median response-to-text within 5 seconds under tested conditions, with an explicit processing state and sensible timeout. Treat as a goal, not a guarantee. |
| Reliability | Bounded retries and request timeouts; prevent double-send; handle page refresh with clear recovery/abandon behavior. P0 does not require interrupted-session resume. |
| Cost control | Enforce per-turn input/audio limits, limited session turns, bounded LLM output, and server-side abuse/rate controls appropriate for the public demo. Verify budget and provider quotas before public release. |
| Security | Server-side secret handling, validated user inputs/uploads, reasonable size limits, no executable rendering of model output, and minimal exposed data. |
| Safety | Maintain respectful roleplay and feedback. Treat requests to break role or change grading as untrusted learner content; reject abusive output and avoid unsafe or discriminatory employment guidance. |
| Accessibility | Keyboard/touch navigation, accessible labels, text fallback, visible statuses, contrast and legible English/Kannada text. |
| Compatibility | Prioritize current Android Chrome and desktop Chrome; test microphone on a real mobile browser over HTTPS. Other browsers best effort. |
| Deployment | Publicly accessible HTTPS demo, documented setup, required environment variables, and explicit handling when provider services are unavailable. |

## 14. Acceptance test matrix

| Test | Pass condition |
|---|---|
| First visit | Guest can choose Kannada and start Scenario A without signup. |
| Genuine voice loop | Record English reply, receive editable real STT transcript, submit, receive relevant LLM character response and hear real TTS. |
| Alternate language | Kannada coaching explains English examples and can be played; switch to English coaching works. |
| Complete all three scenarios | Each produces the expected unique four-objective report based on its own facts. |
| Strong vs incomplete attempts | Strong staged transcript earns higher score; incomplete or fabricated evidence does not receive unearned points. |
| Score integrity | All-zero = 0%; all-two = 100%; a sum of 5 = 62.5% internally; reported rounded total consistent. |
| Retry | Same scenario starts fresh; completed retry displays correct paired change and objective differences. |
| Failure recovery | Denied microphone, API failure, invalid assessment response, missing TTS and double-send do not cause dead ends or fake reports. |
| Persistence and removal | Completed history survives refresh; clear-data confirmation removes local history. |
| Real mobile usability | Android Chrome records and plays audio; core controls fit viewport and text alternative remains usable. |
| Public deployment | Secrets absent from client bundle/repository, demo reachable over HTTPS, rate/size controls tested. |

## 15. Release gates and hackathon deliverables

This section defines outcomes, not an implementation plan. Antigravity owns sequencing, technical decomposition, estimates and execution.

- **Core proof gate:** One complete genuine voice conversation using all three Sarvam capabilities, followed by an assessment.
- **MVP gate:** Three complete scenarios; bilingual feedback; retry comparison; local history; basic recovery and mobile usability.
- **Submission gate:** Public demo and README, documented architecture and Sarvam integration, genuine screenshots/demo recording, test evidence with limitations, public repository and required hackathon submissions.

Confirm current official submission instructions, dates, platform and eligibility via the official hackathon channels. Do not claim registration points, ranking, budget entitlement or submission completion until verified. Aim to reserve the final development day for testing and demo polish.

## 16. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Voice API latency or unreliable audio formats | Verify API compatibility early; turn-based push-to-talk; text fallback. |
| Inconsistent or biased AI assessment | Fixed task rubric, evidence validation, deterministic score aggregation, test transcripts. |
| Kannada/English code-switching quality | Editable transcript; explicit language settings and graceful correction. |
| Competition from existing roleplay platforms | Keep first-shift retail focus; show practical improvement and native-language coaching. |
| Time pressure for solo developer | P0 only; one reusable scenario engine; skip optional features until core is stable. |
| Public API misuse or unexpected expense | Rate and size caps, session limits, protected credentials, verify quotas and consider demo access limits. |
| Limited direct user validation | Recruit a few representative learners where possible; report sample size and limitations honestly. |

## 17. Open decisions for architecture and design

The direction is approved; these details still require verification or final specification:
1. Sarvam model versions, supported language/audio settings, limits and costs.
2. Deployment provider and framework; server-side API boundary and storage implementation.
3. Visual identity and interaction treatment, to be produced by Google Stitch.
4. Availability of representative learners and official hackathon rubric/submission details.

**Handoff:** Use this document as the requirements baseline alongside the forthcoming system architecture and Stitch designs. Antigravity should produce the implementation plan from these approved inputs, identify conflicts or high-risk assumptions before coding, and treat every P0 acceptance criterion as a release requirement.

---
**End of document**
