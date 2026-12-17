import React, { useEffect, useState } from "react";
import { loadPublicClasses } from "../services/publicClassCatalogService";
import "./FalowenClassroomHome.css";

const PHOTO_ROOT = "/classes/classroom/";
const PHOTOS = {
  main: "falowen-class-hero.webp",
  mainSmall: "falowen-class-hero-720.webp",
  group: "falowen-class-group.webp",
  room: "falowen-classroom-awoshie.jpg",
  study: "falowen-classroom-study.webp",
  online: "falowen-live-german.webp",
  lesson: "lesson-design-preview.webp",
};
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LINKS = ["/placement-test", "https://music.falowen.app/", "/games", "/exam-practice", "/books", "/learn-german-with-chatgpt"];
const SYMBOLS = ["≡", "♫", "◇", "✓", "▤", "✧"];

const COPY = {
  en: {
    nav: ["Courses", "Learning tools"],
    eyebrow: "Language education in Accra & online",
    headline: ["Learn German.", "Learn Swahili.", "Grow with Falowen."],
    intro: "Join German classes in Accra or online. Learn German and Kiswahili with structured digital lessons, music and interactive practice in the Falowen app.",
    trial: "Start 7-day free trial", classes: "View upcoming classes", reviews: "Google reviews",
    location: "Learn together in Accra", gallery: ["Learners studying together at the academy", "Classroom group learning", "Academy classroom"],
    quick: [["German A1–C2", "Beginner to advanced"], ["Kiswahili A1", "Online course book"], ["Live & self-paced", "Learn on your schedule"]],
    next: "Find your next class", intake: "Next intake",
    modeHeading: "Choose how you learn.", modeIntro: "One academy, four ways to build your language skills.", explore: "Explore learning options",
    modes: [
      ["In-person classes", "Learn with your teacher and fellow students in our classroom in Accra.", "Find a class", "Awoshie, Accra", "Learners working together in the classroom"],
      ["Live online classes", "Join interactive lessons, practise speaking and get guidance from your tutor wherever you are.", "See online classes", "Online lesson", "An interactive online German lesson"],
      ["Hybrid classes", "Switch between the Awoshie classroom and live online sessions in a hybrid class.", "See hybrid classes", "Classroom and online", "A group of learners in the academy classroom"],
      ["Self-paced learning", "Study with recorded lectures, guided workbooks and practice at your own pace. No live classes in the self-study track.", "Start learning", "Lesson design preview", "Redesigned example of a Falowen speaking lesson"],
    ],
    programHeading: "Find your language.", programIntro: "Start at your level and build practical confidence.",
    german: ["German courses", "Structured German learning from A1 to C2, exam preparation and teacher support.", "Explore German classes"],
    swahili: ["Learn Kiswahili", "Build your foundation with the online A1 course book, listening, reading and speaking practice.", "Explore Kiswahili"],
    resourceHeading: "Explore Falowen.", resourceIntro: "Music, games, course books, exam preparation and AI support.", placementLanguage: "Choose test language", placementLanguages: ["German", "Kiswahili"],
    resources: [["Placement test", "Find your language level"], ["Music", "Learn through songs & lyrics"], ["Story adventures", "Practise with Lukas"], ["Exam practice", "Goethe & ÖSD preparation"], ["Books & workbooks", "Structured lessons & practice"], ["Falowen in ChatGPT", "Review assignments & feedback"]],
    swahiliSongs: "Kiswahili songs", finalTitle: "Ready to start learning?", finalText: "Try Falowen for 7 days or find your next class.",
  },
  de: {
    nav: ["Kurse", "Lernangebote"],
    eyebrow: "Sprachunterricht in Accra und online",
    headline: ["Lerne Deutsch.", "Lerne Kiswahili.", "Wachse mit Falowen."],
    intro: "Besuche Deutschkurse in Accra oder online. Lerne Deutsch und Kiswahili mit strukturierten digitalen Lektionen, Musik und interaktiven Übungen in der Falowen-App.",
    trial: "7 Tage kostenlos testen", classes: "Kommende Kurse ansehen", reviews: "Google-Bewertungen",
    location: "Gemeinsam lernen in Accra", gallery: ["Lernende im Unterricht der Akademie", "Gemeinsames Lernen im Kurs", "Unterrichtsraum der Akademie"],
    quick: [["Deutsch A1–C2", "Anfänger bis Fortgeschrittene"], ["Kiswahili A1", "Online-Kursbuch"], ["Live und im eigenen Tempo", "Lerne nach deinem Zeitplan"]],
    next: "Finde deinen nächsten Kurs", intake: "Nächster Kursstart",
    modeHeading: "Wähle, wie du lernst.", modeIntro: "Eine Akademie, vier Wege zum Sprachenlernen.", explore: "Lernmöglichkeiten entdecken",
    modes: [
      ["Präsenzunterricht", "Lerne mit deiner Lehrkraft und anderen Lernenden in unserem Unterrichtsraum in Accra.", "Kurs finden", "Awoshie, Accra", "Lernende arbeiten gemeinsam im Unterricht"],
      ["Live-Online-Kurse", "Nimm von überall an interaktiven Lektionen teil, übe das Sprechen und erhalte Unterstützung.", "Online-Kurse ansehen", "Online-Unterricht", "Interaktiver Deutschunterricht online"],
      ["Hybridkurse", "Wechsle in einem Hybridkurs zwischen Präsenzunterricht in Awoshie und Live-Unterricht online.", "Hybridkurse ansehen", "Vor Ort und online", "Eine Lerngruppe in der Akademie"],
      ["Lernen im eigenen Tempo", "Sieh dir Lektionen erneut an und arbeite mit strukturierten Kursbüchern und Übungen.", "Jetzt lernen", "Vorschau des Lektionsdesigns", "Neu gestaltetes Beispiel einer Falowen-Sprechlektion"],
    ],
    programHeading: "Finde deine Sprache.", programIntro: "Beginne auf deinem Niveau und gewinne Sicherheit.",
    german: ["Deutschkurse", "Strukturiertes Deutschlernen von A1 bis C2, Prüfungsvorbereitung und Unterstützung durch Lehrkräfte.", "Deutschkurse entdecken"],
    swahili: ["Kiswahili lernen", "Baue Grundlagen mit dem Online-Kursbuch A1 und Hör-, Lese- und Sprechübungen auf.", "Kiswahili entdecken"],
    resourceHeading: "Entdecke Falowen.", resourceIntro: "Musik, Spiele, Kursbücher, Prüfungsvorbereitung und KI-Unterstützung.", placementLanguage: "Testsprache wählen", placementLanguages: ["Deutsch", "Kiswahili"],
    resources: [["Einstufungstest", "Finde dein Sprachniveau"], ["Musik", "Lerne mit Liedern und Texten"], ["Geschichten-Abenteuer", "Übe mit Lukas"], ["Prüfungsvorbereitung", "Goethe und ÖSD"], ["Bücher und Arbeitshefte", "Strukturierte Lektionen und Übungen"], ["Falowen in ChatGPT", "Aufgaben und Feedback ansehen"]],
    swahiliSongs: "Lieder auf Kiswahili", finalTitle: "Bereit zum Lernen?", finalText: "Teste Falowen 7 Tage oder finde deinen nächsten Kurs.",
  },
  fr: {
    nav: ["Cours", "Outils d’apprentissage"],
    eyebrow: "Cours de langues à Accra et en ligne",
    headline: ["Apprenez l’allemand.", "Apprenez le swahili.", "Progressez avec Falowen."],
    intro: "Suivez des cours d’allemand à Accra ou en ligne. Apprenez l’allemand et le kiswahili avec des leçons numériques structurées, de la musique et des exercices interactifs dans l’application Falowen.",
    trial: "Essai gratuit de 7 jours", classes: "Voir les prochains cours", reviews: "avis Google",
    location: "Apprendre ensemble à Accra", gallery: ["Apprenants en cours à l’académie", "Apprentissage en groupe", "Salle de classe de l’académie"],
    quick: [["Allemand A1–C2", "Du niveau débutant à avancé"], ["Kiswahili A1", "Cahier en ligne"], ["En direct ou à votre rythme", "Apprenez selon votre emploi du temps"]],
    next: "Trouvez votre prochain cours", intake: "Prochaine rentrée",
    modeHeading: "Choisissez comment apprendre.", modeIntro: "Une académie, quatre façons de progresser.", explore: "Découvrir les formules",
    modes: [
      ["Cours en présentiel", "Apprenez avec votre enseignant et d’autres élèves dans notre salle de classe à Accra.", "Trouver un cours", "Awoshie, Accra", "Apprenants travaillant ensemble en classe"],
      ["Cours en ligne en direct", "Participez à des leçons interactives, pratiquez l’oral et obtenez des conseils où que vous soyez.", "Voir les cours en ligne", "Cours en ligne", "Cours d’allemand interactif en ligne"],
      ["Cours hybrides", "Alternez entre les cours en présentiel à Awoshie et les séances en ligne en direct.", "Voir les cours hybrides", "En classe et en ligne", "Un groupe d’apprenants à l’académie"],
      ["À votre rythme", "Revoyez les leçons et avancez avec des cahiers et exercices structurés.", "Commencer", "Aperçu du design de la leçon", "Exemple remanié d’une leçon orale Falowen"],
    ],
    programHeading: "Trouvez votre langue.", programIntro: "Commencez à votre niveau et gagnez en confiance.",
    german: ["Cours d’allemand", "Apprentissage structuré de A1 à C2, préparation aux examens et soutien des enseignants.", "Découvrir les cours d’allemand"],
    swahili: ["Apprendre le kiswahili", "Acquérez des bases avec le cahier A1 en ligne et des exercices de compréhension et d’expression.", "Découvrir le kiswahili"],
    resourceHeading: "Découvrez Falowen.", resourceIntro: "Musique, jeux, cahiers, préparation aux examens et aide de l’IA.", placementLanguage: "Langue du test", placementLanguages: ["Allemand", "Kiswahili"],
    resources: [["Test de niveau", "Découvrez votre niveau"], ["Musique", "Apprenez avec les chansons"], ["Aventures interactives", "Entraînez-vous avec Lukas"], ["Préparation aux examens", "Goethe et ÖSD"], ["Livres et cahiers", "Leçons et exercices structurés"], ["Falowen dans ChatGPT", "Consultez vos devoirs et retours"]],
    swahiliSongs: "Chansons en kiswahili", finalTitle: "Prêt à apprendre ?", finalText: "Essayez Falowen pendant 7 jours ou trouvez votre prochain cours.",
  },
  sw: {
    nav: ["Kozi", "Zana za kujifunza"],
    eyebrow: "Elimu ya lugha Accra na mtandaoni",
    headline: ["Jifunze Kijerumani.", "Jifunze Kiswahili.", "Endelea na Falowen."],
    intro: "Hudhuria madarasa ya Kijerumani Accra au mtandaoni. Jifunze Kijerumani na Kiswahili kwa masomo ya kidijitali, muziki na mazoezi shirikishi katika programu ya Falowen.",
    trial: "Anza majaribio ya siku 7", classes: "Tazama madarasa yajayo", reviews: "maoni ya Google",
    location: "Jifunze pamoja Accra", gallery: ["Wanafunzi wakisoma katika akademia", "Kujifunza pamoja darasani", "Darasa la akademia"],
    quick: [["Kijerumani A1–C2", "Mwanzo hadi kiwango cha juu"], ["Kiswahili A1", "Kitabu cha kozi mtandaoni"], ["Madarasani au kwa muda wako", "Jifunze kwa ratiba yako"]],
    next: "Tafuta darasa lako lijalo", intake: "Darasa lijalo",
    modeHeading: "Chagua jinsi ya kujifunza.", modeIntro: "Akademia moja, njia nne za kujifunza lugha.", explore: "Chunguza njia za kujifunza",
    modes: [
      ["Madarasa ya ana kwa ana", "Jifunze na mwalimu na wanafunzi wenzako katika darasa letu Accra.", "Tafuta darasa", "Awoshie, Accra", "Wanafunzi wakifanya kazi pamoja darasani"],
      ["Madarasa ya moja kwa moja mtandaoni", "Shiriki katika masomo, jizoeze kuzungumza na upate mwongozo wa mwalimu popote ulipo.", "Tazama madarasa mtandaoni", "Somo mtandaoni", "Somo shirikishi la Kijerumani mtandaoni"],
      ["Madarasa mseto", "Chagua kati ya kuhudhuria darasani Awoshie na kushiriki moja kwa moja mtandaoni kulingana na ratiba yako.", "Tazama madarasa mseto", "Darasani na mtandaoni", "Kundi la wanafunzi darasani"],
      ["Kujifunza kwa muda wako", "Rudia masomo na fuata vitabu na mazoezi yaliyopangwa kwa muda wako.", "Anza kujifunza", "Mfano wa muundo wa somo", "Mfano uliosanifiwa upya wa somo la kuzungumza"],
    ],
    programHeading: "Chagua lugha yako.", programIntro: "Anzia kiwango chako na ujenge ujasiri.",
    german: ["Kozi za Kijerumani", "Masomo yaliyopangwa A1–C2, maandalizi ya mitihani na msaada wa mwalimu.", "Gundua madarasa ya Kijerumani"],
    swahili: ["Jifunze Kiswahili", "Jenga msingi kwa kitabu cha A1 mtandaoni na mazoezi ya kusikiliza, kusoma na kuzungumza.", "Gundua Kiswahili"],
    resourceHeading: "Gundua Falowen.", resourceIntro: "Muziki, michezo, vitabu, maandalizi ya mitihani na msaada wa AI.", placementLanguage: "Chagua lugha ya mtihani", placementLanguages: ["Kijerumani", "Kiswahili"],
    resources: [["Mtihani wa kiwango", "Tambua kiwango chako"], ["Muziki", "Jifunze kupitia nyimbo"], ["Hadithi shirikishi", "Fanya mazoezi na Lukas"], ["Mazoezi ya mitihani", "Maandalizi ya Goethe na ÖSD"], ["Vitabu vya mazoezi", "Masomo na mazoezi yaliyopangwa"], ["Falowen katika ChatGPT", "Pitia kazi na mrejesho"]],
    swahiliSongs: "Nyimbo za Kiswahili", finalTitle: "Uko tayari kujifunza?", finalText: "Jaribu Falowen kwa siku 7 au tafuta darasa lako lijalo.",
  },
};

const getCopy = language => COPY[language] || COPY.en;
export const classroomHomeNav = language => getCopy(language).nav;

// Match the previous homepage's intake selection, without a new request or fixed dates.
export function selectUpcomingHomepageClass(classes, today) {
  return (Array.isArray(classes) ? classes : [])
    .filter(item => item && item.availability !== "always" && !item.isSelfLearning &&
      item.publicVisible !== false && item.registrationOpen !== false &&
      typeof item.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate) &&
      Number.isFinite(Date.parse(item.startDate + "T12:00:00Z")) && item.startDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
}

function SignupLink({ onSignUp, className, children }) {
  return <a className={className} href="/signup" onClick={event => {
    if (!onSignUp || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onSignUp();
  }}>{children} <span aria-hidden="true">→</span></a>;
}

function ClassIntake({ copy, language }) {
  const [classes, setClasses] = useState([]);
  useEffect(() => {
    let active = true;
    loadPublicClasses().then(items => { if (active) setClasses(items); })
      .catch(() => { if (active) setClasses([]); });
    return () => { active = false; };
  }, []);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Accra", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
  const course = selectUpcomingHomepageClass(classes, today);
  const date = course ? new Intl.DateTimeFormat(language === "en" ? "en-GB" : language, {
    day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Accra",
  }).format(new Date(course.startDate + "T12:00:00Z")) : null;
  return <div className="classroom-intake">
    {course && date ? <span className="classroom-intake-date">{copy.intake}: {course.title || course.level} · {date}</span> : null}
    <a className="classroom-link" href={course?.classUrl || "/classes"}>{copy.next} <span aria-hidden="true">→</span></a>
  </div>;
}

function LearningMode({ mode, index, onSignUp }) {
  const [title, description, action, caption, alt] = mode;
  return <article className="classroom-mode-card">
    <figure className={"classroom-mode-photo" + ([1, 3].includes(index) ? " classroom-screen-photo" : "")}>
      <img src={PHOTO_ROOT + [PHOTOS.study, PHOTOS.online, PHOTOS.group, PHOTOS.lesson][index]} alt={alt} width={[960, 1120, 720, 1200][index]} height={[720, 630, 648, 554][index]} loading="lazy" decoding="async" />
      <figcaption>{caption}</figcaption>
    </figure>
    <div className="classroom-mode-body">
      <h3>{title}</h3><p>{description}</p>
      {index === 3 ? <SignupLink className="classroom-link" onSignUp={onSignUp}>{action}</SignupLink> :
        <a className="classroom-link" href="/classes">{action} <span aria-hidden="true">→</span></a>}
    </div>
  </article>;
}

export function ClassroomHomePrimary({ language = "en", onSignUp }) {
  const copy = getCopy(language);
  return <>
    <section className="classroom-hero" aria-labelledby="classroom-home-title">
      <div className="classroom-hero-copy">
        <p className="classroom-eyebrow">{copy.eyebrow}</p>
        <h1 id="classroom-home-title">{copy.headline[0]} <br className="classroom-desktop-break" /> {copy.headline[1]} <br className="classroom-desktop-break" /> <span>{copy.headline[2]}</span></h1>
        <p className="classroom-lead classroom-lead-desktop">{copy.intro}</p>
        <p className="classroom-lead classroom-lead-phone">{({
          en: "Learn German or Kiswahili with live classes or at your own pace.",
          de: "Lerne Deutsch oder Kiswahili im Livekurs oder in deinem Tempo.",
          fr: "Apprenez l’allemand ou le kiswahili en cours ou à votre rythme.",
          sw: "Jifunze Kijerumani au Kiswahili darasani au kwa kasi yako.",
        })[language] || copy.intro}</p>
        <div className="classroom-actions">
          <SignupLink onSignUp={onSignUp} className="classroom-primary-button">{copy.trial}</SignupLink>
          <a className="classroom-secondary-button" href="/classes">{copy.classes}</a>
        </div>
        {/* The existing reviews loader sets these values from its one reviews.json fetch. */}
        <a className="classroom-hero-review" data-homepage-review-summary href="/reviews/" hidden>
          <span className="classroom-review-stars" aria-hidden="true">★</span>
          <strong data-homepage-review-average /> <span aria-hidden="true">·</span> <span data-homepage-review-count /> <span>{copy.reviews}</span>
        </a>
      </div>
      <div className="classroom-photo-mosaic">
        <figure className="classroom-mosaic-main">
          <img src={PHOTO_ROOT + PHOTOS.main} srcSet={`${PHOTO_ROOT + PHOTOS.mainSmall} 720w, ${PHOTO_ROOT + PHOTOS.main} 1400w`} sizes="(max-width: 720px) calc(100vw - 36px), (max-width: 1250px) 49vw, 620px" alt={copy.gallery[0]} width="1400" height="843" fetchPriority="high" decoding="async" />
          <figcaption>{copy.location}</figcaption>
        </figure>
        <figure><img src={PHOTO_ROOT + PHOTOS.group} alt={copy.gallery[1]} width="720" height="648" loading="lazy" decoding="async" /></figure>
        <figure><img src={PHOTO_ROOT + PHOTOS.room} alt={copy.gallery[2]} width="1200" height="900" loading="lazy" decoding="async" /></figure>
      </div>
    </section>
    <div className="classroom-quickbar">
      {copy.quick.map(([title]) => <div className="classroom-quick-item" key={title}><strong>{title}</strong></div>)}
      <ClassIntake copy={copy} language={language} />
    </div>
    <section className="classroom-section" aria-labelledby="classroom-modes-title">
      <div className="classroom-section-head"><h2 id="classroom-modes-title">{copy.modeHeading}</h2></div>
      <div className="classroom-mode-grid">{copy.modes.map((mode, index) => <LearningMode key={index} mode={mode} index={index} onSignUp={onSignUp} />)}</div>
    </section>
    <section id="classroom-programs" className="classroom-section classroom-programs" aria-labelledby="classroom-programs-title">
      <div className="classroom-section-head"><h2 id="classroom-programs-title">{copy.programHeading}</h2></div>
      <div className="classroom-program-grid">
        <article className="classroom-program"><h3>{copy.german[0]}</h3><p>{copy.german[1]}</p>
          <div className="classroom-levels">{LEVELS.map(level => <a key={level} href={"/learn-german-" + level.toLowerCase()}>{level}</a>)}</div>
          <a href="/classes" className="classroom-link">{copy.german[2]} <span aria-hidden="true">→</span></a></article>
        <article className="classroom-program classroom-program-swahili"><h3>{copy.swahili[0]}</h3><p>{copy.swahili[1]}</p>
          <div className="classroom-levels"><a href="/swahili">A1</a></div>
          <a href="/swahili" className="classroom-link">{copy.swahili[2]} <span aria-hidden="true">→</span></a></article>
      </div>
    </section>
  </>;
}

export function ClassroomHomeResources({ language = "en" }) {
  const copy = getCopy(language);
  const [testLanguage, setTestLanguage] = useState("german");
  const placementUrl = testLanguage === "swahili" ? "/placement-test?language=swahili" : LINKS[0];
  // The placement and exam tiles also serve the old three-way starting paths.
  const order = [1, 2, 3, 4, 5, 0];
  return <section className="classroom-section" id="classroom-resources" aria-labelledby="classroom-resources-title">
    <div className="classroom-section-head"><div><h2 id="classroom-resources-title">{copy.resourceHeading}</h2><p>{copy.resourceIntro}</p></div></div>
    <div className="classroom-resource-grid">{order.map(index => <article className="classroom-resource" key={LINKS[index]}>
      <span className="classroom-resource-icon" aria-hidden="true">{SYMBOLS[index]}</span>
      <div><a className="classroom-resource-link" href={index === 0 ? placementUrl : LINKS[index]}><strong>{copy.resources[index][0]}</strong><span>{copy.resources[index][1]}</span></a>
        {index === 0 && <label className="classroom-placement-language">
          <span>{copy.placementLanguage}</span>
          <select value={testLanguage} onChange={event => setTestLanguage(event.target.value)} aria-label={copy.placementLanguage}>
            <option value="german">{copy.placementLanguages[0]}</option>
            <option value="swahili">{copy.placementLanguages[1]}</option>
          </select>
        </label>}
        {index === 1 && <a className="classroom-music-secondary" href="https://music.falowen.app/?language=swahili">{copy.swahiliSongs}</a>}</div>
      <span className="classroom-resource-arrow" aria-hidden="true">→</span>
    </article>)}</div>
  </section>;
}

export function ClassroomHomeFinal({ language = "en", onSignUp }) {
  const copy = getCopy(language);
  return <section className="falowen-classroom-final" aria-labelledby="classroom-final-title">
    <div><h2 id="classroom-final-title">{copy.finalTitle}</h2><p>{copy.finalText}</p></div>
    <SignupLink onSignUp={onSignUp} className="classroom-primary-button">{copy.trial}</SignupLink>
  </section>;
}
