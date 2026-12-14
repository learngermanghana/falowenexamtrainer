# Falowen release verification and rollback guide

Reviewed: 2026-11-01.

## Release boundaries
- Learner UI and public Music: this repository, Vercel project for `www.falowen.app` and the `music.falowen.app` host routing.
- Learner backend: `functions/functionz/`, with its separate Firebase functions deployment paths.
- Admin: `learngermanghana/falowenadmin`, independent UI and Firebase service workflows.
- ChatGPT Learning Companion: a deployed backend does **not** imply OpenAI plugin approval or publication.

## Safe sequence
1. Inspect the current main branch and verify that the relevant feature tests exist.
2. Make a small PR. For documentation: `node scripts/checkAiDocumentation.mjs`. For task changes: `node scripts/generateAssessmentTaskRegistry.mjs --check`.
3. Read CI results for the **latest PR head commit**. Address failures rather than bypassing required checks.
4. Merge only when intended. Check the deployment SHA, status and actual live endpoint response before claiming success.
5. For affected cross-repo payloads (Admin marking, course records), validate learner and Admin deployments independently.

## Selective automatic Firebase API releases

The existing learner API release workflow (`.github/workflows/deploy-functions.yml`)
runs automatically on pushes to `main` that change production files under
`functions/`, Firebase configuration, or the explicitly listed canonical
assessment inputs/generators that are packaged into the backend. Test-only,
documentation-only, ordinary frontend-only, and workflow-only changes do not
start an API release. Firestore-only changes continue through the separate
shared rules workflow. If a new canonical assessment input is added, update
the release path filter and its policy test.

The automatic job tests the current main snapshot before any deployment,
composes the shared Student + Admin Firestore rules, retains the existing
explicit Firebase function target list (including the maintained account and
student functions), and verifies API health and Paystack policy. No retired
trigger is restored. The existing API capacity limits (1 CPU, concurrency 20,
maximum 2 instances) stay unchanged. Book-payment activation remains a
separately approved manual-release action. Releases are serialized; a running
API release is not cancelled by a newer push, and queued jobs check out the
latest main snapshot so replacing a pending job does not omit earlier backend
changes. The actual deployed revision is recorded in the workflow summary.
CI verification on PRs never deploys.

For an emergency pause, set the GitHub repository Actions variable
`FALOWEN_AUTO_BACKEND_DEPLOY_DISABLED` to `true`. Delete it or set it to
`false` to resume automatic releases. A maintainer can still run the existing
workflow manually from `main` during the pause. When a release fails, inspect
the failing step and diagnostic artifact; start a new main run after fixing
the problem. Avoid manually rerunning stale deployments or starting overlapping
releases. Confirm the released revision and relevant live endpoints before
claiming a feature works. This configuration does not change the Admin backend's
separate deployment policy.

## Verify the weekly trial cleanup

The Sunday trial worker looks up student records with an explicit trial end
or legacy start/use dates using the existing single-field indexes. It keeps
the existing eligibility checks, student-initiated deletion and sheet recovery.
If the indexed lookup fails, it logs a warning and uses the prior full scan.
After a scheduled run, check `candidateReadMode`, `indexedDocsRead`, and the
existing cleanup counters. Use aggregate counts only; do not copy student records
into release notes. The legacy attendance-to-assignment progress trigger is not
part of this release; student and Admin attendance read check-ins separately.

## Verify a release during a lesson

Open German A1 Day 1 in Campus before publishing a preview update. With the lecture playing, switch tabs, return, and reconnect. The lecture should stay open and continue from its current position. Campus and the Swahili course preview suppress automatic update reloads, including the daily refresh. A learner can open a fresh tab or reload manually to pick up the release.

## Recovery
- A reverted UI commit does not necessarily revert Firestore data, MP3 uploads or published lyrics sidecars.
- For website failures, revert the offending PR through GitHub, run tests and verify the newly deployed revision. For Firebase migrations or security rules, use their dedicated deployment/rollback procedures with explicit authorization.
- Record the changed commit/PR and the observed user-facing impact in the changelog.
- Never store deploy tokens, private R2 credentials, OAuth secrets or demo-user credentials in these documents.

This guide is a **release checklist**, not a mechanism that automatically deploys or rolls back services.

## Shared Firestore rules

The learner rules release bundles the complete course rules with the marked
Admin rules extension from `falowenadmin`. The release stops if the extension
is missing, so Admin Leads keeps its existing page and language grants after
learner deployments. The Admin release has a baseline comparison that prevents
an older Admin snapshot from replacing current course rules.

## Teacher application release

1. Deploy the matching `falowenadmin` Vercel revision first (API `/api/teacher-applications` and owner-only UI `/teacher-applications`). Confirm existing server Firebase identity and service-account configuration is available. No rules migration or scheduled job is required for this server-only collection.
2. Run the Admin scoped `node --test tests/teacher-applications.test.js` and both repositories' `node scripts/checkAiDocumentation.mjs`; check latest PR CI. Deploy the learner Vercel revision only after the Admin API is ready.
3. Verify `https://www.falowen.app/teach` and its footer link, rejection of invalid/empty input and unsupported video links, a consented synthetic POST through `/api/public/teacher-applications`, and the on-screen receipt. Verify the owner can find, review and delete that test record, that a duplicate email does not create a second record, stale review saves fail with 409, and unauthenticated GET/PATCH/DELETE cannot read or modify applications. Remove the synthetic record. Do not log real applicant data. Confirm both deployed commit IDs before sharing the link.
4. If rolling back, remove the learner link/route first; the existing private records remain for the owner. No automatic deletion or new staff accounts are created.
