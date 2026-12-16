import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";

const web=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const root=path.resolve(web,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const {courses}=JSON.parse(read("web/src/data/professionalMarketing.json"));
const privateCourses=JSON.parse(read("functions/functionz/professionalContent.json")).courses;
const routes=JSON.parse(read("vercel.json")).routes;
const sitemap=read("web/public/sitemap.xml");
const base="https://www.falowen.app/professional-german";
const slugs=["healthcare","hospitality","it","engineering","business","logistics","ausbildung"];

test("public metadata is allowlisted and matches the protected course introductory lecture",()=>{
 assert.deepEqual(courses.map(c=>c.slug).sort(),slugs.slice().sort());
 for(const c of courses){
  const original=privateCourses.find(x=>x.id===c.id);
  assert.ok(original,c.id);
  assert.deepEqual(Object.keys(c).sort(),["id","slug","title","label","heading","description","level","syllabus","preparedChapters","chapterTitle","youtubeId","objectives"].sort());
  assert.equal(c.youtubeId,original.chapters[0].lecture.youtubeId);
  assert.equal(c.chapterTitle,original.chapters[0].title);
  assert.deepEqual(c.syllabus,original.syllabus);
  assert.equal(c.level,original.level);
  assert.equal(c.preparedChapters,original.chapters.length);
  assert.deepEqual(c.objectives,original.chapters[0].objectives);
 }
});

test("build generates eight indexable pages with real routes, canonical URLs and correct video IDs",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"professional-seo-"));
 try{
  execFileSync(process.execPath,[path.join(web,"scripts/generate-professional-german-seo.mjs"),tmp]);
  const output=path.join(tmp,"__seo");
  assert.equal(fs.readdirSync(output).length,8);
  const overview=fs.readFileSync(path.join(output,"professional-german.html"),"utf8");
  assert.ok(overview.includes('rel="canonical" href="'+base+'"'));
  assert.ok(overview.includes('"@type":"ItemList"'));
  assert.ok(sitemap.includes("<loc>"+base+"</loc>"));
  for(const c of courses){
   const route="/professional-german/"+c.slug;
   const file="professional-german-"+c.slug+".html";
   const html=fs.readFileSync(path.join(output,file),"utf8");
   assert.ok(routes.some(r=>r.src===route+"/?"&&r.dest==="/__seo/"+file));
   assert.ok(routes.findIndex(r=>r.src===route+"/?")<routes.findIndex(r=>r.src==="/(.*)"));
   assert.ok(sitemap.includes("<loc>"+base+"/"+c.slug+"</loc>"));
   assert.ok(overview.includes('href="'+route+'"'));
   assert.ok(html.includes('rel="canonical" href="'+base+"/"+c.slug+'"'));
   assert.ok(html.includes("https://www.youtube-nocookie.com/embed/"+c.youtubeId));
   assert.ok(html.includes('loading="lazy"'));
   assert.ok(html.includes('"@type":"Course"'));
   assert.ok(html.includes("GH₵499"));
   assert.ok(html.includes("verified active access"));
   assert.ok(html.includes("not occupational qualifications"));
   assert.ok(html.includes("/campus/professional?interest="+c.id));
   assert.ok(html.includes("wa.me/233205706589"));
   assert.ok(!html.includes("/professional/checkout"));
   assert.ok(!html.includes("/professional/content/"));
   assert.ok(!html.includes("/campus/professional/preview"));
   assert.ok(!html.includes("checkout.paystack.com"));
   assert.ok(html.includes('/signup?program=german&amp;professionalCourseId='+c.id));
   assert.ok(html.includes("A final language assessment unlocks after passing all twelve chapters."));
   assert.equal(privateCourses.find(p=>p.id===c.id).finalAssessment.sections.length,5);

  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});

test("public homepage and build include marketing without importing private course content",()=>{
 const homepage=read("web/src/components/LandingPageSimple.js");
 const section=read("web/src/components/ProfessionalMarketingSection.jsx");
 assert.ok(homepage.includes('<ProfessionalMarketingSection language={language} compact />'));
 // The classroom homepage delegates its public catalogue CTA to the mounted section.
 assert.ok(homepage.includes('import ProfessionalMarketingSection from "./ProfessionalMarketingSection"'));
 assert.ok(section.includes('href="/professional-german"'));
 for (const field of ["heading", "intro", "explore"]) {
   assert.ok(section.includes(`{copy.${field}}`), `Render localized marketing ${field}`);
 }
 assert.ok(section.includes("copy.features.map"));
 assert.ok(!homepage.includes("professionalContent.json"));
 assert.ok(!section.includes("professionalContent.json"));
 assert.ok(JSON.parse(read("web/package.json")).scripts.postbuild.includes("generate-professional-german-seo.mjs"));
});
