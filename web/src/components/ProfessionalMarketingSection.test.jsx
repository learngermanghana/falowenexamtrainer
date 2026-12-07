import React from "react";
import {render,screen} from "@testing-library/react";
import ProfessionalMarketingSection,{professionalMarketingNav} from "./ProfessionalMarketingSection";
import marketing from "../data/professionalMarketing.json";

test("homepage exposes seven dedicated professional course links and a catalogue CTA",()=>{
 render(<ProfessionalMarketingSection/>);
 expect(screen.getByRole("heading",{name:"Learn German for your career."})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:/Explore professional courses/})).toHaveAttribute("href","/professional-german");
 for(const c of marketing.courses){
  expect(screen.getByText(c.label).closest("a")).toHaveAttribute("href","/professional-german/"+c.slug);
 }
 expect(screen.getByText("Planned price: GH₵499 per course")).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:/pay/i})).not.toBeInTheDocument();
});

test.each([["de","Berufsdeutsch","Deutsch für deine Karriere."],["fr","Allemand professionnel","L’allemand pour votre carrière."],["sw","Kijerumani cha kazi","Jifunze Kijerumani kwa kazi yako."]])("marketing follows %s homepage language",(language,nav,heading)=>{
 render(<ProfessionalMarketingSection language={language}/>);
 expect(professionalMarketingNav(language)).toBe(nav);
 expect(screen.getByRole("heading",{name:heading})).toBeInTheDocument();
});
