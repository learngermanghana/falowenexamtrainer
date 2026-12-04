# Falowen sound and confirmation feedback audit

## Findings

| Surface | Finding | Change |
| --- | --- | --- |
| German and Kiswahili lesson games | The game engine initialized Web Audio lazily, but had no page lifecycle recovery or single-cue output. | All existing game actions keep their current API and use a shared synthesizer and mute preference. Object selection, acceptable answers, retries, progress and mission completion have distinct short cues. |
| Course workbooks | Text editing had no cue. The existing notification engine owned a separate context and ignored the existing game mute. | Trusted text edits on workbook routes use a short, rate-limited cue. The shared activity navigation exposes the existing preference. Existing confirmation sounds and explicit practice checks use the shared engine. |
| Async work and grading feedback | Delayed results often ran outside the original click. The notification engine only attempted recovery for a suspended context. | Create or resume the shared context during trusted keyboard, click or touch activation. Retry recovery when the page becomes visible or focused and on page restore. Keep at most one fresh pending cue and discard it on hide or mute. |
| Success toasts | The supported toast variants showed text with no shared entry animation. Learner feedback could overlap game effects. | Use a short shared confirmation animation and a visible check mark. Keep the text in a polite live region and skip animation under reduced motion. Higher-priority cues preempt less important effects. |
| Admin classroom games | The Admin engine scheduled before resume resolved and had no object or evidence cue. | Port the engine and cue categories. Retain the same classroom controls and progress behavior. Admin application toasts share the visual cue. |

Typing cues cover trusted text entry and backspace in course workbooks and game frames. Sensitive inputs, composition, paste, and programmatic edits do not trigger a cue. Existing assessed results, scoring and notifications keep their existing timing and data. The engine stops effects for active local narration and audible media. It does not override hardware silent mode or playback policies.

## Platform comparison and verification

Production build 980133c serves a standalone manifest and the same website JavaScript bundle. The missing typing path is visible in source across browsers. A blocked or interrupted audio context is a second plausible cause of missing effects after reopening on iPhone. The previous code did not recover the context on foreground events. A later trusted interaction can replace one context whose resume promise remains stalled. The [WebKit Home Screen audio issue](https://bugs.webkit.org/show_bug.cgi?id=291892) also describes silence after resume in some installed apps. Falowen’s specific device failure remains unverified.

| Target | Verification |
| --- | --- |
| Desktop Chromium | Browser tests feed the native Web Audio destination, measure non-silent PCM, and check typing, delayed confirmation, object interaction, correct and retry cues, completion, mute persistence and suspension recovery. |
| Android-shaped Chromium | The same assertions run with a Pixel viewport and browser-emulated touch. |
| Safari-family WebKit | Browser CI includes desktop and iPhone viewport WebKit profiles. Linux WebKit does not model the installed iPhone app or its hardware audio session. |
| Installed iPhone PWA | The test environment has no physical iPhone. The interrupted-state path is covered by a unit test and native suspend/return is covered by browser tests. Hardware playback, lock-screen interruption and installed-app recovery are pending. |
| Physical Android and desktop speakers | The tests measure native browser output samples upstream of the device. Physical speakers and device output routing are pending. |

Sources for browser behavior include [MDN’s Web Audio context state reference](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state) and [Chrome’s autoplay policy](https://developer.chrome.com/blog/autoplay/#web_audio).

For device verification, use a build containing the patch. On iPhone, repeat these steps from Safari and from the Home Screen app. On Android, repeat them in Chrome and the installed app if available.

1. Open a workbook and type into an answer field after tapping it. Confirm a short, quiet tick. Save and confirm that a delayed success cue and visual confirmation appear once.
2. Open a game. Select an object, try an incorrect answer, then answer correctly and complete the mission. Confirm the distinct sounds without overlap. Start narration or music and confirm effects do not interrupt it.
3. Return to the app after switching away or locking the phone. Confirm the next intentional tap or edit plays a fresh cue, with no replay of the earlier cue.
4. Mute effects in the game and reload or reopen. Confirm the workbook preference agrees and the visual confirmations still work. Repeat with reduced motion and with normal device volume and silent-mode settings recorded.

Run the focused PCM tests with npm test -- sound.spec.js in web/browser-tests. For WebKit, install the Playwright browsers and set FALOWEN_TEST_WEBKIT=1.
