const swahiliB1Day27AudioHandler = require('../server/courseMusic.cjs').createSwahiliB1Day27AudioHandler();
const swahiliB1Day26AudioHandler = require('../server/courseMusic.cjs').createSwahiliB1Day26AudioHandler();
const swahiliB1Day28AudioHandler = require('../server/courseMusic.cjs').createSwahiliB1Day28AudioHandler();
const classroomBankAudioHandler = require('../server/courseMusic.cjs').createClassroomBankAudioHandler();
const classroomRecordingPathHandler = require('../server/courseMusic.cjs').createClassroomRecordingPathHandler();
const classroomAudioHandler = require('../server/courseMusic.cjs').createClassroomAudioHandler();
const swahiliDayOneAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayOneAudioHandler();
const swahiliDayThreeAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayThreeAudioHandler();
const swahiliDayFourAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayFourAudioHandler();
const swahiliDayTwoAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayTwoAudioHandler();
const swahiliDayFiveAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayFiveAudioHandler();
const swahiliDaySixAudioHandler = require('../server/courseMusic.cjs').createSwahiliDaySixAudioHandler();
const swahiliDaySevenAudioHandler = require('../server/courseMusic.cjs').createSwahiliDaySevenAudioHandler();
const swahiliDayEightAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayEightAudioHandler();
const swahiliDayTenAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayTenAudioHandler();
const swahiliDayFifteenAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayFifteenAudioHandler();
const swahiliDayThirteenAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayThirteenAudioHandler();
const swahiliDayTwelveAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayTwelveAudioHandler();
const swahiliDayElevenAudioHandler = require('../server/courseMusic.cjs').createSwahiliDayElevenAudioHandler();
const app = require("../functions/functionz/paymentAwareApp");
const { publicClassesHandler } = require("../functions/functionz/routes/publicClasses");
const { classParticipationMeHandler } = require("../functions/functionz/routes/classParticipation");
const { admissionsEngagementHandler } = require("../functions/functionz/routes/admissionsEngagement");

const courseMusicHandler = require("../server/courseMusic.cjs").createMusicHandler();

let deploymentStatusCache = null;
let deploymentStatusCacheTime = 0;
const DEPLOYMENT_STATUS_CACHE_MS = 5 * 60 * 1000;
const FALOWEN_GITHUB_REPO = "learngermanghana/falowenexamtrainer";

async function loadDeploymentStatus() {
  const now = Date.now();
  if (deploymentStatusCache && now - deploymentStatusCacheTime < DEPLOYMENT_STATUS_CACHE_MS) {
    return deploymentStatusCache;
  }

  const deployedSha = String(process.env.VERCEL_GIT_COMMIT_SHA || "").trim();
  const environment = String(process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown").trim();

  if (!deployedSha) {
    deploymentStatusCache = {
      status: "unknown",
      deployedSha: "",
      mainSha: "",
      behindBy: null,
      environment,
      checkedAt: new Date(now).toISOString(),
      message: "Deployment SHA is unavailable in this environment.",
    };
    deploymentStatusCacheTime = now;
    return deploymentStatusCache;
  }

  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "falowen-deployment-status",
  };
  const mainResponse = await fetch(`https://api.github.com/repos/${FALOWEN_GITHUB_REPO}/commits/main`, { headers });
  if (!mainResponse.ok) throw new Error(`GitHub main lookup failed (${mainResponse.status})`);

  const mainCommit = await mainResponse.json();
  const mainSha = String(mainCommit?.sha || "").trim();

  if (mainSha && deployedSha === mainSha) {
    deploymentStatusCache = {
      status: "current",
      deployedSha,
      mainSha,
      behindBy: 0,
      environment,
      checkedAt: new Date(now).toISOString(),
      message: "Production matches main.",
    };
    deploymentStatusCacheTime = now;
    return deploymentStatusCache;
  }

  let behindBy = null;
  let status = "behind";
  let message = "Production does not match main.";

  if (mainSha) {
    const compareResponse = await fetch(
      `https://api.github.com/repos/${FALOWEN_GITHUB_REPO}/compare/${deployedSha}...main`,
      { headers },
    );
    if (compareResponse.ok) {
      const comparison = await compareResponse.json();
      const aheadBy = Number(comparison?.ahead_by);
      const comparisonStatus = String(comparison?.status || "");
      if (Number.isFinite(aheadBy)) behindBy = aheadBy;
      if (comparisonStatus === "ahead" || comparisonStatus === "identical") {
        status = aheadBy > 0 ? "behind" : "current";
      } else if (comparisonStatus === "diverged") {
        status = "diverged";
      } else if (comparisonStatus === "behind") {
        status = "ahead";
      }
      message = behindBy > 0
        ? `Production is ${behindBy} commit${behindBy === 1 ? "" : "s"} behind main.`
        : "Production SHA differs from main.";
    }
  }

  deploymentStatusCache = {
    status,
    deployedSha,
    mainSha,
    behindBy,
    environment,
    checkedAt: new Date(now).toISOString(),
    message,
  };
  deploymentStatusCacheTime = now;
  return deploymentStatusCache;
}

async function deploymentStatusHandler(req, res) {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ status: "error", message: "Method Not Allowed" });
  }
  try {
    const result = await loadDeploymentStatus();
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    if (req.method === "HEAD") return res.status(200).end();
    return res.status(200).json(result);
  } catch (error) {
    console.error("Deployment status lookup failed:", error);
    return res.status(503).json({
      status: "unknown",
      deployedSha: String(process.env.VERCEL_GIT_COMMIT_SHA || ""),
      mainSha: "",
      behindBy: null,
      environment: String(process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown"),
      checkedAt: new Date().toISOString(),
      message: "Could not verify production against main.",
    });
  }
}

module.exports = (req, res) => {
  if (typeof req.url === "string") {
    if (req.url === "/api") req.url = "/";
    else if (req.url.startsWith("/api/")) req.url = req.url.slice(4);
  }

  const companionDiscovery = {
    "/.well-known/oauth-protected-resource/api/claude/mcp": "/claude/.well-known/oauth-protected-resource",
    "/.well-known/oauth-authorization-server/api/claude": "/claude/.well-known/oauth-authorization-server",
    "/.well-known/oauth-protected-resource/api/gemini/mcp": "/gemini/.well-known/oauth-protected-resource",
    "/.well-known/oauth-authorization-server/api/gemini": "/gemini/.well-known/oauth-authorization-server",
  };
  const discoveryPath = req.url?.split("?")[0];
  if (Object.hasOwn(companionDiscovery, discoveryPath)) req.url = companionDiscovery[discoveryPath];

  if (req.url === "/osd-b2/review") return require("../functions/functionz/osdA1.cjs").handler(req, res, require("../functions/functionz/osdB2.cjs").review);
  if (req.url === "/osd-b1/review") return require("../functions/functionz/osdA1.cjs").handler(req, res, require("../functions/functionz/osdB1.cjs").review);
  if (req.url === "/osd-a2/review") return require("../functions/functionz/osdA1.cjs").handler(req, res, require("../functions/functionz/osdA2.cjs").review);
  if (req.url === "/osd-a1/review") return require("../functions/functionz/osdA1.cjs").handler(req, res);
  if (req.url === "/course-media/a2/classroom-audio-url" || req.url?.startsWith("/course-media/a2/classroom-audio-url?")) {
    return classroomBankAudioHandler(req, res);
  }

  if (req.url === "/course-media/swahili/a1/day-1/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-1/audio-url?")) {
    return swahiliDayOneAudioHandler(req, res);
  }

  if (req.url === "/course-media/swahili/a1/day-4/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-4/audio-url?")) {
    return swahiliDayFourAudioHandler(req, res);
  }
  if (req.url === "/course-media/swahili/a1/day-3/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-3/audio-url?")) {
    return swahiliDayThreeAudioHandler(req, res);
  }
  if (req.url === "/course-media/swahili/a1/day-2/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-2/audio-url?")) {
    return swahiliDayTwoAudioHandler(req, res);
  }

  if (req.url === "/course-media/swahili/a1/day-5/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-5/audio-url?")) {
    return swahiliDayFiveAudioHandler(req, res);
  }

  if (req.url === "/course-media/swahili/a1/day-7/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-7/audio-url?")) {
    return swahiliDaySevenAudioHandler(req, res);
  }

  if (req.url === "/course-media/swahili/a1/day-8/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-8/audio-url?")) {
    return swahiliDayEightAudioHandler(req, res);
  }
  if (req.url === "/course-media/swahili/a1/day-10/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-10/audio-url?")) {
    return swahiliDayTenAudioHandler(req, res);
  }
  if (req.url?.split("?")[0] === "/course-media/swahili/a1/day-15/audio-url") {
    return swahiliDayFifteenAudioHandler(req, res);
  }
  if (req.url?.split("?")[0] === "/course-media/swahili/a1/day-13/audio-url") {
    return swahiliDayThirteenAudioHandler(req, res);
  }
  if (req.url === "/course-media/swahili/a1/day-12/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-12/audio-url?")) {
    return swahiliDayTwelveAudioHandler(req, res);
  }
  if (req.url === "/course-media/swahili/a1/day-11/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-11/audio-url?")) {
    return swahiliDayElevenAudioHandler(req, res);
  }

  if (req.url?.split("?")[0] === "/course-media/swahili/b1/day-27/audio-url") {
    return swahiliB1Day27AudioHandler(req, res);
  }
  if (req.url?.split("?")[0] === "/course-media/swahili/b1/day-26/audio-url") {
    return swahiliB1Day26AudioHandler(req, res);
  }
  if (req.url?.split("?")[0] === "/course-media/swahili/b1/day-28/audio-url") {
    return swahiliB1Day28AudioHandler(req, res);
  }
  if (req.url === "/course-media/swahili/a1/day-6/audio-url" || req.url?.startsWith("/course-media/swahili/a1/day-6/audio-url?")) {
    return swahiliDaySixAudioHandler(req, res);
  }

  if (/^\/course-media\/classroom\/(?:a2|b1|swahili-a1|swahili-b1)\/[1-9][0-9]?\/audio-url$/.test(req.url?.split("?")[0] || "")) {
    return classroomRecordingPathHandler(req, res);
  }

  if (req.url === "/course-media/classroom/audio-url" || req.url?.startsWith("/course-media/classroom/audio-url?")) {
    return classroomAudioHandler(req, res);
  }

  if (req.url === "/course-media/music/audio-url" || req.url?.startsWith("/course-media/music/audio-url?")) {
    return courseMusicHandler(req, res);
  }

  if (req.url === "/deployment-status" || req.url?.startsWith("/deployment-status?")) {
    return deploymentStatusHandler(req, res);
  }

  if (req.url === "/public/classes" || req.url?.startsWith("/public/classes?")) {
    return publicClassesHandler(req, res);
  }

  if (req.url === "/class-participation/me" || req.url?.startsWith("/class-participation/me?")) {
    return classParticipationMeHandler(req, res);
  }

  if (req.url?.split("?")[0] === "/public/class-enquiries") {
    return require("../server/classEnquiries.cjs").classEnquiriesHandler(req,res);
  }

  if (req.url?.split("?")[0] === "/public/visitor-enquiries") {
    return require("../server/visitorEnquiries.cjs").visitorEnquiriesHandler(req,res);
  }

  if (req.url === "/public/admissions-engagement" || req.url?.startsWith("/public/admissions-engagement?")) {
    return admissionsEngagementHandler(req, res);
  }

  return app(req, res);
};
