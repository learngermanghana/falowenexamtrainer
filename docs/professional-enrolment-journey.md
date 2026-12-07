# Professional enrolment journey
- Signup opens selected-industry checkout; legacy courseId URLs still work.
- Payment uses the existing verified Paystack grant and 365-day term. No free trial, new payment provider or automatic renewal.
- Callback opens the selected dashboard only after server verification and active published access.
- Professional welcome email is attempted after verified payment, never signup. It uses an existing order's welcomeStatus and a reference-idempotent Apps Script receiver; failure does not revoke access. No scheduled job or new listener. Admin can retry a failed or unconfigured message.
- Deploy apps-script/professional-welcome-mailer.gs as a separate Google Apps Script Web App, run as owner, set PROFESSIONAL_MAILER_TOKEN in Script Properties and set matching PROFESSIONAL_MAILER_URL and PROFESSIONAL_MAILER_TOKEN in the payment API environment. Do not expose these to the browser. Until configured the order records not_configured.
- Admin enrolment list requires the courses collection-group composite index in firestore.indexes.json. It paginates 25 rows, reads canonical grants, orders and graded results, and hides deleted accounts. No direct client write or access-policy change.
- Production checks: configure the mailer, deploy index and payment API and both web apps, then verify one controlled checkout and one email delivery. No payment or live mail was triggered during implementation.
