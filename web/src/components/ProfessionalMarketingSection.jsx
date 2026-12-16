import React from "react";
import "./ProfessionalMarketingSection.css";

const COPY={
 en:{nav:"Professional German",kicker:"FALOWEN PROFESSIONAL GERMAN",heading:"Learn German for your career.",intro:"Build workplace communication skills in the German used in your profession. Explore seven self-paced course pathways.",features:["Introductory video lectures","Workplace vocabulary and grammar","Guided AI speaking practice in the campus"],explore:"Explore professional courses"},
 de:{nav:"Berufsdeutsch",kicker:"FALOWEN BERUFSDEUTSCH",heading:"Deutsch für deine Karriere.",intro:"Lerne die Sprache für deinen Berufsalltag. Entdecke sieben berufliche Lernangebote im eigenen Tempo.",features:["Einführungsvideos","Wortschatz und Grammatik im Beruf","KI-Sprechtraining im Campus"],explore:"Berufskurse entdecken"},
 fr:{nav:"Allemand professionnel",kicker:"FALOWEN ALLEMAND PROFESSIONNEL",heading:"L’allemand pour votre carrière.",intro:"Développez votre communication au travail. Découvrez sept parcours professionnels à votre rythme.",features:["Vidéos d’introduction","Vocabulaire et grammaire professionnels","Pratique orale guidée par IA dans le campus"],explore:"Découvrir les cours"},
 sw:{nav:"Kijerumani cha kazi",kicker:"FALOWEN KIJERUMANI CHA KAZI",heading:"Jifunze Kijerumani kwa kazi yako.",intro:"Boresha mawasiliano kazini kwa Kijerumani. Chagua kati ya njia saba za kujifunza kwa kasi yako.",features:["Video za utangulizi","Msamiati na sarufi za kazini","Mazoezi ya kuzungumza kwa AI kwenye campus"],explore:"Gundua kozi za kazi"}
};
export function professionalMarketingNav(language){return (COPY[language]||COPY.en).nav;}
export default function ProfessionalMarketingSection({language="en",compact=false}){
 const copy=COPY[language]||COPY.en;
 return <section className={"professional-marketing"+(compact?" professional-marketing-compact":"")} aria-labelledby="professional-marketing-heading">
  <div className="professional-marketing-hero"><div><p className="professional-marketing-kicker">{copy.kicker}</p><h2 id="professional-marketing-heading">{copy.heading}</h2><p>{copy.intro}</p>{!compact && <ul>{copy.features.map(feature=><li key={feature}>{feature}</li>)}</ul>}<a className="professional-marketing-cta" href="/professional-german">{copy.explore} <span aria-hidden="true">→</span></a></div>
   {/* Christina @ wocintechchat.com, Unsplash, photo-1573497620053-ea5300f94f21 */}
   <img className="professional-marketing-photo" src="/classes/professional-conversation.webp"
     width="1080" height="720" alt="" loading="lazy" decoding="async" />
  </div>
 </section>;
}
