# Falowen architecture and ownership

**Reviewed:** 2026-11-01.

## Two repositories, several experiences

| Surface | Source / deployment responsibility |
| --- | --- |
| Learner campus `www.falowen.app` | This repo: React in `web/src/`, Vercel routing in `vercel.json` and `api/`, Express/Firebase integrations in `functions/functionz/` |
| Public Music `music.falowen.app` | The learner repo's `web/public/music/` static player and existing music library / signed R2 audio APIs; **not** a standalone public R2 bucket |
| Public Books `www.falowen.app/books` | Existing learner React storefront and generated book social-preview pages; the `books.falowen.app` root is a redirect alias, not another storefront |
| AI-facing public help | `web/public/llms.txt`, `falowen-help.md`, `falowen-navigation.json` and the generated course map |
| Learning Companion MCP | Student-scoped read-only endpoint; [plugin reference](mcp-plugin-reference.md) |
| Tutor/Admin `admin.falowen.app` | Separate **falowenadmin** React/Vite + Firebase Functions repo; do not edit it by changing learner docs alone |
| Media and classes | Signed R2 object access, Firestore, Firebase Auth, class/cohort data with server-side identity checks |

### A1 Story Adventures

In the focused player, optional Quick revision reuses three scenes from the
previous teaching day and, from Day 3, two older scenes. Day 17 draws from
both Day 16 chapters. The learner-specific `:a1-review:v1:` save is independent
of story rewards and workbook marks. The Game tap prepares the audio context.
The player requests the approved day song, respects the saved sound preference
and uses the existing instrumental loop if playback is unavailable. A borrowed
feedback context stays open when the player releases its own loop.


The learner Games library and Day 1 workbook Game tab both use **Lukas' erster
Schultag** for the existing `A1-0.1` chapter. Learners greet Frau Hoffmann,
introduce themselves, and ask a classmate's name. Correct choices move Lukas,
and incorrect choices give a short explanation and allow a retry. Optional
English help and the recap use the same focused screen layout as C1. The
chapter retains the existing device-local game reward key and links back to
the lesson and forward to the next chapter.

All 23 A1 chapter games (Days 1–22, including both Day 16 chapters) use the
same focused player in the learner Games library and workbook. The bilingual
scene data in `focusedStories.js` follows the existing A1 story catalogue.
Each chapter has three choices, immediate explanatory feedback, movement,
English assistance, a recap and replay. The new device-local progress key
is scoped to the existing learner storage key and chapter identity. Existing
reward keys are unchanged; a completed legacy chapter may open its recap
without assigning an invented accuracy score. **Vertiefung spielen** opens the
original chapter mission at `/campus/games?chapter=<id>&mode=practice` with its
existing local progress. The focused story and the original mission have
separate in-progress saves. Day 1 uses its existing focused pilot. Other levels and assignments are
unchanged.

### B1 Story Adventures

The 27 regular German B1 chapter games use the focused player in Campus Games
and in the workbook Game tab. The existing B1 story catalog supplies the clues,
dialogue choices, consequences and plan items. Day 23 remains the dedicated
speaking mock. A focused run saves its three decisions on the current device
under the account and episode key and awards the existing participation star
on completion. **Vertiefung spielen** opens the original B1 mission with its
existing exploration, budget, writing or speaking activity and its separate
local save. Learners can return to their focused run at the saved scene.

### C1 Story Adventures

In Campus Games, **Die zweite Seite** is a standalone German C1 activity at
`/campus/games?level=C1&story=die-zweite-seite`. It uses the learner Games
sign-in and access gates. The three scenes use local choices, optional English
assistance and three story endings. Completing an ending records a
device-local participation star under the learner's existing Games storage key.
The adventure sits alongside the C1 chapter activities and has no timetable day.

## Boundaries

- Public songs and published course media have distinct paths and approval rules. Never list or expose private Hören MP3s as public music.
- Student progress, assignment submissions, billing and teacher marks are not derivable from public lesson documents. Read them only through authenticated server/API or properly scoped MCP.
- Admin's marking worker may produce scores but is subject to server-owned answer-key versions, confidence and manual-review gates. Read [teaching and marking policy](teaching-and-marking-rules.md).
- Deployment is multi-surface: merging to learner `main` is not a Firebase Functions deployment, an Admin deployment, or public plugin publication.
- No per-listen AI transcription/translation, live background sync or unrestricted Firestore listener should be introduced just for display. Prefer static approved packs and on-demand bounded requests.

## Changes across repos

A contract change involving both learner assignment submission and Admin marking needs separate PRs plus shared payload/version tests. The two repos deploy independently; confirm each side's release status. See [source-of-truth map](content-source-of-truth.md).

## Public school profile and navigation

The public homepage uses `FalowenClassroomHome.jsx` and its scoped stylesheet
inside `LandingPageSimple.js`. The approved classroom photo gallery is served
from optimized WebP copies of the six images in `photos/classroom/` under
`web/public/classes/classroom/`. The redesigned online speaking slide is labelled
as a lesson-design preview, not a recording of the original lesson. The old
`FalowenHomepageCarousel.js` is retained but no longer mounted on the homepage.
Visitors see German and Kiswahili programmes, in-person/online/self-paced paths,
the existing signup options, real Google review excerpts directly after the language
programmes, six learning-tool links (including a German/Kiswahili placement
selector and exam practice), compact professional German, and a short two-instructor
team preview linking to the full team on About Us. Teacher recruitment is linked
from the footer only. The standalone older start-paths and carousel components
remain available for rollback; their duplicate blocks are not mounted. The next-intake
strip uses the existing on-mount public class catalogue request and falls back
to `/classes` if no future, open listing is available. The existing review loader
uses its single `/reviews.json` request for both the hero summary and bounded
review excerpts (full comments remain on `/reviews/`);
no fixed star score, new API, recurring job, payment change or auth change is
introduced. The existing language switcher and signup/login callbacks remain
in place.

The public homepage's **About us** link points to `/about-us` and renders the
existing school/academy profile component in `web/src/components/PublicAdmissionsVisitorGuidePage.js`.
`/visitor-guide` is a permanent Vercel redirect to `/about-us`, with a matching
client-side fallback, preserving prior class and admissions links. The About Us
page's canonical URL, structured-data URL, public sitemap and navigation point to
`/about-us`. The existing `visitor_guide_open` admissions event/source identifier
is intentionally retained for historical analytics continuity. The separate
`/help` support guide is unchanged.

### Public Music and Books aliases

The root `vercel.json` keeps the existing canonical destinations and adds two permanent (308) landing-page redirects: `https://www.falowen.app/music` (also reachable through the apex host `falowen.app/music`) to `https://music.falowen.app/`, and `https://books.falowen.app/` to `https://www.falowen.app/books`. Existing `/books` product pages, `/campus/books`, checkout, Music assets and individual song share URLs remain unchanged. Both aliases reuse the `falowenexamtrainer` Vercel project; no new project, backend, authentication origin or recurring job is needed.

For the Books hostname, attach `books.falowen.app` as a production domain to the existing learner Vercel project (without a separate Vercel domain-level redirect, since `vercel.json` owns the root redirect). In the external Cloudflare `falowen.app` DNS zone, add a DNS-only CNAME named `books` pointing to the exact project-specific CNAME target shown by Vercel. Verify DNS configuration and HTTPS certificate readiness in Vercel. After the route commit is deployed, confirm that the apex and www Music aliases reach the canonical player, the Books subdomain root reaches the canonical storefront, and existing canonical/deep links still work. A verified Vercel domain alone does not prove that external DNS, HTTPS or production routing is ready.

## Public landing-page questions

`VisitorQuestionHelper` adds a floating, browser-local enquiry panel to public marketing,
placement, books, class, review, music and exam-practice pages. The route
allowlist in `publicVisitorPaths.js` excludes learner campus and protected exams.
Static public HTML (including the Exams subdomain and class brochures) receives
the same helper from the Vite `publicVisitorHelper` build plugin; React routes
use `PublicVisitorQuestionHelper`, while the homepage retains its existing mount.
Exam/book price questions link to their respective pricing pages instead of
returning course tuition.
`web/src/data/visitorQuestions.js` owns its question patterns and approved answers;
fees reuse `levelFees.js`, location reuses `publicAcademyProfile.json`, and class
questions load the existing public class catalog on demand. No AI request,
background polling, database write or persistent chat history is introduced.
Unknown questions and unconfirmed class/fee details offer the existing admissions
WhatsApp contact with the visitor's question prefilled; the visitor chooses to send.

Admissions answers confirmed on 2026-11-04 cover hybrid attendance, recorded
lectures, a 10-week course, and a six-month total contract. Three months of free
catch-up for travel/illness are within that contract, not an extension after it.
Late entry requires fewer than four completed sessions and recorded catch-up;
the team confirms the session count. Tuition includes app access and digital
books; physical books are requested through `/books`. Official exam registration
is separate: academy-provided A1 guidance is GHS 3,000, while A2–C2 link to
Goethe Ghana for current fees without an unverified price ceiling.

Each level takes 10 weeks and is paid for separately. Learners may continue to
their preferred target level (for example B1/B2), use mock samples along the
way, and sit the official exam for that target level rather than every level.
This describes the academy's learning pathway, not a waiver of a receiving
organisation's certificate requirements. Official exam registration remains separate.

Further admissions policies confirmed on 2026-11-04: minimum age 16 with
vocational/secondary education; JHS applicants need team assessment of eligibility
and ability to use the app. A1 needs no prior German. Students need a suitable
phone/computer and internet, and may choose online, in-person or recorded
attendance each day. Exam registration assistance is guided through Falowen.
Academy documents include a Falowen certificate, transcript, attendance certificate
and class participation certificate, which do not replace Goethe certification;
visa acceptance is not guaranteed. A GHS 2,000 course deposit gives one month's
access; the GHS 1,000 balance after one month unlocks the full six-month period.
GHS 3,000 upfront gives full six-month access. Amounts reuse level fee settings.
Course tuition has no refunds, with a seven-day trial offered before payment;
book, subscription and third-party exam refund terms are referred to the team.

The public `/help` page also renders the approved visitor FAQs.
`publicAdmissionsFaqs.js` derives its entries from the same question dictionary;
`generatePublicHelp.mjs` produces no-JavaScript Help HTML, matching FAQPage JSON-LD
and a generated admissions section in the existing `falowen-help.md`. Indexing
metadata, the Help sitemap entry and llms discovery point to that canonical page.
Confirmed support answers include teacher questions outside class, 24-hour Study
Buddy AI, timetable transfers/pauses within six months, enrolment from abroad and
Exams Room readiness practice with timers and an AI examiner. They do not promise
a passing score or an official qualification.

## App speaking assessments — 4 November 2026

A2 Day 22 (`A2-8.22`) and B1 Day 23 (`B1-7.23`) are app assessments with
no live class. Their timetable slots and canonical assignment IDs stay intact;
subsequent lessons must not move to a different date or day. Learners complete
the existing three-part AI speaking mock; its cloud progress and final result
remain authoritative. Opening the page does not count as submission.
Admin excludes these IDs from live attendance analytics and completion attendance,
live reminder emails, attendance confirmations and automatic check-in opening.
The attendance page links to the learner task instead of present/absent controls.
Existing session metadata is identified by assignment IDs even before repair.
No new background requests or assessment scoring changes are introduced.


## Organisation class selection and price links — 5 November 2026

The public organisation enrolment form loads the public class catalogue when opened and keeps a manual refresh button for retries. Class choices are filtered by each student's selected level. The dropdown explains loading, missing level and no matching classes rather than showing an empty selectable list. The duration/access clause in the agreement UI and the enrolment introduction link to https://www.falowen.app/classes for upcoming classes and current prices. Existing signed agreement snapshots and PDFs are unchanged. Class selection remains a request subject to Falowen confirmation.


## Organisation partner accounts — 5 November 2026

`/partnerships` and `/organisation-enrolment` share a separate named Firebase Auth session (`falowen-partners`) and one permanent, server-owned partner profile. Public agreement text/sample remain accessible. The representative creates an email/password login, verifies the email, registers the organisation once and signs the agreement. New student submissions require owner-approved partnership status. Returning partners see their saved profile and can add student groups without registering or signing again. Contact-name/phone changes keep the same ID; company-name/email changes and duplicate organisation records need staff review.

The Admin repository owns `organisationPartners`, UID membership, agreement/profile APIs and legacy account preparation. The owner verifies an existing organisation's historical contact, prepares or reuses its login and requests a Firebase password-setup/reset email from the Admin directory. This action does not overwrite existing credentials or roles, recreate students, rewrite signed PDFs or alter payments. Password setup is separate from email verification. No bulk emails are sent by deployment. The partner can view up to 50 historical submission summaries on demand; profile membership and the verified email are checked server-side for history and PDF downloads. A typed company name, phone number or Partner ID is not authorization.

`/api/organisation-partners/(.*)` proxies to the existing Admin Firebase API, preserving authorization and using no-store responses. API submission identity comes from the verified profile, replacing self-reported company identity. Both repositories must release together. Deploy the scoped learner `courseUser()` rule first: partner-only UID memberships do not grant campus course-user access. Membership preserves course access only for an already UID-linked student, while staff retain their existing access. No direct client reads or writes to partner profile/membership collections are introduced. New profile names reserve a normalized name key; exact historical name collisions require owner review, and the Admin directory flags possible duplicates without automatically merging them.

Release verification requires real new and legacy partner sign-in, verification/setup email delivery, agreement download, owner approval, student submission and rejection of cross-organisation history/PDF access. The Admin integration tests and frontend UI checks do not prove production Auth configuration or deployed Firestore rules. Canonical backend/activation runbook: [Admin organisation enrolment](https://github.com/learngermanghana/falowenadmin/blob/main/docs/organisation-enrolment.md).

## A2 Day 23 teacher conversation — 6 November 2026

The Admin's modern A2 Day 23 presenter signs only `a2/day-23/wie-kommst-du-zur-schule-oder-zur-arbeit.mp3` through the existing staff-only classroom conversation routes. `server/courseMusic.cjs` adds the exact A2/day-23/key allowlist entry; no wildcard or public music registration is added for this private conversation. The public song remains the separate `music/a2/day-23/Fahrrad zur Schule.mp3` recording. Ordinary students, missing/disabled identities, wrong days, other keys, public-song keys and traversal attempts remain rejected by the classroom signer. Release this learner API change together with the Admin Day 23 presenter update. No workbook questions, assessment keys, scoring or course map change is made. Playback still requires a deployed signer, configured private R2 storage and teacher login; a repository test is not proof that the uploaded MP3 was played successfully.

## Public teacher applications

`/teach` is a no-login, text-only teacher application page in `web/public/teach/`, linked from the public landing page footer (`LandingPageSimple.js`). The footer link is localized in English, German, French and Kiswahili; it does not alter the primary student navigation, hero or signup flow. The required demonstration/reference video is a supported external HTTPS URL, not an upload. The browser sends JSON to `/api/public/teacher-applications`; `vercel.json` proxies POST to `https://admin.falowen.app/api/teacher-applications`. The request includes `name`, `email`, `country`, `languages`, `levels` (array), `qualifications`, `experience`, `availability`, `rate`, `videoUrl`, `consent` (true), and an empty `website` honeypot. `{ok:true}` shows an on-screen acknowledgement; errors leave the form editable. Admin owns validation, private Firestore storage, deduplication and owner-only review. No employment or automatic staff access is implied; no uploads or scheduled jobs are introduced. The Admin endpoint must be deployed first; see [release checklist](../workflows/deployment-and-rollback.md).

## Falowen Games

The reusable `GameMovement` SVG/CSS track provides decorative, event-driven character movement for the supermarket, Room Detective and Café Counter. It uses existing avatar art, finite animations and reduced-motion CSS. Existing controls, scoring and local progress remain authoritative; no network requests, new dependencies or server jobs are introduced. Parcel Delivery and train scenes retain their existing movement. The supermarket now uses the same actor within a locally illustrated shop with product shelf positions, entrance, trolley and cashier; the original accessible product controls and game state drive its motion. Restored stages initialize the actor at the corresponding location. The restaurant adventure uses this scene mode for customer travel, waiter positions and the selected meal on the table after the ordering dialogue. Its existing menu, budget, dialogue checks and completion remain unchanged. The station adventure uses this scene mode for ticket counter and platform movement, arrival and open doors at the platform stage, and a local boarding/departure animation at completion. The existing timetable, valid-train checks and account-scoped progress remain unchanged. Directions retains its existing two-dimensional road movement and adds heading cues, illustrated crossings, a bounded transient walking trail and arrival feedback. Road validation and saved positions are unchanged. Shared avatar gestures and scripted NPC replies use optional local German speech, never remote speech or AI. GameSceneLocations derives the current area from existing stages in supermarket, restaurant and station; location progress and scene visibility are presentation-only with reduced-motion transitions. A2–C1 reuse the same MovementActor through AdvancedGameScene, with stage-derived movement and props in visual, planning, restaurant, railway, interview and general missions; decision worlds use neutral reactions to tentative choices rather than grading opinions. Topic-game fallbacks also receive the shared scene. GameConversation delegates to the local-only NPC dialogue component for A2 planning, B1 roleplay, B2 debate and C1 expert panels. Existing scoring, choice data and saved progress remain unchanged. Kiswahili lesson and general decision worlds also use AdvancedGameScene and localized GameNpcDialogue, with installed local Kiswahili voices only and neutral reactions to choices. The avatar's gait follows its rendered horizontal travel, including neutral progress updates. The supermarket keeps the scene in view as players use the controls below it, with distinct stops at the aisle entrance, shelves, checkout, payment and exit. A second unit picked from the same shelf can repeat the pickup gesture at that shelf. With reduced motion, positions update immediately. Run the desktop and mobile viewport regressions with `npm ci --prefix web/browser-tests`, `npm exec --prefix web/browser-tests -- playwright install chromium`, and `npm test --prefix web/browser-tests` after installing the web dependencies. Device testing is required before release.

German curriculum games and Kiswahili Course Book games provide a short
English **How to play** panel for controls and round flow. It opens by default
at A1 and A2 and can be expanded at higher levels. The panels use the
instructions appropriate to each game format. Scenario content, answers and
feedback are presented in the game's language.

The signed-in Kiswahili Course Book offers a Game tab for the selected level.
A1 practises greetings and introductions, A2 plans a weekend outing, B1
handles a bus delay, and B2 evaluates a neighbourhood waste programme.
These four optional scenarios reuse the German DecisionWorld player, with
Kiswahili instructions, three decisions per scenario and an oral reflection.
The existing Course Book level selector controls access to the scenarios.
Practice is available independently of workbook publication. Participation
stars are saved in the browser under a Kiswahili-specific learner key.

C1 Days 15–21 add six new evidence-based simulations and an upgraded C1-specific Scham am Fluss scenario, preserving its title, identity and local reward. Topics follow the canonical curriculum and grammar: lifelong learning, everyday technology, environmental responsibility, social cohesion, automation, digital healthcare communication and participation over time. All 21 C1 worlds retain three decision rounds, fictional dossiers, optional oral reflections and illustrative consequence meters. The healthcare activity concerns access and communication only. No additional backend, assessment or paid APIs. This main-based integration also restores previously developed C1 Days 1–14, which were not present on the checked main revision despite the earlier stacked PR merge.

C1 Days 8–14 add seven evidence-based DecisionWorld scenarios aligned to the canonical topics: urban development, consumer advertising, integration, volunteering, culture, multilingualism and innovation. Each contains a fictional evidence dossier, three decision rounds, simulated consequences and grammar-aligned oral counterargument prompts. Advertising click rates are calculated from fictional counts (6% and 10%); no purchase or causal claim is implied. Existing scene library and local participation rewards are reused; no assessment or backend changes.

C1 Days 1–7 introduce evidence dossiers within the existing DecisionWorld engine. Six new scenarios and an expanded Day 3 media simulation follow C1 canonical topics and grammar. Evidence is fictional, visible throughout the scenario and distinguished from conclusions. Three scripted decision rounds and oral counterargument prompts remain ungraded; no recording, AI analysis or additional backend service is introduced.

B1 Days 24, 25, 26 and 28 complete the regular chapter game mapping with consumption/repair, fictional online purchasing and complaint communication, travel disruption planning and sustainable everyday mobility. Day 27 retains its existing river simulation; Day 23 is the speaking mock and is not a game. All 27 regular B1 teaching days use DecisionWorld, with reversible tentative choices and local participation rewards. Prices, timetables and consequence points are fictional; there is no purchase, booking, legal determination or CO₂ calculation. Three original SVG scenes supplement the railway scene. No backend or assessment changes.

B1 Days 15–22 add eight DecisionWorld scenarios covering homeoffice communication, exam preparation, fictional forms, career orientation, job interviews, vocational pathways, shared housing and relationships. Each has three scripted rounds, reversible tentative choices, illustrative consequence meters and oral reflection. No real personal data is collected in the form scenario. New remote office, form and workshop SVG scenes complement existing art. No new backend or assessment behavior.

B1 Days 8–14 extend DecisionWorld with health communication, work-life boundaries, digital breaks, teamwork, outdoor planning, film criticism and learning-format scenarios. Each contains three decisions with illustrative consequence meters, local optional audio and spoken reflection. Tentative choices may be reconsidered before committing them; points are not language scores. Six original SVG scenes supplement the office scene, and B1 scene matching distinguishes single-digit from two-digit days. No new backend, assessment or paid service.

B1 Days 1–7 use the existing DecisionWorld engine: six new three-round scenarios on dreams, friendship, success stories, apartment viewing, city/country living and meals, alongside the existing Day 4 housing simulation. The shared engine shows previous decisions, simulated consequences and a final spoken reflection with level-appropriate sentence starters. Scores are illustrative trade-offs, not actual currency/time tracking or language grades. Completion awards one participation star; no speech recording or automated assessment. Distinct inline scenes for travel, friendship and storytelling complement the existing housing and restaurant art. Existing chapter routes and local progress are retained.

A1 Days 15–22 use the existing local speaking studios (15, 19), café (16), directions (17) and room detective (18), plus new starter missions for negation (16), letter construction (20), weather (21) and fictional appointment vocabulary (22). The latter add a missing-object shelf, growing letter preview, weather illustrations and body-part diagrams. Day 16 retains both canonical chapters. All 22 regular teaching days have interactive entries; this does not alter assessments or the separately catalogued final mock. Legacy progress and local speech/rewards remain intact. Tests await lazy-loaded game content rather than assuming synchronous mounting.

A1 Days 8, 11, 13 and 14 extend A1StarterWorld with flag/country/language matching, adjustable analog clock hands with hour and quarter-hour buttons, ticket-price selection and question tiles, and modal-verb action matching/sentence tiles. Days 9, 10 and 12 retain the existing cases park, colour detective and railway engines. Canonical chapter IDs and local rewards are unchanged. No new service, assessment or backend changes.

A1 Days 1, 2, 3 and 5 open lazy-loaded A1StarterWorld using existing canonical assignment IDs. Day 1 illustrates morning/evening greetings with a reactive school character; Day 2 builds names and a sentence using removable letter/word tiles; Day 3 matches pronoun/verb sentences to actions; Day 5 matches a fictional name badge and classroom objects with articles. English beginner hints, local German speech and account-local best stars are optional. Days 4, 6 and 7 retain their existing parcel delivery, family tree and supermarket engines. Legacy chapter saves remain untouched and still count in the library; new starter progress starts at round one and saves best completion only. No assessment or backend changes.

A2 Days 9, 10, 12, 14, 15, 16, 19, 20, 21 and 23–28 use the lazy-loaded A2PlanningMission with three sequential selections, a cumulative plan ledger, budget/time constraints where appropriate, explicit confirmation, undo of the last unfinished step, German model phrases and local best-star rewards. Prices, programmes and reservations are fictional. Days 11 and 13 retain the existing railway and interview engines. Together with the A2 visual and specialized missions, every regular A2 day (1–28 excluding Day 22) has a dedicated interactive activity. Quick practice remains available at other levels; replay rotates choice order rather than generating new scenarios. No backend or paid service is introduced.

The library separates Interactive Games from compact Quick Practice cards while retaining chapter filters and deep links. A2 Days 1–7 use A2VisualMission with two authored object/schedule selection rounds per day, including backpack comparisons, person identification, meeting and leisure constraints, furniture placement feedback, and rental comparisons. The missions use existing local best-star rewards and optional local audio. Replay rotates choices, not new scenario content. Unsupported voice controls are hidden with a short text fallback. The remaining short exercises stay explicitly labelled Quick Practice.

CurriculumGame lazy-loads the selected activity with a loading message and reload recovery boundary. The library imports pure curriculumGameMetadata rather than playable React modules. The six-stage A2 interview reconciles the earlier expansion with local audio and best-star rewards; legacy completion flags remain intact. Keep legacy engines until their usage and regression coverage are verified. Bundle size and device performance require release measurement.

Curriculum games share five browser-generated sound cues for controls, correct answers, retries, advancing and completion. The Spielton toggle stores a browser preference on the current app origin. Answer and completion cues replace the button click for that action, and German speech playback keeps its own controls. Keep the game audio module and frame synchronized between learner Campus and Admin.


GameScene provides original inline SVG environments for library cards and selected restaurant, decision, pharmacy and banking activities. GameListen supplies opt-in prompt audio for those worlds, the interview and the railway: only installed German voices explicitly marked localService are accepted, with text fallback and cancellation on prompt changes, unmount or hidden document. No external art, audio endpoints or autoplay. Scoped responsive controls and reduced-motion styles preserve existing gameplay and academic content.

The level library derives 100 XP once per completed chapter from existing completion saves or new best-star records. Restaurant, railway, interview, pharmacy and bank games record the highest earned one-to-three stars under account-keyed localStorage keys; replay cannot reduce stars or stack XP. Legacy completion receives XP but no invented performance stars. Other activities without completion signals remain untracked. These rewards are device-local, optional, and never academic grades or course progress.

Completed games offer an optional next activity in the same CEFR level, ordered
by the existing chapter library, and a return to the current lesson. The last
activity offers the study link alone. Scored games award one to three stars
using incorrect attempts, retaining existing game-specific thresholds.
Open-ended decision and speaking activities award a participation star.
Legacy saves with no record of incorrect attempts keep their completion, and
a fresh replay can earn stars. Kiswahili decision games keep their participation
reward and link to the next published lesson game where available.

The library features the first unfinished interactive activity and displays the count of activities with saved completion on this device. This count is not official curriculum progress; some older scenarios do not save completion. A2 Days 17 and 18 add fictional pharmacy vocabulary (asking staff for advice, not selecting treatment) and bank arithmetic worlds through the shared CurriculumGame renderer. Their completion flags are account-scoped browser storage, separate from legacy saves. Optional speech uses only locally installed German voices; no network fallback. The illustrated scenes react to correct answers and respect reduced motion. No backend, billing or grading changes.

The German Campus Games tab (`/campus/games`) presents a day-ordered, level-first A1–C1 chapter library. The active learner level is selected by default. Cards show the canonical curriculum day, chapter, topic and game name; both Day 16 A1 chapters retain distinct assignment IDs. The existing `?chapter=` and `?level=&day=` deep links open the exact chapter game. A1–B1 lesson Game tabs use the same CurriculumGame component; B2/C1 retain their chapter-specific links. There is no standalone city mode, adventure menu or mission passport in this library. Character selection appears only inside the relevant mapped adventure. The active game links back to its exact Course Book day and preserves the chapter code for A1 days with multiple chapters.

The existing map is embedded in A1-11 (directions), supermarket in A1-3 (prices), and station in A1-8 (timetable). A2 Day 11 now uses RailwayJourney, with two fictional journeys, ticket selection, departure platform, timed connection selection, platform-change announcement, and a final budget summary. A2 railway completion is stored locally under a separate versioned key; the library also credits the previous A2 station completion. Legacy account-scoped map, shop and A1 station saves are retained. A1 Day 6 and Day 18 open their existing saved visual activities. A2 Day 8 opens the learner-only restaurant service simulation, and B1 Day 4 opens a three-round housing decision simulation. A2 Day 13 uses a fictional illustrated interview: three document rounds followed by motivation, availability and a polite question to the employer. Only the completion flag is saved locally. The remaining topic scenarios remain optional practice, explicitly labelled as such in the library; their conversion to richer simulations is separate work. Existing grading, attendance, learner workbook content and backend services are unchanged. All activity is optional and not graded; no new backend, AI, database writes or dependencies. Normal hosting costs apply.

Kasus-Werkstatt opens directly at `/campus/games?chapter=A1-5` as a park walk. Drag or select tiles to complete the existing three case challenges. The dog moves between the gate, pond, woods and finish as each challenge is solved. Checkpoint progression uses the existing local chapter save and Chapter XP. The park supports reduced motion and keyboard selection.

Room Detective (A1-6) uses an illustrated room with objects that light up when found. Parcel Delivery (A1-2) turns German house numbers into door-to-door deliveries. Café Counter (A1-10) asks players to assemble a customer's order by dragging or selecting menu items. All three use the existing three-round chapter save and Chapter XP. Parcel and café clues can be read aloud with a local German voice when one is available.

A1 Sprechstudio upgrades the seven original oral challenges across five teaching days with German guiding questions, keyword mode, scripted conversation partners and optional 30–60 second countdowns. Only browser speech-synthesis voices explicitly marked localService and German are offered; no remote voice fallback. Optional MediaRecorder capture starts only on explicit learner action and permission; the in-memory blob is used only for local playback, with a 60-second maximum and mission-specific duration. Stop microphone tracks and revoke playback URLs on deletion, replay, completion, unmount, tab hiding or page exit; invalidate late permission grants. No audio is uploaded, transcribed, saved in localStorage, or scored. The existing chapter completion boolean remains self-reported, not an assessment. Unsupported devices and denied microphone access retain text prompts, model answers and the non-recording timer. No new packages, paid APIs, Firebase writes, routes or recurring services.

A1 visual games are optional chapter-linked activities inside Games. Familienbaum maps to A1-2.3 (Day 6), Kleiderladen to A1-6 (Day 10), and Zimmer-Detektiv to A1-12.1 (Day 18). Each offers three interactive rounds with original reusable SVG/HTML scenes and tap-to-select/tap-to-place controls. Visual game progress uses a separate account-keyed localStorage suffix and one non-stacking badge per game; existing chapter XP remains unchanged. The visual activity is opened through its matching chapter card or chapter mission. No extra workbook navigation, audio, network assets, backend or recurring service is introduced.

### Player-controlled destinations

`DestinationWalk` reuses the game avatar and turns existing destination controls into drop targets. Dragging to a target, tapping it, or activating it by keyboard invokes the same action and validation. It is used for the supermarket entrance and shelves, A2 people and railway platforms, the first housing and career decisions, and the newsroom's evidence and publishing choices. Saved shopping stages resume in the store.

The standalone A1 self-practice workbooks expose the published chapter game in
their own Game tab, including Day 13’s numbers, time and prices revision and
Day 15’s speaking introduction. The game uses the same learner and chapter
progress as Campus Games. Switching to it leaves typed workbook answers intact
and does not grade or submit anything. Dedicated exams do not use this navigation.

### Optional topic games for A2–C1

The Games hub includes authored scenarios for regular A2, B1, B2 and C1 lesson days. The current B2 catalog covers 28 teaching days, including 20 decision simulations. A2 and B1 play the selected chapter activity inside the existing Game tab. B2 and C1 link directly to the matching chapter game in the library. Learners can also browse by level and day. A2 includes a sentence-building round. Higher levels add oral reasoning and argument prompts. B1 Day 27, B2 Day 10 and C1 Day 17 share the existing three-decision river content through DecisionWorld, with live river and trust meters and level-specific reflection. B1 Day 4, B2 Day 4 and C1 Day 3 add housing, career negotiation and media-literacy simulations with three rounds, competing priorities and visible fictional consequences. The final reflection is oral self-practice, not recorded or assessed. A single participation star is saved per completed world through gameRewards, with no scoring of opinions. Consequence scores remain session-local. Orientation and dedicated graded mock days have no topic game. Play is optional and stays separate from workbook submissions and course progress.


### Interactive curriculum pilot missions

A1 Day 18 (`A1-12.1`), A2 Day 8 (`A2-3.8`) and B1 Day 4 (`B1-2.4`) have optional lost-and-found, restaurant and housing missions respectively. The learner library uses the new B1 housing decision simulation; A1 Day 18 uses the saved visual room game. A2 Day 8 now uses RestaurantServiceGame: three fictional customer tables, exact menu quantities, tray assembly, integer-cent billing, replay order variation and account-scoped completion. The shared classroom restaurant pilot remains unchanged. The original pilot components remain available for the shared teaching implementation. The React component `web/src/components/PilotMission.jsx` is vendored byte-identically in the learner and Admin repositories; update both copies together. In-round state and replay variants are transient, with existing browser saves untouched; closing the game resets only this pilot. No marks, assessment task changes, backend requests, new dependencies or services. Teacher mode adds classroom discussion instructions. Validate both frontend builds and real viewport layouts before release.

### B1 optional decision games

German B1 DecisionWorld missions show one current choice and its consequence at a time. A collapsed materials panel contains the story timeline, meters, optional role-play and speaking practice. Only confirmed choices enter the timeline; reconsideration removes the preview. The authored scenario sequence and simulated points remain unchanged, and the completion star records participation, not proficiency. No recordings, AI requests or database writes are added. B2/C1 and Kiswahili retain their existing decision mechanics; shared visual animation is presentation-only.

B1 role-play adds two fictional perspectives tied to existing consequence dimensions. Their speech and animations reflect tentative deltas, and the final outcome profile reflects confirmed totals (including ties). These are optional practice prompts, not new authored branches, real stakeholder opinions or language grades. No AI generation or recordings are used.

B1 branching oral practice selects a repair, negotiation or development follow-up from the preceding confirmed choice's simulated deltas. Follow-ups are optional, unscored and use local authored templates. Their selected replies are included in the final oral recap; the original three scored simulation rounds and participation reward remain unchanged. No speech recording or external service is used.

### B2 optional debate simulations

The first 20 German B2 day IDs now resolve to three-round DecisionWorld simulations: 18 chapter-specific debate worlds reuse the existing topic scenarios with counterarguments and evidence checks, while career negotiation and the river mission retain their original rounds. Debate partners use local speech synthesis and the final argument scaffold uses confirmed choices. Simulated values are not proficiency scores; the existing participation reward, assessment content and curriculum navigation remain unchanged. Legacy catalog entries beyond day 20 are not removed by this feature.

B2 debate phase 2 adds selectable fictional context and open-question cards, counterarguments derived from the currently selected option's simulated deltas, and side-by-side comparison of that tentative choice with an alternative. Comparison never modifies the choice or totals. Selected evidence is kept in mounted state and reused in the final speaking scaffold; replay clears it. No AI or new persistence is introduced.

B2 strategic challenges derive additional fictional negotiation conditions from confirmed totals. Learners can undo the latest confirmed round before completion, which removes its simulated values and associated reply. The optional argument board keeps bounded text notes in mounted component state only; replay clears notes, evidence and challenge replies. Strategic summaries describe confirmed simulation totals rather than language proficiency. No new persistence, AI calls or recording.

B2 final visual polish adds a dashboard separating confirmed totals from tentative previews, chapter-themed completion icons, evidence selection counts and responsive layouts. Existing native meters and reduced-motion support remain available.

### C1 optional academic lab

German C1 DecisionWorld missions retain their existing authored evidence dossiers and simulation rounds. The academic lab adds ungraded learner annotations, fictional expert questions responsive to simulated tradeoffs, and a structured oral presentation using confirmed choices and annotations. Annotations exist only in mounted state and reset on replay. No external evidence retrieval, academic scoring, speech recording or additional backend services are introduced.

C1 research phase adds a learner-authored provisional claim, evidence-to-claim relationships, source review criteria and chapter-specific hypothetical follow-up findings. The selected response is included in the final research summary. These annotations and notes are local mounted state and reset on replay; they do not modify authored round scores or verify real sources. No backend, recording or AI requests are added.

C1 academic defense is an optional post-mission four-question panel using the learner's provisional claim, evidence relationships, hypothetical finding response and confirmed decision context. It provides grammatical scaffolds, temporary notes, skip/revisit and replay. Prepared status is self-reported participation in the extra practice, not a speaking grade; existing mission rewards remain independent. No recording or AI assessment is introduced.

Advanced workbook navigation replaces Ref with an optional embedded Game tab on B2/C1 lesson days with registered topic games. Legacy reference deep links resolve to Game where available; C2 and days without a registered game keep reference notes. Existing skill-cycle tabs, lesson completion and submission requirements are unchanged. The game mounts only while selected, and no extra backend requests are introduced by the navigation.

The visual room game's SVG backdrop is decorative and never receives pointer
events. Its own scene positions the real object and destination buttons in both
embedded and library layouts; the selected object's movement and scoring stay unchanged.

Shared learner game polish uses a compact responsive layout, collapsed instructions, neutral selection/evidence sounds, and an optional expanded view that preserves mounted game state. Web Audio waits for context resumption before scheduling tones. Study Buddy and assignment progress tools are visually hidden during gameplay; timed-work behavior is unchanged. A2–C1 use a collapsed settings panel for effects and expanded view. Lesson music is available separately outside the game. Decision rounds offer one local narration control for the current task when a compatible browser voice is installed. Advanced decision games keep the outcome and replay visible at completion, with the full analysis under a disclosure. C1 puts the source dossier next to the current decision and Day 3 states the evidence-checking objective before the first choice. No new backend services or costs.

The platform animation audit uses the registered learner game dispatcher and Admin classroom components in local browser fixtures. Desktop and mobile smoke coverage records each registered game and its first control, with additional rendered-motion assertions for representative engines. The advanced-scene actor keeps its preview between consecutive stops, uses context-sensitive speaking and pickup gestures, and stays in view during longer decision screens. The restaurant and classroom markets use separate stops for the current item and payment. Fixtures have no authenticated student state and block external requests.
See the [per-game animation coverage](../game-animation-audit.md) for the registry, fixes and browser results.

Games, workbooks and confirmation toasts use the shared browser feedback synthesizer. The existing game mute setting also controls workbook typing and confirmation cues. Trusted activation and page lifecycle recovery are described in the [sound and confirmation feedback audit](../sound-feedback-audit.md).

## Campus access after a fully paid contract ends

A matching, ended course opens a limited Campus view: the Course Book and Exams Room stay visible and locked, while Music, Books, Results, Account and Games remain available. A separate paid exam subscription remains subject to its existing verification. Payment, staff and enrollment checks continue to gate paid activities. A student may contact Falowen from My courses to arrange an extension on their existing account. This does not collect payment or extend access automatically. Staff work uses the existing level enrollment and preserves score and certificate records.

Explicitly dated, verified complimentary enrollments also use the Campus lock once expired, except institutional cohorts on their separate access flow. Complimentary expiry does not qualify for the paid-extension action.

Installment recovery is different from paid-course extension. Campus shows the outstanding level balance and the inclusive recovery deadline, 30 UTC calendar days after the payment deadline. After the cutoff, it points the learner to support instead of opening checkout. The existing authenticated checkout separately enforces the cutoff. A paused verified enrollment can use free Campus sections without reopening paid lessons or overriding valid access to another level.

### One-time self-study extension pilot

A verified owner of an ended, fully paid enrollment may purchase 30 days of digital course access at that exact level for a one-time **GH₵350 total**. The extension lives on the existing enrollment; orders live in a separate server-only collection. The signed learner Paystack webhook or an authenticated, provider-verified return confirms payment. Neither path rewrites tuition, contract dates, certificate eligibility, class assignment or live attendance access. No automatic renewals. Pending payments reuse a checkout link; verified payments that can no longer be attached to the exact eligible enrollment are held for staff review, not applied as tuition.

Checkout is off by default and also requires a live Paystack key. The production extension handler will not grant access from test-mode or unlabelled transactions, even if an event arrives at the production webhook. Before enabling `SELF_STUDY_EXTENSION_CHECKOUT_ENABLED=true` in the actual learner API environment, verify signed webhooks reach its existing `/paystack/webhook` handler (not just an Admin tuition webhook), and confirm the provider contract with isolated test tooling. The offline HTTP regression suite covers both the webhook and payment-return path, replay, and rejection of test-mode events; it does not send payments or confirm real webhook delivery. Use one recently ended paid account per language and verify content access, existing unrelated grants, class isolation, expiry, and the paid-needs-review case. Keep the verified-return handler available even if new checkouts are paused.
