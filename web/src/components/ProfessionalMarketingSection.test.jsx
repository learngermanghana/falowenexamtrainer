import React from "react";
import {render,screen} from "@testing-library/react";
import ProfessionalMarketingSection,{professionalMarketingNav} from "./ProfessionalMarketingSection";


test("homepage shows the career photo and one catalogue link without pricing",()=>{
 render(<ProfessionalMarketingSection/>);
 expect(screen.getByRole("heading",{name:"Learn German for your career."})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:/Explore professional courses/})).toHaveAttribute("href","/professional-german");
 expect(screen.getAllByRole("link")).toHaveLength(1);
 expect(screen.queryByText(/Choose your profession|GH₵499/)).not.toBeInTheDocument();
 expect(screen.getByAltText("")).toHaveAttribute("src","/classes/professional-conversation.webp");
 expect(screen.queryByRole("button",{name:/pay/i})).not.toBeInTheDocument();
});

test.each([["de","Berufsdeutsch","Deutsch für deine Karriere."],["fr","Allemand professionnel","L’allemand pour votre carrière."],["sw","Kijerumani cha kazi","Jifunze Kijerumani kwa kazi yako."]])("marketing follows %s homepage language",(language,nav,heading)=>{
 render(<ProfessionalMarketingSection language={language}/>);
 expect(professionalMarketingNav(language)).toBe(nav);
 expect(screen.getByRole("heading",{name:heading})).toBeInTheDocument();
});
