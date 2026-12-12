import React from "react";
import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import ProfessionalDraftSync from "./ProfessionalDraftSync";
const remote={revision:3,draft:{answers:{text:"Guten Tag"}}};
beforeEach(()=>localStorage.clear());
test("a new device restores the account copy",async()=>{
 const restore=jest.fn(),request=jest.fn().mockResolvedValue(remote);
 render(<ProfessionalDraftSync request={request} courseId="it-de" unitId="day1" storageKey="a" draft={{answers:{}}} restore={restore}/>);
 await waitFor(()=>expect(restore).toHaveBeenCalledWith(remote.draft));
 expect(request).toHaveBeenCalledTimes(1);
});
test("a different local draft requires a choice before replacing the account copy",async()=>{
 const draft={answers:{text:"Hallo"}},restore=jest.fn();
 const request=jest.fn().mockResolvedValueOnce(remote).mockResolvedValue({revision:4});
 render(<ProfessionalDraftSync request={request} courseId="it-de" unitId="day1" storageKey="a" draft={draft} restore={restore}/>);
 fireEvent.click(await screen.findByText("Keep device copy"));
 expect(restore).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText("Save now"));
 await screen.findByText("Saved to your account");
 expect(request).toHaveBeenLastCalledWith("/professional/draft/it-de/day1",{draft,revision:3});
});
