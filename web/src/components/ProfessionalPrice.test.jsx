import React from "react";
import {render,screen} from "@testing-library/react";
import ProfessionalPrice from "./ProfessionalPrice";
test("USD estimate appears before GHS charge using the supplied rate",()=>{
 render(<ProfessionalPrice quote={{usdToGhs:10}}/>);
 expect(screen.getByText("≈ $49.90 USD")).toBeInTheDocument();
 expect(screen.getByText("GH₵499")).toBeInTheDocument();
 expect(screen.getByText(/Paystack charges in GHS/)).toBeInTheDocument();
});
test("no invented USD amount when FX is unavailable",()=>{
 render(<ProfessionalPrice quote={null}/>);
 expect(screen.getByText("GH₵499")).toBeInTheDocument();
 expect(screen.getByText(/USD estimate currently unavailable/)).toBeInTheDocument();
 expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();
});
