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

B1 Day 17 public-office practice uses its own workbook edition and no grade-writing path. The historical learning-strategies workbook and submissions stay on their original assignment ID. Day 23 counts only verified course speaking mock results for current completion. Historical first-date submissions and scores remain available under their original records. The Companion exports the six Day 17 skills and the three Day 23 speaking parts without answer keys or unpublished transcripts.
