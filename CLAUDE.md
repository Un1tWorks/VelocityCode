# STAGEPLAY — Project Memory for Claude Code

> **Purpose:** Persistent product and engineering context for every developer and AI coding assistant working on STAGEPLAY.
> **Event context:** HACKSTAGE 2026, Bucharest, Romania.
> **Product naming:** The source specification names the app **STAGEPLAY** and the event **HACKSTAGE 2026**. Keep STAGEPLAY as the product name unless the team captain explicitly confirms a rename.

## 1. Product in one sentence

**STAGEPLAY is an AI-powered, B2B sponsorship activation platform that turns passive event sponsorship into interactive, measurable audience engagement.** Organizers and brands create campaigns; fans join instantly by QR code, take part in an activity, and can unlock a reward; sponsor staff verify redemptions; organizers and sponsors see campaign results.

STAGEPLAY is not just a quiz or a QR-code game. Its value is the complete, reusable journey:

**Campaign creation → QR entry → fan participation → live event interaction → reward unlock → verified redemption → campaign reporting.**

## 2. The problem and the value

Traditional event sponsorship often produces visibility (logos, banners, screens, booths) without proving that attendees actively engaged with the sponsor. Booth traffic and meaningful interactions can be difficult to measure, while one-off activations are costly to rebuild for each event.

- **Organizers** get a reusable sponsor activation product, more value to offer sponsors, and measurable campaign reporting.
- **Sponsors / brands** turn exposure into participation, encourage booth visits, distribute rewards, and measure engagement and verified redemptions.
- **Fans** get a quick, entertaining activity, friendly competition, and the chance to unlock a reward without installing an app or completing a lengthy registration.
- **Experiential agencies** can reuse and manage campaigns for multiple clients instead of building each activation from scratch.

Do not claim that QR codes, quizzes, or leaderboards are unique. The intended differentiation is the integrated, repeatable system connecting digital participation to a real-world sponsor activation and verified reward redemption. This positioning is a hypothesis to validate, not a proven competitive advantage.

## 3. Users and interfaces

Build one platform with a shared backend and four purpose-specific interfaces:

1. **Organizer dashboard (web):** create and configure events, sponsors, and campaigns; generate/review AI content; activate campaigns; generate QR codes; monitor activity and analytics.
2. **Fan experience (mobile-first web):** open a campaign from a QR/link; join as a guest; understand the activity; play; submit a score; view progress/leaderboard; unlock and display a reward QR. No native app is required for the MVP.
3. **Stage display (large-screen web):** show campaign branding, join QR, participation count, leaderboard, team scores, or collective campaign progress. Must be legible from a distance.
4. **Sponsor redemption interface (mobile-friendly web):** allow authorized booth staff to scan or enter a reward token, see whether it is valid, and redeem it once. This can be a protected page in the same web app.

**Primary user types:** organizer/campaign manager, sponsor/brand, fan/attendee, and sponsor booth staff. Keep permissions appropriate to each role.

## 4. The end-to-end product flow (the golden path)

1. An organizer creates a campaign and selects/configures the event, sponsor, objective, game template, duration, branding, and reward.
2. The AI assistant can draft a campaign concept, title, description, instructions, questions, answer options, and reward messaging. The organizer reviews and edits the result.
3. The organizer activates the campaign. STAGEPLAY creates a campaign-specific QR code/link for screens, booths, and event materials.
4. A fan scans the code and enters a fast, mobile-friendly experience. A guest session or anonymous participant ID is enough for the MVP.
5. The fan completes one short activity. A quiz is the recommended MVP starting point; other formats (trivia, timed challenge, voting, team competition) can come later.
6. The backend records/validates the result. The public or stage leaderboard updates, preferably in real time; reliable polling is acceptable for the MVP.
7. A participant who meets the campaign's reward conditions receives a unique reward token/QR.
8. Booth staff scan the reward. The backend checks that it exists, belongs to the correct campaign, is unexpired, and has not already been redeemed. It then records redemption exactly once.
9. The organizer/sponsor dashboard shows campaign results.

**This entire journey is the product.** A polished dashboard or game without verified reward redemption and reporting is an incomplete demonstration.

## 5. MVP: build this, in this order

The hackathon MVP must prove one complete, convincing campaign—not a large collection of partial features.

**P0 — Shared foundation**
- Inspect the current repository and retain its working framework and architecture where practical.
- Agree on the data model and API contracts before parallel implementation.
- Set up persistent storage and a shared deployment/test environment.

**P1 — Core participation journey**
- Organizer can create and activate one campaign.
- Campaign has a QR code/link.
- Fan can join as a guest and complete one polished quiz/game.
- Score is verified/recorded server-side.
- Leaderboard and participant/completion counts update.

**P2 — Sponsor conversion journey**
- Eligible fan receives a unique reward QR/token.
- Staff can validate and redeem it.
- Duplicate and expired redemptions are rejected.
- Redemption is persisted and reflected in campaign analytics.

**P3 — AI and presentation**
- AI generates structured campaign content and questions.
- Organizer can review/edit before activation.
- Stage screen and sponsor branding look presentation-ready.
- Basic reporting distinguishes campaign visits/scans, unique participants, completions, rewards unlocked, and verified redemptions.

**Out of MVP unless already trivial:** native iOS/Android apps, complex profiles, social networking/chat, 3D/AR, many game types, advanced ML, CRM/POS integrations, purchase attribution, complex enterprise permissions, and a complex payment system.

## 6. Technical direction

The exact stack is **not mandated**. Choose the simplest reliable technology that fits the existing repository and the team's skills. Do not replace a working stack just because another stack is fashionable.

Possible implementation choices from the project specification:
- **Frontend:** React or Next.js; responsive mobile-first UI.
- **Backend:** Next.js server functions, Node/Express, FastAPI, or an equivalent familiar server.
- **Database:** PostgreSQL/Supabase or another persistent relational store.
- **Live updates:** Supabase Realtime, WebSockets, Firebase, or polling. Prefer reliability over novelty.
- **AI:** server-side LLM API calls with structured JSON output and validation.
- **QR:** campaign-specific join QR and unique reward QR/token; encode opaque identifiers, never personal or sensitive data.
- **Deployment:** use a hosting provider the team already knows; ensure all demo devices can access the same environment.

### Core domain records

The database needs to represent at least:

- **Events:** name, location, start/end dates.
- **Sponsors:** name, logo, brand information.
- **Campaigns:** event, sponsor, name, description, objective, game type, status, schedule, reward configuration, created time.
- **Participants:** anonymous/guest session identifier and created time; avoid unnecessary personal data.
- **Game sessions:** campaign, participant, score, status, start/completion times.
- **Game questions:** campaign, question, answer options, correct answer, points.
- **Rewards:** campaign, participant, secure token identifier/hash, status, expiry, redeemed time.
- **Redemptions:** reward, campaign, redeemed time, staff identity/actor where available.

Developers may refine the schema, but all interfaces must use consistent shared models and contracts. Persistent business records must not live only in browser state or local storage.

### Shared backend responsibilities

The backend is the source of truth for campaign state, participant/game records, scores, reward eligibility, reward validity, redemptions, and analytics. The frontend displays state and requests actions; it does not decide business-critical outcomes.

Use clear campaign statuses such as `draft`, `active`, `paused`, and `completed`. Do not allow joining inactive campaigns.

## 7. Non-negotiable business and security rules

- **Scores:** calculate or validate on the server. Never trust a client-submitted score. Prevent accidental duplicate submissions and define refresh/rejoin behavior.
- **Rewards:** every reward has a unique, hard-to-guess token/identifier and is linked to a participant and campaign. Enforce expiry and single redemption on the server.
- **Atomic redemption:** concurrent attempts to redeem the same reward must not both succeed. Use a database transaction, conditional update, or equivalent atomic operation.
- **Campaign validation:** reward and game actions must verify campaign status and relevant campaign rules.
- **Access control:** organizers manage campaigns; sponsor staff access only the redemption functionality they need; participants cannot access administration.
- **Secrets:** API keys and privileged database credentials stay server-side and out of source control/frontend bundles.
- **Privacy:** collect as little participant data as possible. Guest/anonymous access is preferred for the MVP.
- **Measurement honesty:** a scan is not a participant; a reward claim is not a redemption; a redemption is not proof of purchase. Purchase attribution requires a POS or other transaction integration.
- **No fake success:** never show a successful redemption unless the backend has actually recorded it.

## 8. AI campaign assistant

AI should save organizers time creating campaigns. It is not a free-form chatbot and must not generate arbitrary executable game code during a live event.

**AI may generate:** campaign concepts, titles, descriptions, instructions, quiz questions, answer options, correct-answer metadata, challenge text, and sponsor-themed/reward copy.

**Required behavior:**
- Send requests to the model from the server; never expose API keys in the browser.
- Request structured JSON matching an application-defined schema.
- Validate and sanitize the response before saving it.
- Let the organizer review and edit content before activation.
- Handle malformed output, timeouts, and provider failures.
- Keep fallback/prepared content so the campaign and demo still work if AI is unavailable.

**Separation of responsibilities:** AI proposes content; predefined application templates execute the game; deterministic backend logic calculates scores, determines reward eligibility, and validates redemptions. AI must never make authoritative reward or redemption decisions.

## 9. Business model: who pays and how STAGEPLAY makes money

STAGEPLAY is **B2B**. Fans use the experience for free. Potential paying customers are festival/concert organizers, sponsors/brands, and experiential marketing agencies.

Potential revenue streams:
1. **Per-campaign / per-activation fee:** a sponsor or organizer pays for a specific event activation.
2. **Annual organizer licence:** recurring access for an organizer running multiple events or campaigns.
3. **Agency / enterprise package:** an agency manages multiple brands, sponsors, and campaigns through one platform.
4. **Custom services:** separately priced branded experiences, integrations, or advanced reporting.

The source specification includes these **illustrative, unvalidated pricing hypotheses**:
- Per activation: **€1,500–€3,500**.
- Annual organizer licence: **€4,000–€10,000**.
- Custom services: priced separately.

These are not confirmed prices, market benchmarks, or proven willingness-to-pay. Do not hard-code them into the product or present them as established market rates. The commercial case to demonstrate is that STAGEPLAY helps sponsors turn event partnerships into measurable participation and real-world activations.

## 10. Metrics and reporting

Track and label these separately:
- Campaign visits / QR scans.
- Unique participants.
- Activity starts and completions.
- Completion rate.
- Average score.
- Rewards unlocked/claimed.
- Verified rewards redeemed.
- Redemption rate.
- Participation over time.

Never collapse these into one vague “engagement” number or represent estimates as actual measurements. A reward redemption proves a reward was claimed, not that a purchase took place.

## 11. Long-term direction (not MVP scope)

The long-term ambition is to become reusable engagement infrastructure for live entertainment—not a company that makes festival quizzes. Potential future capabilities include more game templates, team competitions, artist-specific and personalized campaigns, multi-stage challenges, advanced analytics, CRM/POS integrations, agency templates, multi-event accounts, cross-festival audience engagement, and AI-assisted campaign optimization.

Build the MVP so the core campaign/event/sponsor model can be reused, but do not build speculative enterprise infrastructure before the golden path works.

## 12. Demo acceptance test

The MVP is only end-to-end when a tester can:

1. Create a campaign as an organizer.
2. Generate or select campaign content (with a fallback if AI is down).
3. Activate the campaign and open its QR/link.
4. Join as a fan without creating a full account.
5. Complete the game and submit a valid result.
6. See the leaderboard/participant metrics update.
7. Unlock a unique reward.
8. Redeem it through the staff interface.
9. Try the same token again and see the duplicate rejected.
10. See the recorded completion, reward, and redemption in campaign reporting.

Test the complete journey on real phones and across separate devices. Prepare a backup campaign, QR, and test participants. Do not rely on live AI generation or unreliable network behavior for the only demo path.

## 13. How Claude Code should work in this repository

Treat this file as the **product source of truth**. Treat the existing repository, its package manifests, migrations, tests, and deployment configuration as the **technical source of truth**. If they conflict, do not silently overwrite working code: explain the conflict and propose the smallest safe change.

Before substantial coding:
1. Inspect the repository, current routes/components, dependencies, data model, migrations, and deployment setup.
2. Summarize what already exists and what is missing against the golden path.
3. Recommend the smallest architecture that fits the existing code.
4. Identify shared domain models and API contracts before parallel work.
5. Propose a prioritized, incremental implementation plan.

While coding:
- Build small, complete vertical slices rather than disconnected screens.
- Preserve existing patterns and working functionality.
- Avoid unnecessary dependencies, speculative abstractions, and broad rewrites.
- Keep types, validation, error/loading/empty states, and permissions consistent.
- Add or update tests for business-critical logic, especially scoring and redemption.
- Run relevant tests, type checks, and builds after changes where available.
- Keep secrets out of the repo; document required environment variables without adding real secret values.
- Do not claim a feature works unless you have run an appropriate check. Clearly report what was tested and what remains unverified.
- If a requirement is genuinely ambiguous and blocks a consequential decision, ask the team captain. Otherwise make the smallest reversible choice and document it.

**Priority order:** end-to-end functionality → correct backend/business logic → consistent data contracts → mobile usability → clear UX → reliable live updates → visual polish.

**Decision filter:** Does this help deliver the campaign-to-redemption journey, prove sponsor value, or reduce a real reliability risk? If not, defer it.

## 14. Team coordination and hackathon focus

The team captain owns product direction, scope, prioritization, integration, and the pitch. Developers own implementation decisions within those product constraints. Assign ownership for organizer/AI, fan flow, backend/data, and stage display/redemption/reporting as team size allows.

Agree on schemas and API contracts early; integrate frequently; test on actual phones; keep one person responsible for end-to-end integration. Stop adding features when integration becomes the main risk.

The HACKSTAGE 2026 judging weights in the project brief are: **Impact 30%, Functionality 25%, Originality 20%, Applicability 15%, Presentation 10%**. Impact and functionality account for 55%, so a working complete journey matters more than feature count.

---

## Claude Code first-session instruction

Read this `CLAUDE.md` and inspect the existing repository before changing code. Do not generate or rewrite the whole application blindly. First report: (1) the current stack and architecture, (2) what parts of the golden path already work, (3) the main missing pieces and integration risks, and (4) the smallest ordered plan to complete the MVP. Then implement incrementally, testing each vertical slice. Keep STAGEPLAY's product vision and non-negotiable backend rules intact.
