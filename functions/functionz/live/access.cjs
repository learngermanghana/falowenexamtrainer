function deny(status) {
  throw Object.assign(new Error("Live unavailable"), { status });
}
function limits(env) {
  function bounded(key, max) {
    const n = Number(env["LIVE_" + key] ?? max);
    if (!Number.isInteger(n) || n < 1 || n > max) throw Error("Invalid " + key);
    return n;
  }
  const users = new Set(
    (env.LIVE_UIDS || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
  const seats = bounded("SEATS", 25);
  if (users.size > seats) throw Error("Too many pilot learners");
  const ownerRound = env.LIVE_OWNER_ROUND === "owner-20270102";
  if (ownerRound && (users.size !== 1 || seats !== 1 || env.LIVE_PREPAID === "1"))
    throw Error("Owner round requires a single private pilot seat");
  const students = env.LIVE_AUDIENCE === "students";
  if (students && (ownerRound || env.LIVE_PREPAID === "1" || users.size))
    throw Error("Student access requires a separate non-prepaid configuration");
  const extended = ownerRound || env.LIVE_PREPAID === "1";
  return {
    students,
    ownerRound,
    users,
    seats,
    calls: bounded("CALLS", 4),
    seconds: bounded("SECONDS", extended ? 600 : 120),
    budget: bounded("MINUTES", 200) * 60,
  };
}

const lessons = require("./lessons.json");
const { assignmentAllowed } = require("../germanSubmissionAccess");
function lessonFor({ level, day, chapter }, access) {
  const rows = lessons.filter((x) => x.level === level && x.day === day);
  const lesson =
    rows.length === 1 ? rows[0] : rows.find((x) => x.chapter === chapter);
  if (!lesson || !assignmentAllowed(access, level, lesson.assignmentId))
    deny(403);
  return lesson;
}
module.exports = { limits, deny, lessonFor };
