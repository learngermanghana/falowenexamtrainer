import React from "react";
import { render, screen } from "@testing-library/react";
import LevelBillingPanel from "./LevelBillingPanel";
jest.mock("../lib/falowenFxRate", () => ({useFalowenUsdGhsRate:()=>null,indicativeCurrencyText:()=>""}));

const level = { id:"german-A2", program:"german", level:"A2", accessType:"paid", status:"expired", tuitionFee:3000, paid:1500, balanceDue:1500,
  contractStart:"2026-11-05", paymentDeadline:"2026-12-05", contractEnd:"2027-05-05" };
beforeEach(()=>jest.useFakeTimers());
afterEach(()=>jest.useRealTimers());

test("still offers the exact balance on the final recovery day",()=>{
 jest.setSystemTime(new Date("2027-01-04T23:59:59Z"));
 render(<LevelBillingPanel rows={[level]} paymentsEnabled blockedLevels={["A2"]}/>);
 expect(screen.getByText("2027-01-04")).toBeVisible();
 expect(screen.getByRole("button",{name:/Pay remaining balance.*1,500/})).toBeEnabled();
});

test("after the cutoff the balance is visible but checkout is replaced with support",()=>{
 jest.setSystemTime(new Date("2027-01-05T00:00:00Z"));
 render(<LevelBillingPanel rows={[level]} paymentsEnabled blockedLevels={["A2"]}/>);
 expect(screen.getByText("Recovery window ended")).toBeVisible();
 expect(screen.getByText("Outstanding balance")).toBeVisible();
 expect(screen.getByText("Talk to Falowen about returning.")).toBeVisible();
 expect(screen.queryByRole("button",{name:/Pay Now|Pay remaining balance/})).not.toBeInTheDocument();
});
