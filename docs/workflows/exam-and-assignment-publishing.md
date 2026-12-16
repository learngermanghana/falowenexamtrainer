# Publishing lessons, tutor workbooks and exam tasks

Reviewed: 2026-11-01.

## Course editing
The canonical learner sources define the day/chapter and visible tasks. The generated A1–C2 course map is a build output from `scripts/generateFalowenCourseMap.mjs`; it should not become a manually edited second source.

A1 tutor workbooks use `web/src/components/A1TutorMarkedWorkbookShell.js` and level-specific assignment IDs. Optional Music does not belong to required sections or grading. A2/B1 have separate workbook contracts. Preserve existing saved answers, submission routing, gates and timers.

### A1 Day 11 Understanding Time submissions

The A1-7 first submission saves the work and its lock in one batch. Like A1-8, a signed-in learner with verified A1 access can submit for human tutor review even without current AI permission. The Admin worker checks current permission before any automatic assessment and sends unconsented work to human review without assigning a score. Other assignment and edit permissions are unchanged. If Firestore explicitly denies the A1-7 save, the form refreshes sign-in and course access, checks for an existing lock, and retries at most once. It does not replay an uncertain network or post-save verification result. Deploy the Admin worker before releasing the composed Firestore rules. Historical results lookup is separate from submission; repeated DOM updates cannot start overlapping checks or re-query the same workbook within one minute of completion.

## Assessment changes
- Edit the learner-facing original task definition.
- Run `node scripts/generateAssessmentTaskRegistry.mjs` and `node scripts/generateAssessmentTaskRegistry.mjs --check`.
- Review answer keys, task IDs, writing/speaking rubric, payload version and required points.
- Use targeted workbook, navigation and marking tests for the affected level and lesson.
- New mock drafts stay private until the four exam modules, audio keys, server answers, scoring and results routes are verified.

See [question-aware marking](../assessment-task-sync.md) and [the mock factory](../mock-factory-a1-c2.md). If Admin marking is affected, coordinate an independent Admin PR for its contract.

## A1 Day 23 final mock (14 November 2026)

A1 Mock-01 (`a1-final-01` / `a1-mock-01`) is the graded Day 23 final readiness assessment. Keep its existing `/campus/course/a1-final-mock-exam` route available in the eCampus Course Book, but set `showInMockLibrary: false` in `web/src/data/mockExamCatalog.js` so it does **not** appear among independently repeatable Exams Room practice mocks. The filter applies even when `includeCourse: true`. Keep the catalog record and direct Campus route intact for existing completion/result links. Hiding the listing alone does not change grading, repeat-attempt backend rules, Score Sheet synchronization or certificate approval. The Score Sheet must count each canonical assignment only once for completion, irrespective of retry/repeat submissions; A1 certificate issuance remains Admin-verified.

## B1 Day 24 listening replacement (7 November 2026)

B1-8.24 (Konsum und Nachhaltigkeit) uses the owner-provided private R2 object `b1/day-24/day_24.mp3` as its single Hören player source. The previous five smartphone true/false statements were authored for a different recording and must not be displayed or marked against the new MP3. The Hören tab stays visible as audio-only self-check; the canonical submission profile requires only Teil 2 · Schreiben and Teil 3 · Lesen until five recording-matched, teacher-reviewed listening questions and a matching server-owned key have been published. The historical answer-key manifest is deliberately unchanged for previous learner attempts; do not reuse its Teil 4 answers for the replacement audio. The extra published-Studio Hören exercise is suppressed for this day to avoid showing another stale question set. R2 signing allowlists the exact new object key, rather than broadening folder access. Deployment requires both learner UI and Firebase audio-signer releases, plus a signed-in playback test; a Cloudflare dashboard object link alone does not verify successful playback.

## A2 mock submission and Lesen Teil 4

In A2 Lesen samples, learners choose **X – Keine passende Anzeige** in the answer menu when none of the adverts fits. The reference sheet contains the adverts labelled a–f. For A2 Mocks 1–3, Sprechen can recover a saved examiner mark for the same session after a connection failure. In Mocks 2 and 3, a sign-in token refresh preserves the active final scoring request and displays its outcome when it finishes.

A2 Mocks 1–3 distinguish local writing, server submission, AI marking and Results publishing. Use **Resume attempt** with the same student account to reopen an active attempt. Mocks 2 and 3 restore submitted writing and the server's verified speaking parts at the next unfinished module. The speaking examiner writes the resume reference in the same transaction as the verified receipt. This release requires both the Firebase Functions and learner frontend updates. Verify with a test learner on two devices before confirming the change in production. The submission diagnostic log uses only mock, module, phase and retry outcome.

A2 Kombi Mocks 4–8 use the same attempt-bound Sprechen receipts and submission diagnostics. When a timer expires, Lesen, Hören where present, and Schreiben use the same server checkpoint as manual submission. A failed checkpoint can be retried from the next module. Mock 8 still has three modules and is scored out of 75 points.

For A2 Kombi Mocks 4–8, new Sprechen Teil 3 sessions use the published scenario and its four planning points for the preview, examiner dialogue and AI feedback. All four agreements are required to end early, and the existing turn limit still permits a partial plan to receive feedback. Previously started live sessions retain the task they were shown.

### Seven-day practice trials

New exam-only registrations at A1 through C1 receive seven days from signup at their registered level. The designated catalogue entries are A1 Mock 2, A2 Mock 1, B1 Mock 1, B2 Mock 1, and C1 Reading Sample 1. C1 is a reading trial. A1 Day 23 remains a graded Course Book final. German course trials include Day 1 and the same designated exam. Monthly exam access unlocks the level's published exam practice. Course enrolment is separate.

In the German Exams Room, the normal locked-access dialog offers only **Pay now** (opens `/mock/payment` to choose a plan) and **Cancel** (returns to `/exams/overview`). If access verification fails, Retry access check replaces Pay now to avoid requesting unnecessary payment. Course Book access dialogs are unchanged.

During an active trial, learners browse the regular Course Book and Exams Room layouts. Later lesson cards and restricted exam materials display a padlock. The designated trial exam opens from its usual mock library card.

Learners can compare Full Course and Exam Preparation from the payment options page and account billing. Full Course uses the existing tuition flow and includes exam preparation under the course access rules. Exam Preparation uses the separate 30-day exam subscription. An unpaid course trial learner confirms an account-type switch before exam checkout; existing course enrollment, balances and paid access are retained.

## Kiswahili Exams Room foundation

Kiswahili uses the same active `ExamArea` desktop and mobile navigation: Overview, Mock Exams, Reading, Listening, Writing, Speaking, Exam File and Date. Exam level selection is limited to the assigned Kiswahili level (A1–B1) and eligible lower levels, separately from German preferences and grants. The seven sections display unpublished-material notices until approved question packs, server attempt persistence, protected listening and tutor review are integrated. Legacy German warm-up/question/vocabulary and German sample routes remain unavailable to Kiswahili learners. No new exam scoring service or AI calls are enabled by this navigation change.

## Kiswahili assignment marking

The authenticated workbook submit endpoint queues new supported A1 and B1
work for automatic marking. Campus Results shows marking in progress until
the score is ready or the work needs tutor review. Reliable passing results
use the existing Kiswahili Results and delivery flow. Older submissions stay
in the manual queue. A2 has no published submission route and B2 remains a
preview pending approval. Deploy the companion Admin marking worker before
the learner submit endpoint.

## German C1 Reference Bank

From the C1 Course Book, open **Reference Bank** to revisit writing from Days 1–28. After marking in a C1 lesson, Falowen tries to save usable revision material automatically. To refresh a stale entry, open **Write → Saved Texts** and choose **Sync this attempt to Revision** on the latest marked attempt. This uses the saved feedback or excerpts without marking again. The Reference Bank also offers **Sync latest marked work** for all days. The marking request still returns the usual score, corrections and rubric. A missing or malformed revision appendix leaves that feedback available. A saved entry is supplementary study material and carries no assignment or progression credit.

The bank distinguishes arguments grounded in the learner’s draft from suggested missing perspectives. It pairs claims with reasons and examples and collects C1 vocabulary, English meanings, reusable sentence stems and personal corrections. **Test my memory** keeps the arguments concealed until the learner attempts recall or indicates that they could not recall one. Due reviews follow 1, 3, 7 and 14 days. A successful fourth scheduled review marks the entry mastered. An unsuccessful due review restarts at one day. Practice on a new topic lets learners adapt their reasoning without advancing the schedule. Learners can download a Falowen PDF with a linked contents page for a day, selected topics or the complete bank.

Firestore stores one versioned private record for the learner, language, level and canonical assignment. A saved newer attempt replaces an older entry while preserving personal notes. The direct Saved Texts action can replace a legacy entry without source metadata, but never overwrites a known newer attempt. Saving changed material starts a new review cycle. Saving identical material preserves the schedule. An authenticated owner query loads up to 28 records on opening the bank. Writes reuse the existing German course submission grant and transact against one document. Account deletion includes these records. The AI revision appendix is requested in the existing completion only for opted-in authenticated C1 lesson marks. It allows up to 1,050 additional output tokens plus the appendix instructions and lesson context as input. There is no additional completion, listener or scheduled function. A save or due review typically incurs one document read and at most one entry write, plus rule-dependent access reads and the existing grant refresh when its cached grant expires. PDF and transfer practice run in the browser.

Release the learner frontend, marking function, existing account cleanup job, and composed Firestore rules together. Verify with an enrolled German C1 test account and a separate account after deployment.

### ÖSD preparation
The German Exams Room remembers the provider per learner in browser storage. Existing sample links keep their Goethe workspace. ÖSD A1 uses eight independent practice sets (first PDF set 1, supplementary pack sets 2–8 with restored passages, sign descriptions and fictional form details). Set 1 requires Lesen, Hören, Schreiben and Sprechen. Sets 2–8 require Lesen, Schreiben and Sprechen. Timers are advisory. The authenticated /api/osd-a1/review route uses server keys and weights each reading task equally. Written and spoken answers use self-review. Speaking is oral without recording. Drafts, feedback and dates stay in the browser per learner. No official grade, payment or certificate is created. Other levels link to external materials. Trials retain resource previews only.

Standalone ÖSD A1 speaking uses the German practice home and microphone controls with six introduction cards, three groups of pictures and matched dialogues. Guided learner self-ratings (6/9/10) stay in a separate per-user browser history. Optional recordings are discarded on leaving the step. Full mock tasks and grading are unchanged.

German Exams Room entry at /exams/overview presents Goethe and ÖSD choices. Explicit provider links and direct skill routes retain their destinations. The verified Course Book testing owner can select a temporary German exam preview level A1–C2 in the regular course account. Leaving the Exams Room, reloading or selecting Off restores enrollment-based access. No entitlement, subscription, grading or backend permissions change. Submissions remain live.

ÖSD A1 Mock 1 and the standalone Hören tab use the same three-part listening set with separate browser progress. The authenticated /course-media/a1/osd-listening endpoint signs only the three specified recordings and scores 15 responses at two practice points each. Answer evidence appears after review. Signed URLs are transient.

The ÖSD A1 Reading tab has eight standalone Lesetests. Each has 16 answers across three equally weighted tasks, an advisory 25-minute timer and a practice target of 15/30 from the supplied reading collection. Sign choices are reordered. The reading-only review mode and local reading namespace are separate from full mock results.

ÖSD A2 has eight independent practice papers based on the supplied A2 collection. Each requires Lesen (15 server-scored answers), Schreiben (five form fields and a 40–50 word email) and Sprechen (introduction, presentation and planning). The latter two use self-review. Only the individual Writing tab reuses mock prompts. Standalone A2 Lesen and Sprechen each use eight dedicated sets with separate browser progress. Reading set 1 uses X for the unmatched person. Speaking includes 10 minutes of preparation, optional temporary recordings and local self-ratings. Advisory timers are 30, 30 and 15 minutes. Hören is excluded from these papers. No official grade or certificate is issued.

ÖSD B2 Mock 1 is an adapted Falowen practice set based on the nine-page mock PDF, not the separate 24-exercise pack or an official ÖSD simulation. It has 30 reading responses across five parts (one practice point each), two writing prompts and three oral tasks. The authenticated Vercel review endpoint keeps answer keys and model responses server-side. Writing and speaking use self-review. Hören is visibly unavailable in this set and links to the official ÖSD model materials; three completed skills do not count as a complete four-skill exam. Drafts and progress are local to the signed-in learner and separate from B1. No exam grades, certificates or Firebase changes.
