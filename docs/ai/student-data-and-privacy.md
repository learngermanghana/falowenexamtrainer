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

## Falowen Live German voice access

The expanded Study Buddy can offer opt-in practice on eligible German course and workbook routes A1 through C2. Ordinary links show Call by default. The server still requires LIVE_ENABLED=1. On each start the server checks the Firebase ID token, revocation, existing German assignment access and, in private mode, the UID list. A server catalog generated from the aligned course book supplies topic and available grammar cues. It excludes orientation and mock exams. Run `node scripts/falowen-live/catalog.cjs --check` after curriculum edits, then regenerate without --check if needed. No writes to student records, chat history or grades.

The mock is a scripted German dialogue with no devices or provider. In real mode the signalling server exchanges SDP with [GPT-Live](https://developers.openai.com/api/docs/guides/live) using a server credential. Only fixed role instructions and transport configuration go into setup. Microphone audio and explicitly submitted questions travel directly to OpenAI via WebRTC. Falowen saves no recordings, SDP, transcripts or exercise images. Provider session storage is disabled. Provider processing and applicable retention terms still apply. Use fictional details. No camera or screen capture. The server maps the current section to curated lesson hints. For example, on A2 Day 21 grammar covers wenn, falls and ob. The writing task is an informal SMS to Mia. The dental appointment is a separate speaking exercise. On supported writing tabs, **Preview my draft** copies up to 300 characters from your selection or, if nothing is selected, from the start of your German draft into an editable field on your device. You can edit or clear the preview. During a real call, **Ask Study Buddy** sends only the text in that field to OpenAI. Live is hidden during active timed workbook attempts.

### Optional workbook help in Study Buddy

The web flag `REACT_APP_STUDY_BUDDY_WORKBOOK=1` enables these additions for signed-in German learners. It defaults off and does not enable Live, bypass lesson access or start a call.

- **Type** uses the course level, day and available curriculum context when a learner sends a message. Standard A2 and B1 workbooks identify the active tab and mark supported reading and listening question stems. For “Explain question 3”, the additional context uses the matching marked stem. Some lessons only supply topic-level context. Highlight the question if the tutor needs its wording. The workbook context excludes progress, answer fields, personal notes and raw URL parameters. Normal chat history rules still apply.
- With the panel closed, select lesson text for **Translate**, **Grammar**, **Pronounce** or **Ask Study Buddy**. Text actions put up to 300 selected characters into the editable Type composer. Review and remove any private details before pressing **Send**. Pronunciation requires a local German speech voice on the device. No text is sent to a remote speech service by this control.
- In a supported German writing workspace, start an authorised **Call**, then choose **Write while talking**. The call timer and microphone continue while you edit. Use **Return to tutor** and **Preview current sentence** to review a selection or the sentence at the cursor, up to 300 characters. Edit or clear it locally. Only **Ask Study Buddy** sends the excerpt during a real call. No continuous draft sharing, screen capture or camera is used. End the call before changing sections.

For a local check, use the mock rehearsal below with the workbook flag set in the web shell. Try a selected sentence and verify that it stays unsent. Check that the writing preview excludes an adjacent sentence. Confirm that timed work disables the tools. Unset the workbook flag and restart the web client to check the original flow.

### Hosted phone path (pending approval)

Only after separate hosting and spending approval, provision the europe-west1 Firebase HTTPS function falowenLive and restricted task function falowenLiveGuard. The existing API-only deployment target does not install these exports. Verify queue enqueue, task invocation and service-account permissions before enabling. Do not expose the task handler publicly. Both functions use the existing server secret OPENAI_API_KEY. The web build uses REACT_APP_FIREBASE_PROJECT_ID for the direct Firebase endpoint and supports REACT_APP_FALOWEN_LIVE=0 to hide Call on ordinary links. The students workflow option sets LIVE_AUDIENCE=students with LIVE_PREPAID=1 and no private UIDs or owner mode. This enables checkout. Each eligible account gets one free minute across all German lessons. The server reserves trial seconds separately and restores unused seconds on confirmed shutdown. Trial usage starts at server connection setup, rounds up to the second and has no paid minimum. A failed setup before the answer is ready restores the reservation. After the trial the learner must explicitly start a paid call or buy minutes if their balance is empty. Text stays free. No automatic charge or renewal. No pilot seat, attempt or pooled minute limit applies. The balance refreshes after hangup. Each call lasts up to ten minutes and the learner can restart with remaining credit. Check model discovery, task delivery, provider hangup and phone audio before widening access.

One Firestore transaction reserves a full call across all levels in falowenLivePilot/german and a hashed learner usage document. It stores counters, random attempt IDs and temporary session handles only. A hard cutoff task is queued before the provider exchange and an independent 15-second lease check before returning the answer. Late task dispatch or network failure can delay provider cutoff. Monitor task failures and reconcile unresolved locks before continuing. Firebase operations and OpenAI sessions may incur costs. Turn off new starts first and leave the guard running until existing sessions are closed. No hosting plan changes.

### Local ledger

Run one trusted local host and one OS account per pilot. Private SQLite files in that account's home directory separate mock and openai quotas. They contain hashed user counters, random deduplication keys and temporary session handles for shutdown. Keep the database across restarts. Do not sync it or run independent copies. Each accepted attempt reserves its entire maximum once, including early disconnects or uncertain provider failures. The ledger measures reserved seconds, not provider invoices. The server checks deadlines every 250 ms, expires missing heartbeats after 15 seconds, retries failed hangups and blocks reuse until resolved. Restart sweeps outstanding handles. Host failure or loss of provider connectivity can delay shutdown. This is a supervised local prototype only.

### Interrupted calls and phone playback

When another tab has an open call, choose **Start new call**. This asks for microphone access first. The server checks sign-in and lesson access, matches the previous call to the current learner, and confirms shutdown before it starts the replacement. The old tab will disconnect. Opening **Call** alone does not interrupt a healthy call. After hangup, select **Start new call**. Pending shutdown is checked automatically up to ten times. **Check call status** also retries manually. A stale tab cannot close a newer call.

A replacement counts as a new call. The private owner round shares eight minutes across up to four attempts. Earlier attempts still count. Longer owner calls reserve the remaining time and return unused whole seconds after shutdown. Neither a status check nor a redeployment resets the allowance. The regular pilot keeps its two-minute cap. When separately enabled, prepaid calls can last up to ten minutes or the remaining balance, whichever is shorter. A warning appears in the final minute of longer calls.

If the browser blocks playback after connecting, select **Tap to hear Study Buddy**. This retries playback in the same session. The timer continues while playback is blocked. Use **End call** if audio remains unavailable.

### Local rehearsal

1. Use Node 24 on the prototype branch. Run `npm --prefix web ci --ignore-scripts` and `npm --prefix functions install --package-lock=false --legacy-peer-deps --ignore-scripts` from the root. The latter avoids modifying the existing out-of-sync lockfile.
2. Use the normal private Campus Firebase client configuration in web and matching Firebase Admin application default credentials in the server shell. Allow localhost in the test project's sign-in configuration. Use a test learner already entitled to German A2 Day 21. Set LIVE_UIDS privately to that Firebase UID. Never put server variables in Vite, the repo, browser or PR.
3. In the server shell run `LIVE_ENABLED=1 LIVE_PROVIDER=mock node scripts/falowen-live/server.cjs`. In a separate clean shell run `cd web && REACT_APP_FALOWEN_LIVE=1 ./node_modules/.bin/vite --host localhost --port 5173 --strictPort`. Sign in and open `http://localhost:5173/campus/course/a2-day-21-ein-wochenende-planen-workbook?studyBuddy=open`. Select **Call**, then **Start live practice**. Try a follow-up, select **End call**, and switch back to **Type** to verify that text chat still works.
4. Only after explicit spending approval, stop the mock server. In the server shell alone supply OPENAI_API_KEY through a private environment. Run `LIVE_ENABLED=1 LIVE_PROVIDER=openai LIVE_SEATS=1 LIVE_CALLS=1 LIVE_SECONDS=30 LIVE_MINUTES=1 node scripts/falowen-live/server.cjs`. Startup requires the project model lookup to return gpt-live-1.2. Discovery alone cannot prove session permission. On failure return to mock.
5. Refresh the lesson, reopen Study Buddy, select **Call**, and confirm the 30-second call limit. Select **Start live practice** once, allow the microphone, and say “Ich möchte meinen Termin verschieben.” Interrupt with “Geht es auch am Freitag?” Enter “Why meinen Termin?” in **Question for Study Buddy** and press **Ask Study Buddy**. Select **End call** and verify the microphone indicator clears. Stop both processes. Never leave the real server running unattended.

LIVE_UIDS is comma-separated. The standard pilot limits for LIVE_SEATS, LIVE_CALLS per learner, LIVE_SECONDS per call and LIVE_MINUTES overall are 25, 4, 120 and 200. The private owner round and prepaid mode support LIVE_SECONDS up to 600. Lower values are supported. Limits are shared across levels within each environment. Do not run paid local and hosted pilots concurrently.

### Study Buddy prepaid voice draft

Study Buddy opens in **Type** for text chat, which never uses voice credit. Signed-in learners also see **Call** when Live is enabled for them. Selecting **Call** checks access without starting the microphone or spending voice credit. Switching back to **Type** preserves an unsent message. The phone panel tracks the visible viewport when the keyboard opens.

LIVE_PREPAID defaults off. Keep it off until separate payment and deployment approval. When enabled for the hosted Live function it replaces pilot call counts and the pilot time pool with a prepaid wallet for entitled learners in student mode or allowlisted learners in private mode. The pilot and prepaid modes are mutually exclusive. One active call, the server duration limit and the shutdown guard remain in force. Do not sell hour packs under the short test configuration.

The draft offers a one-time GH₵60 purchase for 3,600 seconds with no free minute, automatic renewal or monthly expiry. Credit is shared across German levels. A call reserves at most the configured duration. From the server answer until end or lease expiry, elapsed usage rounds up to seconds with a 15-second minimum bounded by the remaining balance. A failed server exchange returns the hold. Network delays and post-answer device failures may count. Review those cases before launch.

Deploy and test both signed Paystack webhook routes in an isolated test project before enabling checkout. The Live function requires PAYSTACK_SECRET. A pending falowenLiveOrders document binds the server price, duration and hashed account to a unique reference. Only a signed matching GHS success credits the wallet atomically. The return URL grants nothing. Verify test-mode settlement, access after payment, interruption, charge disputes and refund handling before any live rollout. Reconciliation, disputes and refunds require manual review. Voice purchases must never change tuition or student records.
