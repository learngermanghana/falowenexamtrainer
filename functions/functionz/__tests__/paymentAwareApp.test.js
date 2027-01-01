const crypto = require("crypto");
const http = require("http");

const mockVerifyIdToken = jest.fn();
const mockStudentGet = jest.fn();
const mockStudentSet = jest.fn();
const mockEventSet = jest.fn();
const mockEventGet = jest.fn();
const mockInitSet = jest.fn();
const mockGetScoresForStudent = jest.fn();
const mockGetCanonicalTutorAssignmentSet = jest.fn();
const mockAppendSheet = jest.fn();

jest.mock("firebase-admin", () => ({
  auth: () => ({ verifyIdToken: mockVerifyIdToken }),
  firestore: Object.assign(
    () => ({
      collection: (name) => {
        if (name === "accountDeletionRequests" || name === "courseAccountAccess") {
          return { doc: () => ({ get: jest.fn().mockResolvedValue({ exists: false, data: () => undefined }) }) };
        }
        if (name === "students") {
          return {
            doc: () => ({
              get: mockStudentGet,
              set: mockStudentSet,
              id: "student-doc-id",
            }),
            where: () => ({ limit: () => ({ get: jest.fn().mockResolvedValue({ empty: true }) }) }),
          };
        }
        if (name === "paystackWebhookEvents") {
          return { doc: () => ({ get: mockEventGet, set: mockEventSet, id: "event-doc-id" }) };
        }
        if (name === "paystackInitRequests") {
          return { doc: () => ({ set: mockInitSet }) };
        }
        return { doc: () => ({ set: jest.fn(), get: jest.fn() }) };
      },
      runTransaction: async (callback) => callback({
        get: ref => ref.id === "student-doc-id" ? mockStudentGet() : mockEventGet(),
        set: (ref, data, options) => ref.set(data, options),
      }),
    }),
    { FieldValue: { serverTimestamp: () => "SERVER_TIMESTAMP", delete: () => "DELETE_FIELD" } }
  ),
}));

jest.mock("../app", () => (req, res) => res.status(404).json({ error: "legacy" }));
jest.mock("../studentsSheet", () => ({
  appendStudentToStudentsSheetSafely: (...args) => mockAppendSheet(...args),
}));
jest.mock("../scoresSheet", () => ({
  getScoresForStudent: (...args) => mockGetScoresForStudent(...args),
}));
jest.mock("../routes/scoresSummaryCoursePlan", () => ({
  getCanonicalTutorAssignmentSet: (...args) => mockGetCanonicalTutorAssignmentSet(...args),
}));

const listen = (app) => new Promise((resolve) => {
  const server = http.createServer(app);
  server.listen(0, () => resolve(server));
});

const request = async (app, path, { method = "POST", body = {}, headers = {} } = {}) => {
  const server = await listen(app);
  const port = server.address().port;
  const payload = JSON.stringify(body);

  try {
    return await new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port,
          path,
          method,
          headers: {
            "content-type": "application/json",
            "content-length": Buffer.byteLength(payload),
            ...headers,
          },
        },
        (res) => {
          let raw = "";
          res.setEncoding("utf8");
          res.on("data", (chunk) => { raw += chunk; });
          res.on("end", () => {
            resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {} });
          });
        }
      );
      req.on("error", reject);
      req.write(payload);
      req.end();
    });
  } finally {
    server.close();
  }
};

const signedWebhookHeaders = (payload) => {
  const raw = JSON.stringify(payload);
  return {
    "x-paystack-signature": crypto.createHmac("sha512", "test_secret").update(raw).digest("hex"),
  };
};

const loadApp = () => {
  jest.resetModules();
  process.env.PAYSTACK_SECRET = "test_secret";
  return require("../paymentAwareApp");
};

const mockStudent = (data) => {
  mockStudentGet.mockResolvedValue({
    exists: true,
    id: "student-doc-id",
    ref: { id: "student-doc-id", set: mockStudentSet },
    data: () => ({
      studentCode: "STU123",
      email: "student@example.com",
      tuitionCurrency: "GHS",
      ...data,
    }),
  });
};

describe("Paystack billing normalization", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: true,
      json: async () => ({ status: true, data: { authorization_url: "https://paystack.test/pay", reference: "ref_123" } }),
    });
    mockVerifyIdToken.mockResolvedValue({ uid: "uid-1", email: "student@example.com" });
    mockEventGet.mockResolvedValue({ exists: false });
    mockGetScoresForStudent.mockResolvedValue([]);
    mockGetCanonicalTutorAssignmentSet.mockReturnValue(new Set(["A2-1", "A2-2"]));
    mockAppendSheet.mockResolvedValue(undefined);
  });

  afterEach(() => {
    delete process.env.PAYSTACK_SECRET;
  });

  it("rejects unsigned or invalid voice payments without invoking tuition handling", async () => {
    const body = { event: "charge.success", data: { reference: "FAL-VOICE-invalid", metadata: { productType: "falowen_voice" } } };
    const app = loadApp();
    const unsigned = await request(app, "/paystack/webhook", { body });
    expect(unsigned.status).toBe(400);
    const signed = await request(app, "/paystack/webhook", { body, headers: signedWebhookHeaders(body) });
    expect(signed.status).toBe(400);
    expect(signed.body.status).toBe("rejected");
    expect(mockStudentSet).not.toHaveBeenCalled();
    expect(mockEventSet).not.toHaveBeenCalled();
  });

  it("records the first checkout start before opening Paystack for an owned profile", async () => {
    mockStudent({ uid: "uid-1", tuitionFee: 3000, paid: 0, balanceDue: 3000 });
    const result = await request(loadApp(), "/paystack/initialize", {
      headers: { Authorization: "Bearer learner" },
      body: { studentCode: "STU123", amount: 3000 },
    });
    expect(result.status).toBe(200);
    expect(mockStudentSet).toHaveBeenCalledWith({ courseCheckoutStartedAt: "SERVER_TIMESTAMP" }, { merge: true });
    expect(mockStudentSet.mock.invocationCallOrder[0]).toBeLessThan(global.fetch.mock.invocationCallOrder[0]);
  });

  it("uses a saved promotion total at Paystack and rejects the original full fee", async () => {
    const app = loadApp();
    mockStudent({ uid:"uid-1", tuitionFee:2100, paid:0, balanceDue:2100, signupPriceType:"promotion" });
    const headers = { Authorization:"Bearer learner" };
    const stale = await request(app, "/paystack/initialize", { headers, body:{ studentCode:"STU123", amount:3000 } });
    expect(stale.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
    const result = await request(app, "/paystack/initialize", { headers, body:{ studentCode:"STU123", amount:2100 } });
    expect(result.status).toBe(200);
    const payload = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(payload.currency).toBe("GHS");
    expect(payload.metadata).toMatchObject({ tuitionFee:2100, balanceBefore:2100, tuitionAmount:2100 });
    expect(payload.amount).toBe(Math.round(payload.metadata.checkoutAmount * 100));
  });

  it("accepts GH₵200 as final payment when paid is current and initialPaymentAmount is stale", async () => {
    const app = loadApp();
    mockStudent({ tuitionFee: 3000, paid: 2800, initialPaymentAmount: 0, balanceDue: 200 });

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 200 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const paystackBody = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(paystackBody.metadata.balanceBefore).toBe(200);
    expect(paystackBody.metadata.paidSoFar).toBe(2800);
  });

  it("blocks queued level-upgrade checkout when Course Book completion is not verified", async () => {
    const app = loadApp();
    mockStudent({
      uid: "uid-1",
      level: "A2",
      upgradeFromLevel: "A2",
      upgradeToLevel: "B1",
      tuitionFee: 3000,
      paid: 0,
      balanceDue: 3000,
      paymentStatus: "pending",
    });
    mockGetCanonicalTutorAssignmentSet.mockReturnValue(new Set(["A2-1", "A2-2"]));
    mockGetScoresForStudent.mockResolvedValue([
      { assignment_id: "A2-1", assignment: "A2 1", level: "A2", score: 75 },
    ]);

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 3000 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("course_completion_required");
    expect(response.body.error).toContain("Complete your A2 Course Book");
    expect(response.body.completed).toBe(1);
    expect(response.body.total).toBe(2);
    expect(mockGetScoresForStudent).toHaveBeenCalledWith("STU123");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("allows queued level-upgrade checkout after canonical Course Book completion", async () => {
    const app = loadApp();
    mockStudent({
      uid: "uid-1",
      level: "A2",
      upgradeFromLevel: "A2",
      upgradeToLevel: "B1",
      tuitionFee: 3000,
      paid: 0,
      balanceDue: 3000,
      paymentStatus: "pending",
    });
    mockGetCanonicalTutorAssignmentSet.mockReturnValue(new Set(["A2-1", "A2-2"]));
    mockGetScoresForStudent.mockResolvedValue([
      { assignment_id: "A2-1", assignment: "A2 1", level: "A2", score: 75 },
      { assignment_id: "A2-2", assignment: "A2 2", level: "A2", score: 40 },
    ]);

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 3000 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("does not let a conflicting explicit level fall back to a matching title", async () => {
    const app = loadApp();
    mockStudent({
      uid: "uid-1",
      level: "A2",
      upgradeFromLevel: "A2",
      upgradeToLevel: "B1",
      tuitionFee: 3000,
      paid: 0,
      balanceDue: 3000,
      paymentStatus: "pending",
    });
    mockGetCanonicalTutorAssignmentSet.mockReturnValue(new Set(["A2-1.1", "A2-2"]));
    mockGetScoresForStudent.mockResolvedValue([
      { assignment_id: "B1-1.1", assignment: "A2-1.1", level: "", score: 80 },
      { assignment_id: "A2-2", assignment: "A2 2", level: "A2", score: 70 },
    ]);

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 3000 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(409);
    expect(response.body.completed).toBe(1);
    expect(response.body.total).toBe(2);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects an unprefixed legacy ID when the title carries a conflicting level", async () => {
    const app = loadApp();
    mockStudent({
      uid: "uid-1",
      level: "A2",
      upgradeFromLevel: "A2",
      upgradeToLevel: "B1",
      tuitionFee: 3000,
      paid: 0,
      balanceDue: 3000,
      paymentStatus: "pending",
    });
    mockGetCanonicalTutorAssignmentSet.mockReturnValue(new Set(["A2-1.1", "A2-2"]));
    mockGetScoresForStudent.mockResolvedValue([
      { assignment_id: "1.1", assignment: "B1-1.1", level: "", score: 80 },
      { assignment_id: "A2-2", assignment: "A2 2", level: "A2", score: 70 },
    ]);

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 3000 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(409);
    expect(response.body.completed).toBe(1);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("does not re-prefix a legacy title from another course when row level is blank", async () => {
    const app = loadApp();
    mockStudent({
      uid: "uid-1",
      level: "A2",
      upgradeFromLevel: "A2",
      upgradeToLevel: "B1",
      tuitionFee: 3000,
      paid: 0,
      balanceDue: 3000,
      paymentStatus: "pending",
    });
    mockGetCanonicalTutorAssignmentSet.mockReturnValue(new Set(["A2-1.1", "A2-2"]));
    mockGetScoresForStudent.mockResolvedValue([
      { assignment: "B1-1.1", level: "", score: 80 },
      { assignment_id: "A2-2", assignment: "A2 2", level: "A2", score: 70 },
    ]);

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 3000 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(409);
    expect(response.body.completed).toBe(1);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects a below-minimum payment that is not the final balance", async () => {
    const app = loadApp();
    mockStudent({ tuitionFee: 3000, paid: 500, balanceDue: 2500 });

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 200 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("Minimum payment is GH₵2000");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("normalizes currency symbols, commas, and numeric strings", () => {
    const { normalizeStudentBilling } = loadApp();
    expect(normalizeStudentBilling({ tuitionFee: "GH₵3,000", paid: "2,800", balanceDue: "GH₵200" })).toEqual(
      expect.objectContaining({ tuitionFee: 3000, paidSoFar: 2800, effectiveBalance: 200 })
    );
  });

  it("falls back to initialPaymentAmount only when payment status confirms it", async () => {
    const app = loadApp();
    mockStudent({ tuitionFee: 3000, initialPaymentAmount: 2800, balanceDue: 200, paymentStatus: "partial" });

    const response = await request(app, "/paystack/initialize", {
      body: { studentCode: "STU123", amount: 200 },
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });

  it("preserves legacy initialPaymentAmount when paymentStatus is absent", () => {
    const { normalizeStudentBilling } = loadApp();
    expect(normalizeStudentBilling({
      tuitionFee: 3000,
      initialPaymentAmount: 2800,
      balanceDue: 200,
    })).toEqual(expect.objectContaining({
      paidSoFar: 2800,
      effectiveBalance: 200,
    }));
  });

  it("does not treat a pending signup payment intent as prior paid money", () => {
    const { normalizeStudentBilling } = loadApp();
    expect(normalizeStudentBilling({
      tuitionFee: 3000,
      initialPaymentAmount: 3000,
      paymentStatus: "pending",
      balanceDue: 3000,
    })).toEqual(expect.objectContaining({
      paidSoFar: 0,
      effectiveBalance: 3000,
    }));
  });

  it("uses derived balance when explicit balance is stale", () => {
    const { normalizeStudentBilling } = loadApp();
    expect(normalizeStudentBilling({ tuitionFee: 3000, paid: 2800, balanceDue: 3000 })).toEqual(
      expect.objectContaining({ explicitBalance: 3000, derivedBalance: 200, effectiveBalance: 200 })
    );
  });

  it("converts a trial and clears purge metadata after confirmed Paystack payment", async () => {
    const app = loadApp();
    mockStudent({
      tuitionFee: 3000,
      paid: 0,
      balanceDue: 3000,
      paymentStatus: "pending",
      trialStatus: "active",
      trialStartedAt: "2026-09-20T10:00:00.000Z",
      trialEndsAt: "2026-09-27T10:00:00.000Z",
      trialPurgeAt: "2026-10-27T10:00:00.000Z",
    });
    const paidAt = new Date().toISOString();
    const payload = {
      event: "charge.success",
      data: {
        reference: "ref_trial_convert",
        amount: 306122,
        currency: "GHS",
        fees: 6122,
        paid_at: paidAt,
        customer: { email: "student@example.com" },
        metadata: {
          studentCode: "STU123",
          tuitionAmount: 3000,
          checkoutAmount: 3061.22,
          studentFeeContribution: 61.22,
          feePolicy: "shared_50_50",
        },
      },
    };

    const response = await request(app, "/paystack/webhook", {
      body: payload,
      headers: signedWebhookHeaders(payload),
    });

    expect(response.status).toBe(200);
    expect(mockStudentSet).toHaveBeenCalledWith(expect.objectContaining({
      paymentStatus: "paid",
      trialStatus: "converted",
      trialRetentionStatus: "converted",
      trialConvertedAt: paidAt,
      trialPurgeAt: "DELETE_FIELD",
      purgeStatus: "DELETE_FIELD",
    }), { merge: true });
    expect(mockAppendSheet).toHaveBeenCalledWith(expect.objectContaining({
      studentCode: "STU123",
      paymentStatus: "paid",
      trialStatus: "converted",
      trialPurgeAt: "",
      trialConvertedAt: paidAt,
    }));
  });

  it("does not add trial conversion metadata to a non-trial payer", async () => {
    const app = loadApp();
    mockStudent({ tuitionFee: 3000, paid: 2800, balanceDue: 200, paymentStatus: "partial" });
    const payload = {
      event: "charge.success",
      data: {
        reference: "ref_non_trial",
        amount: 20408,
        currency: "GHS",
        fees: 408,
        paid_at: new Date().toISOString(),
        customer: { email: "student@example.com" },
        metadata: {
          studentCode: "STU123",
          tuitionAmount: 200,
          checkoutAmount: 204.08,
          studentFeeContribution: 4.08,
          feePolicy: "shared_50_50",
        },
      },
    };

    const response = await request(app, "/paystack/webhook", {
      body: payload,
      headers: signedWebhookHeaders(payload),
    });

    expect(response.status).toBe(200);
    const updatePayload = mockStudentSet.mock.calls.find((call) => call[1]?.merge === true)?.[0] || {};
    expect(updatePayload.trialConvertedAt).toBeUndefined();
    expect(updatePayload.trialStatus).toBeUndefined();
  });

  it("updates paid and initialPaymentAmount after a successful webhook payment", async () => {
    const app = loadApp();
    mockStudent({ tuitionFee: 3000, paid: 2800, initialPaymentAmount: 0, balanceDue: 200 });
    const payload = {
      event: "charge.success",
      data: {
        reference: "ref_webhook",
        amount: 20408,
        currency: "GHS",
        fees: 408,
        paid_at: new Date().toISOString(),
        customer: { email: "student@example.com" },
        metadata: {
          studentCode: "STU123",
          tuitionAmount: 200,
          checkoutAmount: 204.08,
          studentFeeContribution: 4.08,
          feePolicy: "shared_50_50",
        },
      },
    };

    const response = await request(app, "/paystack/webhook", {
      body: payload,
      headers: signedWebhookHeaders(payload),
    });

    expect(response.status).toBe(200);
    expect(response.body.paymentStatus).toBe("paid");
    expect(mockStudentSet).toHaveBeenCalledWith(expect.objectContaining({
      paid: 3000,
      initialPaymentAmount: 3000,
      balanceDue: 0,
      paymentStatus: "paid",
    }), { merge: true });
  });
});
