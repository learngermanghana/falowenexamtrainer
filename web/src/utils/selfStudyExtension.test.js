import {selfStudyCampusPath,activeSelfStudyExtension} from "./selfStudyExtension";
const now=Date.parse("2026-12-16T14:00:00Z"),row={program:"german",level:"C1",status:"completed",tuitionFee:3000,paid:3000,balanceDue:0,contractEnd:"2026-12-14",selfStudyExtension:{startsAtMs:now,expiresAtMs:now+30*86400000}};
test("self-study expires exactly and does not allow a class or attendance route",()=>{
 expect(activeSelfStudyExtension(row,now)).toBeTruthy();
 expect(activeSelfStudyExtension(row,now+30*86400000)).toBeNull();
 expect(activeSelfStudyExtension({...row,balanceDue:1},now)).toBeNull();
 for(const path of ["/campus/course","/campus/course/lesson/C1/5","/exams/mocks","/campus/results"])expect(selfStudyCampusPath(path)).toBe(true);
 for(const path of ["/campus/attendance","/attendance","/campus/classMembers","/campus/live-speak","/campus/submit"])expect(selfStudyCampusPath(path)).toBe(false);
});
