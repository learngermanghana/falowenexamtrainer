# Authoritative source map and documentation update matrix

**Reviewed:** 2026-11-01. Prefer *source-owned* content rather than parallel hand-maintained snapshots.

| Change | Check or edit first | Related docs / validation |
| --- | --- | --- |
| Public routes, tabs, onboarding | `web/src/`, `web/public/falowen-help.md`, `web/public/falowen-navigation.json` | `web/public/llms.txt`, Help page, [Help contract](../FALOWEN_HELP_AND_NAVIGATION.md) |
| Public German / Kiswahili placement tests | `web/src/components/PlacementTestPage2026.jsx`, `placementTest2026Data.js`, `swahiliPlacementTestData.js`, `api/placement-attempts.js` | Teacher-provided Kiswahili A1–B2 diagnostic; private `SWAHILI_PLACEMENT_ANSWER_KEY_V2` Vercel secret; retain legacy key for older tickets; never commit answer keys; verify language-aware email/outbox tests |
| A1–C2 day, chapter, grammar, section | Canonical learner course content and `scripts/generateFalowenCourseMap.mjs` | Generated `falowen-course-map.json` in build output; public schedules; do not directly commit generated map |
| A1 tutor workbooks / optional music | `web/src/components/A1TutorMarkedWorkbookShell.js`, navigation and submission components | [A1 shared migration](../a1-shared-workbook-migration.md), `README.md`, targeted workbook tests |
| German A1 Day 5, self-introduction practice | `web/src/components/A1Day5IntroducingYourselfArticlesWorkbookPage.js` | The workbook ends at Teil 4 (W-Fragen). Teil 3 still uses the class biography contribution flow. The former Scrambled Sentences activity is not shown; stored contributions are not migrated or deleted. |
| A2/B1 workbooks | `BookPdfDownloadInjector.js`, `StandardWorkbookComponents.js`, `LessonActivityNavigation.jsx`, level-specific workbook sources | Compact shared lesson header, plain-English Overview with lesson-specific tabs and required parts, optional lecture resources below activities, and in-flow phone navigation that wraps within the lesson card. Open graded work and Submit from the Assignment menu. An optional book offer links to the public A2 or B1 storefront in place of lesson PDF exports. Required parts, timed locks, canonical assignment keys and [assessment sync](../assessment-task-sync.md) are unchanged. |
| A2/B1 Teil 1 speaking | `web/src/components/SpeakingMindMap.js`, `ClassSpeakingLesson.jsx`, `PresentationPreparation.jsx`, `web/src/data/classSpeakingMeanings.js` | Compact German classroom practice uses the existing A2 speaking maps and B1 class presentation cards in order. Learn shows translated cues and model sentences with optional phrases and sample answer. Memorise reveals one hint at a time. Practise hides the outline for solo or partner speaking. Presentation preparation remains independent. No embedded chat or timer. Keep regular mind maps, assessments and B1 Day 23 separate. |
| A2/B1 Teil 2 writing | `B1WritingWorkspace.js`, `LowerWritingSupportTabs.jsx`, `a2WritingIdeas.js`, `b1WritingIdeas.js` | The untimed workbook has Schreiben Task, Cheat Sheet, and Ideas. Match options to the actual task, skipping days without required writing. Insert template is above the editor (A2 letters; B1 adds opinion). An SMS uses SMS guidance, not a letter template. There is no Planning notes field. Inserting a template preserves an edited draft. Preserve the editor/AI analysis and assignment capture; do not add Ideas to timed attempts. |
| German C1 opinion writing | `web/src/data/c1ApprovedOpinionEssayTemplate.js` | Course Book writing and the Exams Room writing template share English fill-in prompts for the introduction, four content points and conclusion. The Course Book cheat sheet shows matching German examples about teacher training and AI tools. Formal emails and grading are unchanged. |
| Kiswahili workbook (Day 1 and A1 Lesson 6) | `web/src/data/swahili/dayOne.js`, `web/src/data/swahili/daySix.js`, `web/src/components/SwahiliCourseBook.jsx`, `web/src/components/SwahiliDaySixWorkbook.jsx` | Public preview `/swahili`; learner campus shows the Kiswahili book only for `studentProfile.program === "swahili"`. Day 1 and restaurant Lesson 6 source-grounded Kiswahili–English vocabulary is searchable within Grammar; other topics remain pending. Day 1 and Day 6 writing/reading submissions and staff reviews are scoped to their respective lesson and user. Day 6 Music uses the separately published Swahili recording and optional listening questions. New submissions use automatic marking when the workbook reference and assessment checks pass. |
| Workbook reading vocabulary | `web/src/data/contextualReadingVocabulary.js`, level glossaries and `InlineReadingTranslations.jsx` | Three inline phrases per text block. More vocabulary expands additional exact matches locally. Advanced priority phrases include plain German. Save phrase stores the sentence and lesson locally under the signed-in student’s ID for Campus Vocab. |
| B2/C1 Speak | `SpeakingLesson.jsx`, `advancedSpeakingLessons.js` | Use source day 1–28, including optional B2 days. Show one daily question on Speak. C1 uses the current content profile question. Keep separate exam exercises on Learn. Memorise hides the examples. The practice timer is optional and never marks work complete. |
| A1–C1 personal revision notes | `RevisionNotes.jsx`, `revisionNoteModel.js`, `revisionNoteStore.js` | German A1–C1 workbook navigation, standalone grammar pages where applicable, and the Course Book archive. Bookmarks copy passages and corrections into users/{uid}/germanRevision/{level}/days/{day} with transactional version checks. Preserve old feedback notes, assignment grants and lesson restrictions. A1–B1 opens the notebook without changing the active tab or draft; B2/C1 uses the dedicated My Notes tab. Marking does not automatically create a note; learners can save a complete marked attempt from Saved Texts and expand it without changing the original. |
| B2/C1 workbook navigation and My Notes | `advancedLessonTabs.js`, `StandardWorkbookComponents.js`, `LessonFeedback.jsx`, `GuidedWritingWorkspace.js` | Learn, Speak, Write, My Notes, Resources. Resources contains music and available story adventures. Keep B2 rotating completion and C1 lesson checks. My Notes contains only learner-created notes and bookmarks. Save full attempts from Saved Texts as editable Writing notes for the original day, preserving paragraph breaks. Write → Marked writing history keeps feedback and previous attempts separate. Local draft backups and earlier device-only notes are preserved. Keep course map and public help aligned. |
| B2/C1 workbook grammar and reading support | `advancedGrammarGlossary.js`, `advancedReadingGlossary.js`, `InlineReadingTranslations.jsx` | B2 grammar explanations and examples and C1 grammar rules use the existing click-to-reveal English phrase meanings. C1 course reading includes the academic practice passages. Glosses are authored separately from questions and solutions. |
| German A2, B1 and B2 writing guidance | `web/src/data/guidedWritingTemplates.js`, `web/src/data/b2WritingTasks.js` | Course Book writing editors and cheat sheets share English fill-in prompts and German examples: A2 formal and informal messages, B1 messages and opinion posts, and B2 formal messages and extended opinion posts. Learners adapt the prompts to the actual task points; word targets and timed mocks are unchanged. |
| B2/C1 writing ideas | `web/src/components/WritingCheatSheetTabs.js`, `web/src/data/writingIdeas.js`, `b2WritingIdeas.js`, `c1WritingIdeas.js` | Write → Ideas is optional brainstorming support for the current untimed lesson. Keep headings in the exact task order, with three or four short German cues per point. Use appropriate formal phrases for letters. Keep Cheat Sheet, drafts, marking and timed exams unchanged. |
| B1–C1 writing video publication | `web/src/data/writingVideoResources.js`, `WritingCheatSheetTabs.js`, `B1WorkbookWritingCheatSheetInjector.js` | The historical writing-video catalogue is not a publish list. Write shows only verified non-AI writing support in B1–C1. Keep Learn/Grammar videos and teacher lectures separate. |
| Assignment questions or answer keys | Student-facing task source, `scripts/generateAssessmentTaskRegistry.mjs` | Registry `--check`, rubric and marking tests |
| Full exams / mock publication | Server-owned answer keys and registered exam engines | [Mock factory](../mock-factory-a1-c2.md); review before labeling `ready` |
| Music MP3 additions | Approved `music/<level>/day-XX/` R2 folder and music discovery API | [Music publishing](../music-publishing.md), [music workflow](../workflows/music-and-lyrics.md) |
| German lyrics / cues / translation | `web/public/music/approved-recording-lyrics.json`, `timings.json`, `studio-drafts.json`, `english-translations.json` | Exact recording key, lyrics match, [timing guide](../music-recording-timings.md) |
| ChatGPT Companion tools / OAuth | `functions/functionz/` MCP handlers, scopes, demo tests | [MCP reference](mcp-plugin-reference.md), [plugin release](../chatgpt-falowen-companion.md) |
| Student identity, private data, payment | Server rules, consent and permissions | [Privacy](student-data-and-privacy.md); never make public documentation reveal private records |
| Public tuition currency estimates | `functions/functionz/publicFxRates.js`, `web/src/lib/falowenFxRate.js`, public class brochures, signup and learner billing components | Display-only EUR/USD; GHS remains authoritative. See tuition currency contract below and public FX and dual-currency pricing regression tests. |
| Admin marking, attendance, AI Music Studio | **falowenadmin** repo | Admin `AGENTS.md`, Admin `docs/ai/` and owner-scoped tests |

## Lower-level German self-study

The frontend and server levelEnrollmentAccess modules derive optional practice levels from the verified German ledger. Preserve legacy-only profiles and historical paid revision. Lower-study orders in selfStudyExtensionOrders use a distinct FAL-LOWER- reference, authenticated return verification, and the existing signed webhook. Store time-bounded grants on the sponsoring level only. Do not create a tuition credit, change class or renew the main contract. The server prices one missing level at GH₵350 and all available missing levels at GH₵700 when two or more remain. Expiry is the later of 30 days after payment and midnight after the original contract end in Ghana. Recheck eligibility before settling. Changed orders require manual review. Test with `node --test functions/functionz/lowerStudy.test.cjs`.

## Tuition currency display and payment contract

For a remaining instalment, `/paystack/initialize` checks the current language and level on the authenticated profile. When the corresponding level enrolment exists, `functions/functionz/levelBilling.js` creates the same `FAL-LEVEL-` payment intent used by level checkout. The older tuition card keeps its `authorization_url` response. The enrolment ledger must agree with the account balance. Payment recovery and settlement use the stored reference and tuition credit, excluding the processing fee. Initial payments, queued upgrades and accounts without a matching level retain their existing paths. Run `node --test functions/functionz/legacyBalanceCheckout.test.cjs` to check this flow.

Published German and Kiswahili class listings, online and downloadable brochures, registration payment options, learner tuition balances, and applicable pre-Paystack payment summaries show the authoritative Ghana cedi (GHS) amount with indicative EUR and USD equivalents when a valid quote is available. The euro estimate is shown before the dollar estimate. Full fees, initial installments, remaining balances and applicable checkout fee shares are calculated in GHS first. Downloaded brochures capture the available estimates at generation time; they are not fixed foreign-currency offers. All contractual tuition, enrollment ledgers, installment eligibility, discounts, Paystack checkout and verified payments remain GHS. A card provider may use a different conversion rate or levy its own fees. This does not enable EUR or USD settlement, change tuition, or alter private or institutional enrollment policies.

The existing public `/fx/usd-ghs` endpoint in `functions/functionz/publicFxRates.js` continues to supply USD/GHS and now includes optional `usdToEur` and `ghsToEur` fields derived from the same upstream USD quote (`ghsToEur = usdToEur / usdToGhs`). `web/src/lib/falowenFxRate.js` formats presentation-only amounts for learner components; public brochure and catalogue scripts consume the same endpoint. The existing daily shared Firestore cache is reused; a legacy USD-only cache is refreshed on demand under the existing refresh lease, with bounded retry delay if EUR is missing or the upstream request fails. No additional scheduled job or per-visitor upstream currency request is needed. Missing or invalid EUR rates omit the EUR estimate while retaining a valid USD estimate; if no usable rates are available, the GHS price and payment flow remain available. Cached fallback quotes may be stale; estimates are not guaranteed bank rates.

Release verification: deploy the updated backend and learner web app, verify the public FX response contains a valid EUR cross-rate, check German and Kiswahili listings and brochure downloads, signup and billing on mobile and desktop, and confirm the GHS checkout amounts and signed payment verification are unchanged. Run the public FX and dual-currency pricing regression tests and `node scripts/checkAiDocumentation.mjs`. Admin is not changed by this learner pricing display update.

## Students sheet payment synchronization

The canonical learner Firebase `students/{documentId}` record is the source for the Students Google Sheet upsert. `functions/functionz/studentsSheet.js` must write confirmed `paid` tuition before considering legacy `paidAmount` fields or the Admin `initialPaymentAmount` intent. A previously approved organisation student's `studentCode` may differ from the stable Firestore document ID; the upsert matches an existing sheet row by student code, UID **or email** and must update the row rather than append a second one. Organisation payment credits and human-readable student-code repairs are made in the separate Admin repository; this learner repository owns sheet synchronization.

Student signup stores Course type as `courseType` (`full_course` or `exam_preparation`). The Students Sheet exports it as `CourseType`. Legacy profiles infer a type from the existing exam-only account flag. Class delivery and schedule information stays with the class. Account settings use the authenticated course-type endpoint, and Firebase access changes follow the server-owned `courseAccountAccess/{uid}` policy. Existing course billing and paid exam subscriptions carry over. Exam-only registration may include the existing exam trial. A first full-course enrollment from an exam account requires a selected open German class and confirmed full tuition through the signed Paystack webhook. Regular full-course signup continues to offer its existing trial and payment options.

The dedicated public Exams landing page (`web/public/exams-landing.html`, served at `https://exams.falowen.app/`) links to `/signup?program=german&courseType=exam_preparation`. The explicit supported `courseType=exam_preparation` query preselects German Exam Preparation ahead of a saved signup draft; the existing explicit professional-course request takes precedence, and university invitations/course discounts continue to enforce full-course registration. The learner can still change the course type in the form. The landing page shows GH₵99 per 30 days for one level plus display-only daily EUR/USD estimates from the shared FX endpoint; it does not grant entitlements or change checkout amounts. Existing exam trial grants are seven days for A1–C1; C2 has no trial grant. Signup/login are the main landing actions, while direct public SEO routes remain unchanged.

### German Exams Room provider overview

Goethe and ÖSD use the same overview component and responsive styles in `web/src/components/ExamsOverviewPage.js` and `ExamsOverviewPage.css`. `OsdRoom.jsx` supplies provider-specific mock availability, skill descriptions, browser-local exam date and progress. ÖSD cards preserve `provider=osd` in their destination URLs. The Goethe coach, countdown, cloud results and AI study partner remain Goethe-only; ÖSD progress reads existing UID/level-scoped browser records and manual self-check coverage, not Goethe grades. A1/A2 have eight practice sets with Hören in the first; B1 has eight three-skill sets; B2 has one three-skill practice set, and higher levels link to official materials until native content is available. Trial/locked users retain existing access restrictions; the overview does not unlock paid sections. No task IDs, assessment data or scoring rules are changed.

The mock and practice-set catalogue design is shared through `ExamLibraryLayout.jsx` (the same header, cards and actions used by `MockExamLibraryPage.js`). ÖSD A1/A2 and B1 practice lists and A1–B2 native mock libraries use that shared layout; individual ÖSD task workspaces retain their own question renderers, timers, audio and review APIs, with Falowen's shared visual tokens. A1/A2 speaking already uses the Goethe speaking workspace CSS; higher-level official-material fallbacks remain explicit. The ÖSD Exam File displays the same style of progress and exam-hub cards with its existing account- and level-scoped browser records, date and official ÖSD materials link; it does not display Goethe schedules, fabricate scores, or persist new cloud grades. The shared Exams Room header and section navigation keep the active provider, including direct ÖSD URLs. No new server calls or scheduled jobs are introduced for the design.

The exam payment options and checkout (`MockExamCommerce.js`) use `indicativeCurrencyText` from the shared FX quote for the exam base price and the final GHS total including the existing fee contribution. EUR/USD are indicative only; the checkout request still contains the level and package ID, and the server determines the GHS amount. The legacy `/mock/register` redirect now also passes `program=german&courseType=exam_preparation`. Regression coverage includes the existing B1 practice integration tests with router/auth/exam fixtures, shared overview and Exam File progress isolation, and the dual-currency checkout contract.

The Students Sheet also exports `AccountType` (`course` or `exam_only`). Automations use this value to determine whether course billing still applies when a learner selects Exam preparation. Existing `LearningMode` cells remain historical, and the sync appends missing headers. For the separately hosted Falowen Automations v5.11 Apps Script, use the [course-type patch](../../apps-script/student-course-type-v5.11.patch). Save the original script locally as `FalowenAutomations.gs`, apply the patch with `patch -p1 < /path/to/student-course-type-v5.11.patch`, and review the patched script before installing it. The patch preserves the existing automation settings, skips tuition mail for exam-only accounts, and keeps exam subscriptions out of tuition lead reconciliation.

## Public documentation precedence
1. **Authenticated account facts:** verified learner-scoped server/MCP responses.
2. **Published lesson behavior / page navigation:** current app routes plus official Help and generated course map.
3. **Technical implementation:** code, regression tests and the relevant technical doc.
4. **Historical design notes:** useful context, **not** current status or authority.

If contradictory, inspect source and release state; revise outdated docs in the same PR. Do not change a "last reviewed" date unless you actually checked the linked source.

## Documentation checks
Run `node scripts/checkAiDocumentation.mjs`. It validates required sources, internal links in the AI foundation, and agreement of the public AI navigation review stamp. It is not an E2E route/auth test and cannot replace release checks.

## German B2 Course Book

The B2 Course Book uses the aligned self-learning schedule in `web/src/data/selfLearningLessons/b2/b2SelfLearningCourseSchedule.js`. The chapter order and exam training plan come from `web/src/data/b2CoreCurriculum.js`. Days 1–20 are the core chapter sequence. Days 21–28 outline exam training. Optional supporting lessons and exam practice use their original source-day links. The separately published final mock retains its dedicated route.

## Kiswahili Course Book layout

Published Kiswahili Radio episodes use the same Radio-first screen and Continue
button as German A2 Day 1. A1 Days 5, 6, 10, 11 and 12 and B1 Day 28 open Radio
before the workbook navigation. Continue preserves any requested workbook
section. AI lessons retain their workbook placement. Lessons without a
configured episode open directly to the workbook; Kiswahili A2 has no published
workbooks yet.

Kiswahili A1 Day 4 (**Nchi na Lugha**) replaces its old three-question short-answer Lesen with the instructor-supplied Amina–John countries/languages dialogue and five four-option multiple-choice questions. Hören now has five four-option questions based on the teacher-provided Kenya–Tanzania conversation and reads the private R2 key `swahili/A1/day-04/day-04.mp3` only through the existing Firebase-authenticated, fixed-key signed-audio endpoint `/api/course-media/swahili/a1/day-4/audio-url`. The learner workbook contains question prompts and options but no correct-answer key or public audio object URL. New Day 4 submissions use `readingVersion: 2`, so Admin applies the revised tutor key and includes listening; existing unversioned submissions retain the old three-question reading reference and no listening requirement. The learner review identifies older submissions rather than showing them under the new questions, and Day 4 revision drafts use a separate local key. The teacher-provided transcript is the basis for the five Hören questions; verify that the uploaded recording matches it before releasing to students. This does not change other lessons.



Kiswahili A1 Day 11 uses the signed recording `swahili/A1/day-11/day-11.mp3` in Teil 4. Day 11 sends the learner’s writing and five reading and five listening choices to the tutor through Review & Submit. Admin owns the reference answers.

Kiswahili A1 Day 7 uses the private R2 recording `swahili/A1/day-07/day-07.mp3` via the existing signed-audio flow. Its five listening questions are included in the tutor submission. The Grammar tab covers present-tense preferences, polite requests, hunger and thirst, and food and drink vocabulary.

Campus uses the shared German Course Book **Level** selector and the same enrolled-level ceiling for Kiswahili. A B1 learner can browse A1, A2 or B1, and an A2 learner can browse A1 or A2. A2 and B1 display titles from `a2B1TitleDictionary.json` in the existing lesson-card layout. Published workbooks and tutor progress are available across levels through the shared Kiswahili registry (`web/src/data/swahili/curriculumRegistry.js`). A2 currently has no published workbooks; B1 Days 26–28 are published. Switching the visible level does not update enrollment.

The Kiswahili A1 Course Book has 20 tutor-marked workbooks. Review & Submit shows the learner’s writing, reading and assigned listening responses. An explicit final submission sends the workbook to the Swahili marking queue. Grammar self-checks remain separate.

Falowen's existing learner shell is **programme-aware**: only the authenticated student profile's `program` determines whether Campus displays the German or Kiswahili learning experience. Kiswahili accounts reuse the same header, logout, shared Course Book styles, and Account Settings. Home uses the existing Falowen card components with Kiswahili-specific copy and level-specific published assignment progress and Continue Learning links; it does not show German mock exams, German ChatGPT Companion, German music/books, German vocabulary, German results, attendance, or German class-member views. The unavailable sections are filtered from navigation and forbidden by Campus section permissions; German account navigation is unchanged. Non-staff Kiswahili learners opening German Campus routes, attendance or Exams Room deep links return to their own course, including on the exams subdomain, while non-staff German learners cannot open Kiswahili Campus workbooks. Staff retain their existing review paths. This is a frontend programme boundary; Firestore security rules remain authoritative and unchanged.

The overview shows tutor feedback for the current submission and links to the lesson review. Public previews support local practice. A signed-in Kiswahili learner can submit through Campus.

Kiswahili students signed into a profile with `program: "swahili"` who open `/swahili`, `/swahili/day-1` or `/swahili/day-6` are redirected to their corresponding **Campus** Course Book route. This deliberately reuses the same Falowen learner header, Campus navigation, account controls and logout as the German course rather than maintaining a separate Kiswahili site chrome. Direct lesson URLs retain query parameters (including the selected Submit tab). Public Kiswahili previews remain available to signed-out visitors and authorized staff. Signed-in German learners opening those links return to their German Course Book. The redirect is performed only after the authentication session has resolved. No assignment IDs, submission records, lessons or German programme navigation are changed.

The public Kiswahili preview and Campus Course Book use the German Course Book's shared styles, lesson search and filters, and mobile Continue/Submit controls. The Campus overview calculates progress from the signed-in learner's published workbook submissions and displays tutor review status from the corresponding teacher review records. A submission contributes to progress when saved. Reviews are qualitative, so the mastery slot displays the number reviewed. The public preview shows the published assignment count, first lesson and learning mode. Submit opens the selected workbook section through `?view=submit` and preserves the lesson's Radio opening. Both workbooks provide previous and next section controls.

## Kiswahili A1 Lesson 6 interactive grammar study — 13 November 2026

The existing `MgahawaniGrammar.jsx` now adds brief English rules, original-example callouts, a color-coded affirmative/negative breakdown of `ninataka / sitaki`, and exactly one **ungraded**, browser-local multiple-choice self-check per teacher-authored grammar chapter. Topic navigation controls one expanded chapter at a time; the original seven chapter explanations, conjugation tables, numeral agreement tables, sample prices, and conversation are retained unchanged in `mgahawaniGrammarAndSong.js`. `mgahawaniGrammarPractice.js` owns the optional study checks and four-part restaurant scenario (polite order, rejecting meat, two cups of tea, total price); `MgahawaniGrammarPractice.jsx` renders answers and feedback locally without Firestore requests. Mobile styling is scoped to Mgahawani, with vertically stacked explanations, accessible touch-size controls and horizontally scrollable source tables. The new grammar checks do **not** affect reading/writing submissions, score reporting, staff marking, or lesson-completion requirements; do not add these practice answers to saved assignments.

## Kiswahili A1 Mgahawani grammar + song content — 13 November 2026

The teacher supplied `22MGAHAWANI GRAMMAR AND SONG LYRICS.docx` as the authoritative source for the existing A1 Lesson 6 Grammar and Music tabs. `web/src/data/swahili/mgahawaniGrammarAndSong.js` preserves all seven chapter topics and source examples: polite requests (Naomba/Ninaomba), the six grammatical persons, the affirmative/negative present of kutaka, availability and prices (Mna?/ngapi), counting through thousands and sample shilling prices, noun-class numeral agreement, and locative -ni. It includes the document's restaurant conversation. `MgahawaniGrammar.jsx` renders the source as one navigable set of expandable topic cards, table-based paradigms, a model dialogue, and collapsible existing vocabulary/dictionary. This adds no new course route or independent grammar system. `MgahawaniSong.jsx` shows the document's full MGAHAWANI lyrics within the existing Music tab, by named song section. **Lyrics are text only:** no song recording, player, or timing is asserted. The shilling amounts in Grammar are the document's *practice* prices and are not real menu prices. Existing submission prompts, saved data and teacher marking are unchanged. Styling is scoped to the Lesson 6 workbook to preserve other Swahili and German pages.

## Kiswahili A1 Lesson 6 — Mgahawani — 13 November 2026

Kiswahili workbooks use the shared Falowen Radio opening when the lesson data includes a radio resource. Day 6 opens with the Mgahawani episode on both the public and Campus links. Continue opens the workbook and preserves the handoff on refresh. The Day 6 AI lecture appears above the workbook activities. Its YouTube ID is stored in the same lesson record under `aiLecture.youtubeId`. To add another episode, follow the `radio` entry in `web/src/data/swahili/daySix.js`.

Ruth's supplied PDFs, `FOOD&DRINKS=LIKE&DISLIKES.pdf` (26 pages) and `Odering Food.pdf` (28 pages), are the content sources for the restaurant workbook. **Mgahawani is syllabus topic 4 but A1 course lesson 6**, as specified by the teacher; this does not imply that lessons 2–5 exist. Published routes: `/swahili/day-6` preview and `/campus/course/swahili/day-6` for the course. It uses the same `Music / Grammar / Teil 1 / Teil 2 / Teil 3 / Teil 4 / Submit` navigation as Day 1 and the standard A2/B1 workbook tabs. Grammar includes food and drink vocabulary and the original preference question/answer patterns, Teil 1 adapts the Amani–Furaha and Mhudumu–Mteja dialogues to partner practice, Teil 2 is guided writing, Teil 3 offers a practice menu assembled from source items and source-grounded dialogue reading, and Teil 4 is teacher-read optional listening. The source PDFs do not publish menu prices or audio: **none are fabricated or embedded**. The new vocabulary group is labeled `day-6` in the existing dictionary; remaining syllabus headings have no launched vocabulary. Day 6 submissions are separately stored under `users/{uid}/swahiliLessons/day-6`, saved only when the student chooses Submit; there is no automatic grading. Staff can open `/swahili/day-6?teacher=1` (or the corresponding Campus link) to use the existing on-demand Swahili review queue for submitted Day 6 writing/reading. That queue uses the same indexed, paginated collection-group lookup as Day 1, but filters to `swahili-day-6`, validates the canonical owner from the `users/{uid}/swahiliLessons/day-6` document path, and stores feedback separately under `swahiliTeacherReviews/{uid}_day-6`. Day 6 learners read their own feedback only on opening Submit. Day 1 review feedback remains at `swahiliTeacherReviews/{uid}`, so reviews do not overwrite one another. German routes and curricula are unchanged.

## French course archival and Kiswahili Day 1 — 12 November 2026

The unused French **course** schedule and class catalog are archived under `web/src/data/archive/french/`. The inactive historical French sign-up component and legacy `program: "french"` rendering remain available for reversibility, but there is no live French enrolment path to re-enable automatically. No existing student records, payments, course permissions, German levels, assignment keys or marking infrastructure were migrated or deleted. French **interface translations** remain available to users who choose that language; they are separate from the archived French course.

The first Kiswahili course-book pilot reuses Falowen's learning layout and A2/B1-inspired section pattern, but is intentionally independent of German answer keys and completion tracking. The public review route `/swahili` lists Day 1 and the separately authored Lesson 6, `/swahili/day-1` opens that lesson, and programme-scoped signed-in learners with `program: "swahili"` see it on Campus Course Book. Content is drawn from the supplied teacher lesson `Kiswahili Alfabeti, Sauti na Matamshi`: five vowels, sample consonants and combinations, syllables, stress and exercises. Music has **no published recording**; listening is teacher-read and its answer check is ungraded/browser-local. A **searchable Day 1 starter Kiswahili–English dictionary** is available within the Grammar tab, built only from the Day 1 vocabulary source. The 20-topic A1/A2 teaching syllabus supplies topic headings; beyond source-backed Day 1 and Lesson 6, vocabulary and lessons remain unpublished. Logged-in learners can submit Day 1 writing and reading to their own `users/{uid}/swahiliLessons/day-1` records; a staff-only review view can read those records and write feedback to `swahiliTeacherReviews/{uid}`, which students see on Submit. Staff review uses canonical owner UIDs from Firestore paths, filters submitted Day 1 records on the server, and loads them in ordered pages (with a collection-group index). The homepage Sign up button opens the shared signup form. Learners select German or Swahili (Kiswahili) in the Learning step. Swahili opens an online A1 workbook trial without a German class or checkout and offers a Start Day 1 button on the welcome screen that opens the first Campus workbook after saving onboarding. No recorded audio or automatic grading has been launched. The approved Day 1 teacher presentation is also available in the **separate Falowen Admin** teaching-slides language selector; it is not an extra learner workbook tab.

## Kiswahili trial entry

A signed-in learner with an active Kiswahili trial bypasses the first-login onboarding checkpoint. Entry from signup or the old onboarding URL goes to the Day 1 Campus workbook. Existing trial dates remain authoritative, and onboarding Paystack cannot initialize checkout for an active Kiswahili trial or fall back to German A1 tuition for an unpriced Kiswahili profile.

## Kiswahili feedback from Falowen Admin

Campus → Results shows only the signed-in Kiswahili learner’s Day 1 and Day 6 submissions, review status, tutor score and feedback from the current Firestore review. A revision link opens the workbook’s Submit tab. Admin publishes the manual score to the existing score Sheet queue and emails a link to Campus Results. The workbooks do not enter automated AI marking.

Falowen Admin Marking → Swahili reads the existing Day 1 and Day 6 submissions from `users/{uid}/swahiliLessons/day-{day}`. These records do not enter German assignment or score collections. The tutor's decision and feedback use the existing per-lesson review documents. Students see feedback in their workbook's Submit tab after the latest saved submission is reviewed. A new submission waits for a fresh review. The learner repository owns the production Firestore rules and composite index for this queue.

## Kiswahili A1 Day 5

Kiswahili A1 Day 5 is a tutor-marked workbook at `/swahili/day-5` and `/campus/course/swahili/day-5`. Its registered recording is `swahili/music/A1/day-05/Karibu Kufahamu Familia Yangu.mp3`. Published lyric timing comes from the matching R2 sidecar.

The separate `swahili/A1/day-05/` prefix is reserved for future Hören recordings.

Falowen Music uses the same player for its German and Swahili tabs. Swahili tracks are registered in `web/public/music/swahili-catalog.json` and the exact public R2 music allowlist. The lyrics API supplies the existing recording lyrics and any later published timings.

Swahili Day 5 uses the shared German-layout workbook music player and exact-key English translations. The bundled Swahili timing comes from recording-based word alignment and is labeled estimated until playback review. Campus Music opens the Swahili library for Swahili learners. Books, Vocabulary, Attendance, Class Members and Discussion use Swahili placeholders until their content is adapted.

A1 and the published B1 Day 28 workbook show learner responses and require explicit final confirmation. Title-only A2 and B1 entries have no assignment page.

## Kiswahili A1 Day 1 and Day 5 workbook practice

Day 1 and Day 5 reuse the Day 6 grammar self-check component for local practice. Day 1 keeps its writing fields and reading question IDs, with a new reading passage and aligned Day 1 tutor references in Admin. Day 5 collects the family writing, reading, radio and recorded listening responses.

## Published reference answers

German Campus Results loads the learner-owned reference snapshot when the learner opens result details. Legacy results continue to support their existing links.

Kiswahili Campus Results shows the reference snapshot attached by Admin to the current published tutor review. The result email links to the relevant Day 1 or Day 6 result.

### German and Swahili enrollment

The Admin Class tab labels each level by language. Campus opens the selected language at its assigned level. Swahili currently has published course books at A1 only.

Admin keeps the primary programme and placement in the existing student fields. An active second course is identified by `secondaryProgram` and uses its own level and class in `coursePlacements[secondaryProgram]`. Retained placements do not grant access. Campus selects an enrolled course for the current browser tab. German results and Swahili tutor reviews keep their existing identifiers, stores and publication workflows. Deploy the learner Firestore rules and Campus switch, then the Admin profile API, Swahili result worker and Admin editor before assigning dual enrollment.


## ChatGPT Exams Room content (15 November 2026)

The Sprechen prompt dictionary is `web/src/data/speakingDictionary.js`, the Schreiben practice source is `web/src/data/examWritingWorkspace.js`, the list of actually published mock routes is `web/src/data/mockExamCatalog.js`, and reviewed A1 Mock 02/03 Lesen/Hören come from `web/src/data/a1FinalMock2Data.js` and `web/src/data/a1FinalMock3Data.js`. `scripts/generateChatgptExamContent.mjs` selects only public learner-visible fields into the server's generated ChatGPT snapshot. Do not maintain a second manually copied mock bank or expose hidden answers/audio object keys.

## Public upcoming classes

Admin Live Classes owns the scheduled German and Swahili cohorts in Firestore. The public classes endpoint returns Swahili A1 listings in `swahiliClasses` and keeps the existing `classes` array for German brochure, registration, and placement consumers. [Upcoming Classes](https://www.falowen.app/classes/) shows published Swahili class dates, timetable and confirmed tuition when present, with a WhatsApp enquiry link. Swahili listing visibility requires an open, publicly visible class with successful session generation. Swahili listings use no German placement, course agreement, or Paystack flow.

## Kiswahili A2 and B1 course dictionary — 18 November 2026

Campus uses `web/src/data/swahili/a2B1TitleDictionary.json` for A2 and B1 lesson titles. Entries retain their Kiswahili IDs and the corresponding German chapter order and source IDs. Entries marked `titles-only` have no workbook. Speaking mock titles describe Kiswahili practice.

B1 Day 28 (chapter 10.28), *Kutunza Mazingira katika Maisha ya Kila Siku*, has status `workbook`. The B1 course card opens `/campus/course/swahili/b1/day-28`. The route supports signed-in Kiswahili learners enrolled at B1 or higher and staff. The radio transcript opens before the workbook. Continue opens the requested workbook section using the shared radio-first gate. The workbook includes bilingual lyrics, grammar, speaking, writing practice and self-review. Teil 3 contains the environmental-care reading, bilingual vocabulary support and five written comprehension questions. Teil 4 plays `swahili/B1/day-28/day-28.mp3` on request through the signed listening endpoint. Learners send their writing and all ten written comprehension responses to `users/{uid}/swahiliLessons/b1-day-28` for tutor marking. The answer key stays in Admin.

### Mobile course signup

Standard new visitors on phones choose their course and see the current tuition
before entering account details. Paid courses show a free-trial choice and a
separate pay choice; permitted installments remain visible within the pay
choice. The existing contact and policy review is still last. Desktop,
returning drafts, invitation links, special signup links, and native iOS keep
their established paths. Pricing and Paystack rules are unchanged.


### Central tuition and time-limited promotions

Admin → Invitations → Pricing & Promotions manages public full-course signup
rates in GHS by language and level. Blank German A1–C1 overrides use the
existing GH₵3,000 rate; public Kiswahili A1 continues its unpriced trial flow
until a base fee is explicitly configured. A single whole-percentage
promotion can run between a start and end in Ghana time (start inclusive, end
exclusive). No special signup link is required. It does not apply to
institutional invitations, exam/professional products, books, renewals, or
existing tuition balances and does not combine with individual links.

`coursePricing/current` is private and changed through owner/admin GET/PUT
`/api/course-discounts/admin/pricing`; the public pricing endpoint projects
only current amounts and pricing boundaries. Public Classes uses those
same amounts. Firestore validates new-account tuition against the published
regular/promotion amounts and server clock. The amount saved on successful
signup stays with the enrollment; a campaign ending does not reprice it.
Pending admissions reviews use the eligible current price at approval. The
existing authenticated Paystack checkout uses the saved balance, applies
the same fee-sharing policy, and verifies payments as before.

Release the learner Firestore rules and pricing-aware learner UI/API before
opening the Admin panel for changes. Verify a test signup with a timed
offer, expiry, and the initialized checkout total before creating a live
promotion. The release includes no default live offer.


### Course discount links

Admin creates offers through the Campus `/api/course-discounts/admin` API. A share link opens signup or sign-in tied to the offer's program and level. A learner's first checkout can allocate one use and save server-calculated GHS tuition. Allocation is transactional and bound to the learner; expiry and revocation stop new allocations. Already allocated offers keep their price for retries. A signed Paystack payment marks the first redemption while normal tuition, balance and contract rules still apply.

Workbook submissions carry the course program (`german` or `swahili`). Admin uses the submitted course to label score rows and route tutor copies for dual-program students.


## Public German and Kiswahili A1–B1 placement assessment — 21 November 2026

The homepage consolidates visitor decision paths into the main trial CTA and the six learning-tool tiles after the language programmes and reviews. The placement tile in `FalowenClassroomHome.jsx` can select **German** or **Kiswahili**; both use the existing `/placement-test` route, with `?language=swahili` for Kiswahili. The exam practice tile remains German Goethe/ÖSD practice. The main signup links retain normal signup language selection. The older standalone three-way `HomepageStartPaths` component is retained but not mounted.

On phones (700 px and below), the homepage puts the existing login and signup actions in their own full-width row. The secondary navigation is grouped under Explore, with a shorter introduction and a single hero photo. Desktop navigation, hero, and destination URLs are unchanged. The mobile preference is CSS-scoped to the public homepage.


Both placement experiences reuse the same public 30-question / 20-minute timer, resume-from-local-browser behavior, result email/outbox, existing private PlacementAttempts sheet, and Admin monitoring endpoint. A separate browser key and language marker on every start/complete/contact event prevents German and Kiswahili attempts or admissions messages from being interchanged. A signed start ticket is checked against the submitted language before accepting a Kiswahili completion. The result CTA passes `program=swahili` for Kiswahili, rather than sending learners to the German class list.

The question wording and four choices in `web/src/components/swahiliPlacementTestData.js` are transcribed from the teacher-supplied four-page PDF `SWAHILI CEFR PLACEMENT TEST (A1–B1)`; **the PDF and confidential answer key must never become downloadable public assets or be committed to this public Git repository**. The key is stored only as the encrypted `SWAHILI_PLACEMENT_ANSWER_KEY` Vercel environment variable (30 zero-based comma-separated option indices). Kiswahili answers are scored exclusively by the backend, and the frontend displays the score returned by the server. Kiswahili submissions do not display the teacher's correct-answer key in the browser. No new cron jobs, polling workers, or databases are added.

The teacher's thresholds are distinct from German's existing scoring: 8/10 for A1 mastery, 8/10 for A2 advancement, 7/10 for B1 mastery. This gives suggested A1 when A1 < 8, suggested A2 when A1 ≥ 8 but A2 < 8 or B1 < 7, and suggested B1 only when all three thresholds are passed. A suggestion is **not** an official CEFR certificate or a replacement for a speaking/writing interview.

Review before public release: the supplied source contains potentially awkward prompts in questions 24, 26 and 27. They are transcribed as provided, without silently editing the instructor's test. If the teacher revises those questions, keep the numbering, four choices, answer key and any saved attempt versions aligned. Validate with `web/src/components/swahiliPlacementTestData.test.js`, `web/src/components/FalowenClassroomHome.test.jsx`, `web/src/components/HomepageStartPaths.test.jsx`, and the existing placement server/outbox/email tests. For docs updates, run `node scripts/checkAiDocumentation.mjs`; for published assessment changes, run `node scripts/generateAssessmentTaskRegistry.mjs --check`. Deploy only after appropriate build and pipeline checks, and verify actual production revision.

### Kiswahili shared learner progress

The Home dashboard, Course Book and Results consume `useSwahiliProgress` and the curriculum registry, which derives publication status from the existing A1 curriculum and A2/B1 title dictionary. Existing lesson document IDs, tutor review IDs and submission contracts are unchanged. On page mount the hook reads the learner's existing submissions once and fetches reviews only for submitted workbooks; no listener, polling or writes are added. Revisions take priority in Continue Learning. Progress measures submitted published required assignments, not completion of the full planned syllabus. Unknown data is not reported as zero. No new learner routes or permissions are introduced.

## Owner Course Book testing access

The verified owner can select Developer testing access in Campus → Course Book or Account, using the current enrolled language and a temporary testing level (German A1–C2; Kiswahili A1–B1, published lessons only). `web/src/utils/ownerCourseTesting.js` defines the identity, session and course-route checks; `web/src/App.js` holds the selection in memory, resetting on language change, logout or reload. The selector does not change `students`, `levelEnrollments`, payment grants, class assignment, or sheet synchronization. The Course Book suppresses its automatic completion snapshot while testing. The actual profile remains authoritative in Account, billing, and Exams Room. This is live course navigation, not an isolated data sandbox: explicitly submitting work or using ordinary progress controls may still save to the owner's real account. Server permissions, assessment rules, and payment eligibility are not expanded by the selector. The private C1 Day 2 course recording has a narrow server-side exception for the verified owner when the only denial is the lower assigned level (`c1_not_assigned`). Fresh Firebase Auth and account policy verification and exact recording-key validation remain required; explicit enrollment blocks and exam-only accounts are not overridden. Ordinary test accounts require their own valid course entitlement. This exception does not cover C1 exam audio. Use a dedicated test account for end-to-end submission and payment tests. No scheduled jobs or new data subscriptions are introduced.


### Owner class timetable preview

Campus → Account or Course Book → Developer testing access → Preview a class timetable. The same verified-owner guard applies. The class list is loaded only on request, filtered by the selected program and testing level, and uses canonical class document IDs. Preview shows the timetable, dates, lesson titles and published session status. It reads the selected schedule once and does not request Zoom profiles, join or check in, change the actual student class, access other students' records, or write to enrollment, billing or Sheets. It does not change the existing testing level behavior or normal student timetable.

The same owner panel offers **Preview A1 biography**. It renders the production Class Members card as a classmate sees it, using the owner’s own saved introduction or a fictional example. Edits remain local to the open preview. It never invokes the workbook’s autosave or fetches a roster.

### Kiswahili A1–B2 placement revision — 25 November 2026

The supplied four-level DOCX replaces the Kiswahili question bank with 40 multiple-choice items (10 per level). Keep the existing 20-minute timer and per-attempt shuffling; German remains 30 questions. Version `a1-b2-v2` is bound to the start ticket; the new browser storage key prevents mixing old and new answers. Older open clients retain the original server key. Scores remain preliminary: A1/A2 require 8/10 and B1/B2 require 7/10 to recommend the corresponding higher level, with the preceding thresholds satisfied. The B2 threshold is provisional pending teacher confirmation. The four supplied writing prompts are displayed after the scored portion for teacher-guided follow-up, not automatically graded or uploaded. B2 recommendations link to admissions rather than assuming B2 classes are open. Keep the 40-entry private answer key in `SWAHILI_PLACEMENT_ANSWER_KEY_V2`; the original answer key is unchanged. Verify the new key and marking criteria with the teacher before publishing.

### B2 and C1 workbook navigation

B2 and C1 guided workbooks share the tab and section styles in `web/src/components/AdvancedWorkbookLayout.css`. The B2 speaking guide places the existing plan beside the task when space allows and stacks it below on narrow screens. Writing support and the C1 exam prompts reuse the same section dividers.

### C1 speaking support and Day 3 writing

C1 Days 1–28 use `web/src/data/c1SpeakingPoints.js` for five topic-specific speaking points with sentence starters and examples. The shared C1 speaking guide displays these beneath the main speaking question and retains reduced-support and practice modes. Day 3 writing uses the teacher-provided task in `web/src/data/c1Day3WritingTask.js`; `alignC1LessonContent` supplies the same prompt and four points to the writing workspace.

## Professional German pilot
Owner-only developer preview at `/campus/professional/healthcare`, using the existing verified owner test gate. Source: `web/src/data/professionalHealthcare.js`, `web/src/components/ProfessionalPilot.jsx`. Four tabs, five tasks, local device drafts only, objective feedback and open-task self-review. No actual enrollment, billing, AI calls, uploads, clinical assessment or certificates. Podcast and patient audio use device speech synthesis until approved recordings are supplied; lecture video is pending. Healthcare expert review and production entitlement integration required before student release.

Professional pilot slide format adapted from the supplied five-task Workplace Assignments reference: Part A workplace situation and Part B applied grammar, three grammar items per slide. Both parts must be reviewed for local slide progress; no official scores or AI marking. Grammar models are practice feedback, not exhaustive answer keys.

## Healthcare revised Volume 1
Native Chapters 1–3 from Falowen_Healthcare_Volume_1_Revised.pdf (not committed). Five slides each, 45 applied grammar exercises, 60 vocabulary entries, three listening scripts. Slide 4 transfers written information; recording component removed. Chapter picker, v2 isolated local drafts (old pilot drafts not migrated because questions changed), transcripts only after review, objective model matching and open self-review. Chapter 1 Radio preserved; other media pending. Existing owner preview only; clinical expert review and production entitlements pending.

## Multi-industry professional preview
`web/src/data/professionalIndustries.js` expands the supplied Multi-Industry Chapter 1 framework with six fictional industry chapters, 30 task slides, 90 grammar prompts, 120 vocabulary entries and six single-speaker scripts under 400 characters. Existing `ProfessionalPilot` owner gate and Healthcare route retained; course selector uses course/chapter-keyed local drafts. New media links pending. No microphone, server enrollment, payment, public listing or certification changes. New examples require subject-matter review before release.

### Professional German — current media and content policy

The current source is `functions/functionz/professionalContent.json` (authenticated backend delivery), with the public catalogue metadata in `web/src/data/professionalIndustries.js` and the shared chapter renderer in `web/src/components/ProfessionalPilot.jsx`. This supersedes the earlier four-tab pilot notes above. All seven professional industries use Lecture, Grammar and Task only. Healthcare has 12 draft chapters; each requires a recorded lecture and Task 1 listening recording, not a podcast. The existing Chapter 1 podcast remains a separate YouTube resource, outside the course. The other regular German/Kiswahili radio experiences are unchanged. Professional checkout remains gated on completed and reviewed course content and verified payment.

### International class time display and Kiswahili brochure links
Canonical UTC session instants remain authoritative for countdowns, join windows and calendar exports. Learner next-class cards display the class IANA timezone plus device-local time when different. The full timetable defaults to the class timezone and offers a device-zone view; month grouping follows that view. Legacy classes use Africa/Accra. Public brochure schedules label their class timezone. Published Kiswahili listings are linkable by slug and remain enquiry-only, outside the German checkout selector. No public cohort eligibility, payment, enrollment, or Firestore changes are introduced. Release alongside the Admin international scheduling and brochure-sharing PR.


## German B1 Day 2 classroom Hören

The Admin presenter for `B1-1.2` uses the teacher-supplied private R2 recording `b1/day-02/falowen-b1-hoeren-freunde-furs-leben.mp3` through the staff-only `/api/course-media/classroom/b1/2/audio-url` signer. The exact allowlisted key is in `server/courseMusic.cjs`; German teaching-slide permission is required. The classroom question/evidence bank is owned by Admin. The learner workbook, scored Teil 4, music, and answer keys are unchanged. Production playback must be checked after the two repositories are released.


## B1 Day 2 · graded workbook Hören (11 December 2026)

`B1-1.2` Teil 4 uses the private approved object `b1/day-02/day-02.mp3` through the existing protected B1 audio player. The canonical learner task contains the five teacher-provided statements about Jonas, Leon, Sarah and Anna, with A = Richtig and B = Falsch. The old YouTube embed and active listening questions are removed. The manifest retains the original key only for historical unversioned work; new submissions carry `B1-1.2-HOEREN-V2`. Old local Hören drafts are cleared while Lesen and Schreiben remain intact. Admin must recognize the same version before release. Separate classroom summer-festival audio and its questions are unchanged. Audio playback in production remains to be verified.

## Kiswahili A1 Day 13 private classroom audio

The Admin Day 13 presenter uses the teacher-supplied classroom recording through the fixed, staff-authenticated `/api/course-media/classroom/swahili-a1/13/audio-url` route. The learner server registers a single exact R2 object for this route; scoped staff require both Teaching Slides and Kiswahili permission. The existing learner Day 13 workbook recording, submitted answers, grade key and public Music track remain unchanged. Deploy this signer before the Admin slide update; test the actual recording with a scoped staff account.

## Kiswahili A1 Day 15 private classroom audio

The Admin Day 15 presenter uses the teacher-supplied classroom recording through the fixed, staff-authenticated `/api/course-media/classroom/swahili-a1/15/audio-url` signer. The single exact object is allowlisted; scoped staff need both Teaching Slides and Kiswahili permission. The graded learner Day 15 recording, submission version and tutor key remain separate and unchanged. Deploy the signer before the Admin slide update and verify playback using scoped staff.

### Kiswahili A1 guided classroom practice (Days 1–20)

The Campus workbook uses `web/src/data/swahili/a1StudySupport.js` for the supplemental readings, grammar rules and practice support for the previously sparse chapters. Keep it byte-identical with Admin `src/data/swahiliA1StudySupport.js`. The supplementary questions and answer reveals are ungraded and separate from submitted Lesen/Hören responses. Existing assessed prompts, task IDs and marks remain authoritative; do not change them when updating classroom practice. Missing audio remains pending until the teacher supplies a recording.

The shared primary A1 grammar contract is now `web/src/data/swahili/a1GrammarNotes.js`, mirrored byte-for-byte in Admin `src/data/swahiliA1GrammarNotes.js`. All 20 Campus Grammar tabs and Admin grammar presenter pages use the same ordered rules, Swahili models, English explanations and ungraded checks. Day 6 retains the detailed original teacher tables, also available in the presenter. Keep the shared contract aligned before publishing; additional workbook multiple-choice self-checks remain independent ungraded practice.

### Fixed B2/C1 self-study enrolment fee

New registrations for the existing B2 self-learning choice (`B2 Munich Klasse`)
and `C1 Self-learning` pay GH₵2,000 per level, with no automatic class promotion
or live classes. The public pricing endpoint exposes these two exact class
names separately as `selfStudyCourses`. The catalogue, brochure/print view,
mobile and desktop signup, duplicate-applicant approval, and Firestore create
validation use that distinction. The brochure sends learners to authenticated
signup, and signed checkout uses the saved tuition balance. The shared level
fee defaults, live cohorts, existing balances and course extensions are not
changed. Coordinate the learner Vercel, Campus Functions and Firestore rules
release; verify the production pricing response and a no-charge signup before
announcing it.

### Homepages: Learn German Ghana and Falowen

Learn German Ghana remains the academy website at its own canonical domain,
with the existing class and study-abroad pages. Registration and online
learning happen on Falowen. Vercel serves a root-only homepage version of
the built Falowen app shell, generated in postbuild with readable course
copy and a link to Learn German Ghana. It reuses the same app bundle and
startup recovery. Sign-in, signup, Campus and subdomain routes keep their
existing HTML and behavior; there is no domain migration or new service.

### Deutsch Aktuell
The daily public YouTube workflow (05:17 UTC or manual dispatch) uses the same verified channel feed as the video catalogue. Include “Deutsch Aktuell” in the title or #FalowenNews in the public description. Put the original German script on a new line starting with “Transkript:” and finish with a new line starting with “Quellen:” or “Links:” before further metadata. The description is public. Use complete sentences with distinct German nouns. No API keys or caption downloads. Only recent entries in the feed can be discovered or refreshed.

The build writes web/public/deutsch-aktuell/episodes.json. The news page defaults to the newest synced edition and retains older ones via ?episode=VIDEO_ID. The launch edition jEBb8HkKrEg is hand-authored. Later editions use three listening gaps if at least three suitable sentences are found, up to five context words and speaking prompts. Missing scripts keep the video available without a quiz. Add IDs to web/video-library-exclusions.json to remove synced entries outside the feed. The workflow commits changed files to main using the existing video publishing process. Check the deployed revision separately.

Run node --test scripts/syncPublicYouTubeVideos.test.mjs web/scripts/deutsch-aktuell.test.mjs. Self-practice scores and UTC streaks are browser-local per episode. Only public vocabulary examples are staged for My Notes. The learner chooses a day and saves the editable draft through the existing notebook.

The German learner dashboard features one Falowen News card below the learning spaces. The daily sync writes only the featured ID, title and publication date to web/src/data/newsHeadline.json. The card opens the lesson and marks editions less than seven days old as Neu. Learning Companion stays in the workbook.
