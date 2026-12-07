"use strict";
const crypto = require("node:crypto");
const ORIGIN = "https://falowen.app";
const REDIRECT = ORIGIN + "/api/auth/linkedin/callback";
const COLLECTION = "falowenLinkedInIdentities";
const digest = s => crypto.createHash("sha256").update(s).digest("hex");
const random = () => crypto.randomBytes(32).toString("base64url");
const equal = (a,b) => typeof a === "string" && typeof b === "string" && Buffer.byteLength(a) === Buffer.byteLength(b) && crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const config = () => {
  if (!process.env.LINKEDIN_CLIENT_ID || !process.env.LINKEDIN_CLIENT_SECRET || (process.env.LINKEDIN_REDIRECT_URI || REDIRECT) !== REDIRECT) return null;
  return { id: process.env.LINKEDIN_CLIENT_ID, secret: process.env.LINKEDIN_CLIENT_SECRET };
};
const sign = (value, secret) => crypto.createHmac("sha256",secret).update("falowen-linkedin-v1:"+value).digest("base64url");
function makeState(mode, uid, proofHash, secret) {
  const body=Buffer.from(JSON.stringify({mode,uidHash:uid?digest(uid):null,proofHash,nonce:random(),exp:Date.now()+600000})).toString("base64url");
  return body+"."+sign(body,secret);
}
function readState(state, proof, secret) {
  if(typeof state!=="string"||state.length>2048||typeof proof!=="string"||! /^[a-f0-9]{64}$/.test(proof)) throw Error("Invalid session");
  const [body,sig,extra]=state.split(".");
  if(extra!==undefined||!body||!equal(sig,sign(body,secret))) throw Error("Invalid session");
  const data=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));
  if(data.exp<=Date.now()||!equal(data.proofHash,digest(proof))||!["link","login"].includes(data.mode)) throw Error("Invalid session");
  return data;
}
async function subjectFromCode(code, state, cfg) {
  if(typeof code!=="string"||!code||code.length>2048) throw Error("Invalid code");
  const result=await fetch("https://www.linkedin.com/oauth/v2/accessToken",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:REDIRECT,client_id:cfg.id,client_secret:cfg.secret}),signal:AbortSignal.timeout(12000)});
  if(!result.ok) throw Error("Provider exchange failed");
  const {id_token:token}=await result.json();
  if(typeof token!=="string"||token.length>16384) throw Error("Invalid identity token");
  const parts=token.split(".");
  if(parts.length!==3) throw Error("Invalid identity token");
  const [h,p,s]=parts;
  const header=JSON.parse(Buffer.from(h,"base64url").toString("utf8"));
  if(header.alg!=="RS256"||typeof header.kid!=="string") throw Error("Invalid signing algorithm");
  const keyResponse=await fetch("https://www.linkedin.com/oauth/openid/jwks",{signal:AbortSignal.timeout(10000)});
  if(!keyResponse.ok) throw Error("Identity keys unavailable");
  const {keys}=await keyResponse.json();
  const jwk=keys.find(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.use||k.use==="sig"));
  if(!jwk||!crypto.verify("RSA-SHA256",Buffer.from(h+"."+p),crypto.createPublicKey({key:jwk,format:"jwk"}),Buffer.from(s,"base64url"))) throw Error("Invalid signature");
  const claims=JSON.parse(Buffer.from(p,"base64url").toString("utf8")), now=Math.floor(Date.now()/1000);
  if(claims.iss!=="https://www.linkedin.com"||claims.aud!==cfg.id||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||claims.iat<now-600||claims.nonce!==state.nonce||typeof claims.sub!=="string"||!claims.sub) throw Error("Invalid identity claims");
  return digest(cfg.id+":"+claims.sub);
}
const blocked = d => ["pending","processing","completed"].includes(d?.status);
const ACTIVE = new Set(["active","paid","partial","pending","enrolled","registered","ongoing","current","trial_active","trial_expired"]);
const BLOCKED_PAYMENT = new Set(["failed","overdue","rejected","cancelled","canceled"]);
function allowsStudentLogin(profile, independentContracts, now=Date.now()) {
  const status=String(profile.status||"").trim().toLowerCase();
  if(status&&!ACTIVE.has(status))return false;
  if(independentContracts)return true;
  const raw=profile.contractEnd;
  const end=raw?.toMillis?.() ?? (raw instanceof Date || typeof raw==="string" || typeof raw==="number" ? new Date(raw).getTime():NaN);
  if(Number.isFinite(end)&&end<=now)return false;
  return !BLOCKED_PAYMENT.has(String(profile.paymentStatus||"").trim().toLowerCase());
}
async function eligibleStudent(db,admin,uid) {
  const user=await admin.auth().getUser(uid);
  if(user.disabled||!user.emailVerified||["moxflex@gmail.com","staff@falowen.app"].includes(String(user.email||"").toLowerCase())||user.customClaims?.admin||user.customClaims?.staff||["admin","staff","tutor"].includes(user.customClaims?.role)) throw Error("Account unavailable");
  if(blocked((await db.collection("accountDeletionRequests").doc(uid).get()).data())) throw Error("Account unavailable");
  const direct=await db.collection("students").doc(uid).get();
  const matches=await db.collection("students").where("uid","==",uid).limit(2).get();
  const candidates=new Map(matches.docs.map(doc=>[doc.id,doc.data()]));
  if(direct.exists) candidates.set(direct.id,direct.data());
  if(candidates.size!==1) throw Error("Account unavailable");
  const [profileId,profile]=[...candidates.entries()][0];
  if((profile.uid&&profile.uid!==uid)||(profile.role&&String(profile.role).toLowerCase()!=="student")||String(profile.email||profile.authEmail||"").toLowerCase()!==String(user.email||"").toLowerCase()) throw Error("Account unavailable");
  const independent=profile.uid===uid && !(await db.collection("students").doc(profileId).collection("levelEnrollments").limit(1).get()).empty;
  if(!allowsStudentLogin(profile,independent))throw Error("Account unavailable");
  return user;
}
const recent = user => user?.email_verified===true && Number.isFinite(user.auth_time) && Date.now()/1000-user.auth_time<300 && user.auth_time<=Date.now()/1000+60;
function registerLinkedInRoutes(app,{admin,requireAuthenticatedUser,getFirestoreSafe}) {
  const guard=(req,res)=>{res.set("Cache-Control","no-store");res.set("Referrer-Policy","no-referrer");return config();};
  app.post("/auth/linkedin/start",async(req,res)=>{
    const cfg=guard(req,res);
    if(!cfg)return res.status(503).json({error:"LinkedIn sign-in is not enabled."});
    try {
      const {mode,proofHash}=req.body||{};
      if(!["link","login"].includes(mode)||typeof proofHash!=="string"||!/^[a-f0-9]{64}$/.test(proofHash)) return res.status(400).json({error:"Invalid request."});
      let uid=null;
      if(mode==="link"){
        const user=await requireAuthenticatedUser(req,res,{allowGuest:false});
        if(!user)return;
        if(!recent(user))return res.status(403).json({error:"Sign out and sign in again before linking LinkedIn."});
        await eligibleStudent(getFirestoreSafe(),admin,user.uid);
        uid=user.uid;
      }
      const state=makeState(mode,uid,proofHash,cfg.secret),nonce=JSON.parse(Buffer.from(state.split(".")[0],"base64url").toString("utf8")).nonce;
      const url="https://www.linkedin.com/oauth/v2/authorization?"+new URLSearchParams({response_type:"code",client_id:cfg.id,redirect_uri:REDIRECT,state,nonce,scope:"openid profile"});
      return res.json({state,url});
    }catch{return res.status(403).json({error:"LinkedIn authorization could not start."});}
  });
  app.get("/auth/linkedin/callback",(req,res)=>{
    guard(req,res);
    const nonce=random();
    res.set("Content-Security-Policy","default-src 'none'; script-src 'nonce-"+nonce+"'; frame-ancestors 'none'; base-uri 'none'");
    res.set("Content-Type","text/html; charset=utf-8");
    return res.send('<!doctype html><meta charset="utf-8"><title>Return to Falowen</title><p>Return to Falowen to finish signing in. You may close this window.</p><script nonce="'+nonce+'">const q=new URLSearchParams(location.search);const payload={type:"falowen-linkedin",state:q.get("state"),code:q.get("code"),error:q.get("error")};history.replaceState(null,"",location.pathname);if(window.opener){window.opener.postMessage(payload,"https://falowen.app");window.opener.postMessage(payload,"https://www.falowen.app");window.close();}</script>');
  });
  app.post("/auth/linkedin/complete",async(req,res)=>{
    const cfg=guard(req,res);
    if(!cfg)return res.status(503).json({error:"LinkedIn sign-in is not enabled."});
    try{
      const state=readState(req.body?.state,req.body?.proof,cfg.secret),db=getFirestoreSafe();
      let uid=null;
      if(state.mode==="link"){
        const user=await requireAuthenticatedUser(req,res,{allowGuest:false});
        if(!user)return;
        if(!equal(digest(user.uid),state.uidHash)||!recent(user))return res.status(403).json({error:"Sign in again before linking LinkedIn."});
        uid=user.uid;
        await eligibleStudent(db,admin,uid);
      }
      const subject=await subjectFromCode(req.body?.code,state,cfg);
      const subjectRef=db.collection(COLLECTION).doc("subject-"+subject);
      if(state.mode==="link"){
        const ownerRef=db.collection(COLLECTION).doc("owner-"+digest(uid));
        await db.runTransaction(async tx=>{
          const [bySubject,byOwner,deletion]=await Promise.all([tx.get(subjectRef),tx.get(ownerRef),tx.get(db.collection("accountDeletionRequests").doc(uid))]);
          if(blocked(deletion.data())||(bySubject.exists&&bySubject.data().ownerUid!==uid)||(byOwner.exists&&byOwner.data().subject!==subject))throw Error("Already linked");
          tx.set(subjectRef,{ownerUid:uid,subject});tx.set(ownerRef,{ownerUid:uid,subject});
        });
        return res.json({linked:true});
      }
      const linked=(await subjectRef.get()).data();
      if(!linked?.ownerUid)return res.status(403).json({error:"Sign in normally and connect LinkedIn from Account first."});
      uid=linked.ownerUid;
      await eligibleStudent(db,admin,uid);
      const owner=(await db.collection(COLLECTION).doc("owner-"+digest(uid)).get()).data();
      if(owner?.subject!==subject)return res.status(403).json({error:"LinkedIn account is not linked."});
      return res.json({customToken:await admin.auth().createCustomToken(uid)});
    }catch{return res.status(403).json({error:"LinkedIn sign-in could not be completed. Use your existing Falowen login."});}
  });
  app.get("/auth/linkedin/status",async(req,res)=>{
    const cfg=guard(req,res);
    if(!cfg)return res.json({enabled:false,linked:false});
    const user=await requireAuthenticatedUser(req,res,{allowGuest:false});
    if(!user)return;
    try{const data=(await getFirestoreSafe().collection(COLLECTION).doc("owner-"+digest(user.uid)).get()).data();return res.json({enabled:true,linked:!!data?.subject});}catch{return res.status(503).json({error:"LinkedIn status unavailable."});}
  });
  app.post("/auth/linkedin/disconnect",async(req,res)=>{
    guard(req,res);
    const user=await requireAuthenticatedUser(req,res,{allowGuest:false});if(!user)return;
    if(!recent(user))return res.status(403).json({error:"Sign in again before disconnecting LinkedIn."});
    try{
      const db=getFirestoreSafe(),ref=db.collection(COLLECTION).doc("owner-"+digest(user.uid));
      await db.runTransaction(async tx=>{
        const record=(await tx.get(ref)).data();if(!record)return;
        const subjectRef=db.collection(COLLECTION).doc("subject-"+record.subject),subject=(await tx.get(subjectRef)).data();
        if(subject?.ownerUid===user.uid)tx.delete(subjectRef);
        tx.delete(ref);
      });
      return res.json({linked:false});
    }catch{return res.status(503).json({error:"LinkedIn disconnect unavailable."});}
  });
}
module.exports={registerLinkedInRoutes,makeState,readState,allowsStudentLogin};
