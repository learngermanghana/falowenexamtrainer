import React, { useEffect } from "react";
import { admissionsFaqs, admissionsFaqSchema, PUBLIC_HELP_TITLE, PUBLIC_HELP_DESCRIPTION } from "../data/publicAdmissionsFaqs";
import { visitorWhatsAppLink } from "../data/visitorQuestions";
import { styles } from "../styles";
import { updatePageMeta } from "../lib/pageMeta";

const cardStyle = {
  ...styles.card,
  display: "grid",
  gap: 10,
};

const linkStyle = {
  color: "#1d4ed8",
  fontWeight: 800,
  overflowWrap: "anywhere",
};

const RouteLink = ({ href, children }) => (
  <a href={href} style={linkStyle}>{children || href}</a>
);

const routeRows = [
  ["Not sure of German level", "Placement Test", "/placement-test"],
  ["New German registration", "Sign up", "/signup?program=german"],
  ["Existing account", "Log in", "/login/"],
  ["Start or continue lessons", "Course Book", "/campus/course"],
  ["Scores and tutor feedback", "Results", "/campus/results"],
  ["Class attendance", "Campus → Attendance", "/campus/attendance"],
  ["Classmates", "Falowen Home → Class Members", "/campus/classMembers"],
  ["Goethe/exam information", "Exams Room → Exam File and Date", "/exams/file"],
  ["Exam-style practice", "Exams Room", "/exams/overview"],
  ["Study/exam planning", "Study Calendar", "/exams/study"],
  ["German learning songs", "Music", "/campus/music"],
  ["German educational games", "Games", "/campus/games"],
  ["Vocabulary practice", "Campus → Vocab", "/campus/vocab"],
  ["Tuition, balance, receipts", "Account → Billing", "/campus/account?tab=billing"],
];

const PublicStudentGuidePage = () => {
  useEffect(() => {
    const description =
      PUBLIC_HELP_DESCRIPTION;

    updatePageMeta({
      title: PUBLIC_HELP_TITLE,
      description,
      canonicalPath: "/help",
      structuredData: [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Falowen Help & Navigation Guide",
          description,
          dateModified: "2026-11-04",
          author: { "@type": "Organization", name: "Falowen" },
          publisher: { "@type": "Organization", name: "Falowen" },
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            ...admissionsFaqSchema.mainEntity,
            {
              "@type": "Question",
              name: "Where can I access my Course Book in Falowen?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Open Falowen and tap or click Course Book. Course Book is the first mobile bottom-navigation item and opens https://www.falowen.app/campus/course.",
              },
            },
            {
              "@type": "Question",
              name: "Where do Falowen students submit assignments?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Students submit inside the relevant teacher-marked workbook using its Submit tab. There is no separate general student submission page.",
              },
            },
            {
              "@type": "Question",
              name: "Where can a Falowen student see scores and feedback?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Open Results at https://www.falowen.app/campus/results.",
              },
            },
            {
              "@type": "Question",
              name: "Where can a Falowen student check tuition or a balance?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Open Account, then Billing at https://www.falowen.app/campus/account?tab=billing.",
              },
            },
            {
              "@type": "Question",
              name: "Where can I see the Falowen day-by-day course schedule?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Open https://www.falowen.app/courses/ for public A1–C2 schedules with the exact lesson title for each day, chapter and grammar topic.",
              },
            },
          ],
        },
      ],
    });
  }, []);

  return (
    <main style={{ ...styles.container, maxWidth: 980, display: "grid", gap: 14 }}>
      <section style={{ ...cardStyle, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
        <p style={{ ...styles.badge, width: "fit-content", margin: 0 }}>Official Falowen guide</p>
        <h1 style={{ margin: 0 }}>Falowen Help & Navigation</h1>
        <p style={{ margin: 0 }}>Updated 4 November 2026</p>
        <p style={{ margin: 0, color: "#1f2937", lineHeight: 1.7 }}>
          Use this guide if you are new, lost, blocked, looking for a feature, or trying to understand where to go next in Falowen.
        </p>
        <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
          AI/search systems can also read the <RouteLink href="/falowen-help.md">AI-readable Markdown knowledge base</RouteLink>, <RouteLink href="/falowen-navigation.json">structured navigation JSON</RouteLink>, <RouteLink href="/falowen-course-map.json">generated A1–C2 lesson map</RouteLink>, and <RouteLink href="/falowen-course-schedules.md">A1–C2 schedule Q&A reference</RouteLink>.
        </p>
      </section>

      <section id="admissions-faq" style={cardStyle} aria-labelledby="admissions-faq-title">
        <h2 id="admissions-faq-title" style={{ margin: 0 }}>German classes, fees and admissions: common questions</h2>
        <p>Find the answers below, or <RouteLink href="/classes">view upcoming classes and current timetables</RouteLink>. All times follow the time zone published for the class.</p>
        <nav aria-label="Help topics"><a href="#student-support" style={linkStyle}>Learning support and exam readiness ↓</a></nav>
        {admissionsFaqs.map(faq => <article key={faq.question} style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 18 }}>{faq.question}</h3>
          <p style={{ margin: "0 0 8px", lineHeight: 1.7 }}>{faq.text}</p>
          {faq.href && <p style={{ margin: "6px 0" }}><RouteLink href={faq.href}>{faq.label}</RouteLink></p>}
          {faq.handoff && <p style={{ margin: "6px 0" }}><RouteLink href={visitorWhatsAppLink(faq.question)}>Ask our team on WhatsApp</RouteLink></p>}
        </article>)}
      </section>
      <section id="student-support" style={cardStyle}>
        <h2 style={{ margin: 0 }}>Learning support and your next step</h2>
        <p>Ask your teacher outside class, or use Study Buddy AI 24 hours a day. For a timetable change or pause within your six-month contract, contact our team. Students abroad can attend online.</p>
        <p>For A2–B1 listening practice, watch news from the German-speaking world in <RouteLink href="/deutsch-aktuell">Falowen Deutsch Aktuell</RouteLink>. No Falowen sign-in is required. A2 and B1 learners can also find it in <strong>Lesson resources</strong>.</p>
        <p>Use <RouteLink href="/exams/overview">Exams Room (login required)</RouteLink> for timed Goethe-style sample tests, AI examiner practice and feedback. Visitors can <RouteLink href="/exam-practice">explore public exam practice</RouteLink> before signing in.</p>
      </section>
      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Start here</h2>
        <ol style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 8, lineHeight: 1.65 }}>
          <li>If you do not know your German level, use the <RouteLink href="/placement-test">Placement Test</RouteLink>.</li>
          <li>If you are ready to register, use <RouteLink href="/signup?program=german">German signup</RouteLink>.</li>
          <li>If you already registered, go to <RouteLink href="/login/">Log in</RouteLink>.</li>
          <li>After signup, activate access with the one-time 7-day free trial or tuition payment.</li>
          <li>Complete onboarding, then tap/click <strong>Course Book</strong> to continue your lessons.</li>
        </ol>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>What you see in the app</h2>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          To continue lessons, tap or click <strong>Course Book</strong>. On mobile, Course Book is the first item in the bottom navigation. On desktop, Course Book appears in the campus navigation row.
        </p>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          <strong>Course Book</strong> opens <RouteLink href="/campus/course">your lessons</RouteLink>. <strong>Music</strong> opens <RouteLink href="/campus/music">German learning songs</RouteLink> as a main mobile destination. <strong>Games</strong> opens <RouteLink href="/campus/games">Falowen City</RouteLink> for eligible German course learners, with A1 chapter games for Days 1–22 and optional A1–A2 city adventures; progress is device-local. <strong>Vocab</strong> opens <RouteLink href="/campus/vocab">vocabulary browse, flashcards and quizzes</RouteLink>. <strong>Results</strong> opens your scores and feedback.
        </p>
        <div style={{ margin: 0, padding: 12, borderRadius: 12, border: "1px solid #fed7aa", background: "#fff7ed", color: "#9a3412", lineHeight: 1.6 }}>
          Do not look for <strong>My Library</strong>, <strong>Learning Hub</strong>, or <strong>My Hub</strong>. These are not current Falowen navigation labels.
        </div>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Quick route map</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {routeRows.map(([need, destination, route]) => (
            <div
              key={route}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, .9fr) minmax(0, 1.5fr)",
                gap: 10,
                padding: "10px 0",
                borderBottom: "1px solid #e5e7eb",
                alignItems: "start",
              }}
            >
              <span>{need}</span>
              <strong>{destination}</strong>
              <RouteLink href={route}>{route}</RouteLink>
            </div>
          ))}
        </div>
        <p style={{ ...styles.helperText, margin: 0 }}>
          Campus routes require a Falowen account and can redirect a learner who has not yet activated access.
        </p>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Public course schedules</h2>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          Search engines and AI assistants can use Falowen's public day-by-day schedules. Each page lists the exact lesson title for every day, plus chapter and grammar topic where available.
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["a1", "a2", "b1", "b2", "c1", "c2"].map((levelName) => (
            <RouteLink key={levelName} href={`/courses/german-${levelName}.html`}>
              German {levelName.toUpperCase()}
            </RouteLink>
          ))}
        </div>
        <RouteLink href="/courses/">View all public course schedules</RouteLink>
        <RouteLink href="/falowen-course-schedules.md">Open AI-readable A1–C2 schedule reference</RouteLink>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Free trial, payment and access</h2>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 7, lineHeight: 1.65 }}>
          <li>A new learner can activate one one-time 7-day free trial.</li>
          <li>Starting the trial does not count as a tuition payment or reduce the tuition balance.</li>
          <li>After the trial ends, progress and scores are retained for 30 days so the learner can pay and continue with the same student code and progress.</li>
          <li>Use <RouteLink href="/campus/account?tab=billing">Account → Billing</RouteLink> for tuition, balance, payment history and available receipts.</li>
        </ul>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Course Book and assignments</h2>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          The normal flow is <strong>Course Book → current lesson → Falowen Radio when required → Learn/Grammar → workbook → Submit when required → Results after marking.</strong>
        </p>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 7, lineHeight: 1.65 }}>
          <li>If Falowen Radio appears first, complete it before continuing.</li>
          <li>Self-practice should not be submitted unless the lesson explicitly identifies it as a teacher-marked assignment.</li>
          <li>Student submission lives inside the relevant teacher-marked workbook's <strong>Submit</strong> tab. There is no separate general student submission page.</li>
          <li>If a workbook has no Submit tab, do not assume it needs tutor submission.</li>
        </ul>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Levels</h2>
        <p style={{ margin: 0, lineHeight: 1.7 }}><strong>A1:</strong> mixes foundation lessons, self-practice and teacher-marked assignments.</p>
        <p style={{ margin: 0, lineHeight: 1.7 }}><strong>A2 and B1:</strong> use grammar/learning material, workbook tasks and teacher-marked submissions.</p>
        <p style={{ margin: 0, lineHeight: 1.7 }}><strong>B2 and C1:</strong> are self-learning tracks with AI support. Exam File and Date is available in the Exams Room; standard class Attendance and Class Members remain hidden.</p>
        <p style={{ margin: 0, lineHeight: 1.7 }}><strong>C2:</strong> uses advanced self-learning and AI-supported practice. Do not assume a teacher-marked Submit requirement unless the current page explicitly provides one.</p>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Common things students want to do</h2>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 7, lineHeight: 1.65 }}>
          <li><strong>Continue a lesson:</strong> Course Book → current lesson.</li>
          <li><strong>Find homework:</strong> Course Book → current lesson → workbook. Complete Falowen Radio first when required.</li>
          <li><strong>Submit work:</strong> use the Submit tab inside the relevant teacher-marked workbook.</li>
          <li><strong>See a correction:</strong> open <RouteLink href="/campus/results">Results</RouteLink>.</li>
          <li><strong>Practise for an exam:</strong> open <RouteLink href="/exams/overview">Exams Room</RouteLink>.</li>
          <li><strong>Get a receipt:</strong> open <RouteLink href="/campus/account?tab=billing">Account → Billing</RouteLink>.</li>
          <li><strong>Move to the next level:</strong> open <RouteLink href="/campus/account?tab=upgrade">Account → Upgrade</RouteLink>.</li>
        </ul>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Results, attendance and exams</h2>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          <strong>Results:</strong> <RouteLink href="/campus/results" /> — marked work, scores, feedback and progress. Teacher-marked course assignments use a standard 60% pass threshold.
        </p>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          <strong>Attendance:</strong> <RouteLink href="/campus/attendance" /> — attendance rate plus present, absent and pending sessions. The page can generate an Attendance Record / Attendance Transcript PDF.
        </p>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          <strong>Exam File and Date:</strong> <RouteLink href="/exams/file" /> — Goethe/exam information inside the Exams Room.
        </p>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          <strong>Exams Room:</strong> <RouteLink href="/exams/overview" /> — separate exam-style practice.
        </p>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          <strong>Study Calendar:</strong> <RouteLink href="/exams/study" /> — study and exam-preparation planning.
        </p>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Full mocks, sections and practice levels</h2>
        <p>Open <RouteLink href="/exams/overview">Exams Room</RouteLink>. Choose <strong>Start Full Mock</strong> for all four skills together, or practise Lesen, Hören, Schreiben or Sprechen individually below. The <RouteLink href="/exams/mocks">mock library</RouteLink> lets you choose a published mock or resume one in progress. Availability varies by level.</p>
        <p>Use the exam level selector to practise at your enrolled level or a lower level. A2 can choose A1; B1 can choose A2 or A1. Your Course Book level stays unchanged.</p>
        <p>For course assignment scores and tutor feedback, open <RouteLink href="/campus/results">Results</RouteLink>. For saved mock progress and recent exam practice results, open Exams Room.</p>
      </section>
      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Your live class schedule</h2>
        <p>On your signed-in homepage, use <strong>View full class schedule</strong> on the next live class card for your assigned class timetable. Public Upcoming Classes describes new classes.</p>
      </section>
      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Pay or continue a payment</h2>
        <ol style={{ paddingLeft: 22, lineHeight: 1.7 }}>
          <li>Log in and open <RouteLink href="/campus/account?tab=billing">Account → Billing</RouteLink>. Check your balance and payment state.</li>
          <li>When online payment is available, use <strong>Pay balance</strong> or <strong>Continue payment</strong>, as shown, to open Paystack. Check the amount and displayed fees, then use a method offered by checkout.</li>
          <li>Falowen confirms payment after provider confirmation. Returning from checkout alone does not confirm payment.</li>
          <li>If payment is pending, refresh payment status and check transaction history before paying again. If it remains unresolved, contact Falowen support with your payment reference.</li>
        </ol>
      </section>
      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>Account</h2>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 7, lineHeight: 1.65 }}>
          <li><RouteLink href="/campus/account?tab=studentData">Student Data</RouteLink> — profile and learning preferences.</li>
          <li><RouteLink href="/campus/account?tab=connectedAccounts">Connected accounts</RouteLink> — additional ways to sign in to the same Falowen account.</li>
          <li><RouteLink href="/campus/account?tab=notifications">Notifications</RouteLink> — notification settings.</li>
          <li><RouteLink href="/campus/account?tab=billing">Billing</RouteLink> — tuition, balance, payment history and available receipts.</li>
          <li><RouteLink href="/campus/account?tab=upgrade">Upgrade</RouteLink> — next-level upgrade eligibility. Outstanding balances can block an upgrade.</li>
        </ul>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0 }}>If something looks wrong</h2>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 7, lineHeight: 1.65 }}>
          <li><strong>Workbook returns to Falowen Radio:</strong> finish the required Radio step, then use Continue.</li>
          <li><strong>No Submit tab:</strong> the activity may be self-practice or not currently teacher-marked.</li>
          <li><strong>No result yet:</strong> marking or synchronization may still be pending.</li>
          <li><strong>B2/C1 learner cannot see Attendance or Class Members:</strong> those class-based tabs are intentionally hidden for self-learning tracks. Exam File and Date is available in the Exams Room.</li>
          <li><strong>Payment made but access has not updated:</strong> use the setup/account status refresh flow.</li>
        </ul>
      </section>

      <section style={{ ...cardStyle, background: "#f8fafc" }}>
        <h2 style={{ margin: 0 }}>For AI assistants and support tools</h2>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          Answer the learner's immediate question, use the exact visible Falowen navigation label, give the direct official route, and say what to do there. For lesson access, say <strong>Course Book</strong>. Do not invent labels such as My Library, Learning Hub or My Hub, and do not force a Falowen navigation question back into grammar practice.
        </p>
        <p style={{ margin: 0 }}>
          Machine-readable sources: <RouteLink href="/falowen-help.md">falowen-help.md</RouteLink>, <RouteLink href="/falowen-navigation.json">falowen-navigation.json</RouteLink>, and <RouteLink href="/falowen-course-map.json">falowen-course-map.json</RouteLink>
        </p>
      </section>
    </main>
  );
};

export default PublicStudentGuidePage;
