const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const workflow = fs.readFileSync(path.join(root, ".github/workflows/deploy-functions.yml"), "utf8");
const push = workflow.match(/^  push:\n    branches: \[main\]\n    paths:\n([\s\S]*?)^  workflow_dispatch:/m);
assert.ok(push, "Release workflow must use main-only path filtering and retain manual dispatch");
const patterns = [...push[1].matchAll(/^      - "([^"]+)"$/gm)].map((match) => match[1]);

function triggers(file) {
  let included = false;
  for (const pattern of patterns) {
    const exclude = pattern.startsWith("!");
    if (path.posix.matchesGlob(file, exclude ? pattern.slice(1) : pattern)) included = !exclude;
  }
  return included;
}

test("runtime, professional course content, registration and payment changes trigger release", () => {
  for (const file of [
    "functions/index.js",
    "functions/index.entry.js",
    "functions/functionz/professionalContent.json",
    "functions/functionz/professionalMarking.js",
    "functions/functionz/paymentAwareApp.js",
    "functions/functionz/signupDuplicateReview.js",
    "functions/functionz/professionalCommerce.js",
    "functions/data/assessmentTasks.json",
    "functions/package.json",
    "functions/package-lock.json",
    "firebase.json",
    ".firebaserc",
  ]) assert.ok(triggers(file), file);
});

test("frontend-only changes, docs, tests, rules-only and deployment-policy changes do not trigger API release", () => {
  for (const file of [
    "web/src/components/ProfessionalWorkspace.css",
    "web/src/components/ProfessionalCampus.jsx",
    "web/public/images/banner.png",
    "web/src/components/TeachingSlides.jsx",
    "docs/workflows/deployment-and-rollback.md",
    "functions/README.md",
    "functions/functionz/docs/notes.txt",
    "functions/__tests__/signupDuplicateReview.test.js",
    "functions/functionz/tests/payment.test.js",
    "functions/functionz/professionalMarking.test.js",
    "functions/foo.spec.ts",
    "functions/jest.config.js",
    "functions/__mocks__/firebase.js",
    "tests/selective-firebase-release.test.cjs",
    "firestore.rules",
    "firestore.indexes.json",
    ".github/workflows/deploy-functions.yml",
  ]) assert.equal(triggers(file), false, file);
});

test("every canonical assessment generator input and generator itself triggers deployment", () => {
  const scripts = [
    "scripts/generateFunctionMarkingTasks.mjs",
    "scripts/generateAssessmentTaskRegistry.mjs",
    "scripts/patchResubmissionReviewGate.mjs",
    "scripts/verifyAdminMarkingFeed.mjs",
  ];
  for (const file of scripts) {
    assert.ok(triggers(file), file);
    const source = fs.readFileSync(path.join(root, file), "utf8");
    for (const match of source.matchAll(/\.\.\/web\/src\/[^'"`\s]+\.jsx?(?=['"`])/g)) {
      const input = match[0].slice(3);
      // Outputs ending in .json are not runtime source imports.
      if (/\.jsx?$/.test(input)) assert.ok(triggers(input), input);
    }
  }
  for (const file of [
    "web/src/data/c1ExamDiscussionTasks.js",
    "web/src/data/c1ExamFormalEmailTasks.js",
    "web/src/data/a1ExamHorenSample2.js",
    "web/src/data/a1ExamHorenSample3.js",
    "web/src/components/A1GoetheWritingMockPreview.jsx",
    "web/src/components/A1GoetheSpeakingMockPreview.jsx",
    "web/src/components/A2GoetheWritingMockPreview.jsx",
    "web/src/components/A2FinalMockSpeaking.jsx",
    "web/src/components/AssignmentSubmissionPage.js",
  ]) assert.ok(triggers(file), file);
});

test("automatic deployments can be paused, manual main releases remain, and active releases are not cancelled", () => {
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /github\.event_name == 'workflow_dispatch' \|\| vars\.FALOWEN_AUTO_BACKEND_DEPLOY_DISABLED != 'true'/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.match(workflow, /ref: main/);
  assert.match(workflow, /github\.event_name == 'workflow_dispatch' && vars\.FALOWEN_BOOK_PAYMENTS_RELEASE_APPROVED == 'true'/);
});

test("release gates, composed rules, targeted deploy and live checks remain ordered", () => {
  const sequence = [
    "Verify selective deployment policy",
    "Validate committed functions source",
    "Authenticate to Google Cloud",
    "Verify rule composition and assemble the deployment bundle",
    "Verify account deletion rules deployment permissions",
    "Verify shared speaking score sync consumer before deploying its producer",
    "Deploy exam trainer API and resubmission",
    "Verify API health",
    "Verify Paystack fee policy",
  ];
  let previous = -1;
  for (const name of sequence) {
    const index = workflow.indexOf("- name: " + name);
    assert.ok(index > previous, name);
    previous = index;
  }
  assert.ok(workflow.includes('node scripts/deployFirestoreRules.cjs "$RUNNER_TEMP/falowen-firestore.rules"'));
  assert.match(workflow, /--only functions:falowenexamtrainer:api,functions:falowenexamtrainer:submitAssignmentResubmission/);
  for (const name of ["signupDuplicateReview.test.js","signupNetworkReview.test.js","professionalCommerce.test.js","professionalMarking.test.js","professionalWelcome.test.js"]) {
    assert.ok(workflow.indexOf(name) < workflow.indexOf("Authenticate to Google Cloud") && workflow.includes(name), name);
  }
});
