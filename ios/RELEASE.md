# Falowen iPhone release

## English listing draft

**Name** — Falowen

**Subtitle** — Learn German and Kiswahili

**Keywords** — swahili,deutsch,vocabulary,speaking,listening,grammar,exam,practice,pronunciation,stories

**Category** — Education

**Description**

Practise German and Kiswahili with short lessons, stories and songs. Follow Lukas through everyday conversations in German, or try your first greetings in Kiswahili.

Listen to a passage, check what you understood and practise speaking out loud. Use Mic check to record a short answer privately and play it back before starting an assignment. Close Mic check to discard the recording.

Explore German exam practice or sign in to continue your course. Available lessons and assignments depend on your enrolment. Campus requires an internet connection.

[Support](https://www.falowen.app/help) · [Privacy](https://www.falowen.app/privacy-policy)

## Internal beta

Use a dedicated test account. Check email sign-in, return after relaunch, German and Kiswahili assignments, microphone denied and granted, music, headphones, games and back navigation. Try a fictional phone number. Compare the Day 4 preview to the score input. Report device model, iOS version and steps without including student data.

1. After Apple activation register the explicit ID app.falowen.student. Create the iOS record in App Store Connect with primary language English and SKU FALOWEN-IOS-001 if available.
2. Protect the GitHub testflight environment for main only. Set APPLE_TEAM_ID, ASC_KEY_ID and ASC_ISSUER_ID as environment variables and ASC_PRIVATE_KEY as a multiline environment secret containing an authorized team API key. Keep credentials out of source, messages and logs. Verify automatic signing and cloud signing access.
3. After merge manually run iOS beta on main. Inspect the four Falowen-screenshots candidates for loading states, cropping, staging material and personal information. Select genuine in-use screens only. Check the public website matches the intended release.
4. Only after owner authorization run Falowen private TestFlight on the same main SHA with UPLOAD-INTERNAL. This uploads an internal build and cannot submit a public release. Check processing, export compliance and internal testers in App Store Connect. If signing fails, inspect Apple team access before retrying.
5. A public release needs a separate distribution build. Do not change the internal-only workflow to publish.

## Review blockers

- The app uses the live website. Audit all sign-up, trial, book, course and exam checkout routes, including redirects and external links. Disable unapproved digital purchase paths in the iOS experience or implement StoreKit before public distribution. Verify one-to-many classes separately from individual tutoring. No Apple payment exemption assumed.
- Test More → Account deletion options with a disposable account. Verify reauthentication, recovery period, cancellation and final removal. The menu itself does not delete an account.
- Compare the privacy policy to actual Firebase, analytics, AI, recording and payment data flows. Verify explicit consent before sending personal information to third-party AI. Distinguish local Mic check from uploaded coursework. Complete privacy labels and verify any required API declarations against the signed archive.
- Verify external login providers in WebKit, review Sign in with Apple applicability, and provide review credentials separately. Evaluate native functionality under guideline 4.2.
- Check the icon on device. The opaque 1024 export derives from the existing 512 logo. Verify launch appearance and screenshots on a physical device.
- Investigate existing shared web test failures independently of the no-new-failures comparison.

[Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/)
