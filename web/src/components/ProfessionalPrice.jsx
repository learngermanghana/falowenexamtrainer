import React from "react";
import {approximateUsd} from "../lib/falowenFxRate";

export const PROFESSIONAL_PRICE_GHS=499;

export default function ProfessionalPrice({quote,priceGhs}){
 const amount=Number.isInteger(priceGhs)&&priceGhs>0?priceGhs:PROFESSIONAL_PRICE_GHS;
 const usd=approximateUsd(amount,quote);
 return <div aria-label="Professional course price" style={{display:"grid",gap:3,margin:"8px 0"}}>
   {usd&&<strong style={{fontSize:"1.4rem"}}>≈ {usd} USD</strong>}
   <span style={{fontWeight:700,fontSize:usd?"1rem":"1.4rem"}}>GH₵{amount.toLocaleString("en-US")}</span>
   <small>One-time payment per industry · 12 months of access · No automatic renewal.</small>
   <small>{usd?"USD is an estimate. Paystack charges in GHS; your card issuer determines the final conversion.":"USD estimate currently unavailable. Paystack charges in GHS."}</small>
 </div>;
}
