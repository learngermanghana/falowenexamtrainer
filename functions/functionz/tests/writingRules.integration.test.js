const PROJECT_ID = "demo-test";
const AUTH_URL = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const AUTH_EMULATOR_URL = "http://127.0.0.1:9099";
const DB_URL = `http://127.0.0.1:8080/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const API_KEY = "fake-api-key";
const TEST_PASSWORD = ["Rules", "Test", "123!"].join("");

const readErrorBody = async (response) => {
  try {
    return await response.text();
  } catch {
    return "";
  }
};

const signUp = async (prefix) => {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const response = await fetch(`${AUTH_URL}/accounts:signUp?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: TEST_PASSWORD, returnSecureToken: true }),
  });
  if (!response.ok) {
    throw new Error(
      `Auth emulator signup failed: ${response.status} ${await readErrorBody(response)}`,
    );
  }
  return response.json();
};

const signInWithCustomToken = async (uid, claims = {}) => {
  const now = Math.floor(Date.now() / 1000);
  const serviceAccount = `firebase-adminsdk@${PROJECT_ID}.iam.gserviceaccount.com`;
  const header = Buffer.from(
    JSON.stringify({ alg: "none", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: serviceAccount,
      sub: serviceAccount,
      aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
      iat: now,
      exp: now + 3600,
      uid,
      claims,
    }),
  ).toString("base64url");
  const response = await fetch(
    `${AUTH_URL}/accounts:signInWithCustomToken?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: `${header}.${payload}.`,
        returnSecureToken: true,
      }),
    },
  );
  if (!response.ok) {
    throw new Error(
      `Custom token signin failed: ${response.status} ${await readErrorBody(response)}`,
    );
  }
  return response.json();
};

const clearAuthEmulator = () =>
  fetch(`${AUTH_EMULATOR_URL}/emulator/v1/projects/${PROJECT_ID}/accounts`, {
    method: "DELETE",
  });

const encode = value => {
  if (value === null) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === "number") return { integerValue: String(value) };
  if (typeof value === "boolean") return { booleanValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  if (typeof value === "object") return { mapValue: fields(value) };
  return { stringValue: value };
};

const fields = values => ({
  fields: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, encode(value)])),
});

const write = async (token, path, values) => {
  const response = await fetch(`${DB_URL}/${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(fields(values)),
  });
  if (response.status === 400) throw new Error(`Firestore emulator rejected test write: ${await response.text()}`);
  return response;
};

const read = (token, path) =>
  fetch(`${DB_URL}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

const remove = (token, path) =>
  fetch(`${DB_URL}/${path}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

const ownedWritingCases = [
  ["writingProgress parent", (uid) => `writingProgress/${uid}__course`],
  [
    "writingProgress attempt",
    (uid) => `writingProgress/${uid}__course/attempts/attempt-1`,
  ],
  ["writingReferences", (uid) => `writingReferences/${uid}-reference`],
  ["savedWriting", (uid) => `savedWriting/${uid}-saved`],
  ["writingFeedback", (uid) => `writingFeedback/${uid}-feedback`],
];

jest.setTimeout(30000);

describe("private writing Firestore rules", () => {
  afterAll(async () => {
    await clearAuthEmulator();
  });

  test.each(ownedWritingCases)(
    "%s allows only the owner to create/read/delete",
    async (_label, pathFor) => {
      const [owner, other] = await Promise.all([
        signUp("owner"),
        signUp("other"),
      ]);
      const path = pathFor(owner.localId);
      const attempt = {
        userId: owner.localId,
        mode: "course",
        level: "B2",
        originalText: "Das ist mein Text.",
        score: 18,
      };

      expect((await write(owner.idToken, path, attempt)).ok).toBe(true);
      expect((await read(owner.idToken, path)).ok).toBe(true);
      expect((await read(other.idToken, path)).status).toBe(403);
      expect(
        (
          await write(other.idToken, pathFor(other.localId), {
            ...attempt,
            userId: owner.localId,
          })
        ).status,
      ).toBe(403);
      expect((await remove(owner.idToken, path)).ok).toBe(true);
    },
  );

  it("prevents owners from changing ownership fields", async () => {
    const [owner, other] = await Promise.all([
      signUp("lock-owner"),
      signUp("lock-other"),
    ]);
    const path = `writingProgress/${owner.localId}__course/attempts/attempt-ownership`;
    const attempt = {
      userId: owner.localId,
      ownerUid: owner.localId,
      uid: owner.localId,
      mode: "course",
      level: "B2",
    };

    expect((await write(owner.idToken, path, attempt)).ok).toBe(true);
    expect(
      (
        await write(owner.idToken, path, {
          ...attempt,
          userId: other.localId,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await write(owner.idToken, path, {
          ...attempt,
          uid: other.localId,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await write(owner.idToken, path, {
          ...attempt,
          ownerUid: other.localId,
        })
      ).status,
    ).toBe(403);
  });

  it("allows staff reads through explicit admin/tutor claims without granting student writes", async () => {
    const owner = await signUp("staff-owner");
    const staff = await signInWithCustomToken(`staff-${Date.now()}`, {
      role: "tutor",
    });
    const path = `writingReferences/${owner.localId}-staff-check`;

    expect(
      (
        await write(owner.idToken, path, {
          userId: owner.localId,
          topic: "Beschwerde",
        })
      ).ok,
    ).toBe(true);
    expect((await read(staff.idToken, path)).ok).toBe(true);
    expect(
      (
        await write(staff.idToken, path, {
          userId: owner.localId,
          topic: "Changed by staff",
        })
      ).status,
    ).toBe(403);
  });

  it("isolates C1 Reference Bank records and requires an active course grant for saves and reviews", async () => {
    const [owner, other] = await Promise.all([signUp("reference-owner"), signUp("reference-other")]);
    const uid = owner.localId;
    const path = `learnerReferenceBank/${uid}__german__C1__C1-1.3`;
    const profile = { uid, level: "C1", program: "german", paymentStatus: "paid" };
    const grant = {
      uid, profileId: uid, profileFields: profile, mode: "full", levels: ["C1"], expiresAtMs: Date.now() + 600000,
    };
    const point = { claim: "Quellen prüfen", reason: "Das stützt die Einschätzung.", example: "Ein Faktencheck." };
    const data = {
      uid, level: "C1", version: 1, assignmentKey: "C1-1.3", day: 3, language: "german",
      topic: "Fake News und Algorithmen",
      materials: { original: [point], suggested: [point, point], vocabulary: [{ term: "die Glaubwürdigkeit", meaning: "credibility" }], phrases: ["Zunächst lässt sich feststellen, dass …"], mistakes: [] },
      revision: { step: 0, dueAt: Date.now() + 86400000 }, updatedAt: new Date(),
    };
    expect((await read(owner.idToken, path)).status).toBe(404);
    expect((await read(other.idToken, path)).status).toBe(403);
    expect((await write(owner.idToken, path, data)).status).toBe(403);
    expect((await write("owner", `students/${uid}`, profile)).ok).toBe(true);
    expect((await write("owner", `courseSubmissionAccess/${uid}`, grant)).ok).toBe(true);
    expect((await write(owner.idToken, path, { ...data, day: 4 })).status).toBe(403);
    expect((await write(owner.idToken, path, { ...data, language: "swahili" })).status).toBe(403);
    expect((await write(owner.idToken, path, data)).ok).toBe(true);
    expect((await read(owner.idToken, path)).ok).toBe(true);
    expect((await read(other.idToken, path)).status).toBe(403);
    expect((await write(other.idToken, path, data)).status).toBe(403);
    expect((await write(owner.idToken, path, { ...data, topic: "Medienkompetenz" })).ok).toBe(true);

    const list = (token, ownerUid, scoped = true) => fetch(`${DB_URL}:runQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: "learnerReferenceBank" }], limit: 28,
        ...(scoped ? { where: { compositeFilter: { op: "AND", filters:
          Object.entries({ uid: ownerUid, level: "C1", language: "german" }).map(([fieldPath, value]) => ({
            fieldFilter: { field: { fieldPath }, op: "EQUAL", value: encode(value) },
          })),
        } } } : {}),
      } }),
    });
    const ownerList = await list(owner.idToken, uid);
    expect(ownerList.ok).toBe(true);
    expect((await ownerList.json()).filter(row => row.document)).toHaveLength(1);
    expect((await list(other.idToken, uid)).status).toBe(403);
    expect((await list(owner.idToken, uid, false)).status).toBe(403);
    expect((await write("owner", `courseSubmissionAccess/${uid}`, { ...grant, expiresAtMs: 1 })).ok).toBe(true);
    expect((await write(owner.idToken, path, data)).status).toBe(403);
  });

});
