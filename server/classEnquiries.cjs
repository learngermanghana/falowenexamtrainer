const {sheetApi,seal,unseal,rateLimit}=require("../api/placement-attempts");
const {randomBytes}=require("node:crypto");
const TAB="Class Enquiries";
const RANGE="'Class Enquiries'";
const ORIGINS=new Set(["https://www.falowen.app","https://falowen.app","https://admin.falowen.app"]);
const fail=(status,message)=>Object.assign(Error(message),{status});
function classEnquiry(body){
  const name=String(body.name||"").trim(),email=String(body.email||"").trim().toLowerCase(),phone=String(body.phone||"").trim();
  const language=String(body.language||""),classSlug=String(body.classSlug||""),className=String(body.className||"").trim(),level=String(body.level||""),requestId=String(body.requestId||"");
  if(body.website||body.consentToContact!==true||name.length<2||name.length>120||email.length>180||
     !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)||!/^\+[1-9]\d{7,14}$/.test(phone)||
     !["german","swahili"].includes(language)||! /^[a-z0-9-]{1,120}$/.test(classSlug)||!className||className.length>160||
     !/^(A1|A2|B1|B2|C1|C2)$/.test(level)||! /^[a-z0-9-]{12,90}$/.test(requestId))
    throw fail(400,"Please check your contact details, class and permission.");
  const cleanDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||"")?value:"";
  return {id:"cl_"+requestId,createdAt:new Date().toISOString(),name,email,number:phone,language,classSlug,className,level,classId:String(body.classId||classSlug).slice(0,160),startDate:cleanDate(body.startDate),endDate:cleanDate(body.endDate),source:"classes-brochure",status:"new_lead",paymentStatus:"not_requested",consentToContact:true};
}
function privateBook(){
  const book=process.env.PLACEMENT_ANNOUNCEMENT_SHEET_ID;
  if(!book||book!==process.env.PLACEMENT_VERIFIED_PRIVATE_SHEET_ID)throw fail(503,"Private enquiry storage is not configured.");
  return book;
}
async function tab(call,create){
  const read=async()=>{const meta=await call("?fields=sheets(properties(sheetId,title))");return meta.sheets?.find(s=>s.properties.title===TAB)?.properties.sheetId;};
  let id=await read();if(id!=null||!create)return id;
  try{
    const sheetId=randomBytes(4).readUInt32BE(0)%2000000000+1;
    await call(":batchUpdate",{method:"POST",body:{requests:[
      {addSheet:{properties:{sheetId,title:TAB}}},
      {updateCells:{start:{sheetId,rowIndex:0,columnIndex:0},rows:[{values:["Lead ID","Created (UTC)","Encrypted record"].map(stringValue=>({userEnteredValue:{stringValue}}))}],fields:"userEnteredValue"}}
    ]}});return sheetId;
  }catch(error){id=await read();if(id==null)throw error;return id;}
}
async function allowedLanguages(req, verifyToken = (token, checkRevoked) => {
  // Resolve the SDK from the Functions package, where it is installed in CI and Vercel.
  const admin = require("../functions/node_modules/firebase-admin");
  return admin.auth().verifyIdToken(token, checkRevoked);
}){
  const token=String(req.headers.authorization||"").match(/^Bearer\s+(\S+)$/i)?.[1];
  if(!token)throw fail(401,"Sign-in required.");
  let claims;try{claims=await verifyToken(token,true);}catch{throw fail(401,"Invalid sign-in.");}
  if(claims.admin===true||claims.role==="admin"||(claims.email_verified===true&&String(claims.email).toLowerCase()==="moxflex@gmail.com"))return ["german","swahili"];
  if((claims.staff===true||["staff","tutor"].includes(claims.role))&&Array.isArray(claims.staffPages)&&claims.staffPages.includes("leads")&&Array.isArray(claims.staffLanguages))return claims.staffLanguages.filter(x=>["german","swahili"].includes(x));
  throw fail(403,"Leads access required.");
}
async function save(call,row){
  const sheetId=await tab(call,true),key="classlead_"+row.id.replace(/-/g,"_");
  const requests=[
    {addNamedRange:{namedRange:{name:key,range:{sheetId,startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:1}}}},
    {appendCells:{sheetId,rows:[{values:[row.id,row.createdAt,seal(row)].map(stringValue=>({userEnteredValue:{stringValue}}))}],fields:"userEnteredValue"}}
  ];
  try{await call(":batchUpdate",{method:"POST",body:{requests}});}
  catch(error){const existing=await call("/values/"+key).catch(()=>null);if(existing?.values?.[0]?.[0]!=="Lead ID")throw error;}
}
async function classEnquiriesHandler(req,res){
  const origin=String(req.headers.origin||"");
  if(ORIGINS.has(origin)){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Access-Control-Allow-Headers","Authorization, Content-Type");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");}
  res.setHeader("Vary","Origin");res.setHeader("Cache-Control","no-store");
  if(req.method==="OPTIONS")return res.status(204).end();
  try{
    if(req.method==="POST"){
      if(!ORIGINS.has(origin)||origin==="https://admin.falowen.app")throw fail(403,"Invalid origin.");
      rateLimit(req);
      const row=classEnquiry(typeof req.body==="string"?JSON.parse(req.body):req.body||{});
      const book=privateBook(),call=(path,options)=>sheetApi(path,options,book);
      await save(call,row);return res.status(200).json({ok:true,id:row.id});
    }
    if(req.method==="GET"){
      const languages=await allowedLanguages(req),book=privateBook(),call=(path,options)=>sheetApi(path,options,book);
      if(await tab(call,false)==null)return res.status(200).json({ok:true,leads:[]});
      const data=await call("/values/"+encodeURIComponent(RANGE+"!A2:C"));
      const leads=(data.values||[]).flatMap(row=>{try{const x=unseal(row[2]);return x.consentToContact===true&&languages.includes(x.language)?[x]:[];}catch{return [];}});
      return res.status(200).json({ok:true,leads:leads.reverse()});
    }
    return res.status(405).json({ok:false});
  }catch(error){const status=Number(error.status)||503;return res.status(status).json({ok:false,error:status>=500?"Enquiry service temporarily unavailable.":error.message});}
}
module.exports={classEnquiriesHandler,classEnquiry,allowedLanguages};
