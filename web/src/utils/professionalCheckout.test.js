import {professionalCheckoutPath,paidProfessionalDestination} from "./professionalRoutes";
const course={id:"it-de"};
const active={enrollments:{"it-de":{status:"paid",expiresAtMs:100}},courses:{"it-de":{publishedChapters:1}}};
test("selected industry checkout and verified access route",()=>{
 expect(professionalCheckoutPath(course.id)).toBe("/campus/professional/checkout?courseId=it-de");
 expect(paidProfessionalDestination(course,active,50)).toBe("/campus/professional/it/home");
 expect(paidProfessionalDestination(course,active,100)).toBe("");
 expect(paidProfessionalDestination({id:"business-de"},active,50)).toBe("");
 expect(paidProfessionalDestination(course,{...active,courses:{"it-de":{publishedChapters:0}}},50)).toBe("");
 expect(paidProfessionalDestination(course,{...active,enrollments:{"it-de":{status:"payment_required",expiresAtMs:100}}},50)).toBe("");
});
