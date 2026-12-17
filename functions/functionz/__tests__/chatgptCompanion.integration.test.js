"use strict";

const express = require("express");
const crypto = require("crypto");
const { makeRouter, makeClaudeRouter, makeGeminiRouter, constants, CLAUDE_OAUTH } = require("../chatgptCompanion");
const { getAssignmentSummary } = require("../routes/scoresSummaryCoursePlan");
const rules = require("../../data/chatgptA1SubmissionRules.generated.json");

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const verifier = "a".repeat(43);
const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");

function mockFirebase() {
  const collections = new Map();
  const studentData = new Map([
    ["owner-preview", { uid:"owner-preview", role:"student", program:"german", level:"A2", paymentStatus:"paid" }],
    ["student-1", { uid: "student-1", role: "student", level: "A2", paymentStatus: "paid", name: "Student One", studentCode: "TEST001" }],
    ["student-2", { uid: "student-2", role: "student", level: "B1", paymentStatus: "paid", name: "Student Two", studentCode: "TEST002" }],
    ["exam-learner", { uid: "exam-learner", role: "student", level: "A2", program: "german", accountType: "exam_only", status: "registered" }],
    ["b2-learner", { uid: "b2-learner", role: "student", level: "B2", name: "B2 Test Learner", studentCode: "TESTB2" }],
    ["c1-learner", { uid: "c1-learner", role: "student", level: "C1", name: "C1 Learner" }],
    ["c2-learner", { uid: "c2-learner", role: "student", level: "C2", name: "C2 Learner" }],
    ["inactive", { uid: "inactive", role: "student", level: "A1", trialStatus: "expired", paymentStatus: "pending" }],
    ["student-class", { uid: "student-class", role: "student", level: "A1", classId: "class-genuine", name: "Class Learner" }],
  ]);
  collections.set("students", studentData);
  collections.set("writingProgress", new Map([["owner-preview__course", {
    userId: "owner-preview", mode: "course",
    standardC1Day2GuidedWriting: { finalEssay: "Erster Satz.\nZweiter Satz." },
  }]]));
  collections.set("users/owner-preview/c2Drafts", new Map([["day-4", {
    ownerUid: "owner-preview", opinionDraft: "Ein C2-Testtext.",
  }]]));
  collections.set("mockSubscriptions", new Map([["exam-learner_A2",{uid:"exam-learner",level:"A2",scope:"level",status:"active",expiresAtMs:Date.now()+86400000}]]));
  collections.set("classes", new Map([
    ["class-genuine", { name: "A1 Genuine Klasse", levelId: "A1", status: "active", timezone: "Africa/Accra", zoomProfileId: "profile-genuine" }],
    ["class-other", { name: "A1 Private Klasse", levelId: "A1", status: "active", zoomUrl: "https://zoom.us/j/333?pwd=other" }],
    ["public-next", { name: "A1 Public Future Klasse", language: "German", levelId: "A1", startDate: "2099-01-05", orientationDate: "2099-01-04", endDate: "2099-04-05", status: "upcoming", timezone: "Africa/Accra", scheduleRules: [{ day: "Mon", startTime: "18:00", durationMinutes: 60 }], zoomUrl: "https://zoom.us/j/private" }],
    ["public-swahili", { name: "A1 Public Kiswahili", language: "Swahili", levelId: "A1", startDate: "2099-01-06", generationStatus: "complete" }],
    ["institutional-hidden", { name: "Institutional Secret", language: "Swahili", levelId: "A1", startDate: "2099-01-06", generationStatus: "complete", institutionId: "private-university" }],
    ["private-future", { name: "Private Future Secret", levelId: "A1", startDate: "2099-01-07", invitationOnly: true }],
    ["closed-future", { name: "Closed Future", levelId: "A1", startDate: "2099-01-08", registrationOpen: false }],
    ["past-public", { name: "Past Public", levelId: "A1", startDate: "2000-01-01", endDate: "2000-02-01", status: "active" }],
  ]));
  collections.set("classSessions", new Map([
    ["session-genuine", { classId: "class-genuine", startsAt: "2099-01-04T10:00:00Z", endsAt: "2099-01-04T11:00:00Z", topic: "Guten Morgen", status: "scheduled", curriculumDay: 1 }],
    ["session-other", { classId: "class-other", startsAt: "2099-01-03T10:00:00Z", endsAt: "2099-01-03T11:00:00Z", topic: "Private topic", status: "scheduled" }],
  ]));
  collections.set("zoomProfiles", new Map([
    ["profile-genuine", { joinUrl: "https://us06web.zoom.us/j/111?pwd=own" }],
  ]));
  const getStore = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };
  const db = {
    collection(name) {
      const stored = getStore(name);
      return {
        async get() { return {docs:[...stored.entries()].map(([id,data])=>({id,data:()=>data}))}; },
        doc(id) {
          return {
            collection(subname) { return db.collection(name+"/"+id+"/"+subname); },
            async get() { return { id, exists: stored.has(id), data: () => stored.get(id) }; },
            async set(data) { stored.set(id, data); },
            async create(data) { if (stored.has(id)) throw Error("ALREADY_EXISTS"); stored.set(id, data); },
          };
        },
        where(field, operator, value) {
          if (operator !== "==") throw Error("unsupported fixture query");
          return {
            async get() { return {docs:[...stored.entries()].filter(([,row])=>row?.[field]===value).map(([id,data])=>({id,data:()=>data}))}; },
            limit(max) {
              return {
                async get() {
                  const docs = [...stored.entries()].filter(([, row]) => row?.[field] === value)
                    .slice(0, max).map(([id, data]) => ({ id, data: () => data }));
                  return { docs, empty: !docs.length };
                },
              };
            },
          };
        },
      };
    },
    async runTransaction(fn) {
      const pending = [];
      const tx = {
        async get(ref) { return ref.get(); },
        create(ref, data) { pending.push(() => ref.create(data)); },
        update(ref, fields) {
          pending.push(async () => {
            const next = structuredClone((await ref.get()).data());
            for (const [key, value] of Object.entries(fields)) {
              const [outer, nested] = key.split(".");
              if (nested) next[outer][nested] = value;
              else next[outer] = value;
            }
            await ref.set(next);
          });
        },
        delete(ref) { pending.push(async () => { getStore(ref.collectionName).delete(ref.id); }); },
      };
      // Explicit transaction adapter keyed to a one-time grant, not a real Firestore emulator.
      const originalCollection = db.collection.bind(db);
      db.collection = (name) => {
        const col = originalCollection(name);
        return {
          ...col,
          doc(id) {
            const ref = col.doc(id);
            return { ...ref, collectionName: name, id };
          },
        };
      };
      const result = await fn(tx);
      for (const operation of pending) await operation();
      return result;
    },
    batch() {
      const pending = [];
      return {
        set(ref, data) { pending.push(() => getStore(ref.collectionName).set(ref.id, data)); },
        async commit() { pending.forEach((fn) => fn()); },
      };
    },
  };
  // All refs contain their key and collection; batch and tx operate in memory.
  const origCollection = db.collection.bind(db);
  db.collection = (name) => {
    const col = origCollection(name);
    return {
      ...col,
      doc(id) { return { ...col.doc(id), collectionName: name, id }; },
    };
  };
  const admin = {
    firestore: () => db,
    auth: () => ({
      async verifyIdToken(idToken) {
        if (!["owner-preview", "student-1", "student-2", "b2-learner", "c1-learner", "c2-learner", "student-class", "inactive", "exam-learner"].includes(idToken)) throw Error("invalid token");
        return { uid: idToken, email: idToken==="owner-preview"?"moxflex@gmail.com":idToken + "@example.org", email_verified: true };
      },
      async getUser(uid){return {uid,email:uid==="owner-preview"?"moxflex@gmail.com":uid+"@example.org",emailVerified:true,disabled:false};},
    }),
  };
  return admin;
}

async function withServer(test) {
  const app = express();
  app.use(express.json());
  const admin = mockFirebase();
  app.use("/api/chatgpt", makeRouter(admin));
  app.use("/api/claude", makeClaudeRouter(admin));
  app.use("/api/gemini", makeGeminiRouter(admin));
  const server = await new Promise((resolve) => {
    const handle = app.listen(0, "127.0.0.1", () => resolve(handle));
  });
  try {
    return await test("http://127.0.0.1:" + server.address().port);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function requestParams(state, scope = constants.SCOPE) {
  return {
    response_type: "code", client_id: constants.CLIENT_ID, redirect_uri: constants.CALLBACK,
    code_challenge: challenge, code_challenge_method: "S256", scope,
    resource: constants.RESOURCE, state,
  };
}

async function postJson(url, body, bearer) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(bearer ? { authorization: "Bearer " + bearer } : {}) },
    body: JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

async function connectStudent(origin, uid, state, scope = constants.SCOPE) {
  const approve = await postJson(origin + "/api/chatgpt/approve", { ...requestParams(state, scope), idToken: uid });
  expect(approve.status).toBe(200);
  const callback = new URL(approve.data.redirectUrl);
  expect(callback.origin).toBe("https://chatgpt.com");
  expect(callback.searchParams.get("state")).toBe(state);
  expect(callback.searchParams.get("iss")).toBe(constants.ISSUER);
  const code = callback.searchParams.get("code");
  const response = await fetch(origin + "/api/chatgpt/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code", client_id: constants.CLIENT_ID,
      redirect_uri: constants.CALLBACK, resource: constants.RESOURCE,
      code, code_verifier: verifier,
    }),
  });
  return { code, response, tokens: await response.json() };
}

describe("Official assignment-write OAuth scope regression", () => {
  test("read-only tokens are rejected, but valid whitespace-delimited write scope reaches the disabled pilot", async () => {
    const previous = process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED;
    delete process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED;
    try {
      await withServer(async origin => {
        const assignment = getAssignmentSummary("A1").lessons.find(item =>
          item.submissionRequired && rules.supportedTextAssignments[item.assignmentId] &&
          Number(item.dayNumber) < rules.timedStartDay);
        expect(assignment).toBeTruthy();
        const answerText = Object.entries(rules.supportedTextAssignments[assignment.assignmentId])
          .map(([part, rule]) => [
            "Teil " + part.split("-")[1],
            ...(rule.kind === "numbered"
              ? rule.numbers.map(n => n + ". Antwort")
              : ["Ich lerne Deutsch. Meine Familie wohnt in Accra. Heute schreibe ich eine Antwort in der Schule."]),
          ].join("\n")).join("\n\n");
        const args = {
          assignmentId: assignment.assignmentId, answerText,
          requestId: "scope_regression_2026", confirmed: true,
        };
        const call = (token) => postJson(origin + "/api/chatgpt/mcp", {
          jsonrpc: "2.0", id: 321, method: "tools/call",
          params: { name: "submit_my_falowen_assignment", arguments: args },
        }, token);
        const readonly = await connectStudent(origin, "student-class", "a1-scope-readonly");
        const noPermission = await call(readonly.tokens.access_token);
        expect(noPermission.data.result.structuredContent.submitted).toBe(false);
        expect(noPermission.data.result.structuredContent.error).toMatch(/read-only/);
        const authorized = await connectStudent(origin, "student-class", "a1-scope-write",
          constants.SCOPE + " " + constants.ASSIGNMENT_WRITE_SCOPE);
        expect(authorized.tokens.scope).toContain(constants.ASSIGNMENT_WRITE_SCOPE);
        const blockedByFlag = await call(authorized.tokens.access_token);
        expect(blockedByFlag.data.result.structuredContent.submitted).toBe(false);
        expect(blockedByFlag.data.result.structuredContent.error).toMatch(/not yet enabled/);
        expect(blockedByFlag.data.result.structuredContent.error).not.toMatch(/read-only/);
      });
    } finally {
      if (previous === undefined) delete process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED;
      else process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED = previous;
    }
  });
});

describe("ChatGPT practice permission and exam export", () => {
  test("read-only tokens refuse practice notes; explicit extra-scope tokens can write a private note", async () => {
    await withServer(async (origin) => {
      const call = (token, name, args) => postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 31, method: "tools/call", params: { name, arguments: args },
      }, token);
      const readonly = await connectStudent(origin, "student-1", "scope-readonly");
      expect(readonly.response.status).toBe(200);
      const args = { day: 4, skill: "writing", note: "Review sentence order.",
        requestId: "writing_day4_once_2026" };
      const denied = await call(readonly.tokens.access_token, "save_my_falowen_practice_note", args);
      expect(denied.data.result.isError).toBe(true);
      const deniedOfficial = await call(readonly.tokens.access_token, "submit_my_falowen_assignment", {
        assignmentId: "A2-1.1", answerText: "Ein vollständiger Beispieltext für eine Übung.", requestId: "testreadonly001", confirmed: true,
      });
      expect(deniedOfficial.data.result.isError).toBe(true);
      expect(deniedOfficial.data.result.structuredContent.submitted).toBe(false);

      const scoped = await connectStudent(origin, "student-1", "scope-write",
        constants.SCOPE + " " + constants.PRACTICE_WRITE_SCOPE);
      expect(scoped.response.status).toBe(200);
      expect(scoped.tokens.scope).toContain(constants.PRACTICE_WRITE_SCOPE);
      const saved = await call(scoped.tokens.access_token, "save_my_falowen_practice_note", args);
      expect(saved.data.result.structuredContent.saved).toBe(true);
      const retry = await call(scoped.tokens.access_token, "save_my_falowen_practice_note", args);
      expect(retry.data.result.structuredContent.saved).toBe(true);

      const exam = await call(scoped.tokens.access_token, "get_my_falowen_exam_practice",
        { mockId: "a2-mock-02", skill: "writing", part: "teil1" });
      expect(exam.data.result.structuredContent.task.situation).toMatch(/Julia/);
      expect(JSON.stringify(exam.data.result.structuredContent)).not.toMatch(/readingAnswerKey|rubric/);

      const dictionary = await call(scoped.tokens.access_token, "get_my_falowen_exam_dictionary",
        {category:"writing",taskId:"a2-existing-letter-1"});
      expect(dictionary.data.result.structuredContent.level).toBe("A2");
      expect(dictionary.data.result.structuredContent.officialResult).toBe(false);
      const other = await connectStudent(origin, "student-2", "scope-other");
      const inaccessible = await call(other.tokens.access_token, "get_my_falowen_exam_practice",
        { mockId: "a2-mock-02", skill: "writing" });
      expect(inaccessible.data.result.structuredContent.available).toBe(false);
    });
  });
});

describe("ChatGPT MCP OAuth integration with fake Firebase store", () => {
  test("public course discovery requires no login and cannot access student records", async () => {
    await withServer(async (origin) => {
      const rpc = (method, params) => postJson(origin + "/api/chatgpt/mcp", { jsonrpc: "2.0", id: 1, method, params });
      const call = (name, args = {}) => rpc("tools/call", { name, arguments: args });
      const listing = await rpc("tools/list");
      const publicTools = listing.data.result.tools.filter(t => t.securitySchemes[0].type === "noauth");
      expect(publicTools.map(t => t.name)).toEqual([
        "get_falowen_public_courses", "get_falowen_public_placement_guidance",
        "get_falowen_public_sample_lesson", "get_falowen_public_enrollment_information",
        "get_falowen_public_live_classes", "get_falowen_public_course_fees",
        "get_falowen_public_course_advisor", "get_falowen_public_placement_sample",
      ]);
      for (const tool of publicTools) {
        expect(tool._meta.securitySchemes).toEqual([{ type: "noauth" }]);
        expect(tool.annotations.readOnlyHint).toBe(true);
      }
      const all = (await call("get_falowen_public_courses")).data.result.structuredContent;
      expect(all.courses.map(c => c.level)).toEqual(["A1","A2","B1","B2","C1","C2"]);
      expect(all.location).toContain("Accra");
      expect(all.serviceArea.physicalClassroom).toBe("Awoshie, Accra, Ghana");
      expect(all.serviceArea.exampleGhanaCities).toEqual(expect.arrayContaining(["Kumasi", "Takoradi", "Tamale", "Cape Coast"]));
      expect(all.serviceArea.onlineServiceArea).toContain("Nigeria");
      expect(all.serviceArea.guidance).toContain("Do not imply physical branches outside Accra");
      expect(all.courses[0].mode).toContain("online participation from other locations");
      expect(publicTools.find(t => t.name === "get_falowen_public_courses").description).toMatch(/Kumasi.*Takoradi.*Nigeria/);
      const filtered = (await call("get_falowen_public_courses", { level: "B2" })).data.result.structuredContent;
      expect(filtered.courses).toHaveLength(1);
      expect(filtered.courses[0].level).toBe("B2");
      expect(filtered).not.toHaveProperty("student");
      expect((await call("get_falowen_public_placement_guidance", { experience: "none" })).data.result.structuredContent.suggestedStartingLevel).toBe("A1");
      expect((await call("get_falowen_public_placement_guidance", { experience: "some" })).data.result.structuredContent.suggestedStartingLevel).toBeNull();
      expect((await call("get_falowen_public_sample_lesson", { topic: "polite_requests" })).data.result.structuredContent.topic).toBe("Polite requests");
      expect((await call("get_falowen_public_enrollment_information")).data.result.structuredContent.informationUrl).toBe("https://www.falowen.app/help");
      const live = (await call("get_falowen_public_live_classes", { level: "A1" })).data.result.structuredContent;
      expect(live.available).toBe(true);
      expect(live.classes.map(c => c.title)).toEqual(["A1 Public Future Klasse"]);
      expect(live.classes[0]).toMatchObject({ orientationDate: "2099-01-04", timezone: "Africa/Accra", meetingDays: [{ day: "Monday", startTime: "18:00", endTime: "19:00" }] });
      expect(JSON.stringify(live)).not.toMatch(/zoom|private|studentId/i);
      const swahili = (await call("get_falowen_public_live_classes", { language: "swahili" })).data.result.structuredContent;
      expect(swahili.classes.map(c => c.title)).toEqual(["A1 Public Kiswahili"]);
      expect((await call("get_falowen_public_live_classes", { level: "C2" })).data.result.structuredContent.classes).toEqual([]);
      const fees = (await call("get_falowen_public_course_fees")).data.result.structuredContent;
      expect(fees.currency).toBe("GHS");
      expect(fees.fees).toEqual(["A1","A2","B1","B2","C1","C2"].map(level => ({ level, tuition: level === "C2" ? null : 3000 })));
      const advisor = (await call("get_falowen_public_course_advisor", { completedLevel: "A1", targetLevel: "B2", goal: "work", mode: "live" })).data.result.structuredContent;
      expect(advisor.suggestedLevel).toBe("A2");
      expect(advisor.path).toEqual(["A2","B1","B2"]);
      expect((await call("get_falowen_public_course_advisor", { completedLevel: "unsure" })).data.result.structuredContent.suggestedLevel).toBeNull();
      expect((await call("get_falowen_public_course_advisor", { completedLevel: "C2" })).data.result.structuredContent.path).toEqual([]);
      expect((await call("get_falowen_public_placement_sample", { level: "C1" })).data.result.structuredContent.prompts).toHaveLength(2);
      expect((await call("get_falowen_public_live_classes", { language: "unknown" })).data.error.code).toBe(-32602);
      expect((await call("get_falowen_public_course_advisor", { email: "test@example.org" })).data.error.code).toBe(-32602);
      for (const args of [{ level: "Z9" }, { studentId: "student-1" }, [], null]) {
        expect((await call("get_falowen_public_courses", args)).data.error.code).toBe(-32602);
      }
      for (const name of ["get_my_falowen_profile", "get_my_falowen_lesson_content", "submit_my_falowen_assignment", "get_falowen_public_courses "]) {
        const result = (await call(name)).data.result;
        expect(result.isError).toBe(true);
        expect(result._meta["mcp/www_authenticate"]).toHaveLength(1);
      }
    });
  });

  test("discovers capabilities, protects account tools, exchanges PKCE and rotates refresh token", async () => {
    await withServer(async (origin) => {
      const meta = await fetch(origin + "/api/chatgpt/.well-known/oauth-protected-resource");
      expect((await meta.json()).authorization_servers).toContain(constants.ISSUER);
      const list = await postJson(origin + "/api/chatgpt/mcp", { jsonrpc: "2.0", id: 1, method: "tools/list" });
      expect(list.data.result.tools).toHaveLength(44);
      // Exercise the actual serialized tools/list response, not internal defaults.
      for (const tool of list.data.result.tools) {
        for (const key of ["readOnlyHint", "destructiveHint", "openWorldHint"]) {
          expect(Object.prototype.hasOwnProperty.call(tool.annotations, key)).toBe(true);
          expect(typeof tool.annotations[key]).toBe("boolean");
        }
        expect(tool.annotations.readOnlyHint).toBe(tool.name.startsWith("get_"));
        expect(tool.annotations.destructiveHint).toBe(tool.name.startsWith("submit_"));
        expect(tool.annotations.openWorldHint).toBe(false);
      }
      expect(list.data.result.tools.map(t => t.name)).toEqual(expect.arrayContaining(["submit_my_falowen_workbook", "get_my_falowen_submission_status"]));
      expect(list.data.result.tools.map(t => t.name)).toEqual(expect.arrayContaining(["get_my_falowen_access", "get_my_falowen_swahili_lesson", "get_my_falowen_weaknesses"]));
      expect(list.data.result.tools[0]._meta["openai/profile"]).toBe(true);
      expect(list.data.result.tools[0].securitySchemes[0].type).toBe("oauth2");
      expect(list.data.result.tools.map((tool) => tool.name)).toContain("get_my_falowen_study_plan");
      expect(list.data.result.tools.map(tool=>tool.name)).toEqual(expect.arrayContaining(["get_my_falowen_revision_levels","get_my_falowen_revision_lesson","get_my_falowen_personal_plan","get_my_falowen_revision_vocabulary"]));
      expect(list.data.result.tools.map((tool) => tool.name)).toContain("get_my_falowen_vocabulary_practice");
      expect(list.data.result.tools.map((tool) => tool.name)).toContain("get_my_falowen_exam_practice");
      expect(list.data.result.tools.map((tool) => tool.name)).toContain("get_my_falowen_exam_mocks");
      expect(list.data.result.tools.map((tool) => tool.name)).toContain("get_my_falowen_exam_dictionary");
      expect(list.data.result.tools.map((tool) => tool.name)).toContain("submit_my_falowen_assignment");
      const officialWrite = list.data.result.tools.find((tool) => tool.name === "submit_my_falowen_assignment");
      expect(officialWrite.annotations.readOnlyHint).toBe(false);
      expect(officialWrite.annotations.destructiveHint).toBe(true);
      expect(officialWrite.securitySchemes[0].scopes).toContain("falowen:assignments:write");
      const writeTool = list.data.result.tools.find((tool) => tool.name === "save_my_falowen_practice_note");
      expect(writeTool.annotations.readOnlyHint).toBe(false);
      expect(writeTool.securitySchemes[0].scopes).toContain("falowen:practice:write");
      const unlinked = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 2, method: "tools/call",
        params: { name: "get_my_falowen_profile", arguments: {} },
      });
      expect(unlinked.data.result.isError).toBe(true);
      expect(unlinked.data.result._meta["mcp/www_authenticate"]).toHaveLength(1);

      const grant = await connectStudent(origin, "student-1", "state-1");
      expect(grant.response.status).toBe(200);
      expect(grant.tokens.access_token).toEqual(expect.any(String));
      const profile = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 3, method: "tools/call",
        params: { name: "get_my_falowen_profile", arguments: {} },
      }, grant.tokens.access_token);
      expect(profile.data.result.structuredContent.name).toBe("Student One");
      expect(profile.data.result.structuredContent).not.toHaveProperty("studentCode");
      expect(profile.data.result.structuredContent.id).toMatch(/^flw_/);

      const replay = await fetch(origin + "/api/chatgpt/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code", client_id: constants.CLIENT_ID,
          redirect_uri: constants.CALLBACK, resource: constants.RESOURCE,
          code: grant.code, code_verifier: verifier,
        }),
      });
      expect(replay.status).toBe(400);

      const refresh = await fetch(origin + "/api/chatgpt/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token", client_id: constants.CLIENT_ID,
          resource: constants.RESOURCE, refresh_token: grant.tokens.refresh_token,
        }),
      });
      const refreshed = await refresh.json();
      expect(refresh.status).toBe(200);
      expect(refreshed.refresh_token).not.toBe(grant.tokens.refresh_token);
    });
  });

  test("isolates student connections and permits Campus-eligible limited trials", async () => {
    await withServer(async (origin) => {
      const [first, second] = await Promise.all([
        connectStudent(origin, "student-1", "one"),
        connectStudent(origin, "student-2", "two"),
      ]);
      expect(first.response.status).toBe(200);
      expect(second.response.status).toBe(200);
      const call = (token) => postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 5, method: "tools/call",
        params: { name: "get_my_falowen_profile", arguments: {} },
      }, token);
      const [one, two] = await Promise.all([call(first.tokens.access_token), call(second.tokens.access_token)]);
      expect(one.data.result.structuredContent.name).toBe("Student One");
      expect(two.data.result.structuredContent.name).toBe("Student Two");
      expect(one.data.result.structuredContent.id).not.toEqual(two.data.result.structuredContent.id);
      // Existing ChatGPT installations expose the older lesson(day) tool.
      // It must now deliver actual A2/B1 questions without revealing grading keys.
      const legacy = (token) => postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 14, method: "tools/call",
        params: { name: "get_my_falowen_lesson",
          arguments: { day: 1, section: "reading" } },
      }, token);
      const a2 = (await legacy(first.tokens.access_token)).data.result.structuredContent;
      const b1 = (await legacy(second.tokens.access_token)).data.result.structuredContent;
      expect(a2.level).toBe("A2");
      expect(b1.level).toBe("B1");
      for (const exercise of [a2, b1]) {
        expect(exercise.featuredCourseBookSection.section).toBe("reading");
        expect(exercise.featuredCourseBookSection.material.questions.length).toBeGreaterThan(2);
        expect(exercise.featuredCourseBookSection.material.questions[0]).not.toHaveProperty("answerIndex");
        expect(JSON.stringify(exercise.featuredCourseBookSection)).not.toContain('"transcript"');
      }
      const expired = await postJson(origin + "/api/chatgpt/approve", {
        ...requestParams("expired"), idToken: "inactive",
      });
      expect(expired.status).toBe(200);
    });
  });
  test("B2 authenticated student can read self-study lessons and progress without score sheet access", async () => {
    await withServer(async (origin) => {
      const grant = await connectStudent(origin, "b2-learner", "b2-course");
      expect(grant.response.status).toBe(200);
      const call = (name, args = {}) => postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 19, method: "tools/call",
        params: { name, arguments: args },
      }, grant.tokens.access_token);

      const profile = await call("get_my_falowen_profile");
      expect(profile.data.result.structuredContent.nickname).toBe("Falowen B2 student");
      const list = await call("get_my_falowen_assignments");
      expect(list.data.result.structuredContent.level).toBe("B2");
      expect(list.data.result.structuredContent.courseMode).toBe("self_study");
      expect(list.data.result.structuredContent.assignments).toHaveLength(28);
      expect(list.data.result.structuredContent.assignments[0].lessonUrl).toContain("/lesson/B2/1");

      const progress = await call("get_my_falowen_progress");
      expect(progress.data.result.structuredContent.completionAvailable).toBe(false);
      expect(progress.data.result.structuredContent.completedCount).toBeNull();
      const lesson = await call("get_my_falowen_lesson", { day: 1 });
      expect(lesson.data.result.structuredContent.title).toMatch(/Umweltschutz/);
      expect(lesson.data.result.structuredContent.lessonUrl).toContain("/lesson/B2/1");
      expect(lesson.data.result.structuredContent.exactContentAvailable).toBe(true);
      expect(lesson.data.result.structuredContent.courseBookContent.readingTitle)
        .toBe("Müll vermeiden statt nur besser entsorgen");

      const reading = await call("get_my_falowen_lesson_content", { day: 1, section: "reading" });
      expect(reading.data.result.structuredContent.material.paragraphs[0]).toMatch(/Papiertonne/);
      expect(reading.data.result.structuredContent.material.questions[0]).not.toHaveProperty("answerIndex");

      const vocabulary = await call("get_my_falowen_lesson_content", { day: 1, section: "vocabulary" });
      expect(vocabulary.data.result.structuredContent.material.length).toBeGreaterThan(2);
      const grammar = await call("get_my_falowen_lesson_content", { day: 1, section: "grammar" });
      expect(grammar.data.result.structuredContent.material.task).toMatch(/drei Sätzen/);

    });
  });

  test("B1 authenticated learner receives original Day 1 passage and cannot query B2 material", async () => {
    await withServer(async (origin) => {
      const grant = await connectStudent(origin, "student-2", "b1-original-reading");
      expect(grant.response.status).toBe(200);
      const call = (params) => postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 70, method: "tools/call",
        params: { name: "get_my_falowen_lesson_content", arguments: params },
      }, grant.tokens.access_token);
      const lesson = await call({ day: 1, section: "reading" });
      expect(lesson.data.result.structuredContent.level).toBe("B1");
      expect(lesson.data.result.structuredContent.material.title).toBe("Traumdeutung und ihre Bedeutung");
      expect(lesson.data.result.structuredContent.material.paragraphs).toHaveLength(5);
      expect(lesson.data.result.structuredContent.material.questions).toHaveLength(7);
      expect(lesson.data.result.structuredContent.material.questions[0]).not.toHaveProperty("answerIndex");
      const spoofed = await call({ day: 1, section: "reading", level: "B2" });
      expect(spoofed.data.result.structuredContent.currentLevel).toBe("B1");
      expect(spoofed.data.result.structuredContent.available).toBe(false);
      expect(spoofed.data.result.structuredContent).not.toHaveProperty("material");
    });
  });

  test("C1 and C2 course materials remain OAuth-bound and match original skill days", async () => {
    await withServer(async (origin) => {
      const [c1, c2] = await Promise.all([
        connectStudent(origin, "c1-learner", "real-c1"),
        connectStudent(origin, "c2-learner", "real-c2"),
      ]);
      expect(c1.response.status).toBe(200);
      expect(c2.response.status).toBe(200);
      const call = (token, day, section, requestedLevel) => postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 76, method: "tools/call",
        params: { name: "get_my_falowen_lesson_content",
          arguments: { day, section, level: requestedLevel } },
      }, token);

      const wrong = (await call(c1.tokens.access_token,1,"reading","C2")).data.result.structuredContent;
      expect(wrong.available).toBe(false);
      expect(wrong.currentLevel).toBe("C1");
      expect(wrong).not.toHaveProperty("material");
      const c1Reading = (await call(c1.tokens.access_token, 1, "reading", "C1"))
        .data.result.structuredContent;
      expect(c1Reading.level).toBe("C1");
      expect(c1Reading.material.passageIncluded).toBe(true);
      expect(c1Reading.material.paragraphs.length).toBeGreaterThan(0);
      expect(c1Reading.material.questions.length).toBeGreaterThan(0);
      expect(c1Reading.material.questions[0]).not.toHaveProperty("answerIndex");
      const c1AdvancedReading = (await call(c1.tokens.access_token, 20, "reading", "C1"))
        .data.result.structuredContent;
      expect(c1AdvancedReading.level).toBe("C1");
      expect(c1AdvancedReading.available).toBe(true);
      expect(c1AdvancedReading.material.paragraphs).toHaveLength(3);
      expect(c1AdvancedReading.material.questions).toHaveLength(4);
      const c1Day20 = (await call(c1.tokens.access_token, 20, "overview", "C1"))
        .data.result.structuredContent;
      expect(c1Day20.level).toBe("C1");
      expect(c1Day20.title).toBe("KI im Gesundheitswesen und Telemedizin");

      const c2Reading = (await call(c2.tokens.access_token, 1, "reading", "C2"))
        .data.result.structuredContent;
      expect(c2Reading.level).toBe("C2");
      expect(c2Reading.available).toBe(true);
      expect(c2Reading.material.paragraphs.length).toBeGreaterThan(2);
      expect(c2Reading.material.questions[0]).not.toHaveProperty("answerIndex");

      // Existing published connections expose the legacy lesson tool but not
      // the new section tool. They must still receive the real Day 5 Lesen.
      const legacy = (await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 77, method: "tools/call",
        params: { name: "get_my_falowen_lesson",
          arguments: { day: 5, level: "C2", section: "reading" } },
      }, c2.tokens.access_token)).data.result.structuredContent;
      expect(legacy.level).toBe("C2");
      expect(legacy.featuredCourseBookSection.section).toBe("reading");
      expect(legacy.featuredCourseBookSection.material.title)
        .toBe("Das Mandat des Zweifels: Über das fragile Fundament politischer Legitimität");
      expect(legacy.featuredCourseBookSection.material.paragraphs).toHaveLength(4);
      expect(legacy.featuredCourseBookSection.material.questions).toHaveLength(10);
      expect(legacy.featuredCourseBookSection.material.questions[0]).not.toHaveProperty("answerIndex");
      expect(JSON.stringify(legacy.featuredCourseBookSection)).not.toContain('"explanation"');
      const legacyWriting = (await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 78, method: "tools/call",
        params: { name: "get_my_falowen_lesson", arguments: { day: 20 } },
      }, c2.tokens.access_token)).data.result.structuredContent;
      expect(legacyWriting.featuredCourseBookSection.section).toBe("writing");
      expect(legacyWriting.featuredCourseBookSection.material.targetWords).toBe(350);
      expect(legacyWriting).not.toHaveProperty("reading");

      const c2Day20 = (await call(c2.tokens.access_token, 20, "reading", "C2"))
        .data.result.structuredContent;
      expect(c2Day20.level).toBe("C2");
      expect(c2Day20.available).toBe(false);
      const c2Writing = (await call(c2.tokens.access_token, 20, "writing", "C2"))
        .data.result.structuredContent;
      expect(c2Writing.material.targetWords).toBe(350);

      const exam = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 85, method: "tools/call",
        params: { name: "get_my_falowen_practice_guide",
          arguments: { day: 5, skill: "reading", mode: "exam", language: "en", level: "C2" } },
      }, c2.tokens.access_token);
      const guide = exam.data.result.structuredContent;
      expect(guide.level).toBe("C2");
      expect(guide.available).toBe(true);
      expect(guide.explanationLanguage).toBe("en");
      expect(guide.interaction.method).toBe("one_question_at_a_time");
      expect(guide.interaction.estimatedScoreIsPracticeOnly).toBe(true);
      expect(guide.material.questions).toHaveLength(10);
      expect(guide.material.questions[0]).not.toHaveProperty("answerIndex");
      expect(guide.material.questions[0]).not.toHaveProperty("explanation");
      const missingAudio = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 86, method: "tools/call",
        params: { name: "get_my_falowen_practice_guide", arguments: { day: 5, skill: "listening" } },
      }, c2.tokens.access_token);
      expect(missingAudio.data.result.structuredContent.available).toBe(false);
    });
  });

  test("OAuth-bound A1 learner gets original class preparation without impersonating B2", async () => {
    await withServer(async (origin) => {
      const grant = await connectStudent(origin, "student-class", "prep-a1-class");
      expect(grant.response.status).toBe(200);
      const result = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 90, method: "tools/call",
        params: { name: "get_my_falowen_class_preparation",
          arguments: { level: "B2", classId: "class-other", day: 1 } },
      }, grant.tokens.access_token);
      const prep = result.data.result.structuredContent;
      expect(prep.level).toBe("A1");
      expect(prep.className).toBe("A1 Genuine Klasse");
      expect(prep.nextSession.topic).toBe("Guten Morgen");
      expect(prep.exactLessonAvailable).toBe(true);
      expect(prep.practiceQuestions[0].question).toMatch(/7:00 Uhr/);
      expect(prep.practiceQuestions[0]).not.toHaveProperty("answer");
      expect(JSON.stringify(prep)).not.toContain("Private Klasse");

      const oldPluginLesson = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 92, method: "tools/call",
        params: { name: "get_my_falowen_lesson",
          arguments: { day: 1 } },
      }, grant.tokens.access_token);
      const a1 = oldPluginLesson.data.result.structuredContent;
      expect(a1.level).toBe("A1");
      expect(a1.featuredCourseBookSection.section).toBe("reading");
      expect(a1.featuredCourseBookSection.material.questions).toHaveLength(10);
      expect(a1.featuredCourseBookSection.material.questions[0]).not.toHaveProperty("answerIndex");
    });
  });

  test("OAuth-bound A2 learner sees exact original reading instead of a fabricated checklist", async () => {
    await withServer(async (origin) => {
      const grant = await connectStudent(origin, "student-1", "content-a2");
      expect(grant.response.status).toBe(200);
      const result = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 91, method: "tools/call",
        params: { name: "get_my_falowen_lesson_content",
          arguments: { day: 1, section: "reading", level: "A2" } },
      }, grant.tokens.access_token);
      const reading = result.data.result.structuredContent;
      expect(reading.level).toBe("A2");
      expect(reading.material.title).toBe("Neu im Büro");
      expect(reading.material.text).toContain("Firma Keller");
      expect(reading.material.questions[0]).not.toHaveProperty("answerIndex");
    });
  });

  test("OAuth-bound A1 learner sees only own class's next session and Zoom link", async () => {
    await withServer(async (origin) => {
      const grant = await connectStudent(origin, "student-class", "live-class");
      expect(grant.response.status).toBe(200);
      const result = await postJson(origin + "/api/chatgpt/mcp", {
        jsonrpc: "2.0", id: 80, method: "tools/call",
        params: { name: "get_my_falowen_next_class", arguments: { classId: "class-other", level: "B1" } },
      }, grant.tokens.access_token);
      const content = result.data.result.structuredContent;
      expect(content.classAssigned).toBe(true);
      expect(content.className).toBe("A1 Genuine Klasse");
      expect(content.level).toBe("A1");
      expect(content.nextSession.topic).toBe("Guten Morgen");
      expect(content.nextSession.startsAt).toBe("2099-01-04T10:00:00.000Z");
      expect(content.zoomUrl).toContain("pwd=own");
      expect(JSON.stringify(content)).not.toContain("pwd=other");
    });
  });

});

describe("Exam-only Companion connection",()=>{
  test("paid exam-only learner can practise but cannot read Course Book or submit coursework",async()=>{
    await withServer(async origin=>{
      const grant=await connectStudent(origin,"exam-learner","exam-only-connection");
      expect(grant.response.status).toBe(200);
      const call=(name,args={})=>postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}},grant.tokens.access_token);
      const list=await call("get_my_falowen_exam_mocks");
      expect(list.data.result.structuredContent.access).toBe("paid_exam_subscription");
      expect(list.data.result.structuredContent.mocks.every(m=>m.level==="A2")).toBe(true);
      const forbidden=await call("get_my_falowen_lesson",{day:1});
      expect(forbidden.data.result.isError).toBe(true);
      const write=await call("save_my_falowen_practice_note",{});
      expect(write.data.result.isError).toBe(true);
    });
  });
});

describe("Personal revision tools OAuth integration",()=>{
  test("paid A2 student may revise current content but cannot choose an unverified previous or higher level",async()=>{
    await withServer(async origin=>{
      const grant=await connectStudent(origin,"student-1","personal-revision");
      const call=(name,args={})=>postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}},grant.tokens.access_token);
      const access=await call("get_my_falowen_revision_levels");
      expect(access.data.result.structuredContent.programs.german.full).toEqual(["A2"]);
      const current=await call("get_my_falowen_revision_lesson",{program:"german",level:"A2",day:1,section:"reading"});
      expect(current.data.result.structuredContent).toMatchObject({available:true,level:"A2",revisionOnly:true,officialSubmission:false});
      for(const level of ["A1","B1"]){
        const denied=await call("get_my_falowen_revision_lesson",{program:"german",level,day:1});
        expect(denied.data.result.structuredContent.available).toBe(false);
      }
      const plan=await call("get_my_falowen_personal_plan",{program:"german",day:1,minutes:45});
      expect(plan.data.result.structuredContent.activities.reduce((n,a)=>n+a.minutes,0)).toBe(45);
    });
  });
});

describe("Interactive tutor authenticated access",()=>{
  test("paid German course student receives speaking practice and exact public music catalogue",async()=>{
    await withServer(async origin=>{
      const grant=await connectStudent(origin,"student-1","interactive-tutor-course");
      const call=(name,args={})=>postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}},grant.tokens.access_token);
      const oral=await call("get_my_falowen_oral_examiner",{source:"mock",mockId:"a2-mock-02",part:"teil1",mode:"exam"});
      expect(oral.data.result.structuredContent).toMatchObject({available:true,level:"A2",mode:"exam",officialResult:false});
      const songs=await call("get_my_falowen_music_tutor",{program:"german",day:1});
      expect(songs.data.result.structuredContent.tracks.map(t=>t.title)).toContain("Ein nettes Gespräch");
      expect((await call("get_my_falowen_music_tutor",{program:"swahili"})).data.result.structuredContent.available).toBe(false);
    });
  });
  test("exam-only account can practise speaking but cannot access lesson music",async()=>{
    await withServer(async origin=>{
      const grant=await connectStudent(origin,"exam-learner","interactive-tutor-exam");
      const call=(name,args={})=>postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}},grant.tokens.access_token);
      expect((await call("get_my_falowen_oral_examiner",{source:"mock",mockId:"a2-mock-02",part:"teil1"})).data.result.structuredContent.available).toBe(true);
      expect((await call("get_my_falowen_oral_examiner",{source:"lesson",program:"german",day:1})).data.result.isError).toBe(true);
      expect((await call("get_my_falowen_music_tutor",{program:"german",day:1})).data.result.isError).toBe(true);
    });
  });
});

describe("Saved revision OAuth boundaries",()=>{
  test("read-only learner can view review list but cannot write vocabulary outcomes",async()=>{
    await withServer(async origin=>{
      const grant=await connectStudent(origin,"student-1","vocab-review-readonly");
      const call=(name,args={})=>postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}},grant.tokens.access_token);
      expect((await call("get_my_falowen_vocabulary_review",{program:"german"})).data.result.structuredContent).toMatchObject({available:true,total:0,dueCount:0});
      expect((await call("save_my_falowen_vocabulary_review",{program:"german",confirmed:true})).data.result.isError).toBe(true);
      expect((await call("get_my_falowen_vocabulary_review",{program:"german",level:"B1"})).data.result.structuredContent.available).toBe(false);
    });
  });
  test("exam-only accounts can get recommendations but not saved coursework vocabulary",async()=>{
    await withServer(async origin=>{
      const grant=await connectStudent(origin,"exam-learner","exam-recommendations");
      const call=(name,args={})=>postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}},grant.tokens.access_token);
      expect((await call("get_my_falowen_exam_recommendations",{minutes:30})).data.result.structuredContent).toMatchObject({available:true,basis:"No selected verified result",priorities:[]});
      expect((await call("get_my_falowen_vocabulary_review",{program:"german"})).data.result.isError).toBe(true);
    });
  });
});

 test("verified owner can preview every German course without altering actual enrolment; ordinary students cannot",async()=>{await withServer(async origin=>{const owner=await connectStudent(origin,"owner-preview","owner-test");const ordinary=await connectStudent(origin,"student-1","ordinary-test");const call=async(token,name,args={})=>(await postJson(origin+"/api/chatgpt/mcp",{jsonrpc:"2.0",id:201,method:"tools/call",params:{name,arguments:args}},token)).data.result.structuredContent;const token=owner.tokens.access_token;const levels=await call(token,"get_my_falowen_revision_levels");expect(levels.programs.german.current).toBe("A2");expect(levels.programs.german.full).toEqual(["A2"]);expect(levels.developerTesting.levels).toEqual(["A1","A2","B1","B2","C1","C2"]);for(const level of levels.developerTesting.levels){const lesson=await call(token,"get_my_falowen_revision_lesson",{program:"german",level,day:3,section:"overview"});expect(lesson.available).toBe(true);expect(lesson.level).toBe(level);expect(lesson.developerTesting).toBe(true);expect(lesson.officialSubmission).toBe(false);}const c1=await call(token,"get_my_falowen_lesson_content",{level:"C1",day:3,section:"grammar"});expect(c1.available).toBe(true);expect(c1.recordedLevel).toBe("A2");const denied=await call(ordinary.tokens.access_token,"get_my_falowen_revision_lesson",{program:"german",level:"C1",day:3,section:"overview"});expect(denied.available).toBe(false);expect(denied.developerTesting).toBeUndefined();expect((await call(token,"get_my_falowen_profile")).germanLevel).toBe("A2");});});

test("discovery and PKCE grants separate draft writes from read-only and assignment scopes", async () => {
  const flag = process.env.CHATGPT_WRITING_DRAFTS_ENABLED;
  process.env.CHATGPT_WRITING_DRAFTS_ENABLED = "true";
  try {
    await withServer(async (origin) => {
      const { READ, UPDATE, SCOPE } = require("../chatgptWritingDraft");
      const endpoint = origin + "/api/chatgpt/mcp";
      const rpc = (method, params, token) => postJson(endpoint, { jsonrpc: "2.0", id: 1, method, params }, token);
      const call = async (token, name, args) => (await rpc("tools/call", { name, arguments: args }, token)).data.result;
      const metadata = await fetch(origin + "/api/chatgpt/.well-known/oauth-protected-resource");
      expect((await metadata.json()).scopes_supported).toContain(SCOPE);
      const list = (await rpc("tools/list")).data.result.tools;
      expect(list.find(tool => tool.name === READ).securitySchemes[0].scopes).toEqual([constants.SCOPE]);
      expect(list.find(tool => tool.name === UPDATE)).toMatchObject({
        securitySchemes: [{ type: "oauth2", scopes: [constants.SCOPE, SCOPE] }],
        annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false, idempotentHint: true },
      });
      const readOnly = (await connectStudent(origin, "owner-preview", "draft-read")).tokens.access_token;
      const grant = await connectStudent(origin, "owner-preview", "draft-write", constants.SCOPE + " " + SCOPE);
      expect(grant.response.status).toBe(200);
      expect(grant.tokens.scope.split(/\s+/)).toEqual([constants.SCOPE, SCOPE]);
      const refreshedResponse = await fetch(origin + "/api/chatgpt/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token", client_id: constants.CLIENT_ID,
          resource: constants.RESOURCE, refresh_token: grant.tokens.refresh_token,
        }),
      });
      expect(refreshedResponse.status).toBe(200);
      const refreshed = await refreshedResponse.json();
      expect(refreshed.scope.split(/\s+/)).toEqual([constants.SCOPE, SCOPE]);
      const consented = refreshed.access_token;
      const c1 = { program: "german", level: "C1", day: 2, chapter: "1.2" };
      const current = (await call(readOnly, READ, c1)).structuredContent;
      expect(current).toMatchObject({ available: true, canWrite: false, developerTesting: true, text: "Erster Satz.\nZweiter Satz." });
      const edit = { ...c1, operation: "replace_selection", selection: "Erster Satz.", text: "Neue Einleitung.",
        revision: current.revision, requestId: "first-c1-edit", confirmed: true };
      expect((await call(readOnly, UPDATE, edit)).isError).toBe(true);
      expect((await call(consented, UPDATE, edit)).structuredContent).toMatchObject({ saved: true, text: "Neue Einleitung.\nZweiter Satz." });
      const c2 = { program: "german", level: "C2", day: 4 };
      const c2Draft = (await call(consented, READ, c2)).structuredContent;
      expect(c2Draft).toMatchObject({ available: true, text: "Ein C2-Testtext." });
      expect((await call(consented, UPDATE, { ...c2, operation: "append", text: " Ein weiterer Satz.",
        revision: c2Draft.revision, requestId: "first-c2-edit", confirmed: true })).structuredContent).toMatchObject({ saved: true });
      expect((await call(consented, "get_my_falowen_profile", {})).structuredContent.germanLevel).toBe("A2");
      expect((await call(consented, "submit_my_falowen_assignment", {})).isError).toBe(true);
    });
  } finally {
    if (flag === undefined) delete process.env.CHATGPT_WRITING_DRAFTS_ENABLED;
    else process.env.CHATGPT_WRITING_DRAFTS_ENABLED = flag;
  }
});


test("existing ChatGPT MCP acknowledges initialization and other notifications without a body", () => withServer(async origin => {
  for (const message of [
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 17 } },
  ]) {
    const response = await fetch(origin + "/api/chatgpt/mcp", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message),
    });
    expect(response.status).toBe(202);
    expect(await response.text()).toBe("");
  }
}));

describe("private Falowen Claude pilot", () => {
  const oldEnabled = process.env.CLAUDE_PILOT_ENABLED;
  const oldUids = process.env.CLAUDE_PILOT_STUDENT_UIDS;
  const oldAudience = process.env.CLAUDE_PILOT_AUDIENCE;
  const oldParity = process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED;
  const authParams = {
    response_type: "code", client_id: CLAUDE_OAUTH.CLIENT_ID, redirect_uri: CLAUDE_OAUTH.CALLBACK,
    code_challenge: challenge, code_challenge_method: "S256", state: "claude-demo-consent",
  };
  const rpc = (method, params) => ({ jsonrpc: "2.0", id: 11, method, params });
  const form = (url, data) => fetch(url, {
    method: "POST", body: new URLSearchParams({ client_id: CLAUDE_OAUTH.CLIENT_ID, ...data }),
  });

  beforeEach(() => {
    process.env.CLAUDE_PILOT_ENABLED = "true";
    process.env.CLAUDE_PILOT_STUDENT_UIDS = "b2-learner, exam-learner";
    delete process.env.CLAUDE_PILOT_AUDIENCE;
    delete process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED;
  });
  afterEach(() => {
    if (oldParity === undefined) delete process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED;
    else process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED = oldParity;
    if (oldEnabled === undefined) delete process.env.CLAUDE_PILOT_ENABLED;
    else process.env.CLAUDE_PILOT_ENABLED = oldEnabled;
    if (oldUids === undefined) delete process.env.CLAUDE_PILOT_STUDENT_UIDS;
    else process.env.CLAUDE_PILOT_STUDENT_UIDS = oldUids;
    if (oldAudience === undefined) delete process.env.CLAUDE_PILOT_AUDIENCE;
    else process.env.CLAUDE_PILOT_AUDIENCE = oldAudience;
  });

  test("keeps the pilot off without an explicit demo allowance", () => withServer(async (origin) => {
    delete process.env.CLAUDE_PILOT_STUDENT_UIDS;
    const off = await postJson(origin + "/api/claude/mcp", rpc("initialize"));
    expect(off.status).toBe(404);
    const unchanged = await postJson(origin + "/api/chatgpt/mcp", rpc("initialize"));
    expect(unchanged.status).toBe(200);
  }));

  test("Claude discovery starts with HTTP 401 and an exact separate resource", () => withServer(async (origin) => {
    const url = origin + "/api/claude";
    const response = await fetch(url + "/mcp", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rpc("initialize")),
    });
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("/.well-known/oauth-protected-resource/api/claude/mcp");
    const metadata = await (await fetch(url + "/.well-known/oauth-protected-resource")).json();
    expect(metadata).toMatchObject({ resource: CLAUDE_OAUTH.RESOURCE, scopes_supported: ["falowen:read"] });
    const auth = await (await fetch(url + "/.well-known/oauth-authorization-server")).json();
    expect(auth).toMatchObject({
      issuer: CLAUDE_OAUTH.ISSUER, revocation_endpoint: CLAUDE_OAUTH.ISSUER + "/revoke",
      client_id_metadata_document_supported: true, token_endpoint_auth_methods_supported: ["none"],
    });
    const redirect = await fetch(url + "/authorize?" + new URLSearchParams(authParams), { redirect: "manual" });
    expect(redirect.status).toBe(302);
    const consent = new URL(redirect.headers.get("location"));
    expect(consent.pathname).toBe("/claude/connect");
    expect(consent.searchParams.get("scope")).toBe("falowen:read");
  }));

  test("blocks non-pilot and exam-only students, foreign callbacks and write scopes", () => withServer(async (origin) => {
    const approve = origin + "/api/claude/approve";
    for (const uid of ["student-2", "exam-learner"]) {
      expect((await postJson(approve, { ...authParams, idToken: uid })).status).toBe(403);
    }
    for (const altered of [
      { scope: "falowen:read falowen:practice:write" },
      { redirect_uri: constants.CALLBACK },
      { client_id: constants.CLIENT_ID },
      { resource: constants.RESOURCE },
    ]) {
      expect((await postJson(approve, { ...authParams, idToken: "b2-learner", ...altered })).status).toBe(400);
    }
  }));

  test("explicit enrolled-student mode needs no allowlist and does not grant exam-only or anonymous access", () => withServer(async (origin) => {
    delete process.env.CLAUDE_PILOT_STUDENT_UIDS;
    process.env.CLAUDE_PILOT_AUDIENCE = "eligible_german_students";
    const url = origin + "/api/claude";
    const anonymous = await postJson(url + "/mcp", rpc("initialize"));
    expect(anonymous.status).toBe(401);
    const examOnly = await postJson(url + "/approve", { ...authParams, idToken: "exam-learner" });
    expect(examOnly.status).toBe(403);

    for (const [uid, level] of [["student-1", "A2"], ["student-2", "B1"]]) {
      const approval = await postJson(url + "/approve", { ...authParams, idToken: uid });
      expect(approval.status).toBe(200);
      const code = new URL(approval.data.redirectUrl).searchParams.get("code");
      const exchange = await form(url + "/token", {
        grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: CLAUDE_OAUTH.CALLBACK,
      });
      expect(exchange.status).toBe(200);
      const token = (await exchange.json()).access_token;
      const profile = await postJson(url + "/mcp", rpc("tools/call", { name: "get_my_falowen_profile" }), token);
      expect(profile.data.result.structuredContent).toEqual({ program: "german", germanLevel: level });
    }
    delete process.env.CLAUDE_PILOT_ENABLED;
    expect((await postJson(url + "/mcp", rpc("initialize"))).status).toBe(404);
  }));

  test("requires separately selected student and write permissions and explicit note confirmation", () => withServer(async (origin) => {
    process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED = "true";
    const url = origin + "/api/claude";
    const read = "falowen:read";
    const studentRead = "falowen:student:read";
    const write = "falowen:practice:write";
    const requested = { ...authParams, scope: [read, studentRead, write].join(" "), idToken: "b2-learner" };
    expect((await postJson(url + "/approve", { ...requested, approvedPermissions: [write] })).status).toBe(400);
    expect((await postJson(url + "/approve", { ...requested, approvedPermissions: ["falowen:admin"] })).status).toBe(400);
    const connect = async approvedPermissions => {
      const approval = await postJson(url + "/approve", { ...requested, approvedPermissions });
      expect(approval.status).toBe(200);
      const code = new URL(approval.data.redirectUrl).searchParams.get("code");
      const response = await form(url + "/token", {
        grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: CLAUDE_OAUTH.CALLBACK,
      });
      expect(response.status).toBe(200);
      return response.json();
    };
    const legacy = await connect([]);
    expect(legacy.scope).toBe(read);
    const expandedRead = await connect([studentRead]);
    const optIn = await connect([studentRead, write]);
    expect(optIn.scope).toBe([read, studentRead, write].join(" "));
    const listing = token => postJson(url + "/mcp", rpc("tools/list"), token);
    expect((await listing(legacy.access_token)).data.result.tools).toHaveLength(3);
    expect((await listing(expandedRead.access_token)).data.result.tools.map(x => x.name)).not.toContain("save_my_falowen_practice_note");
    const available = (await listing(optIn.access_token)).data.result.tools;
    const noteTool = available.find(tool => tool.name === "save_my_falowen_practice_note");
    expect(noteTool.annotations.readOnlyHint).toBe(false);
    expect(noteTool.inputSchema.required).toContain("confirmed");
    expect(available.some(tool => tool.name === "submit_my_falowen_assignment")).toBe(false);
    const args = { day: 1, skill: "writing", note: "Fictional lesson note", requestId: "claude-test-1" };
    const call = (token, extra) => postJson(url + "/mcp", rpc("tools/call", { name: noteTool.name, arguments: { ...args, ...extra } }), token);
    expect((await call(legacy.access_token, { confirmed: true })).data.error.code).toBe(-32602);
    expect((await call(optIn.access_token, {})).data.result.isError).toBe(true);
    for (let attempt = 0; attempt < 2; attempt++) {
      expect((await call(optIn.access_token, { confirmed: true })).data.result.structuredContent).toMatchObject({ saved: true });
    }
    expect((await postJson(origin + "/api/chatgpt/mcp", rpc("tools/call", { name: noteTool.name, arguments: args }), optIn.access_token))
      .data.result.isError).toBe(true);
    delete process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED;
    expect((await call(optIn.access_token, { confirmed: true })).status).toBe(401);
  }));

  test("an official Claude submission requires its own permission and final confirmation", async () => {
    const original = process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED;
    try {
      process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED = "true";
      process.env.CLAUDE_STUDENT_TOOL_PARITY_ENABLED = "true";
      await withServer(async origin => {
        const url = origin + "/api/claude";
        const approval = await postJson(url + "/approve", {
          ...authParams, idToken: "b2-learner", approvedPermissions: ["falowen:student:read", "falowen:assignments:write"],
        });
        expect(approval.status).toBe(200);
        const code = new URL(approval.data.redirectUrl).searchParams.get("code");
        const exchange = await form(url + "/token", {
          grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: CLAUDE_OAUTH.CALLBACK,
        });
        expect(exchange.status).toBe(200);
        const { access_token } = await exchange.json();
        const listing = await postJson(url + "/mcp", rpc("tools/list"), access_token);
        const tool = listing.data.result.tools.find(item => item.name === "submit_my_falowen_assignment");
        expect(tool.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });
        expect(listing.data.result.tools.some(item => item.name === "save_my_falowen_practice_note")).toBe(false);
        const result = await postJson(url + "/mcp", rpc("tools/call", {
          name: tool.name, arguments: { assignmentId: "A1-7", answerText: "Synthetic test", requestId: "claude-test-2" },
        }), access_token);
        expect(result.data.result).toMatchObject({ isError: true, structuredContent: { submitted: false } });
      });
    } finally {
      if (original === undefined) delete process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED;
      else process.env.FALOWEN_CHATGPT_OFFICIAL_SUBMIT_ENABLED = original;
    }
  });

  test("only reads the demo student's authorised course, rotates tokens and revokes the pair", () => withServer(async (origin) => {
    const url = origin + "/api/claude";
    const approve = await postJson(url + "/approve", { ...authParams, idToken: "b2-learner" });
    expect(approve.status).toBe(200);
    const redirect = new URL(approve.data.redirectUrl);
    expect(redirect.origin + redirect.pathname).toBe(CLAUDE_OAUTH.CALLBACK);
    expect(redirect.searchParams.get("state")).toBe(authParams.state);

    const exchange = {
      grant_type: "authorization_code", code: redirect.searchParams.get("code"),
      code_verifier: verifier, redirect_uri: CLAUDE_OAUTH.CALLBACK,
    };
    const wrongResource = await form(url + "/token", { ...exchange, resource: constants.RESOURCE });
    expect(wrongResource.status).toBe(400);
    const issued = await form(url + "/token", exchange);
    expect(issued.status).toBe(200);
    const tokens = await issued.json();
    expect(tokens.scope).toBe("falowen:read");
    expect((await form(url + "/token", exchange)).status).toBe(400);
    const call = (method, params, bearer = tokens.access_token) => postJson(url + "/mcp", rpc(method, params), bearer);
    const init = await call("initialize", { protocolVersion: "2025-11-25" });
    expect(init.data.result.protocolVersion).toBe("2025-11-25");
    const listing = await call("tools/list");
    const tools = listing.data.result.tools;
    expect(tools.map(({ name }) => name).sort()).toEqual([
      "get_my_falowen_lesson_content", "get_my_falowen_practice_guide", "get_my_falowen_profile",
    ]);
    expect(tools.every((item) => item.title && item.annotations.readOnlyHint)).toBe(true);
    const profile = await call("tools/call", { name: "get_my_falowen_profile" });
    expect(profile.data.result.structuredContent).toEqual({ program: "german", germanLevel: "B2" });
    const lesson = await call("tools/call", { name: "get_my_falowen_lesson_content", arguments: { level: "B2", day: 1, section: "overview" } });
    expect(lesson.data.result.structuredContent).toMatchObject({ level: "B2", day: 1 });
    const practice = await call("tools/call", { name: "get_my_falowen_practice_guide", arguments: { level: "B2", day: 1, skill: "grammar", language: "en" } });
    expect(practice.data.result.structuredContent.level).toBe("B2");
    const crossLevel = await call("tools/call", { name: "get_my_falowen_lesson_content", arguments: { level: "C1", day: 1 } });
    expect(crossLevel.data.result.structuredContent).toMatchObject({ available: false, currentLevel: "B2" });
    const write = await call("tools/call", { name: "submit_my_falowen_assignment" });
    expect(write.data.error.message).toMatch(/not available with this Falowen connection/);
    const wrongService = await postJson(origin + "/api/chatgpt/mcp", rpc("tools/call", { name: "get_my_falowen_profile" }), tokens.access_token);
    expect(wrongService.data.result.isError).toBe(true);

    const refresh = { grant_type: "refresh_token", refresh_token: tokens.refresh_token };
    const next = await (await form(url + "/token", refresh)).json();
    expect(next.access_token).not.toBe(tokens.access_token);
    expect((await form(url + "/token", refresh)).status).toBe(400);
    expect((await call("tools/list")).status).toBe(401);
    expect((await form(url + "/revoke", { token: next.refresh_token })).status).toBe(200);
    expect((await call("tools/list", undefined, next.access_token)).status).toBe(401);
    expect((await form(url + "/token", { ...refresh, refresh_token: next.refresh_token })).status).toBe(400);
  }));
});

describe("Gemini Connected Apps private preview", () => {
  const CLIENT_ID = "falowen-gemini-synthetic-client";
  const CLIENT_SECRET = "synthetic-test-fixture-only-abcdef0123456789";
  const CALLBACK = "https://oauth-redirect-test.googleusercontent.com/r/test-falowen";
  const CALLBACK_OTHER = "https://oauth-redirect-sandbox.googleusercontent.com/a/test-falowen";
  const setup = {
    GEMINI_MCP_ENABLED: "true",
    GEMINI_MCP_CLIENT_ID: CLIENT_ID,
    GEMINI_MCP_CLIENT_SECRET: CLIENT_SECRET,
    GEMINI_MCP_REDIRECT_URIS: CALLBACK + "," + CALLBACK_OTHER,
    GEMINI_MCP_TEST_UIDS: "student-1,exam-learner",
  };
  const prior = Object.fromEntries(Object.keys(setup).map(k => [k, process.env[k]]));
  const request = {
    response_type: "code", client_id: CLIENT_ID, redirect_uri: CALLBACK, state: "gemini-fixture",
    code_challenge: challenge, code_challenge_method: "S256",
  };
  const rpc = (method, params) => ({ jsonrpc: "2.0", id: 5, method, params });
  beforeEach(() => Object.assign(process.env, setup));
  afterEach(() => {
    for (const [k, v] of Object.entries(prior)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  test.each(["GEMINI_MCP_ENABLED", "GEMINI_MCP_CLIENT_SECRET", "GEMINI_MCP_TEST_UIDS"])(
    "stays disabled without %s", async key => {
      delete process.env[key];
      await withServer(async origin => {
        expect((await fetch(origin + "/api/gemini/.well-known/oauth-authorization-server")).status).toBe(404);
        expect((await postJson(origin + "/api/gemini/mcp", rpc("initialize"))).status).toBe(404);
        expect((await postJson(origin + "/api/chatgpt/mcp", rpc("initialize"))).status).toBe(200);
      });
    },
  );

  test("advertises exact Gemini discovery and rejects foreign redirects and unapproved learners", () => withServer(async origin => {
    const url = origin + "/api/gemini";
    const metadata = await (await fetch(url + "/.well-known/oauth-authorization-server")).json();
    expect(metadata).toMatchObject({
      issuer: "https://www.falowen.app/api/gemini", response_types_supported: ["code"],
      token_endpoint_auth_methods_supported: ["client_secret_post", "client_secret_basic"], scopes_supported: ["falowen:read"],
    });
    const unauth = await fetch(url + "/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(rpc("initialize")) });
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get("www-authenticate")).toContain("/.well-known/oauth-protected-resource/api/gemini/mcp");
    expect((await fetch(url + "/mcp")).status).toBe(405);
    const auth = await fetch(url + "/authorize?" + new URLSearchParams(request), { redirect: "manual" });
    expect(auth.status).toBe(302);
    expect(new URL(auth.headers.get("location")).pathname).toBe("/gemini/connect");
    for (const invalid of [
      { redirect_uri: "https://oauth-redirect-test.googleusercontent.com/r/unlisted-app" },
      { redirect_uri: "https://oauth-redirect-test.googleusercontent.com.evil.test/r/test-falowen" },
      { redirect_uri: CALLBACK + "?next=other" },
      { redirect_uri: constants.CALLBACK },
      { client_id: CLAUDE_OAUTH.CLIENT_ID },
      { scope: "falowen:read falowen:assignments:write" },
      { resource: CLAUDE_OAUTH.RESOURCE },
    ]) {
      expect((await postJson(url + "/approve", { ...request, ...invalid, idToken: "student-1" })).status).toBe(400);
    }
    for (const uid of ["student-2", "exam-learner"]) {
      expect((await postJson(url + "/approve", { ...request, idToken: uid })).status).toBe(403);
    }
  }));

  test("requires client secret and matching PKCE, isolates tokens and only permits approved read tools", () => withServer(async origin => {
    const url = origin + "/api/gemini";
    const approve = await postJson(url + "/approve", { ...request, idToken: "student-1" });
    expect(approve.status).toBe(200);
    const callback = new URL(approve.data.redirectUrl);
    expect(callback.origin + callback.pathname).toBe(CALLBACK);
    expect(callback.searchParams.get("state")).toBe(request.state);
    const grant = { grant_type: "authorization_code", code: callback.searchParams.get("code"), redirect_uri: CALLBACK,
      code_verifier: verifier, client_id: CLIENT_ID };
    const form = (suffix, body, headers) => fetch(url + suffix, { method: "POST", headers, body: new URLSearchParams(body) });
    expect((await form("/token", grant)).status).toBe(400);
    expect((await form("/token", { ...grant, client_secret: "wrong-value" })).status).toBe(400);
    for (const fields of [{ code_verifier: "z".repeat(43) }, { redirect_uri: CALLBACK_OTHER }, { resource: CLAUDE_OAUTH.RESOURCE }]) {
      expect((await form("/token", { ...grant, client_secret: CLIENT_SECRET, ...fields })).status).toBe(400);
    }
    const response = await form("/token", grant, { authorization: "Basic " + Buffer.from(CLIENT_ID + ":" + CLIENT_SECRET).toString("base64") });
    expect(response.status).toBe(200);
    const tokens = await response.json();
    expect(tokens.scope).toBe("falowen:read");
    expect((await form("/token", { ...grant, client_secret: CLIENT_SECRET })).status).toBe(400);
    const call = (method, params) => postJson(url + "/mcp", rpc(method, params), tokens.access_token);
    expect((await call("initialize", { protocolVersion: "2025-11-25" })).data.result.protocolVersion).toBe("2025-11-25");
    const tools = (await call("tools/list")).data.result.tools;
    expect(tools).toHaveLength(3);
    expect(tools.every(t => t.annotations.readOnlyHint)).toBe(true);
    const profile = await call("tools/call", { name: "get_my_falowen_profile" });
    expect(profile.data.result.structuredContent).toEqual({ program: "german", germanLevel: "A2" });
    const lesson = await call("tools/call", { name: "get_my_falowen_lesson_content", arguments: { level: "A2", day: 1, section: "overview" } });
    expect(lesson.data.result.structuredContent).toMatchObject({ level: "A2", day: 1 });
    const differentLevel = await call("tools/call", { name: "get_my_falowen_lesson_content", arguments: { level: "B2", day: 1, section: "overview" } });
    expect(differentLevel.data.result.structuredContent).not.toMatchObject({ level: "B2", day: 1 });
    const blocked = await call("tools/call", { name: "submit_my_falowen_assignment" });
    expect(blocked.data.error.code).toBe(-32602);
    const crossClient = await postJson(origin + "/api/chatgpt/mcp", rpc("tools/call", { name: "get_my_falowen_profile" }), tokens.access_token);
    expect(crossClient.data.result.isError).toBe(true);
    expect((await form("/revoke", { client_id: CLIENT_ID, token: tokens.refresh_token })).status).toBe(400);
    expect((await form("/revoke", { client_id: CLIENT_ID, client_secret: CLIENT_SECRET, token: tokens.refresh_token })).status).toBe(200);
    expect((await call("tools/list")).status).toBe(401);
  }));
});
