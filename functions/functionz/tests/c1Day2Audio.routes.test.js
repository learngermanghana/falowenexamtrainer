const http = require("node:http");
let mockDb;
const mockVerifyIdToken = jest.fn();
const mockGetUser = jest.fn();
const mockCreateSignedUrl = jest.fn(async ({ day, key }) => ({
  url: `https://signed.example.test/${key}?signature=TEST`,
  expiresAt: "2026-10-18T20:00:00.000Z",
  day, key,
}));

jest.mock("firebase-admin", () => ({
  apps: [{}],
  auth: () => ({ verifyIdToken: mockVerifyIdToken, getUser: mockGetUser }),
  firestore: () => mockDb,
  credential: { cert: jest.fn() },
  initializeApp: jest.fn(),
}));

jest.mock("../r2CourseAudio", () => ({
  ...jest.requireActual("../r2CourseAudio"),
  createCourseAudioSignedUrl: mockCreateSignedUrl,
}));

const admin = require("firebase-admin");
admin.firestore.FieldValue = { serverTimestamp: jest.fn(() => "SERVER_TIME") };

const app = require("../app");

function getJson(path, token = "test-token") {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const request = http.get({
        hostname: "127.0.0.1",
        port: server.address().port,
        path,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }, response => {
        let responseText = "";
        response.setEncoding("utf8");
        response.on("data", chunk => { responseText += chunk; });
        response.on("end", () => server.close(() => {
          try {
            resolve({ status: response.statusCode, data: responseText ? JSON.parse(responseText) : {} });
          } catch (error) { reject(error); }
        }));
      });
      request.on("error", error => server.close(() => reject(error)));
    });
    server.on("error", reject);
  });
}

const key = "c1/day-02/falowen-c1-hoeren-kultur-und-identitat.mp3";
const path = "/course-media/c1/audio-url?" + new URLSearchParams({ day: "2", key });
const uid = "test-student";
const ownerEmail = "moxflex@gmail.com";
let profile;
let accountPolicy;

beforeEach(() => {
  profile = { uid, level: "A2", status: "active", paymentStatus: "paid" };
  accountPolicy = {};
  mockVerifyIdToken.mockResolvedValue({ uid, email: ownerEmail, email_verified: true });
  mockGetUser.mockResolvedValue({ uid, email: ownerEmail, emailVerified: true });
  mockDb = {
    collection: name => ({
      doc: () => ({
        get: async () => ({
          id: uid,
          exists: name === "students",
          data: () => name === "students" ? profile : name === "courseAccountAccess" ? accountPolicy : {},
        }),
        collection: () => ({ get: async () => ({ docs: [] }) }),
      }),
    }),
  };
});

test("plays the approved Day 2 recording for the verified testing owner with an A2 profile", async () => {
  const reply = await getJson(path);
  expect(reply.status).toBe(200);
  expect(mockCreateSignedUrl).toHaveBeenCalledWith({ level: "C1", day: 2, key });
});

test("continues to serve enrolled C1 learners", async () => {
  profile.level = "C1";
  mockVerifyIdToken.mockResolvedValue({ uid, email: "learner@example.com", email_verified: true });
  expect((await getJson(path)).status).toBe(200);
  expect(mockGetUser).not.toHaveBeenCalled();
});

test.each(["different email", "unverified email", "disabled owner", "exam only"])(
  "does not sign recordings for a lower-level account with %s",
  async reason => {
    if (reason === "different email") mockVerifyIdToken.mockResolvedValue({ uid, email: "learner@example.com", email_verified: true });
    if (reason === "unverified email") mockVerifyIdToken.mockResolvedValue({ uid, email: ownerEmail, email_verified: false });
    if (reason === "disabled owner") mockGetUser.mockResolvedValue({ uid, email: ownerEmail, emailVerified: true, disabled: true });
    if (reason === "exam only") accountPolicy.examOnly = true;
    expect((await getJson(path)).status).toBe(403);
    expect(mockCreateSignedUrl).not.toHaveBeenCalled();
  },
);

test("the testing owner cannot request a different object in the same lesson", async () => {
  const invalid = "/course-media/c1/audio-url?" + new URLSearchParams({ day: "2", key: "c1/day-02/other.mp3" });
  expect((await getJson(invalid)).status).toBe(400);
  expect(mockCreateSignedUrl).not.toHaveBeenCalled();
});
