# Question-aware marking

The Writing and Speaking pages send the selected task ID. The API resolves that ID against the packaged learner-facing task catalog and grades every required point. Writing includes the displayed situation and points; speaking includes the displayed question, so an outdated tab is rejected instead of marked against a changed task. Free practice without a catalog ID must not receive invented task-completion requirements.

A1–B2 mock markers receive the actual task definitions, with B2 presentation marking restricted to the selected topic. They grade transcripts directly rather than reusing earlier analysis scores or trusting browser-provided mock task descriptions. Mock requests include a hash of their bundled question data; mismatches return `409 ASSESSMENT_TASK_CHANGED` before AI calls or quota charges. Answers remain in the browser and the message asks learners to copy them before reloading.

Edit questions in their existing learner-facing data files/components. Run:

```
node scripts/generateAssessmentTaskRegistry.mjs
node scripts/generateAssessmentTaskRegistry.mjs --check
```

Commit `functions/data/assessmentTasks.json` and `web/src/data/assessmentTaskVersions.json` alongside question changes. The generator runs before the web build, in the Firebase deployment workflow and in Firebase predeploy. CI checks committed snapshots for drift. Exam point counts remain part of their approved rubric: changing the number of points requires updating the scoring contract too; generation refuses incompatible counts.

The registry must stay under `functions/` because Firebase uploads only that directory. Generation reads the named data initializers in JSX files without executing React modules. Keep those task constants self-contained; extraction errors stop deployment rather than retain stale task data.

B1 Day 24 now uses the approved five-question listening set for `b1/day-24/day_24.mp3`. The listening answer sequence is A, B, A, C, A, and Teil 4 is included in the graded submission and 30-minute three-section timer. The previous no-question audio-only practice period is historical; previously saved work must be reviewed against the lesson contract that the learner saw, rather than treating an intentionally absent listening section as an omission. Admin references are maintained in the separate falowenadmin repository and its learner contract snapshot.

## Ungraded German A2/B1 classroom presentation preparation

Preparation is separate from all graded speaking and writing tasks. The workbook shows the optional editor on speaking pages, and on the A2 Day 22/B1 Day 23 mock introduction only before an active attempt. It calls the authenticated `POST /api/class-presentation/preparation` endpoint on the existing Admin Firebase API through the learner proxy, with level, day, topic choice, action and text. It sends no student or class identity supplied by the browser; the server resolves these. The preparation uses the canonical Admin snapshots synchronized from the workbook, and the matching class presentation reads it without changing scoring or submissions. See the [Admin contract](https://github.com/learngermanghana/falowenadmin/blob/main/docs/live-class-curriculum-contract.md) for privacy, synchronization and release order. Before release, verify both frontends and the Admin API with authorized accounts. No deployment is requested by a source merge.

### A2 guided classroom preparation

All regular A2 presentation cards use four complete guiding questions in the canonical learner cards, with unchanged keyword cues for exam practice. The ungraded preparation editor saves four ordered answers and a combined text via the existing authenticated endpoint. Old free-text preparations remain editable; the mock assessment is unchanged. Teacher slides and QR activities use the same questions. No new polling, grading, or scheduled jobs.

### Keyword-only classroom speaking preparation

The existing A2/B1 ungraded workbook and QR speaking preparation now submits `notes`, one string per canonical speaking point (A2: eight words; B1: ten). The API rejects full-script payloads, excessive word/character counts, multiline input, common sentence punctuation and common subject/finite-verb openings. These lightweight checks are not a complete German grammar classifier. The original answer fields remain untouched; new notes use `noteAnswers` and `notesUpdatedAt`. Only the authenticated learner can reopen an earlier script as learning-mode reference, and the teacher's presentation view displays only keyword cards. Historic scripts without valid notes are flagged for revision. When both sources contain notes, the most recent confirmed save wins. Grammar and graded writing/speaking assessment flows remain unchanged. Deploy the Admin API and both frontends as a coordinated release; legacy clients must reload to save notes. B2/C1 limit constants do not activate a new classroom preparation route for those levels.

## Kiswahili A1 Day 15 · Shughuli za Kila Siku

The revised workbook uses five multiple-choice Lesen and five recorded Hören items with distinct `daily-v2-read-*` and `daily-v2-listen-*` IDs and `contentVersion: 2`. The former four-sentence writing prompt is unchanged. The existing signed learner audio handler allowlists the supplied Day 15 recording. Older three-question submissions retain their Admin version-1 reference and published result; local drafts carry forward writing only. New submissions require all ten IDs. Release the matching Admin key and version resolution first, then the learner API and workbook. Verify signed playback with an eligible learner before declaring the release complete.
