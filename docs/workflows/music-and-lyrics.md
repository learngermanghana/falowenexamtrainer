# Music publication, lyrics, translation and timing

Reviewed: 2026-11-01.

## The actual song and its metadata
1. Owner-approved MP3s in `music/<level>/day-XX/` are discoverable through the existing public music-library API. Private Hören audio lives elsewhere and must stay private.
2. Song discovery/playback is **not** approval of displayed lyrics. Audio may be listen-only.
3. Main sources: `web/public/music/approved-recording-lyrics.json` (approved recording text), `timings.json` (legacy recording-specific timings), `studio-drafts.json` (explicitly unverified draft), `english-translations.json` (line-by-line English tied to exact MP3 object key and matching German text).
4. A verified recording pack and a studio draft can have different words. Never silently substitute one for the other; old translations must not attach to a changed MP3.

## Syncing existing Falowen MP3s
The original B1 Days 24/25 were synced using multilingual Whisper word timestamps, not equal spacing by song duration. The reusable local tool is `scripts/align_falowen_music.py`. It fetches existing public MP3s and produces review reports by default. There is no need to upload audio to an AI chat again. Teacher listening review and exact fingerprint checks are needed before approving new cues. See [recording timing guide](../music-recording-timings.md).

GitHub Actions can run a bounded CPU-only scan for candidate reports. Do not copy review-only reports into approved packs without checking transcript, chorus repetitions, acoustic match, start/end times, and the MP3 fingerprint.

`timingStatus=estimated` is not the same as manually verified audio. Follow-lyrics highlighting and English text must continue to label estimates/drafts clearly.

Swahili recordings use the same exact-line English registry. Their bilingual stories and learning prompts live in `song-stories.json`; the lyrics API includes the matching Swahili story for the teaching slides.
Kiswahili A1 Day 13 uses **Tunasoma Saa Pamoja** in the Music tab. The owner's sung text is matched to the uploaded recording's embedded lyrics and exact R2 music key; the English lines use that same recording key and text. All 66 sung lines have estimated Swahili Whisper timings for highlighting and clip practice, pending listening review. The graded Day 13 listening audio, task IDs and answers remain separate.


## Student experience
- Curriculum games can optionally play a matching public catalog lesson song at low volume, separately from game sound effects. Learners can mute or adjust music independently from game sound effects; dialogue speech remains manually played from its own controls. Playback starts only on request; after opting in, the preference is remembered in that browser so the soundtrack can continue across chapters. The game pause control pauses music, speech and scene animation; returning to the game resumes them. Music also pauses for other media or game listening and stops on leaving the game. Game soundtrack playback is not workbook listening credit or assessment.
- A1 English toggle defaults on when a matching published translation exists; A2/B1 defaults off. German remains primary.
- Translation does not invoke a paid model during playback.
- Music is optional/ungraded in workbooks. Lyric display must not affect timers, answers, marks or Submit.
- Background playback, next song and shuffle are separate media/OS behaviors and require player regression testing.

See [music publishing](../music-publishing.md) and [public music architecture](../public-falowen-music.md). These older files contain dated examples; current code and the precise track key take precedence.

## Live library audit — 2 November 2026

A read-only audit of `/api/music-library` and each returned track's
`/api/music-lyrics` response found 65 discoverable course recordings:
16 with complete cues, 8 with published German lyrics but no cues, and
41 without a published recording transcript. The last group uses 40 course
drafts where resolvable; A1 Day 16 has two candidate drafts and no unambiguous
fallback. These counts exclude the two separately catalogued motivation songs.

All 26 bundled recording packs already have matching English. Separately
labelled English now covers all 40 resolvable live course drafts (39 additions),
bound to the observed MP3 key, level/day, assignment, draft title and every
displayed German line. This does not approve the drafts as recording text or
give them line timing. Changes to the German draft must invalidate its English.

The eight untimed published packs still need real-audio alignment and listening
review: A1 Days 2, 3, 4, 21; A2 Days 8, 17, 23, 24. Keep them untimed until that
work is completed; scrolling a page by duration does not synchronize lyrics.
The remaining estimated packs also need listening review before exact timing
can be claimed. Audio downloads were unavailable in the audit environment,
so no cue boundaries, MP3 fingerprints or lyric approval states were changed.

Validation: translation contracts and the public-player DOM matrix check
English visibility, unchanged draft labels and the absence of fabricated
click-to-seek cues for untimed drafts. They do not verify acoustic alignment.

## Follow behaviour — 2 November 2026

Follow now uses only complete, text-matched cue intervals. Untimed lyrics stay
at the listener's manual reading position; the duration-based approximate page
scroll has been removed. The control is disabled with “Line highlighting
unavailable” until matching timestamps are published. Timed recordings retain
per-line highlighting, seeking, instrumental gaps and repeat behaviour.
B1 Day 2 `Freundschaft am Fluss.mp3` currently has no published recording lyric
pack: removing page scroll does not supply its missing acoustic alignment.

## Full-library acoustic timing — 2 November 2026

The one-time six-shard CPU batch in PR 3328 transcribed all 48 remaining
untimed public course MP3s with Whisper small German word timestamps. Its
review artifacts retain the raw words, recording SHA-256, duration and match
results. There are no paid AI requests or playback-time transcription jobs.

`estimated-timings.json` is separate from approved recording text and the
original songwriting drafts. Twenty-three recordings pass the unchanged
70% overall / 45% weakest-line text-match gates. Twenty-five use separately
labelled **automatic transcript drafts**, grouped directly from the recognizer's
positive-duration word windows; unrelated saved words are never assigned
invented times. Automatic words may contain recognition errors and need teacher
listening review. Their original lyric files and translations remain intact;
old English translations are not attached to different automatic German words.

The lyrics API preserves reviewed sidecar and already-timed pack precedence,
validates fingerprints and cue boundaries, and exposes estimate/draft metadata.
An untimed sidecar only reuses estimates when its German lines match exactly.
Automatic transcript text and time windows are validated against their stored
word evidence. Unverified transcript drafts do not authorize recording quizzes.

All 65 currently discovered course recordings now have complete cue packs
(the existing 17 plus 48 new estimates). `class-timings.json` also supplies
word-derived transcript drafts for the two catalogued motivation recordings,
bound to their exact catalog ID and public audio URL. `timing-coverage.json`
records the 67-song audit scope. New or replaced MP3s require a new acoustic
run; the saved fingerprint is not a live per-listen audio checksum.

The player highlights a single active line, leaves instrumental gaps clear,
and labels estimates and automatic transcripts. It never returns to scrolling
lyrics by track-duration percentage. All generated wording/timings remain
unverified until listening review; this is timing coverage, not certification.

## Admin catalog access — 2 November 2026

The public music-library endpoint uses credential-free `Access-Control-Allow-Origin: *`
for its public-song catalog. Its CORS header is identical for all callers, so shared
CDN responses work for Music and Admin without an origin-specific cached header. This lets Admin Lyrics Video Studio
select published recordings and request their existing recording-specific lyrics
and cues. It does not change private audio discovery or approve estimated timing.

## Path-based video translations — 2 November 2026

The music-lyrics API includes `englishTranslation` when the shared translation
registry contains the exact MP3 object key and every returned German sung line
matches in order. It contains `source` and `{de,en}` lines. Course-draft English
remains labeled and is only attached to matching reference text, never to a
different automatic transcript. Display titles do not identify translations.
The Admin video exporter consumes this metadata; no playback-time AI call is
added. Missing translations stay unavailable and can be entered manually.

Published video exports request `download=1` on the existing public music audio
API. It streams only the validated public music track, with a 40 MB limit and
30-second upstream timeout, so the browser need not read a signed R2 redirect.
Normal audio playback still redirects. Uploaded local audio remains local.
Export network failures now identify the MP3 download stage.

## Public music sharing and art — 3 November 2026

The public player offers platform choices and native device sharing, with a copyable song URL. `/song/<track-id>` serves recording-specific social preview metadata and the same listening room. The artwork manifest and credited local photography cover all 67 audited releases, with a default for new public recordings. These display changes do not approve lyrics, cues, translations or audio, and do not change assessment or music discovery. See [public music architecture](../public-falowen-music.md) for source ownership and checks.

## Private B1 Day 26 classroom audio — 4 November 2026

The Admin travel-problems listening activity uses the teacher-uploaded
`a2/day-26/reiseprobleme-und-losungen.mp3` object. Despite the storage prefix,
the exact allowlist triple is B1, day 26 and that key. The existing staff-only
classroom signer serves it on demand; anonymous/student requests, other levels,
days and objects remain rejected. It is not a public music recording and does
not change the graded workbook Hören. Admin owns the five supplied classroom
questions (B, A, C, A, B) in `b1Day26Listening.js`.

## Workbook player and Music-first navigation — 4 November 2026

A2/B1 workbook Music appears first and is the standard workbook opening tab;
explicit section links remain authoritative. A1 keeps Overview first and Music
next. Legacy references/ref keys remain valid and Submit stays last. Music is
optional and does not start the timed assignment or change required sections.
The player reuses published artwork and song stories, a single on-demand audio
element, and an in-page lyric-video view. The video advances only with complete
recording-matched cues, respects instrumental gaps, and labels estimates and
automatic transcripts. Without valid cues it offers a manual lyric sheet. No
playback-time AI, generated audio or new persistence is introduced.

## A2 Day 1 audio-derived refinement — 4 November 2026

The teacher-supplied 158.4-second `Ein nettes Gespräch.mp3` matches the approved
recording SHA-256. Offline Whisper small German word alignment matched 97.7%
of expected words (weakest line 81.8%). All 28 approved lines and repeated
choruses remain unchanged. The new pack lives in `estimated-timings.json`,
with recognized word evidence, and remains estimated pending listening review.
For example, the first chorus starts at 30.22 seconds in the word-aligned
estimate, replacing the coarse 38.18-second window.
The API prefers this refinement only over an estimated approved pack with the
same fingerprint. Reviewed bundled cues and owner-reviewed R2 sidecars retain
precedence. No audio upload, paid transcription or runtime AI work is added.

## A2 Day 21 transcript English — 4 November 2026

The current Endlich Wochenende player uses an automatic transcript whose words
differ from the saved songwriting draft. A separate `transcripts` translation
entry now binds English to its exact MP3 key, SHA-256 and all 41 displayed
German lines. Unclear recognition is marked rather than silently corrected.
The public player, workbook and lyrics API expose it as automatic-transcript
English; existing German words, cues and approval states are unchanged.

## A2 Day 23 English (6 November 2026)

`Fahrrad zur Schule.mp3` now has English for all 36 displayed automatic
transcript lines. The translation is stored separately from owner-reviewed
recording lyrics and bound to the exact object key, German lines and recording
SHA-256. The API, public player and Admin presenter can therefore use the same
translation without substituting the differently segmented course draft.
Automatic transcript and estimated timing labels remain in place. This change
does not correct or approve recognition errors, alter audio, or invent cues.
Regression: `node --test tests/a2-day23-lyrics-english.test.mjs`.

## Recording transcript English coverage — 7 November 2026

A fresh read-only audit of the 65 discoverable course songs found 23 automatic
German transcript packs with no matching English. Older English was attached to
studio drafts or differently segmented German lyrics, so it correctly did not
appear beside the current transcript. The other 41 lyric API responses already
included English; B1 Day 4 remained an unpublished-transcript response with its
separate translated course-draft fallback.

Added 23 assistant-authored English packs (733 lines) under `transcripts`, bound
to the exact MP3 key, recording SHA-256 and every displayed German line. Unclear
recognition and obvious transcript artefacts are explicitly marked in English.
These translate the existing automatic text; they do not correct or approve the
German, change the audio, or verify the timing. Existing English, German, cues,
fingerprints and review labels stay intact. No runtime model calls are added.

`tests/music-full-library-english.test.mjs` checks complete English on every
valid estimated recording, plus rejection after a text/fingerprint change. It
runs in the existing music-learning-room workflow. Admin slides consume the same
`music-lyrics` English response; no duplicate Admin translation pack is needed.
The 23 additions require learner deployment before they can appear live.

### B1 Day 27 classroom conversation (2026-11-08)

The Admin V2 presenter uses published B1 Day-27 music, then a separate ungraded
Lisa conversation with six classroom questions. The private recording is
`b1/day-27/umweltfreundlich-im-alltag.mp3`; it repeats twice in the supplied audio.
The existing `/api/course-media/classroom/audio-url` gateway signs only this
exact B1 / 27 / key combination for verified staff. It is not a public music
track and does not alter the learner workbook assessment or official marks.
Release this allowlist before the corresponding Admin opening configuration.

## Workbook song practice analytics — 8 November 2026

The signed-in A1/A2/B1 workbook song player and the optional lesson music card
now send bounded events to the existing Admin `/music-practice/record` API with
`source: workbook`. Only actual HTML audio playback starts a practice session.
A meaningful pause may record listening time once and an attended song ending
records completion. Frequent time updates, seeking, rendering, and opening the
Music tab do not write events. A session sends at most one start, one progress
and one completion request; there is no timer, per-second write, GA4 identity
link, automatic report refresh, new AI job or private Hören tracking.

Only authenticated non-anonymous Firebase accounts are reported. Students see
a short notice; music remains optional and ungraded. A `complete` event
requires approximately 80% of song duration to have been listened to, rather
than merely skipping near the end. Admin reads its existing bounded query on
owner tab open or explicit refresh. Deploy the Admin practice API with
`source=workbook` support before deploying the learner player.

### Staff Music Studio timing

For staff, publishing reviewed lyric timing checks the assigned Music Studio
page and the catalog language of the exact recording through Falowen Admin.
The timing sidecar still sits beside the published MP3. Deploy the Admin
Firebase authorization route before rolling out staff timing saves.

### Kiswahili A1 Day 11 · Dukani

The Music catalog and Day 11 workbook share `swahili-a1-day-11`. The teaching slide requests the same recording by its exact key. The 66 estimated line cues follow both passes of the final chorus in the supplied MP3. The recording pack also has matching English lines and a bilingual song story.

## Swahili A1 Day 12 · Angalia Kalenda

The Day 12 track opens its published lyric sheet in Falowen Music and the workbook's
Music tab. The lyrics endpoint supplies seven optional calendar exercises and
revealable answers when the public recording key and approved sung lines match.
Admin uses the same response for its Music slide. The 30-second graded Day 12
listening dialogue remains on the existing authenticated Teil 4 route. The song
follows 63 estimated line intervals derived from word timestamps for the exact
published recording. The workbook uses the same Falowen Radio embed pattern
as Days 10 and 11. Podcast follow-up activities are available on the Admin slide.

## German B2–C2 course music

B2, C1 and C2 lesson navigation includes an optional Music tab using the same
public workbook player and exact level/day music discovery as A1–B1. Music does
not affect lesson completion, marks or submissions; the existing Ref tab remains
available. The supplied C1 Day 1 “Lernen mit Verstand” song is listed using its
exact public music object key. Its supplied words are an untimed reference draft,
not a recording-verified transcript; the player labels them accordingly and
provides no line synchronization until recording-matched timing is available.

## A1 Day 17 · Berlin song

The A1 Day 17 workbook and shared music catalog use “Ich bin nach Berlin
gefahren”, at `music/a1/day-17/Auf Wiedersehen, Berlin.mp3`. The earlier
`Wo ist der Bahnhof_.mp3` is retired from public discovery and playback.
The supplied German lyrics and exact-line English are labelled as a reference
draft until checked against the R2 recording. There are no invented line cues;
line highlighting awaits an audio alignment and review. The workbook remains
optional and ungraded. Retiring the old public track does not delete its R2 object.

## A2 Day 11 · Mein Zug kommt zu spät

The A2 Day 11 workbook and Falowen Music use the public object
`music/a2/day-11/Wieder zu spät.mp3`. The previous “Mit dem Rad, mit dem Zug”
recording is retired from discovery and public playback; its historical R2
object and recording metadata are not deleted. The supplied German lyrics and
line-matched English are reference text until checked against that exact audio.
No line timestamps are asserted; highlighting awaits audio alignment and review.
Music remains optional and does not change the workbook assessment.

## English audit — 27 November 2026

The checked bundled German course catalog and the seven listed Kiswahili songs
were compared with their exact-key lyric and English packs. The C1 Day 1
“Lernen mit Verstand” reference text now has matching English for all 56 lines;
it remains untimed and unverified against the recording. B1 Day 4's existing
English reference and 17 estimated cues are now available through the same lyrics
API used by the workbook; both remain labelled as drafts. The A1 Day 21 “Bina,
tut mir leid” recording had no matching bundled lyric pack during this check.
Live R2-only additions and sidecars could not be audited from the offline build.

## C1 Day 2 · Zwischen allen Ufern

The shared catalogue identifies the C1 Day 2 recording at
`music/c1/day-02/Zwischen allen Ufern.mp3` for the Music player, workbook and
slides. The supplied object key has not been checked against live R2 here.
No recording-matched lyrics or timings were located, so this entry does not
assert lyric approval or line synchronization.

The teacher-supplied Day 2 German text and matching English are now available
as an untimed reference draft for that exact key. No cue timing or acoustic
verification is asserted; the recording must be checked before timing publication.

## A2 Day 15 · Fußball mit Freunden

The shared catalog and workbook select `music/a2/day-15/Fußball mit Freunden.mp3`. The former Kleine Momente recording is retired from public discovery and playback; its R2 object is not deleted. The teacher-supplied German and matching English are untimed reference lyrics until checked against the exact recording. No timing cues are asserted.

## C1 Day 3 · Die Quelle mit

The shared C1 Day 3 catalog and workbook use `music/c1/day-03/Die Quelle mit.mp3`. The teacher-supplied lyrics and exact-line English are untimed reference text pending verification against this recording; no line cues are claimed.

## A1 Day 22 · Ich brauche einen Termin

The shared catalog and workbook use `music/a1/day-22/Ich brauche einen Termin.mp3`. The previous `Arzttermin.mp3` is retired from public discovery and playback; its stored object remains. Supplied lyrics and matching English are untimed reference text pending recording verification.

## Public library timing audit — 28 November 2026

The production catalog, static class-song timings and dynamic discovery were
checked against the current pinned catalog. Superseded recordings hidden by
the player were excluded. Nine of the 81 songs in the resulting catalog needed
timing. The missing cues were estimated offline from the exact public MP3s and
are stored in `library-timing-estimates.json`. Reference lyrics and their
English translations follow the recording when the supplied lines match the
audio. Automatically transcribed words are shown as a draft when no reliable
reference match is available. Estimates still need listening review.

For A1 Day 22, the supplied `Ich brauche einen Termin.mp3` has the same SHA-256
as the public MP3. All 24 supplied lyric lines have estimated cue intervals,
including the repeated chorus. The German subtitle file starts at the
recording's original playback time and can be used in a video with the same
audio start.

## A2 Day 3 · Zwei Städte

Falowen Music selects `music/a2/day-03/Zwei Welten.mp3` for A2-1.3 and lists
its genre as Amapiano. The supplied file and the downloaded public recording
have identical SHA-256 fingerprints. The Hamburg and Cologne lyrics have 19
estimated line cues, including both choruses and backing vocals, with matching
English. Cue boundaries remain estimates pending listening review.

The previous `Zwei Städte.mp3` is retired from public discovery and playback
by the catalog and API.

## English for the remaining timed drafts

The English toggle now covers “Samstag um zehn”, “Bina, tut mir leid”,
and the two bilingual class songs. English follows the displayed automatic
transcript. Unclear phrases are marked for review. The translations match the
recording fingerprint and every displayed line, including repeated choruses.

## Animation mouth-cue sidecars

The existing authenticated music timing service can read the `.lipsync.json` alongside an exact public music recording for Music Studio users with permission for that recording's language. It does not generate, write, or publish mouth cues. A missing sidecar returns 404; the Admin browser independently verifies the recording SHA-256 and cue boundaries before use. Mouth timing remains a draft until manually reviewed. The service reads at most 3 MB per request and does not expose private Hören keys.

## A1 Day 9 · Mein Bester Freund

The public recording matches the supplied MP3 by SHA-256. The 28 reference
lines have estimated playback cues from German word timestamps. The English
translation still follows those same lines. The reference's empty Outro
heading remains in place. The MP3 contains additional outro vocals after the
last reference cue, so the player clears its highlight for that section.

The public Music lyrics tab uses green for nominative complements, blue for
verbs and orange for accusative objects. The active line animates at the
recording's cue, with motion disabled when the listener prefers reduced motion.

## Nine-song lyric video compilation

The compilation at `/music/lyric-videos/index.html` includes nine draft lyric videos, chapter markers and a downloadable German SRT. Five tracks use automatic captions and four use the available lyric text with draft timings.

The player uses the existing estimate registry. Two exact-text reference packs passed the acoustic gates. Five word-derived packs are labelled automatic. The other two tracks retain untimed lyrics in the player while their draft timings remain available in the compilation.


## Story-led public music discovery and now-playing navigation

The public music home shows up to three distinct randomly selected published
songs, preferring existing curated editorial stories for the selected language.
The cards use existing artwork, story text and separate Play / Lyrics & words
actions. The recommendations are discovery picks, not measured popularity
rankings. Picks remain stable during the initial dynamic library refresh.
No new artwork generation, analytics read or AI call is required.

The song detail replaces its Save song action with a direct Lyrics & words
shortcut; library favourites and existing local saves remain available.
The active song title and artwork in the persistent player open its lyric tab
without replacing the current audio source, resetting playback position or
rebuilding the queue. The lyric tab remains accessible when no text is
published and explains that limitation. Newly loaded lyrics and next-track
navigation retain the selected learning tab when available. Existing recording,
cue, translation and practice verification rules remain unchanged.

### B1 Day 3 · Wo ein Wille ist

The exact replacement MP3 `music/b1/day-03/Träume warten auf mich.mp3`
has 30 line highlights. Word timing was extracted locally with Whisper
small from that recording, then matched by line and chorus occurrence to
the teacher's text. The fingerprint and cue bounds are included; this is
an **estimate**, not a teacher-verified transcript or timing review. English
remains tied to the same German text. The public song and Admin Music slide
consume the existing lyrics API. Separately, the exact teacher-uploaded Day
3 Hören MP3 is available only via the staff classroom signer and does not
replace or regrade the learner workbook exercise.

## C1 Day 6 · Gesundheit zählt auch morgen

The Falowen Music catalogue and the optional C1 Day 6 workbook Music tab
use `music/c1/day-06/Gesundheit zählt auch morgen.mp3`. Its 21 lyric lines
match the teacher's supplied text and the MP3's embedded lyrics. They are
shown as an untimed reference: the metadata match does not verify sung word
timing. Admin uses the same recording for its optional music slide.
Workbook Hören, answers, and grading do not change.

## C1 Day 7 · Reis mit Maß

Falowen Music and the optional workbook Music tab select
`music/c1/day-07/Reis mit Maß.mp3`. The 18 lyric lines match the
teacher's supplied text and the MP3's embedded lyrics. They are an untimed
reference until the sung words and timings are reviewed. The Admin presenter
uses the same optional song without changing the workbook Hören or grading.

## Workbook recording audit, 27 December 2026

The public catalogue and discovery audit found 96 active workbook recordings.
Eight lacked usable cues. B1 Day 9 uses the original Falowen Organ Mix project
text and C1 Day 8 uses the uploaded MP3's embedded lyrics. A1 Day 8, B2 Days
1 and 2 and C1 Days 6, 7 and 9 retain the existing studio references.

`workbook-timing-estimates.json` contains offline Whisper German word timing
estimates for these eight uploads. Coverage measures matching normalized
characters in chronological order to accommodate German compound words.
Each cue uses the first and last matched word in that line. Recording keys,
SHA-256 fingerprints, durations and the existing overlap and text checks
apply. These are estimates pending listening review. A1 Day 8 has two
unresolved backing lines and B2 Day 1 has two unresolved intro lines.
The complete workbook sheet keeps those lines for reading. The synchronized
version skips them, mapping the remaining cues to their original row numbers.
A change to either matched or skipped words invalidates the estimate.
German and Kiswahili lyric sheets now follow the same active line as the video.
No audio files, classroom listening or grading rules changed.
