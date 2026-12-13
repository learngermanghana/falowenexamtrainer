import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import OsdRoom from "./OsdRoom";
const room=section=><OsdRoom uid="tester" level="A2" section={section}/>;
const click=text=>fireEvent.click(screen.getByText(text));

test("reading practice gets its own bank and scoring request",async()=>{
 const previous=global.fetch;
 global.fetch=jest.fn(async()=>({ok:true,json:async()=>({points:30,expected:[]})}));
 try{
 localStorage.setItem("falowen:osd:A2:lesen:v1:tester",JSON.stringify({0:{lesen:{result:{points:30}}}}));
 const {rerender}=render(room("lesen"));
 expect(screen.getByText(/0 von 8 Lesetests/)).toBeTruthy();
 fireEvent.click(screen.getAllByText("Lesen")[0]);
 expect(screen.getByText(/Weiterbildung im digitalen Zeitalter/)).toBeTruthy();
 screen.getAllByRole("combobox").forEach((el,i)=>fireEvent.change(el,{target:{value:i===4?"X":el.options[1].value}}));
 screen.getAllByRole("radio").filter((_,i)=>i%3===0).forEach(el=>fireEvent.click(el));
 click(/Lesen abschließen/);
 await screen.findByText(/Lesetest abgeschlossen/);
 expect(JSON.parse(global.fetch.mock.calls[0][1].body).section).toBe("reading-only");
 rerender(room("mocks"));
 expect(screen.getByText(/0 von 8 Modellsätzen/)).toBeTruthy();
 }finally{global.fetch=previous}
});

test("speaking has its own preparation, model dialogue, self-review and progress",()=>{
 const {rerender}=render(room("speaking"));
 click("Mein Lieblingsurlaub");
 expect(screen.getByRole("timer")).toHaveTextContent("10:00");
 click(/Sprechen starten/);
 const rate=value=>fireEvent.change(screen.getByLabelText(/Selbstbewertung/),{target:{value}});
 rate("6");click("Weiter zu Teil 2");click("Muster-Präsentation");
 expect(screen.getByText(/Wörthersee/)).toBeTruthy();
 rate("9");click("Weiter zu Teil 3");click(/Nächster Beitrag/);
 rate("10");click("Übung abschließen");
 expect(screen.getByText(/25 \/ 25 Punkte/)).toBeTruthy();
 rerender(room("mocks"));
 expect(screen.getByText(/0 von 8 Modellsätzen/)).toBeTruthy();
 rerender(room("speaking"));
 expect(screen.getByText(/1 von 8 abgeschlossen/)).toBeTruthy();
});
