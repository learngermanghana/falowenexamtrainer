const { createClassroomRecordingPathHandler } = require('../../../server/courseMusic.cjs');

const ENV = {
  FIREBASE_API_KEY: 'test-key',
  R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
  R2_ACCESS_KEY_ID: 'test-access-key',
  R2_SECRET_ACCESS_KEY: 'test-secret-key',
  R2_AUDIO_BUCKET: 'falowen-course-audio',
};
const path = '/course-media/classroom/a2/13/audio-url';
const key = 'a2/day-13/falowen-a2-hoeren-ein-vorstellungsgesprach.mp3';
const staff = {staff: true, staffPages: ['teaching-slides'], staffLanguages: ['german']};
async function request(claims, url = path, token = 'staff-token') {
  const res = {
    code: 0, body: null,
    setHeader() { return this; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({users: [{localId: 'test-user', customAttributes: JSON.stringify(claims)}]}),
  });
  await createClassroomRecordingPathHandler({env: ENV, fetchImpl})({
    method: 'GET', url,
    headers: {origin: 'https://admin.falowen.app', authorization: token ? 'Bearer ' + token : ''},
  }, res);
  return res;
}
test('Day 13 private recording is playable by German teaching staff and existing teachers/admins', async () => {
  for (const claims of [staff, {role: 'teacher'}, {role: 'admin'}]) {
    const res = await request(claims);
    expect(res.code).toBe(200);
    expect(res.body.track).toBe('a2-day13-vorstellungsgespraech-classroom');
    expect(res.body.url).toContain('/' + key + '?');
    expect(res.body.url).toContain('X-Amz-Signature=');
  }
});
test('Day 13 rejects unauthorized staff, students, missing token and injected keys', async () => {
  for (const claims of [{role: 'student'}, {...staff, staffPages: ['attendance']}, {...staff, staffLanguages: ['swahili']}, {...staff, staff: false}]) {
    expect((await request(claims)).code).toBe(403);
  }
  expect((await request(staff, path, '')).code).toBe(401);
  expect((await request(staff, path + '?key=other.mp3')).code).toBe(400);
});
