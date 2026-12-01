import {BUDGET,PRODUCTS,DIALOGUES,newShop,restoreShop,changeBasket,basketTotal,basketMatches,goCheckout,answerDialogue,euros,getCharacter} from "./falowenSupermarket";
test("shopping requires correct quantities, dialogue and change calculation",()=>{
 let s=newShop();expect(changeBasket(s,0,1)).toBe(s);
 expect(answerDialogue(s,1)).toBe(s);
 s=answerDialogue(s,DIALOGUES.greeting.correct);
 expect(s.stage).toBe("basket");expect(goCheckout(s)).toBe(s);
 s=changeBasket(s,0,1);s=changeBasket(s,1,1);s=changeBasket(s,1,1);s=changeBasket(s,2,1);
 expect(basketMatches(s.items)).toBe(true);expect(basketTotal(s.items)).toBe(850);expect(euros(BUDGET-basketTotal(s.items))).toBe("11,50 €");
 s=changeBasket(s,3,1);expect(goCheckout(s)).toBe(s);
 s=changeBasket(s,3,-1);s=goCheckout(s);expect(s.stage).toBe("checkout");
 expect(changeBasket(s,0,-1)).toBe(s);s=answerDialogue(s,DIALOGUES.checkout.correct);
 expect(answerDialogue(s,0)).toBe(s);s=answerDialogue(s,DIALOGUES.payment.correct);
 expect(s.stage).toBe("done");expect(s.best).toBe(true);expect(restoreShop(JSON.stringify(s))).toEqual(s);
 expect(answerDialogue(s,2)).toBe(s);expect(newShop(s.best).best).toBe(true);
});
test("budget, quantity boundaries and malformed saves fail safely",()=>{
 let s=answerDialogue(newShop(),0);
 expect(changeBasket(s,0,-1)).toBe(s);
 for(let i=0;i<20;i++)s=changeBasket(s,3,1);
 expect(basketTotal(s.items)).toBe(1800);expect(changeBasket(s,3,1)).toBe(s);
 expect(changeBasket(s,-1,1)).toBe(s);expect(changeBasket(s,0,2)).toBe(s);
 for(const value of ["broken",null,JSON.stringify({stage:"done",items:PRODUCTS.map(()=>0),best:true}),JSON.stringify({...s,items:[100,0,0,0,0,0]})])expect(restoreShop(value)).toEqual(newShop());
 expect(getCharacter("unknown").id).toBe("kwame");expect(getCharacter("ama").name).toBe("Ama");
});
