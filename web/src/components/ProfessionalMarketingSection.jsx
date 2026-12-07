import React from "react";
import marketing from "../data/professionalMarketing.json";
import {ProfessionalCourseArt} from "./ProfessionalCampusVisuals";
import "./ProfessionalMarketingSection.css";

const COPY={
 en:{nav:"Professional German",kicker:"FALOWEN PROFESSIONAL GERMAN",heading:"Learn German for your career.",intro:"Build workplace communication skills in the German used in your profession. Explore seven self-paced course pathways.",features:["Introductory video lectures","Workplace vocabulary and grammar","Guided AI speaking practice in the campus"],explore:"Explore professional courses",choose:"Choose your profession",details:"Explore course",price:"Planned price: GH₵499 per course",terms:"12 months of access · One-time payment · No automatic renewal. Enrollment and checkout depend on course release."},
 de:{nav:"Berufsdeutsch",kicker:"FALOWEN BERUFSDEUTSCH",heading:"Deutsch für deine Karriere.",intro:"Lerne die Sprache für deinen Berufsalltag. Entdecke sieben berufliche Lernangebote im eigenen Tempo.",features:["Einführungsvideos","Wortschatz und Grammatik im Beruf","KI-Sprechtraining im Campus"],explore:"Berufskurse entdecken",choose:"Wähle deinen Beruf",details:"Kurs entdecken",price:"Geplanter Preis: GH₵499 pro Kurs",terms:"12 Monate Zugang · Einmalzahlung · Keine automatische Verlängerung. Anmeldung und Zahlung nach Kursfreigabe."},
 fr:{nav:"Allemand professionnel",kicker:"FALOWEN ALLEMAND PROFESSIONNEL",heading:"L’allemand pour votre carrière.",intro:"Développez votre communication au travail. Découvrez sept parcours professionnels à votre rythme.",features:["Vidéos d’introduction","Vocabulaire et grammaire professionnels","Pratique orale guidée par IA dans le campus"],explore:"Découvrir les cours",choose:"Choisissez votre métier",details:"Découvrir le cours",price:"Prix prévu : GH₵499 par cours",terms:"12 mois d’accès · Paiement unique · Aucun renouvellement automatique. Inscription et paiement selon la disponibilité."},
 sw:{nav:"Kijerumani cha kazi",kicker:"FALOWEN KIJERUMANI CHA KAZI",heading:"Jifunze Kijerumani kwa kazi yako.",intro:"Boresha mawasiliano kazini kwa Kijerumani. Chagua kati ya njia saba za kujifunza kwa kasi yako.",features:["Video za utangulizi","Msamiati na sarufi za kazini","Mazoezi ya kuzungumza kwa AI kwenye campus"],explore:"Gundua kozi za kazi",choose:"Chagua taaluma yako",details:"Gundua kozi",price:"Bei iliyopangwa: GH₵499 kwa kozi",terms:"Ufikiaji wa miezi 12 · Malipo mara moja · Hakuna usasishaji wa kiotomatiki. Usajili na malipo hutegemea upatikanaji wa kozi."}
};
export function professionalMarketingNav(language){return (COPY[language]||COPY.en).nav;}
export default function ProfessionalMarketingSection({language="en"}){
 const copy=COPY[language]||COPY.en;
 return <section className="professional-marketing" aria-labelledby="professional-marketing-heading">
  <div className="professional-marketing-hero"><div><p className="professional-marketing-kicker">{copy.kicker}</p><h2 id="professional-marketing-heading">{copy.heading}</h2><p>{copy.intro}</p><ul>{copy.features.map(feature=><li key={feature}>{feature}</li>)}</ul><a className="professional-marketing-cta" href="/professional-german">{copy.explore} <span aria-hidden="true">→</span></a></div><ProfessionalCourseArt courseId="business-de"/></div>
  <h3>{copy.choose}</h3><div className="professional-marketing-grid">{marketing.courses.map(c=><a className="professional-marketing-card" key={c.id} href={"/professional-german/"+c.slug}><ProfessionalCourseArt courseId={c.id}/><strong>{language==="de"?c.title:c.label}</strong><span>{c.level}</span><span>{copy.details} <span aria-hidden="true">→</span></span></a>)}</div>
  <div className="professional-marketing-price"><strong>{copy.price}</strong><p>{copy.terms}</p></div>
 </section>;
}
