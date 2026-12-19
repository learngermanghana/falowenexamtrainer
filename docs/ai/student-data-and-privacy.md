# Student data, privacy and AI access

Reviewed: 2026-12-14.

Public course information and general music can be answered using the published Help, course-map and music content. Individual level, progress, grades, tutor feedback and class participation require the student's own authenticated server or MCP response.

- For private account questions, first verify identity and scope. If no record is returned, explain that it is unavailable instead of inferring a value.
- A class session or Zoom link is limited to the verified assigned cohort.
- Official submission, grades, receipts and payment status remain authoritative in the authenticated Campus and its server contracts.
- OAuth scope `falowen:read` provides read-only Learning Companion access. The optional `falowen:assignments:write` pilot requires separate student consent, confirmed final answer, a current A1 assignment, a backend activation flag and a new plugin review. Default connections cannot submit anything.
- Private exam keys, tutor audits, credentials and student submissions are not appropriate for public documentation, chat examples, GitHub issues or CI output.
- Public music analytics is opt-in; include consent and privacy checks before new student-level analytics. Prefer bounded requests and static reviewed content to limit costs.
- Treat music studio drafts, approximate cues and unreviewed translations differently from approved recordings.

Review [the companion contract](mcp-plugin-reference.md) and the [Admin analytics guide](https://github.com/learngermanghana/falowenadmin/blob/main/docs/music-analytics.md) before updating access or tracking.


## Authenticated Campus music practice

The \`/campus/music\` embedded player (not the public \`music.falowen.app\` listener) sends coarse song events to its same-origin React parent. The parent verifies the iframe source/origin, validates the track and duration, and posts the data with the signed-in student's Firebase ID token to the owner-owned Admin Firebase API (\`/music-practice/record\`). Students are shown an explanation above the player.

Events are limited to song start, pause/switch progress and audio completion. There is no constant timer, speech capture, answer tracking, personal-data transmission to GA4, or recording when signed out. The receiving API uses token-derived student identity, writes one summary document per student/song/UTC day, and has a per-account rate limit. Student-level reporting is owner-only and reads Firestore only when the Admin Student Practice tab is opened. Public listening and the GA4 consent model remain separate.

Records may help tutors support learners, but playback events are not assignment marks or proof of attention. The server stores an \`expireAt\` field for a 90-day TTL policy; this requires Firestore TTL to be enabled on the Admin project separately. Details and rollout checks are in the Admin repository's \`docs/music-analytics.md\`.

For the German A1 Day 17 picture-card checkpoint, the learner can see the recognized words after assessment while the page remains open. The recording and transcript are excluded from the saved workbook assessment. When speech recognition flags an unreliable transcript, the learner can replay or replace the recording before a score is issued.

## Public privacy policy

The public, unauthenticated general Falowen privacy policy is `web/public/privacy-policy.html`, served at `/privacy-policy` through the existing learner Vercel configuration. `/privacy` redirects to it. The learner legal footer and the separate Learning Companion policy link to this canonical page. The account deletion section links to the existing web account deletion tab and the existing support mailbox; it does not change retention jobs, permissions, account deletion functionality or provider contracts. Review policy text against actual production data flows and Google Play Data safety declarations before publication. Verify HTTP 200 and visible policy content without authentication after deployment.

## Learner AI permission

AI processing is off until the learner explicitly accepts at signup or under Account → AI permission. Eligible assessments run automatically after acceptance; learners can keep studying without AI and change their choice under Account at `/campus/account?tab=ai` or `/mock/account?tab=ai`. Opening the app or a lesson does not prompt for permission. AI-dependent submissions require a current grant. When a final German workbook submission confirms that current AI permission is missing, **Accept the AI agreement** opens the Account page in a new tab. The original assignment stays open with the learner’s answers, so they can return and retry after accepting. Other submission errors keep their own recovery guidance; the link does not change consent by itself or resubmit work. Withdrawal applies to subsequent requests. It cannot recall data already sent to OpenAI.

Authenticated GET and POST requests to `/privacy/ai` read and save the caller's preference in `learnerAiConsent/{uid}`. The record contains a boolean `allowed`, permission version 1 and server timestamp `updatedAt`. Only an explicit grant for the current version enables processing. Missing, declined or outdated permission blocks processing.

The server checks permission before protected AI requests, including speaking, transcription, coaching, Professional German transcription and chapter marking. These requests can send recordings, transcripts or submitted work to OpenAI. A missing grant returns HTTP 403 with `AI_CONSENT_REQUIRED`. If verification fails, processing stops. Existing submissions can still require tutor review, including work submitted before the permission gate or when permission is withdrawn while marking is pending. No permission is inferred from registration, payment or prior submissions. Tutor sign-in alone does not grant learner permission.

## Paid contract expiry

A contract end is not an account-deletion request. The legacy contract cleanup is retained as a no-op for an in-place deployment; the Admin enrollment lifecycle owns paid course closure. Existing dated access checks, trial cleanup and explicit account-deletion requests remain separate.
