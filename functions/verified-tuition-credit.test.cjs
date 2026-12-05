const test=require("node:test");
const assert=require("node:assert/strict");
const {resolveTuitionCredit}=require("./functionz/verifiedTuitionCredit");
const args={reference:"FAL-test",studentCode:"student",email:"student@example.com",checkoutAmountPaid:2020};
const intent={reference:"FAL-test",studentCode:"student",email:"student@example.com",tuitionAmount:2000,checkoutAmount:2020};
test("credit 2000, not 2020, from verified intent",()=>assert.equal(resolveTuitionCredit({...args,intent}),2000));
test("missing allocation never credits gross",()=>assert.throws(()=>resolveTuitionCredit(args),/Missing verified/));
test("signed explicit tuition metadata supports admin links",()=>assert.equal(resolveTuitionCredit({...args,metadata:{tuitionAmount:2000,checkoutAmount:2020}}),2000));
test("mismatched gross, identity or declared tuition requires review",()=>{assert.throws(()=>resolveTuitionCredit({...args,intent:{...intent,checkoutAmount:2010}}));assert.throws(()=>resolveTuitionCredit({...args,intent:{...intent,studentCode:"other"}}));assert.throws(()=>resolveTuitionCredit({...args,intent,metadata:{tuitionAmount:2020}}));});
