import { friendSongKey, friendGrammar, friendGrammarParts } from "./friend-grammar.js";
import { resolveRecordingLesson } from "./lesson-content.js?v=20261030-a1-day02-day03";
import { coverForTrack } from "./cover-art.js?v=20261120-recording-covers";
import { songStoryForTrack } from "./song-story.js?v=20261102-bilingual";
import { buildPlaybackQueue, advancePlaybackQueue } from "./playback-queue.js?v=20261101-continuous";
import { lyricLines, validateCues, activeLyricIndex } from "./lyrics-timing.js?v=20261028-recordings";
import { matchingEnglishTranslation, matchingDraftEnglishTranslation, matchingTranscriptEnglishTranslation } from "./english-translations.js?v=20261115-a1-day4";
// Never autoplay on initial load; continue only after a listener starts a song.
// Falowen Music's static listening room. No authentication, AI calls,
// Firestore writes or generated media. Optional consented GA4 usage tracking is
// isolated in analytics.js on the public music host. Only approved recordings play.
const byId = id => document.getElementById(id);
const embedded = new URLSearchParams(location.search).get("embedded") === "1";
// Embedded pages run on www.falowen.app, same-origin with the student's session.
if (embedded) {
  document.body.classList.add("music-embedded");
  document.querySelectorAll('a[href^="https://www.falowen.app/"]').forEach(link => {
    link.target = "_top";
  });
}
const audio = byId("audio");
const player = byId("player");
const tracksRoot = byId("tracks");
const levelInput = byId("level");
const dayInput = byId("day");
const genreInput = byId("genre");
const searchInput = byId("search");
let catalog = [];
let allTracks = [];
let musicLanguage = new URLSearchParams(location.search).get("language") === "swahili" ? "swahili" : "german";
let pinnedTracks = [];
let learning = {};
let studioDrafts = [];
let englishTranslations = {recordings:[]};
let editorialStories = {byObjectKey:{},byTrackId:{}};
let showEnglish = false;
let activeEnglishPack = null;
const normalizedTitle = value => String(value || "").toLocaleLowerCase("de-DE")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function referenceLyricsFor(track) {
  if (!track) return null;
  const candidates = studioDrafts.filter(item => item.level === track.level && item.day === track.day);
  const exactKey = candidates.find(item => item.recordingObjectKey && item.recordingObjectKey === track.objectKey);
  // Catalogued recordings may use only explicitly published, exact-key references.
  if (!track.autoDiscovered && !(exactKey && (exactKey.publishUntimedReference === true || exactKey.publishEstimatedReference === true))) return null;
  const eligible = candidates.filter(item => !item.recordingObjectKey || item.recordingObjectKey === track.objectKey);
  const exact = eligible.find(item => normalizedTitle(item.title) === normalizedTitle(track.title));
  const byKey = track.assignmentKey && eligible.find(item => item.assignmentKey === track.assignmentKey);
  const draft = exactKey || exact || byKey || (eligible.length === 1 ? eligible[0] : null);
  return draft && typeof draft.lyrics === "string" && draft.lyrics.trim()
    ? {lyrics:draft.lyrics,
       cues:track.objectKey && draft.recordingObjectKey === track.objectKey &&
           draft.timingStatus === "estimated" && /^[a-f0-9]{64}$/.test(draft.recordingSha256 || "")
          ? draft.cues : [],
       referenceOnly:true, timingStatus:draft.timingStatus,
       assignmentKey:draft.assignmentKey, draftTitle:draft.title} : null;
}
function lessonFor(track) {
  if (track.musicLanguage === "swahili") return null;
  return resolveRecordingLesson(track,learning,pinnedTracks,publishedLyrics.get(track.id));
}
function lyricsFor(track) {
  return publishedLyrics.get(track.id) || lessonFor(track) || referenceLyricsFor(track);
}
let current = null;
// Signed-in Campus practice is reported only to the same-origin React parent.
// Public music.falowen.app remains fully anonymous, including its GA4 events.
if (embedded && window.parent !== window && audio) {
  let startedAt = 0;
  let playingTrack = null;
  let activeTrackId = '';
  const postPractice = (kind, track, seconds = 0) => {
    if (!track?.id) return;
    window.parent.postMessage({
      type: 'falowen:music-practice:v1',
      kind, trackId: track.id, title: track.title,
      level: track.level, day: track.day,
      seconds: Math.max(0, Math.min(600, Math.floor(seconds))),
    }, window.location.origin);
  };
  const elapsed = () => Math.min(600, Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
  const finishSegment = (kind = 'progress') => {
    if (!startedAt || !playingTrack) return;
    const seconds = elapsed();
    postPractice(kind, playingTrack, seconds);
    startedAt = 0;
    playingTrack = null;
  };
  audio.addEventListener('play', () => {
    if (startedAt) return; // a pause/resume segment must not start twice
    playingTrack = current;
    if (!playingTrack) return;
    startedAt = Date.now();
    if (activeTrackId !== playingTrack.id) {
      activeTrackId = playingTrack.id;
      postPractice('start', playingTrack, 0);
    }
  });
  audio.addEventListener('pause', () => finishSegment(audio.ended ? 'complete' : 'progress'));
  audio.addEventListener('ended', () => { finishSegment('complete'); activeTrackId = ''; });
  audio.addEventListener('emptied', () => { finishSegment(); activeTrackId = ''; });
}

let selected = null;
let category = "all";
let featured = null;
const featuredIdsByLanguage = new Map();
const publishedLyrics = new Map();
const lyricsRequests = new Set();
let renderedCues = [];
let followLyrics = true;
let highlightedLine = -1;
let playbackQueue = [];
let playbackTracks = [];
let queueScope = "all"; // All published songs by default, not a one-song filtered view.
let shuffleEnabled = true;
let playbackRequested = false;
let playAttemptToken = 0;
let pendingBackgroundDetail = false;
const failedTrackIds = new Set();
try {
  const savedShuffle = localStorage.getItem("falowen_music_shuffle");
  if (savedShuffle !== null) shuffleEnabled = savedShuffle === "1";
} catch {}
byId("shuffle").checked = shuffleEnabled;
function rebuildPlaybackQueue(track = current || selected) {
  playbackTracks = queueScope === "selection" && visibleTracks.length ? [...visibleTracks] : [...catalog];
  if (track && !playbackTracks.some(item => item.id === track.id)) playbackTracks.unshift(track);
  playbackQueue = buildPlaybackQueue(playbackTracks, track?.id, shuffleEnabled);
}
function setShuffle(enabled) {
  shuffleEnabled = enabled;
  byId("shuffle").checked = enabled;
  if (enabled) { byId("repeat").checked = false; audio.loop = false; }
  rebuildPlaybackQueue();
  try { localStorage.setItem("falowen_music_shuffle", enabled ? "1" : "0"); } catch {}
}
byId("shuffle").addEventListener("change", () => setShuffle(byId("shuffle").checked));
byId("queue-scope").addEventListener("change", () => {
  queueScope = byId("queue-scope").value === "selection" ? "selection" : "all";
  rebuildPlaybackQueue();
});

const FAV_KEY = "falowen_music_favorites_v1";
const HISTORY_KEY = "falowen_music_history_v1";
function readIds(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? [...new Set(data.filter(id => typeof id === "string" && id.length < 180))].slice(0, 100) : [];
  } catch { return []; }
}
let favorites = readIds(FAV_KEY);
let listeningHistory = readIds(HISTORY_KEY);
function saveIds(key, ids) { try { localStorage.setItem(key, JSON.stringify(ids)); } catch {} }
function isFavorite(id) { return favorites.includes(id); }
function toggleFavorite(id) {
  favorites = isFavorite(id) ? favorites.filter(value => value !== id) : [id, ...favorites].slice(0, 100);
  saveIds(FAV_KEY, favorites);
  renderCatalog();
}
function rememberPlayed(id) {
  listeningHistory = [id, ...listeningHistory.filter(value => value !== id)].slice(0, 30);
  saveIds(HISTORY_KEY, listeningHistory);
  if (category === "recent") renderCatalog();
}

let visibleTracks = [];
const initialParams = new URLSearchParams(location.search);
function songIdFromLocation() {
  return location.pathname.match(/^\/song\/([A-Za-z0-9_-]{1,245})\/?$/)?.[1]
    || location.pathname.match(/\/music\/songs\/([A-Za-z0-9_-]{1,245})\.html$/)?.[1]
    || new URLSearchParams(location.search).get("track");
}
const initialId = (document.body.dataset.track || songIdFromLocation() || "").trim();

function safeAudioUrl(value) {
  try {
    const url = new URL(String(value || ""), location.origin);
    if (url.protocol !== "https:" && !(url.origin === location.origin && location.protocol === "http:")) return "";
    if (url.username || url.password) return "";
    // Inside /campus/music, the same public /api/music?track=... playback
    // URL becomes SAME-ORIGIN. Allow only this exact owned media endpoint.
    // Keep rejecting arbitrary same-origin paths or private R2 URLs.
    const trackIds = url.searchParams.getAll("track");
    const isOwnedPlayback = url.pathname === "/api/music"
      && trackIds.length === 1
      && /^[a-zA-Z0-9_-]{1,245}$/.test(trackIds[0])
      && [...url.searchParams.keys()].every(key => key === "track");
    if (url.origin === location.origin && !url.pathname.startsWith("/music/") && !isOwnedPlayback) return "";
    if (/(^|\.)r2\.cloudflarestorage\.com$/i.test(url.hostname)) return "";
    return url.href;
  } catch { return ""; }
}
function safeTrack(row) {
  if (!row || typeof row !== "object" || !/^[a-zA-Z0-9_-]{1,245}$/.test(String(row.id || ""))) return null;
  const audioUrl = safeAudioUrl(row.audioUrl);
  if (!audioUrl || !row.title) return null;
  const level = String(row.level || "ALL").toUpperCase();
  const day = Number(row.day);
  return {
    id: row.id, title: String(row.title).slice(0, 150),
    level: ["ALL", "A1", "A2", "B1", "B2", "C1", "C2"].includes(level) ? level : "ALL",
    day: Number.isInteger(day) && day >= 1 && day <= 99 ? day : null,
    topic: String(row.topic || "German learning").slice(0, 100),
    type: String(row.type || "Lesson song").slice(0, 100),
    language: String(row.language || "German").slice(0, 100),
    musicLanguage: row.language === "Swahili" ? "swahili" : "german",
    genre: String(row.genre || "").slice(0, 70),
    audioUrl, assignmentKey: String(row.assignmentKey || "").slice(0, 70),
    featured: row.featured === true,
    autoDiscovered: row.autoDiscovered === true,
    objectKey: String(row.objectKey || ""),
    category: row.coursebook === true ? "lesson" : "motivation",
  };
}
function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}
function publicSongUrl(track) {
  // Share the public music website even when the player is inside the campus.
  return new URL("/song/" + encodeURIComponent(track.id), "https://music.falowen.app");
}
function songUrl(track) {
  const publicPath = publicSongUrl(track);
  if (!embedded) return new URL(publicPath.pathname + publicPath.search, location.origin);
  // Never send the embedded player to '/' on www.falowen.app:
  // '/' is the learner homepage, not the music app.
  const url = track.autoDiscovered
    ? new URL("/music/index.html?track=" + encodeURIComponent(track.id), location.origin)
    : new URL("/music/songs/" + encodeURIComponent(track.id) + ".html", location.origin);
  url.searchParams.set("embedded", "1");
  return url;
}
function shareCurrent(track = selected || current) {
  if (!track) return;
  document.getElementById("song-share-dialog")?.remove();
  const returnFocus = document.activeElement;
  const url = publicSongUrl(track).href;
  const title = track.title + " · Falowen Music";
  const text = "Listen to " + track.title + " on Falowen Music";
  const dialog = el("dialog", "song-share-dialog");
  dialog.id = "song-share-dialog";
  dialog.setAttribute("aria-labelledby", "song-share-title");
  const heading = el("h2", "", "Share this song");
  heading.id = "song-share-title";
  const close = el("button", "outline-button", "Close");
  close.type = "button";
  close.setAttribute("aria-label", "Close sharing");
  const dismiss = () => { if (dialog.open && dialog.close) dialog.close(); dialog.remove(); returnFocus?.focus(); };
  close.addEventListener("click", dismiss);
  dialog.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener("click", event => { if (event.target === dialog) dismiss(); });
  const header = el("div", "share-heading");
  header.append(heading, close);
  const links = el("div", "social-share-links");
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const targets = [
    ["WhatsApp", "https://wa.me/?text=" + encodeURIComponent(text + " " + url)],
    ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodedUrl],
    ["X", "https://twitter.com/intent/tweet?text=" + encodedText + "&url=" + encodedUrl],
    ["Telegram", "https://t.me/share/url?url=" + encodedUrl + "&text=" + encodedText],
    ["Email", "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(text + "\n" + url)],
  ];
  targets.forEach(([label, href]) => {
    const link = el("a", "social-share-link", label);
    link.href = href;
    if (!href.startsWith("mailto:")) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
    links.append(link);
  });
  const input = el("input", "share-url");
  input.value = url; input.readOnly = true; input.setAttribute("aria-label", "Song link");
  const status = el("p", "detail-note"); status.setAttribute("role", "status");
  const copy = el("button", "play-button", "Copy link"); copy.type = "button";
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(url); status.textContent = "Link copied! Paste it into any app."; }
    catch { input.focus(); input.select(); status.textContent = "Select and copy this link, then paste it into your app."; }
  });
  const note = el("p", "detail-note", "For Instagram or TikTok, copy the link into a message, bio or story link. On supported phones, More apps opens your sharing menu.");
  dialog.append(header, el("p", "share-song-name", track.title), links, input, copy);
  if (typeof navigator.share === "function") {
    const native = el("button", "outline-button", "More apps…"); native.type = "button";
    native.addEventListener("click", async () => {
      try { await navigator.share({title, text, url}); }
      catch (error) { if (error.name !== "AbortError") status.textContent = "Sharing is unavailable. Choose a platform or copy the link."; }
    });
    dialog.append(native);
  }
  dialog.append(status, note);
  document.body.append(dialog);
  if (typeof dialog.showModal === "function") dialog.showModal();
  else { dialog.setAttribute("open", ""); dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-modal", "true"); }
  // Native dialog traps focus; this also supports older embedded browsers.
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); dismiss(); }
    if (event.key !== "Tab") return;
    const controls = [...dialog.querySelectorAll("button,a[href],input")];
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  close.focus();
}
function playCurrentTrack() {
  if (!current) return;
  const attempt = ++playAttemptToken;
  playbackRequested = true;
  try {
    const started = audio.play();
    if (started && typeof started.catch === "function") {
      started.catch(error => { if (attempt === playAttemptToken) handlePlaybackFailure(error); });
    }
  } catch (error) {
    if (attempt === playAttemptToken) handlePlaybackFailure(error);
  }
}
function setPlayer(track, start = false) {
  if (!track) return;
  const changed = !current || current.id !== track.id;
  // Browsing lyrics should not download an entire MP3 until Play is requested.
  audio.preload = start ? "auto" : "none";
  if (changed) {
    // Reuse the same <audio> element so the OS retains the audio session.
    // Changing src automatically starts loading; avoid a redundant pause/load
    // cycle at every song boundary, especially while the phone is locked.
    ++playAttemptToken;
    audio.src = track.audioUrl;
  } else if (start && audio.ended) {
    audio.currentTime = 0; // A one-track playlist should replay rather than stop.
  }
  current = track;
  audio.dataset.trackId = track.id;
  const cover=byId("player-cover");
  if(cover){
    const src=coverForTrack(track);
    cover.replaceChildren();cover.textContent=src?"":"♫";
    if(src){const photo=el("img","player-cover-img");photo.src=src;photo.alt="";
      photo.onerror=()=>{cover.replaceChildren();cover.textContent="♫";};cover.append(photo);}
  }
  byId("now-title").textContent = track.title;
  for (const id of ["player-cover", "now-playing-link"]) byId(id).setAttribute("aria-label", "Open lyrics and words for " + track.title);
  byId("now-meta").textContent = [track.level === "ALL" ? "All levels" : track.level, track.day ? "Day " + track.day : track.type].join(" · ");
  byId("player-error").textContent = "";
  audio.playbackRate = Number(byId("speed").value) || 1;
  audio.loop = byId("repeat").checked;
  player.hidden = false;
  document.body.classList.add("has-player");
  updateMediaSession(track);
  if (start) {
    try { localStorage.setItem("falowen_music_recent", track.id); } catch {}
    rememberPlayed(track.id);
    playCurrentTrack();
  }
}
function populateFeatured() {
  const root = byId("featured-cards");
  const prompt = byId("featured-description");
  // Choose without replacement from the existing published catalogue.
  // Prefer curated song stories, then use the remaining approved lesson songs.
  // Retain the picks during the initial discovery refresh and filter changes.
  const saved = featuredIdsByLanguage.get(musicLanguage) || [];
  const picks = saved.map(id => catalog.find(track => track.id === id)).filter(Boolean);
  const used = new Set(picks.map(track => track.id));
  const pool = catalog.filter(track => !used.has(track.id));
  const groups = [pool.filter(track => storyForTrack(track).curated),
    pool.filter(track => track.category === "lesson" && !storyForTrack(track).curated),
    pool.filter(track => track.category !== "lesson" && !storyForTrack(track).curated)];
  for (const group of groups) {
    while (picks.length < 3 && group.length) {
      const [track] = group.splice(Math.floor(Math.random() * group.length), 1);
      if (!used.has(track.id)) { picks.push(track); used.add(track.id); }
    }
  }
  featuredIdsByLanguage.set(musicLanguage, picks.map(track => track.id));
  featured = picks[0] || null;
  root.replaceChildren();
  for (const track of picks) {
    const story = storyForTrack(track);
    const card = el("article", "featured-card");
    card.dataset.trackId = track.id;
    const imageLink = el("a", "featured-art");
    const href = songUrl(track);
    imageLink.href = href.pathname + href.search;
    imageLink.setAttribute("aria-label", "Read lyrics and story for " + track.title);
    imageLink.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault(); openSongLyrics(track);
    });
    const src = coverForTrack(track);
    const fallback = el("span", "featured-art-fallback", "♫");
    fallback.setAttribute("aria-hidden", "true");
    imageLink.append(fallback);
    if (src) {
      const photo = el("img", "featured-photo");
      photo.src = src; photo.alt = ""; photo.width = 900; photo.height = 600;
      photo.loading = "lazy";
      photo.onerror = () => { photo.remove(); fallback.hidden = false; };
      fallback.hidden = true; imageLink.append(photo);
    }
    const meta = el("span", "featured-kicker", track.level === "ALL" ? track.type : track.level + " · Day " + track.day);
    imageLink.append(meta);
    const body = el("div", "featured-body");
    const title = el("h3", "", track.title);
    const description = el("p", "featured-story", story.storyEn);
    const actions = el("div", "featured-card-actions");
    const play = el("button", "featured-card-play", "▶ Play");
    play.type = "button"; play.setAttribute("aria-label", "Play " + track.title);
    play.addEventListener("click", () => showSong(track, true, true, "lyrics"));
    const lyrics = el("button", "featured-card-lyrics", "Lyrics & words ↗");
    lyrics.type = "button"; lyrics.addEventListener("click", () => openSongLyrics(track));
    actions.append(play, lyrics); body.append(title, description, actions); card.append(imageLink, body); root.append(card);
  }
  prompt.textContent = picks.length ? "" : "New approved songs will appear here.";
  byId("play-all").disabled = !featured;
  document.querySelector(".hero-resume")?.remove();
  try {
    const recentId = localStorage.getItem("falowen_music_recent");
    const recent = catalog.find(track => track.id === recentId);
    if (recent) {
      const resume = el("button", "hero-secondary hero-resume", "Continue: " + recent.title + " ↗");
      resume.type = "button";
      resume.addEventListener("click", () => openSongLyrics(recent));
      byId("play-all").after(resume);
    }
  } catch {}
}
function updateLanguageCatalog() {
  catalog = allTracks.filter(track => track.musicLanguage === musicLanguage);
  document.querySelectorAll("[data-music-language]").forEach(button =>
    button.setAttribute("aria-pressed", String(button.dataset.musicLanguage === musicLanguage)));
  populateFeatured();
  populateFilters();
  renderCatalog();
}

function populateFilters() {
  const available = ["A1","A2","B1","B2","C1","C2"];
  const oldLevel = levelInput.value, oldDay = dayInput.value, oldGenre = genreInput.value;
  levelInput.replaceChildren(new Option("All levels", ""));
  available.forEach(level => levelInput.add(new Option(level, level)));
  const queryLevel=(musicLanguage === "german" ? initialParams.get("level") || "" : "").toUpperCase();
  levelInput.value = available.includes(oldLevel) ? oldLevel : available.includes(queryLevel) ? queryLevel : "";
  dayInput.replaceChildren(new Option("Available days", ""));
  const days = [...new Set(catalog.filter(track => track.category === "lesson" && (!levelInput.value || track.level === levelInput.value)).map(track => track.day).filter(Boolean))].sort((a,b) => a-b);
  for(const day of days) dayInput.add(new Option("Day "+day,String(day)));
  const queryDay=String(Number(musicLanguage === "german" ? initialParams.get("day") : null));
  dayInput.value = Number(oldDay)>=1 && Number(oldDay)<=28 ? oldDay
    : Number(queryDay)>=1 && Number(queryDay)<=28 ? queryDay : "";
  const genres = [...new Set(catalog.map(track => track.genre).filter(Boolean))].sort();
  genreInput.replaceChildren(new Option("All genres", ""));
  genres.forEach(genre => genreInput.add(new Option(genre, genre)));
  if(genres.includes(oldGenre)) genreInput.value=oldGenre;
}
function card(track) {
  const article = el("article", "track-card");
  const art = el("div", "track-art " + (track.category === "lesson" ? "art-lesson" : "art-motivation"));
  const badge = el("span", "track-badge", track.level === "ALL" ? "CLASS MUSIC" : track.level + " · DAY " + track.day);
  const circle = el("span", "art-circle", track.category === "lesson" ? "♫" : "♪");
  circle.setAttribute("aria-hidden", "true");
  const cover=coverForTrack(track);
  if(cover){
    const photo=el("img","track-cover-img");
    photo.src=cover;photo.alt="";photo.loading="lazy";photo.decoding="async";
    photo.width=900;photo.height=600;
    photo.onerror=()=>{photo.remove();art.classList.remove("has-cover");circle.hidden=false;};
    art.classList.add("has-cover");art.append(photo);
  }
  art.append(badge, circle);
  const body = el("div", "track-body");
  body.append(el("span", "track-topic", track.topic), el("h3", "", track.title),
    el("p", "track-meta", [track.genre || track.type, track.language].join(" · ")));
  const actions = el("div", "track-actions");
  const listen = el("button", "play-button", "▶ Listen");
  listen.type = "button";
  listen.setAttribute("aria-label", "Play " + track.title);
  listen.addEventListener("click", () => showSong(track, true, true));
  const explore = el("a", "track-link", track.category === "lesson" ? "Lyrics & questions ↗" : "Open song ↗");
  explore.href = songUrl(track).pathname + songUrl(track).search;
  if (!learning[track.id] || learning[track.id].assignmentKey !== track.assignmentKey) explore.textContent = "Open song ↗";
  explore.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    showSong(track, false, true);
  });
  const favorite = el("button", "favorite-button" + (isFavorite(track.id) ? " is-favorite" : ""), isFavorite(track.id) ? "♥ Saved" : "♡ Save");
  favorite.type = "button";
  favorite.setAttribute("aria-pressed", String(isFavorite(track.id)));
  favorite.setAttribute("aria-label", (isFavorite(track.id) ? "Remove " : "Save ") + track.title + (isFavorite(track.id) ? " from favourites" : " to favourites"));
  favorite.addEventListener("click", () => toggleFavorite(track.id));
  actions.append(listen, explore, favorite);
  body.append(actions);
  article.append(art, body);
  return article;
}
function renderCatalog() {
  const previousDay = dayInput.value;
  const days = [...new Set(catalog.filter(track => track.category === "lesson" && (!levelInput.value || track.level === levelInput.value)).map(track => track.day).filter(Boolean))].sort((a,b) => a-b);
  dayInput.replaceChildren(new Option("Available days", ""));
  for (const day of days) dayInput.add(new Option("Day " + day, String(day)));
  dayInput.value = days.includes(Number(previousDay)) ? previousDay : "";
  const q = searchInput.value.trim().toLocaleLowerCase();
  const level = levelInput.value;
  const day = Number(dayInput.value);
  const genre = genreInput.value;
  visibleTracks = catalog.filter(track => (!level || track.level === level)
    && (!day || track.day === day) && (!genre || track.genre === genre)
    && (category === "all" || track.category === category || (category === "favorites" && isFavorite(track.id)) || (category === "recent" && listeningHistory.includes(track.id)))
    && (!q || [track.title, track.topic, track.level, track.genre, track.assignmentKey].join(" ").toLocaleLowerCase().includes(q)));
  if (category === "recent") visibleTracks.sort((a,b) => listeningHistory.indexOf(a.id) - listeningHistory.indexOf(b.id));
  if (category === "favorites") visibleTracks.sort((a,b) => favorites.indexOf(a.id) - favorites.indexOf(b.id));
  tracksRoot.replaceChildren();
  for (const groupLevel of ["A1", "A2", "B1", "B2", "C1", "C2", "ALL"]) {
    const songs = visibleTracks.filter(track => track.level === groupLevel);
    if (!songs.length) continue;
    const section = el("section", "level-section");
    section.dataset.level = groupLevel.toLowerCase();
    const heading = el("div", "level-heading");
    const title = groupLevel === "ALL" ? "Classroom motivation" : groupLevel + " · German songs";
    heading.append(el("h3", "", title));
    const view = el("button", "clear-button", level ? "All levels ←" : "View all " + songs.length + " →");
    view.type = "button";
    view.addEventListener("click", () => {
      levelInput.value = level ? "" : groupLevel === "ALL" ? "" : groupLevel;
      category = !level && groupLevel === "ALL" ? "motivation" : "all";
      document.querySelectorAll("[data-category]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.category === category)));
      renderCatalog();
    });
    heading.append(view);
    const grid = el("div", "level-grid");
    (level || q || day || genre || ["motivation","favorites","recent"].includes(category) ? songs : songs.slice(0, 4)).forEach(track => grid.append(card(track)));
    section.append(heading, grid);
    tracksRoot.append(section);
  }
  if (!visibleTracks.length) tracksRoot.append(el("p", "empty", "No songs here yet. Try another level or clear your filters."));
  byId("song-count").textContent = visibleTracks.length + (visibleTracks.length === 1 ? " song" : " songs");
}
function moveTrack(direction = 1) {
  if (!playbackQueue.length) rebuildPlaybackQueue();
  const next = advancePlaybackQueue(playbackQueue, current?.id, direction, shuffleEnabled);
  if (!next.track) return;
  playbackQueue = next.queue;
  const track = next.track;
  if (selected?.id !== track.id) showEnglish = track.level === "A1";
  selected = track;
  setPlayer(track, true);
  // Updating lyrics and scrolling the page while locked wastes resources and
  // can delay the next audio.play() call. Refresh the view on unlocking.
  if (document.hidden) {
    pendingBackgroundDetail = true;
  } else {
    if (!byId("song-detail").hidden) renderDetail(track, activeDetailTab());
    history.replaceState({trackId: track.id}, "", songUrl(track).pathname + songUrl(track).search);
  }
}
function handlePlaybackFailure(error) {
  if (!playbackRequested || !current || error?.name === "AbortError") return;
  if (error?.name === "NotAllowedError") {
    playbackRequested = false;
    byId("player-error").textContent = "Your browser stopped background playback. Unlock your phone and tap Play to continue.";
    return;
  }
  if (failedTrackIds.has(current.id)) return; // An error event and play() rejection can both fire.
  failedTrackIds.add(current.id);
  if (playbackQueue.length > 1 && failedTrackIds.size < playbackQueue.length) {
    moveTrack(1); // Skip an unavailable recording, but never retry endlessly.
  } else {
    playbackRequested = false;
    byId("player-error").textContent = "The playlist could not continue. Check your connection and tap Play again.";
  }
}
function updateMediaSession(track) {
  const session = navigator.mediaSession;
  if (!session || !track) return;
  try {
    if (typeof MediaMetadata !== "undefined") {
      session.metadata = new MediaMetadata({
        title: track.title,
        artist: "Falowen Music",
        album: track.level === "ALL" ? track.language + " learning music" : track.level + " " + track.language + " learning songs",
      });
    }
    session.playbackState = audio.paused ? "paused" : "playing";
  } catch {}
}
function updateMediaPosition() {
  const session = navigator.mediaSession;
  if (!session?.setPositionState || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
  try {
    session.setPositionState({
      duration: audio.duration,
      playbackRate: audio.playbackRate,
      position: Math.min(audio.duration, Math.max(0, audio.currentTime || 0)),
    });
  } catch {}
}
function setupLockScreenControls() {
  const session = navigator.mediaSession;
  if (!session?.setActionHandler) return;
  const actions = {
    play: () => playCurrentTrack(),
    pause: () => { playbackRequested = false; audio.pause(); },
    nexttrack: () => moveTrack(1),
    previoustrack: () => moveTrack(-1),
    seekto: details => {
      if (Number.isFinite(details.seekTime)) {
        audio.currentTime = Math.min(Number.isFinite(audio.duration) ? audio.duration : details.seekTime,
          Math.max(0, details.seekTime));
      }
    },
    seekbackward: details => { audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 10)); },
    seekforward: details => {
      const target = audio.currentTime + (details.seekOffset || 10);
      audio.currentTime = Number.isFinite(audio.duration) ? Math.min(audio.duration, target) : target;
    },
  };
  for (const [action, handler] of Object.entries(actions)) {
    try { session.setActionHandler(action, handler); } catch {} // Support varies by browser.
  }
}
setupLockScreenControls();
audio.addEventListener("playing", () => { failedTrackIds.clear(); playbackRequested = true; updateMediaSession(current); });
audio.addEventListener("play", () => updateMediaSession(current));
audio.addEventListener("pause", () => { if (!audio.ended) playbackRequested = false; updateMediaSession(current); });
audio.addEventListener("loadedmetadata", updateMediaPosition);
audio.addEventListener("seeked", updateMediaPosition);
audio.addEventListener("ratechange", updateMediaPosition);
audio.addEventListener("ended", () => { if (!audio.loop) moveTrack(1); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !pendingBackgroundDetail || !selected) return;
  pendingBackgroundDetail = false;
  if (!byId("song-detail").hidden) renderDetail(selected, activeDetailTab());
  history.replaceState({trackId: selected.id}, "", songUrl(selected).pathname + songUrl(selected).search);
});
byId("next-track")?.addEventListener("click", () => moveTrack(1));
byId("previous-track")?.addEventListener("click", () => moveTrack(-1));
function setTab(name) {
  if (!["listen", "lyrics", "practice"].includes(name)) return;
  const lesson = selected && lyricsFor(selected);
  if (!lesson && name === "practice") return;
  if (name !== "listen" && document.querySelector('[data-tab="' + name + '"]').hidden) return;
  if (name === "practice" && !lesson.practiceQuestions?.length && !lessonFor(selected)?.questions) return;
  document.querySelectorAll(".lesson-tabs button").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.tab === name));
  });
  for (const id of ["listen", "lyrics", "practice"]) byId("detail-" + id).hidden = id !== name;
  if (name === "lyrics") highlightedLine = -2;
  updateLyricHighlight();
}
function renderLyrics(lesson) {
  const root = byId("lyrics-text");
  root.replaceChildren();
  renderedCues = validateCues(lesson.cues, lesson.lyrics);
  const transcriptTrack = selected?.level === "ALL" && lesson.objectKey === "catalog:" + selected.id
    ? {...selected, objectKey:lesson.objectKey} : selected;
  activeEnglishPack = lesson.transcriptionStatus === "automatic" ? matchingTranscriptEnglishTranslation(englishTranslations, transcriptTrack, lesson) : lesson.referenceOnly
    ? matchingDraftEnglishTranslation(englishTranslations, selected, lesson) || matchingEnglishTranslation({recordings:[{...lesson.englishTranslation,objectKey:lesson.objectKey}]},selected?.objectKey,lesson.lyrics)
    : matchingEnglishTranslation(englishTranslations, selected?.objectKey, lesson.lyrics) || (lesson.englishTranslation?.source === "recording" && lesson.objectKey === selected?.objectKey ? matchingEnglishTranslation({recordings:[{...lesson.englishTranslation,objectKey:lesson.objectKey}]},selected?.objectKey,lesson.lyrics) : null);
  const translateControl = byId("show-english");
  translateControl.disabled = !activeEnglishPack;
  translateControl.checked = Boolean(activeEnglishPack && showEnglish);
  byId("english-status").textContent = lesson.transcriptionStatus === "automatic"
    ? (activeEnglishPack ? "AUTOMATIC TRANSCRIPT TRANSLATION — English follows the displayed draft; unclear recognition is marked. Teacher review is still needed." : "English for this automatic transcript has not been reviewed yet.")
    : activeEnglishPack?.source === "course-draft"
    ? "COURSE DRAFT TRANSLATION — English explains the displayed German draft, not a verified transcription of this recording."
    : activeEnglishPack
      ? "English is a learning aid; " + (selected?.musicLanguage === "swahili" ? "Swahili" : "German") + " remains the main lyric."
      : lesson.referenceOnly
        ? "English translation of this unverified course draft is not available yet."
        : "English translation has not been published for this recording yet.";
  highlightedLine = -1;
  // Follow means real line timing. Never scroll untimed lyrics by duration.
  byId("follow-lyrics").disabled = !renderedCues.length;
  byId("follow-lyrics").checked = Boolean(renderedCues.length && followLyrics);
  byId("follow-label").textContent = renderedCues.length
    ? (lesson.referenceOnly ? "Follow lyrics (estimated)" : "Follow lyrics")
    : "Line highlighting unavailable";
  const note = el("p", "detail-note", lesson.transcriptionStatus === "automatic"
    ? "AUTOMATIC TRANSCRIPT DRAFT — These German words and line times were estimated from this recording. Recognition errors are possible; teacher review is required. Original course lyrics remain separate."
    : lesson.referenceOnly
    ? (renderedCues.length
       ? "COURSE DRAFT — Whisper has estimated these line timings from this MP3, but the German words have not been teacher-verified. The highlighted lines are approximate and need a listening review."
       : "COURSE DRAFT — These lyrics have not been checked against this MP3. Line highlighting is unavailable until matching recording timestamps are published.")
    : lesson.timingStatus === "estimated" && renderedCues.length
      ? "TIMING DRAFT — The highlighted lines use estimated cues for this recording. Exact starts still need a listening review."
      : renderedCues.length ? "Follow the highlighted line, or tap a line to replay it."
      : "The recording has lyrics but no line timestamps yet. Line highlighting is unavailable until matching recording timestamps are published.");
  root.append(note);
  const showGrammar = selected?.objectKey === friendSongKey;
  if (showGrammar) {
    const legend = el("ul", "friend-grammar-legend");
    for (const [role, {label}] of Object.entries(friendGrammar)) {
      legend.append(el("li", "friend-grammar-" + role, label));
    }
    root.append(legend);
  }
  let index = 0;
  for (const raw of String(lesson.lyrics || "").replace(/\\n/g, "\n").split(/\r?\n/)) {
    const text = raw.trim();
    if (!text) continue;
    if (/^\[.*\]$/.test(text)) { root.append(el("h4", "lyric-heading", text.slice(1,-1))); continue; }
    const line = el("button", "lyric-line", text);
    if (showGrammar) {
      line.classList.add("friend-grammar-line");
      line.replaceChildren(...friendGrammarParts(text).map(part => part.role
        ? el("span", "friend-grammar-" + part.role, part.text)
        : document.createTextNode(part.text)));
    }
    line.type = "button";
    line.lang = selected?.musicLanguage === "swahili" ? "sw" : "de";
    line.dataset.line = String(index);
    const cue = renderedCues[index++];
    line.disabled = !cue;
    if (cue) line.addEventListener("click", () => {
      if (!selected) return;
      if (current?.id !== selected.id) setPlayer(selected, false);
      const trackId = selected.id;
      const seek = () => { if (current?.id === trackId) { audio.currentTime = cue.start; updateLyricHighlight(); } };
      if (audio.readyState >= 1) seek(); else audio.addEventListener("loadedmetadata", seek, {once:true});
      audio.play().catch(() => {});
    });
    const pair = el("div", "lyric-pair");
    pair.append(line);
    const translated = activeEnglishPack?.lines?.[index - 1]?.en;
    if (translated) {
      const english = el("span", "english-line", translated);
      english.lang = "en";
      english.hidden = !showEnglish;
      pair.append(english);
    }
    root.append(pair);
  }
  updateLyricHighlight();
  const vocab = byId("vocab-list");
  vocab.replaceChildren();
  for (const item of (lesson.vocabulary?.length ? lesson.vocabulary : activeEnglishPack?.vocabulary || [])) {
    const details = el("details", "vocab-item");
    const summary = el("summary", "", item.de);
    const meaning = el("p", "", item.en);
    details.append(summary, meaning);
    vocab.append(details);
  }
}
function updateLyricHighlight() {
  const active = selected?.id === current?.id && !audio.ended ? activeLyricIndex(renderedCues, audio.currentTime) : -1;
  if (active === highlightedLine) return;
  highlightedLine = active;
  const root = byId("lyrics-text");
  root.querySelectorAll(".lyric-line").forEach((line, i) => {
    line.classList.toggle("is-active", i === active);
    if (i === active) line.setAttribute("aria-current", "true"); else line.removeAttribute("aria-current");
  });
  const line = root.querySelector('[data-line="' + active + '"]');
  if (line && !byId("detail-lyrics").hidden && byId("follow-lyrics").checked) {
    const top = line.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
    if (top < root.scrollTop || top + line.offsetHeight > root.scrollTop + root.clientHeight)
      root.scrollTo({top:Math.max(0, top - root.clientHeight / 3), behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  }
}
for (const event of ["timeupdate", "seeked", "loadedmetadata", "ended", "emptied"]) audio.addEventListener(event, updateLyricHighlight);
async function loadPublishedLyrics(track) {
  if (lyricsRequests.has(track.id) || !track.objectKey) return;
  lyricsRequests.add(track.id);
  try {
    const response = await fetch("/api/music-lyrics?track=" + encodeURIComponent(track.id), {cache:"no-cache"});
    if (!response.ok) {lyricsRequests.delete(track.id);return;}
    const data = await response.json();
    if (data.objectKey !== track.objectKey || typeof data.lyrics !== "string" || !data.lyrics.trim()) return;
    if (Array.isArray(data.cues) && data.cues.length && !validateCues(data.cues, data.lyrics).length) return;
    publishedLyrics.set(track.id, data);
    if (selected?.id === track.id) {
      const tab = document.querySelector('.lesson-tabs button[aria-pressed="true"]')?.dataset.tab || "listen";
      if (!byId("song-detail").hidden) renderDetail(track, track.id === "swahili-a1-day-12" && tab === "listen" ? "lyrics" : tab);
    }
  } catch { lyricsRequests.delete(track.id); /* A manual refresh may retry. */ }
}
function renderSwahiliPractice(questions) {
  const list = el("ol", "listening-questions");
  list.lang = "sw";
  for (const question of questions) {
    const item = el("li", "quiz-question");
    const instructions = el("ul", "");
    for (const step of question.instructions) instructions.append(el("li", "", step));
    const answer = el("details", "");
    const text = el("p", "", question.answer);
    text.style.whiteSpace = "pre-line";
    answer.append(el("summary", "", "Onyesha jibu"), text);
    item.append(el("h4", "", question.section), el("p", "", question.prompt), instructions, answer);
    list.append(item);
  }
  byId("listening-questions").replaceChildren(list);
  byId("practice-feedback").textContent = "";
  byId("speaking-challenge").replaceChildren();
}
function renderQuestions(lesson) {
  const root = byId("listening-questions");
  root.replaceChildren();
  byId("practice-feedback").textContent = "";
  (lesson.questions || []).filter(q => q.type === "listening").forEach((question, index) => {
    const fieldset = el("fieldset", "quiz-question");
    fieldset.append(el("legend", "", (index + 1) + ". " + question.prompt));
    (question.options || []).forEach((option, choice) => {
      const label = el("label", "quiz-option");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "song-question-" + index;
      radio.value = String(choice);
      label.append(radio, el("span", "", String.fromCharCode(65 + choice) + ". " + option));
      fieldset.append(label);
    });
    fieldset.append(el("p", "question-result", ""));
    root.append(fieldset);
  });
  const speak = (lesson.questions || []).find(q => q.type === "speaking");
  const challenge = byId("speaking-challenge");
  challenge.replaceChildren();
  if (speak) {
    challenge.append(el("h3", "", "Speak aloud"), el("p", "", speak.prompt),
      el("p", "detail-note", speak.hint || "Try answering in your own German words."));
  }
}
function checkAnswers() {
  if (!selected) return;
  const lesson = lessonFor(selected);
  if (!lesson) return;
  const questions = (lesson.questions || []).filter(q => q.type === "listening");
  const groups = [...byId("listening-questions").querySelectorAll("fieldset")];
  let correct = 0, answered = 0;
  groups.forEach((group, i) => {
    const question = questions[i];
    const picked = group.querySelector("input:checked");
    const result = group.querySelector(".question-result");
    group.querySelectorAll("label").forEach(label => label.classList.remove("is-correct","is-wrong"));
    if (!picked) {
      result.textContent = "Choose an answer, then check again.";
      return;
    }
    answered++;
    const good = Number(picked.value) === question.correctIndex;
    if (good) correct++;
    picked.closest("label").classList.add(good ? "is-correct" : "is-wrong");
    result.textContent = good ? "Richtig! " + question.answer : "Try listening again. Correct answer: " + question.answer;
  });
  byId("practice-feedback").textContent = answered === questions.length
    ? correct + " of " + questions.length + " correct. Practise again whenever you like."
    : answered + " of " + questions.length + " answered. Finish the remaining question(s).";
}
function storyForTrack(track) {
  const story = songStoryForTrack(track,editorialStories);
  return track.musicLanguage === "swahili" && !story.curated ? {
    storyDe: "Sikiliza wimbo, kisha usome maneno yake.",
    storyEn: "Listen to the song, then read its lyrics.",
    focusDe: "Chagua mstari mmoja na ueleze maana yake.",
    focusEn: "Choose one line and explain what it means.",
  } : story;
}
function renderBehindTheSong(track) {
  const swahili = track.musicLanguage === "swahili";
  const story = storyForTrack(track);
  byId("story-language-heading").textContent = swahili ? "Kuhusu wimbo" : "Die Idee hinter dem Song";
  byId("story-focus-heading").textContent = swahili ? "Utakachojifunza" : "Das lernst du";
  byId("story-language-heading").lang = byId("story-focus-heading").lang = swahili ? "sw" : "de";
  byId("story-de").lang = byId("story-focus-de").lang = swahili ? "sw" : "de";
  byId("story-de").textContent=story.storyDe;
  byId("story-en").textContent=story.storyEn;
  byId("story-focus-de").textContent=story.focusDe;
  byId("story-focus-en").textContent=story.focusEn;
}
function activeDetailTab() {
  return document.querySelector('.lesson-tabs button[aria-pressed="true"]')?.dataset.tab || "listen";
}
function renderDetail(track, preferredTab = null) {
  const lesson = lessonFor(track);
  const lyricPack = publishedLyrics.get(track.id) || (lesson?.assignmentKey === track.assignmentKey ? lesson : null) || referenceLyricsFor(track);
  const hasLyrics = Boolean(lyricPack?.lyrics);
  const swahiliPractice = lyricPack?.practiceQuestions;
  const hasSwahiliPractice = Boolean(swahiliPractice?.length);
  const hasLesson = Boolean(lesson && Array.isArray(lesson.questions) && (!lyricPack || JSON.stringify(lyricLines(lyricPack.lyrics)) === JSON.stringify(lyricLines(lesson.lyrics))));
  byId("detail-eyebrow").textContent = track.level === "ALL" ? "FALOWEN · CLASSROOM MUSIC" : "FALOWEN · " + track.level + " · DAY " + track.day;
  byId("detail-title").textContent = track.title;
  const detailCover=byId("detail-cover");
  if(detailCover){const url=coverForTrack(track);detailCover.hidden=!url;
    if(url){detailCover.src=url;detailCover.alt="Artwork for "+track.title;
      detailCover.onerror=()=>{detailCover.hidden=true;};}}

  byId("song-detail").dataset.level = String(track.level || "all").toLowerCase();
  byId("detail-meta").textContent = [track.topic, track.genre || track.type, track.language].join(" · ");
  renderBehindTheSong(track);
  byId("listen-prompt").textContent = hasLesson
    ? "First listen without reading. " + lesson.summary + ". Which key words can you hear?"
    : track.musicLanguage === "swahili"
      ? "Listen to the song and read the Swahili lyrics."
      : "Listen, relax and enjoy this Falowen classroom song. You can play it again with the repeat control.";
  byId("course-link").hidden = !hasLesson && track.musicLanguage !== "swahili";
  if (track.musicLanguage === "swahili") {
    byId("course-link").href = "https://www.falowen.app/swahili/day-" + track.day
      + (track.id === "swahili-a1-day-12" ? "?view=references" : "");
  }
  if (hasLesson) byId("course-link").href = /^https:\/\/www\.falowen\.app\/campus\/course\/[a-z0-9-]+$/.test(lesson.courseUrl || "")
    ? lesson.courseUrl : "https://www.falowen.app/campus"; 
  byId("listen-next").hidden = !hasLyrics;
  byId("lyrics-next").hidden = !hasLesson && !hasSwahiliPractice;
  byId("check-answers").hidden = hasSwahiliPractice;
  const practiceTitle = byId("practice-title");
  const practiceInstructions = byId("practice-instructions");
  if (practiceTitle) practiceTitle.textContent = hasSwahiliPractice ? "Maswali ya wimbo" : "What did you hear?";
  if (practiceInstructions) practiceInstructions.textContent = hasSwahiliPractice
    ? "Jibu maswali, kisha angalia majibu yako."
    : "Answer from the recording. These are free practice questions, not an exam score.";
  byId("lesson-vocabulary").hidden = !hasLesson;
  for (const tab of ["lyrics","practice"]) {
    document.querySelector('[data-tab="' + tab + '"]').hidden = tab === "practice" && !hasLesson && !hasSwahiliPractice;
  }
  if (hasSwahiliPractice) {
    renderSwahiliPractice(swahiliPractice);
  } else if (hasLesson) {
    renderQuestions(lesson);
  } else {
    byId("lyrics-text").replaceChildren();
    byId("vocab-list").replaceChildren();
    byId("listening-questions").replaceChildren();
  }
  renderedCues = []; highlightedLine = -1;
  if (hasLyrics) renderLyrics(hasLesson ? {...lesson, ...lyricPack} : lyricPack);
  else {
    byId("lyrics-text").replaceChildren(el("p", "detail-note", "Lyrics are not available yet for this recording. You can keep listening."));
    byId("follow-lyrics").disabled = true; byId("follow-lyrics").checked = false;
    byId("show-english").disabled = true; byId("show-english").checked = false;
    byId("follow-label").textContent = "Line highlighting unavailable";
    byId("english-status").textContent = "";
  }
  loadPublishedLyrics(track);
  byId("song-detail").hidden = false;
  const tab = preferredTab || (track.id === "swahili-a1-day-12" && hasLyrics ? "lyrics" : "listen");
  setTab(tab === "practice" && !hasLesson && !hasSwahiliPractice ? "listen" : tab);
  document.title = track.title + " · Falowen Music";
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = "Listen to " + track.title + " on Falowen Music" + (hasLesson ? ", read German lyrics and practise listening." : ".");
}
function showSong(track, autoplay = false, navigate = true, preferredTab = null) {
  if (selected?.id !== track.id) showEnglish = track.level === "A1";
  if (musicLanguage !== track.musicLanguage) {
    musicLanguage = track.musicLanguage;
    updateLanguageCatalog();
  }
  selected = track;
  // The marketing hero belongs to the discovery page, not the listening view.
  document.body.classList.add("song-detail-open");
  // Opening the already-playing song is navigation only: preserve its audio,
  // position, speed, repeat and shuffle queue.
  if (current?.id !== track.id || autoplay) {
    rebuildPlaybackQueue(track);
    setPlayer(track, autoplay);
  }
  renderDetail(track, preferredTab);
  if (navigate && location.pathname + location.search !== songUrl(track).pathname + songUrl(track).search) history.pushState({ trackId: track.id }, "", songUrl(track).pathname + songUrl(track).search);
  byId(preferredTab === "lyrics" ? "detail-lyrics" : "song-detail").scrollIntoView({ behavior: "smooth", block: "start" });
}
function openSongLyrics(track = current) {
  if (!track) return;
  showSong(track, false, true, "lyrics");
}
function closeDetail(navigate = true) {
  selected = null;
  document.body.classList.remove("song-detail-open");
  byId("song-detail").hidden = true;
  document.title = "Falowen Music · German and Swahili songs";
  if (navigate) history.pushState(null, "", embedded ? "/music/index.html?embedded=1" : "/");
  byId("library").scrollIntoView({ behavior: "smooth", block: "start" });
}
document.querySelectorAll("[data-music-language]").forEach(button => button.addEventListener("click", () => {
  if (button.dataset.musicLanguage === musicLanguage) return;
  musicLanguage = button.dataset.musicLanguage;
  searchInput.value = "";
  levelInput.value = "";
  dayInput.value = "";
  genreInput.value = "";
  category = "all";
  document.querySelectorAll("[data-category]").forEach(control =>
    control.setAttribute("aria-pressed", String(control.dataset.category === "all")));
  updateLanguageCatalog();
  rebuildPlaybackQueue();
}));
for (const control of [searchInput, levelInput, dayInput, genreInput])
  control.addEventListener(control === searchInput ? "input" : "change", renderCatalog);
document.querySelectorAll("[data-category]").forEach(button => button.addEventListener("click", () => {
  category = button.dataset.category;
  document.querySelectorAll("[data-category]").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
  renderCatalog();
}));
byId("clear").addEventListener("click", () => {
  category = "all";
  document.querySelectorAll("[data-category]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.category === "all")));
  searchInput.value = "";
  levelInput.value = "";
  dayInput.value = "";
  genreInput.value = "";
  renderCatalog();
});
byId("play-all").addEventListener("click", () => {
  const first = featured || catalog[0];
  if (!first) return;
  queueScope = "all";
  byId("queue-scope").value = "all";
  setShuffle(true);
  showSong(first, true);
});
byId("detail-play").addEventListener("click", () => { if (selected) setPlayer(selected, true); });
byId("back-library").addEventListener("click", () => closeDetail());
document.querySelectorAll(".lesson-tabs button").forEach(button => button.addEventListener("click", () => setTab(button.dataset.tab)));
byId("listen-next").addEventListener("click", () => setTab("lyrics"));
byId("lyrics-next").addEventListener("click", () => setTab("practice"));
byId("check-answers").addEventListener("click", checkAnswers);
byId("share").addEventListener("click", () => shareCurrent(current || selected));
byId("detail-share").addEventListener("click", () => shareCurrent(selected || current));
byId("detail-lyrics-open").addEventListener("click", () => { if (selected) openSongLyrics(selected); });
byId("now-playing-link").addEventListener("click", () => openSongLyrics(current));
byId("player-cover").addEventListener("click", () => openSongLyrics(current));
byId("follow-lyrics").addEventListener("change", () => { followLyrics=byId("follow-lyrics").checked; highlightedLine = -2; updateLyricHighlight(); });
byId("show-english").addEventListener("change", () => {
  showEnglish = byId("show-english").checked;
  byId("lyrics-text").querySelectorAll(".english-line").forEach(line => { line.hidden = !showEnglish; });
});
byId("speed").addEventListener("change", () => { audio.playbackRate = Number(byId("speed").value) || 1; });
byId("repeat").addEventListener("change", () => {
  if (byId("repeat").checked) setShuffle(false);
  audio.loop = byId("repeat").checked;
});
audio.addEventListener("error", () => handlePlaybackFailure(audio.error));
window.addEventListener("popstate", () => {
  const id = songIdFromLocation();
  const track = allTracks.find(song => song.id === id);
  if (track) showSong(track, false, false);
  else closeDetail(false);
});
async function refreshMusic() {
  const button=byId("refresh-music");
  button.disabled=true;
  byId("discovery-status").textContent="Updating songs…";
  try {
    const response=await fetch("/api/music-library",{cache:"no-cache"});
    if(!response.ok) throw Error("R2 music discovery is unavailable.");
    const data=await response.json();
    if(!data?.ok || !Array.isArray(data.tracks)) throw Error("Music discovery returned no valid catalogue.");
    const dynamic=data.tracks.map(safeTrack).filter(Boolean);
    const pinnedKeys=new Set(pinnedTracks.map(track=>track.objectKey).filter(Boolean));
    const pinnedIds=new Set(pinnedTracks.map(track=>track.id));
    // A lesson may have older MP3 versions in R2. Once the owner publishes
    // a canonical song for a level/day, never reintroduce retired versions
    // merely because the R2 discovery endpoint still finds their objects.
    // Day 24 and Day 25 both use Endlich Urlaub.mp3, but their level/day keys
    // differ and therefore remain distinct playable songs.
    const publishedDays=new Set(pinnedTracks.filter(t=>t.level!=="ALL"&&t.day)
      .map(t=>t.musicLanguage+":"+t.level+":"+t.day));
    allTracks=[...pinnedTracks,...dynamic.filter(track=>!pinnedIds.has(track.id)
      && !pinnedKeys.has(track.objectKey)
      && !publishedDays.has(track.musicLanguage+":"+track.level+":"+track.day))];
    updateLanguageCatalog();
    if (current) rebuildPlaybackQueue(current);
    byId("discovery-status").textContent="";
    if(selected){lyricsRequests.delete(selected.id);loadPublishedLyrics(selected);}
    const selectedId=selected?.id || songIdFromLocation() || initialId;
    if(selectedId && !selected) {
      const track=allTracks.find(song=>song.id===selectedId);
      if(track) showSong(track,false,false);
    }
  }catch(error){
    byId("discovery-status").textContent="New uploads could not be checked. Existing published songs remain available. "+error.message;
  }finally {button.disabled=false;}
}
byId("refresh-music").addEventListener("click",refreshMusic);

Promise.all([
  fetch("/music/catalog.json", { cache: "no-cache" }).then(res => {
    if (!res.ok) throw new Error("The music library is temporarily unavailable.");
    return res.json();
  }),
  fetch("/music/learning.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : { lessons: {} })
    .catch(() => ({ lessons: {} })),
  fetch("/music/studio-drafts.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : { tracks: [] })
    .catch(() => ({ tracks: [] })),
  fetch("/music/english-translations.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : {recordings:[]})
    .catch(() => ({recordings:[]})),
  fetch("/music/song-stories.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : {byObjectKey:{},byTrackId:{}})
    .catch(() => ({byObjectKey:{},byTrackId:{}})),
  fetch("/music/class-timings.json", { cache: "no-cache" }).then(res => res.ok ? res.json() : {recordings:[]})
    .catch(() => ({recordings:[]})),
  fetch("/music/swahili-catalog.json", {cache:"no-cache"}).then(res => res.ok ? res.json() : {tracks:[]})
    .catch(() => ({tracks:[]})),
]).then(([data, lessons, drafts, translations, stories, classTimings, swahili]) => {
  englishTranslations = Array.isArray(translations?.recordings) ? translations : {recordings:[]};
  editorialStories = stories && typeof stories==="object" ? stories : {byObjectKey:{},byTrackId:{}};
  pinnedTracks = [...(Array.isArray(data.tracks) ? data.tracks : []), ...(Array.isArray(swahili.tracks) ? swahili.tracks : [])]
    .filter(row => row.retired !== true)
    .map(safeTrack).filter(Boolean);
  allTracks = [...pinnedTracks];
  for (const pack of classTimings?.recordings || []) {
    const track=pinnedTracks.find(row=>row.level==="ALL" && row.id===pack.trackId && row.audioUrl===pack.audioUrl);
    if (track && pack.referenceOnly && pack.transcriptionStatus==="automatic" &&
      pack.timingStatus==="estimated" && /^[a-f0-9]{64}$/.test(pack.recordingSha256 || "") &&
      validateCues(pack.cues,pack.lyrics).length) publishedLyrics.set(track.id,pack);
  }
  learning = lessons && typeof lessons.lessons === "object" && lessons.lessons ? lessons.lessons : {};
  studioDrafts = Array.isArray(drafts?.tracks) ? drafts.tracks.filter(item =>
    ["A1","A2","B1","B2","C1","C2"].includes(item.level) && Number.isInteger(item.day)
    && typeof item.lyrics === "string" && item.lyrics.length <= 6000
  ) : [];
  updateLanguageCatalog();
  const id = initialId || location.pathname.match(/\/music\/songs\/([A-Za-z0-9_-]{1,245})\.html$/)?.[1];
  const track = allTracks.find(song => song.id === id);
  if (track) showSong(track, false, false);
  refreshMusic();
}).catch(error => {
  byId("library-status").textContent = error.message;
  byId("song-count").textContent = "Unavailable";
  byId("play-all").disabled = true;
});
