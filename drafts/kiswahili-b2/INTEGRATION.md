# Kiswahili B2 draft integration and publication checklist

This directory contains instructional drafts for Days 2–20, not published workbook data. Day 1 is in the existing B2 pilot. Treat the approved 20-chapter matrix as the syllabus; do not treat draft content as validated.

## Shared content contract

Normalize each day into a versioned record with:
- `day`, `chapter`, `title`, `skill`, `goals` (2–3 observable outcomes);
- `vocab` (25–35 unique records with Kiswahili term, English gloss, contextual Kiswahili example);
- `grammar` (focus, explanation, worked examples, practice, feedback);
- primary skill practice and optional supporting skills (explicitly distinguish practice and assessed items);
- speaking guide with one main question, five supporting ideas, useful expressions and tutor-led follow-up;
- writing prompt, genre, word target, guide and submission requirements;
- revision, references, and assignment metadata;
- separate publication and tutor-validation state.

Module 1 uses a day-keyed object; Module 2 is Markdown; Module 3 is an array; Module 4 is JSON. Normalize without silently dropping content. Keep the original drafts until all sections have been checked. The vocabulary examples in Module 4 are drafted, not tutor-approved.

## Listening assets

| Day | Chapter | Topic | Recording status |
| --- | --- | --- | --- |
| 2 | 1.2 | Mabadiliko ya tabianchi na kilimo | Script draft; not recorded |
| 6 | 2.1 | Elimu na ujifunzaji wa maisha yote | Script draft; not recorded |
| 10 | 2.5 | Teknolojia kazini na mustakabali wa ajira | Script draft; not recorded |
| 14 | 3.4 | Uhamiaji na kuishi katika jamii tofauti | Script draft; not recorded |
| 18 | 4.3 | Utalii endelevu na uchumi wa jamii | Script draft; not recorded |

Record only after linguistic and pedagogical validation. Use the existing protected audio service and verify playback, entitlements, recording version, duration and question alignment. These five recordings are for primary listening chapters only; supporting listening activities, module checkpoints and two independent mocks require their own approved recording plans. No audio URL or storage object is presumed to exist.

## Assessment and publication gates

1. Confirm that all 20 days have complete, normalized, independently useful instructional content and stable IDs.
2. Qualified tutor reviews the learner materials and records approval by content version.
3. Use separate newly authored secure assessment versions and private staff-only references. Public Git history (including these draft scripts and prompts) must be treated as accessible; do not rely on obscurity or removal from a later commit to protect exam answers. Do not reuse the exposed Day 1 assessment for official grading.
4. Validate mandatory evidence and version-scoped submission, mark, revision and result permissions end to end; tutor scores actual spoken performance for oral tasks.
5. Confirm recording and question alignment for any required listening work.
6. Validate the four module assessments and both independent mocks separately; never advertise an external exam pass guarantee.
7. Confirm student and Admin parity, real device layouts, CI, Firestore rules and backend access. Do not enable a chapter until its own release gate is satisfied; do not report whole-course completion until all 20 approved assignments and the chosen assessment requirements are satisfied.

The draft PR is not a production release. No new recurring jobs or external media costs are required by this checklist.
