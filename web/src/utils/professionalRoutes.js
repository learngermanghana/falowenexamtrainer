// Professional routing is navigation only. Server authorization still controls course data.
export const PROFESSIONAL_HOME="/campus/professional";
export const PROFESSIONAL_PREVIEW=PROFESSIONAL_HOME+"/preview";
const trimPath=path=>String(path||"").replace(/\/+$/,"");
export const professionalSlug=course=>String(course?.slug||course?.id||"").replace(/-de$/,"");
export const isProfessionalPath=path=>{const value=trimPath(path);return value===PROFESSIONAL_HOME||value.startsWith(PROFESSIONAL_HOME+"/");};
export const isProfessionalPreviewPath=path=>{const value=trimPath(path);return value===PROFESSIONAL_HOME+"/healthcare"||value===PROFESSIONAL_PREVIEW||value.startsWith(PROFESSIONAL_PREVIEW+"/");};
export const previewCourseSlug=path=>{const value=trimPath(path);if(value===PROFESSIONAL_HOME+"/healthcare"||value===PROFESSIONAL_PREVIEW)return "healthcare";return value.startsWith(PROFESSIONAL_PREVIEW+"/")?value.slice(PROFESSIONAL_PREVIEW.length+1).split("/")[0]:"";};
const PAGE_SEGMENTS={book:"course",dictionary:"dictionary",progress:"progress",assessment:"assessment",account:"account"};
export function professionalPagePath(course,view="home",chapterIndex=0,preview=false){
 const base=(preview?PROFESSIONAL_PREVIEW:PROFESSIONAL_HOME)+"/"+professionalSlug(course);
 if(view==="home")return preview?base:base+"/home";
 if(view==="lesson")return base+"/day-"+(chapterIndex+1);
 return base+"/"+(PAGE_SEGMENTS[view]||"course");
}
export function parseProfessionalPage(path,course,preview=false){
 const value=trimPath(path),base=(preview?PROFESSIONAL_PREVIEW:PROFESSIONAL_HOME)+"/"+professionalSlug(course);
 if(value===base||(!preview&&value===base+"/home")||(!preview&&value===PROFESSIONAL_HOME)||(preview&&professionalSlug(course)==="healthcare"&&(value===PROFESSIONAL_HOME+"/healthcare"||value===PROFESSIONAL_PREVIEW)))return {view:"home",chapterIndex:0};
 if(!value.startsWith(base+"/"))return {view:"not-found",chapterIndex:0};
 const suffix=value.slice(base.length+1);
 const page=Object.keys(PAGE_SEGMENTS).find(key=>PAGE_SEGMENTS[key]===suffix);
 if(page)return {view:page,chapterIndex:0};
 const match=/^day-([1-9]\d*)$/.exec(suffix),index=match?Number(match[1])-1:-1;
 return Number.isSafeInteger(index)&&index>=0&&index<(course?.chapters?.length||0)?{view:"lesson",chapterIndex:index}:{view:"not-found",chapterIndex:0};
}

export const professionalCheckoutPath=id=>PROFESSIONAL_HOME+"/checkout?courseId="+encodeURIComponent(id);
export function paidProfessionalDestination(course,status,now=Date.now()){
 if(!course)return "";
 const enrollment=status?.enrollments?.[course.id],policy=status?.courses?.[course.id];
 return enrollment?.status==="paid"&&Number.isFinite(enrollment.expiresAtMs)&&enrollment.expiresAtMs>now&&policy?.publishedChapters>0?professionalPagePath(course,"home"):"";
}
