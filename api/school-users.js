// Secure school account creation and User-ID login.
// Requires SUPABASE_SECRET_KEY in Vercel Production. Never expose this key in the browser.
const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const json=(res,status,body)=>res.status(status).json(body);
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
 const service=process.env.SUPABASE_SECRET_KEY;
 if(!service)return json(res,503,{error:"Management account setup pending: Vercel Production में SUPABASE_SECRET_KEY जोड़ना बाकी है।"});
 try{
  const body=typeof req.body==="string"?JSON.parse(req.body):(req.body||{});
  const action=String(body.action||"");
  const headers={apikey:service,"Content-Type":"application/json"};
  if(action==="code_login"){
   const code=String(body.code||"").trim().toUpperCase();
   if(!/^SSM-[A-F0-9]{20}$/.test(code))return json(res,400,{error:"स्कूल का सही Access Code डालें।"});
   const lookup=await fetch(SUPABASE_URL+"/rest/v1/profiles?login_id=eq."+encodeURIComponent(code)+"&select=phone,is_active,role&limit=1",{headers});
   const rows=await lookup.json().catch(()=>[]);
   if(!lookup.ok)return json(res,503,{error:"Access Code जाँच नहीं हो सकी।"});
   const p=rows?.[0];
   if(!p||!p.is_active||!p.phone)return json(res,403,{error:"यह कोड अभी Management द्वारा जारी/सक्रिय नहीं है।"});
   const sign=await fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,"Content-Type":"application/json"},body:JSON.stringify({phone:String(p.phone||"").replace(/^\+/,""),password:code})});
   const session=await sign.json().catch(()=>({}));
   if(!sign.ok)return json(res,401,{error:"Access Code गलत है या बंद किया गया है।"});
   return json(res,200,{session:{access_token:session.access_token,refresh_token:session.refresh_token},role:p.role});
  }
  if(action==="login"){
   const loginId=String(body.login_id||"").trim();
   const password=String(body.password||"");
   if(!loginId||!password)return json(res,400,{error:"User ID और password दोनों भरें।"});
   const lookup=await fetch(SUPABASE_URL+"/rest/v1/profiles?login_id=ilike."+encodeURIComponent(loginId)+"&select=phone,is_active,role&limit=1",{headers});
   const rows=await lookup.json().catch(()=>[]);
   if(!lookup.ok)return json(res,503,{error:"User ID जाँच नहीं हो सकी।"});
   const p=rows?.[0];
   if(!p||!p.is_active||!p.phone)return json(res,403,{error:"यह User ID अभी अप्रूव/सक्रिय नहीं है।"});
   const sign=await fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,"Content-Type":"application/json"},body:JSON.stringify({phone:String(p.phone||"").replace(/^\+/,""),password})});
   const session=await sign.json().catch(()=>({}));
   if(!sign.ok)return json(res,401,{error:session.msg||session.message||session.error_description||"User ID या password गलत है।"});
   return json(res,200,{session:{access_token:session.access_token,refresh_token:session.refresh_token}});
  }
  if(action!=="create"&&action!=="list_codes")return json(res,400,{error:"Invalid action"});
  const auth=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
  if(!auth)return json(res,401,{error:"Management login जरूरी है।"});
  const who=await fetch(SUPABASE_URL+"/auth/v1/user",{headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+auth}});
  const caller=await who.json().catch(()=>({}));
  if(!who.ok||!caller.id)return json(res,401,{error:"लॉगिन सत्र समाप्त है। दोबारा लॉगिन करें।"});
  const pr=await fetch(SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(caller.id)+"&select=role,is_active",{headers});
  const profiles=await pr.json().catch(()=>[]);
  const admin=profiles?.[0];
  if(!admin?.is_active||!["owner","principal","management"].includes(admin.role))return json(res,403,{error:"केवल सक्रिय Management/Owner अकाउंट यह काम कर सकता है।"});
  if(action==="list_codes"){
   const list=await fetch(SUPABASE_URL+"/rest/v1/school_access_codes?select=id,code,assigned_role,assigned_user_id,is_active,created_at,assigned_at&order=created_at.asc&limit=2000",{headers});
   const codes=await list.json().catch(()=>[]);
   if(!list.ok)return json(res,503,{error:"Access Code सूची नहीं खुली।"});
   return json(res,200,{codes});
  }
  const fullName=String(body.full_name||"").trim();
  const phone=String(body.phone||"").replace(/[\s()-]/g,"");
  const role=String(body.role||"");
  const allowed=["management","accountant","teacher","staff","parent","student"];
  if(!fullName||!/^\+[1-9]\d{7,14}$/.test(phone)||!allowed.includes(role))return json(res,400,{error:"नाम, +91 सहित सही फोन और सही भूमिका भरें।"});
  // Never issue a code from another role pool. Parent and student share the student-code pool.
  const codeRoleFilter=role==="parent"?"&assigned_role=in.(parent,student)":"&assigned_role=eq."+encodeURIComponent(role);
  const pool=await fetch(SUPABASE_URL+"/rest/v1/school_access_codes?assigned_user_id=is.null&is_active=eq.true"+codeRoleFilter+"&select=id,code&order=created_at.asc&limit=1",{headers});
  const available=await pool.json().catch(()=>[]);
  if(!pool.ok||!available?.[0])return json(res,503,{error:"अभी कोई खाली Access Code नहीं है।"});
  const accessCode=available[0].code,codeId=available[0].id,loginId=accessCode,password=accessCode;
  if(admin.role==="management"&&role==="management")return json(res,403,{error:"Management अकाउंट केवल Owner/Principal बना सकता है।"});
  const created=await fetch(SUPABASE_URL+"/auth/v1/admin/users",{method:"POST",headers,body:JSON.stringify({phone,password,phone_confirm:true,user_metadata:{full_name:fullName,role,login_id:loginId}})});
  const user=await created.json().catch(()=>({}));
  if(!created.ok)return json(res,400,{error:user.msg||user.message||user.error_description||"अकाउंट नहीं बन पाया। Phone Auth provider और फोन नंबर जाँचें।"});
  const saved=await fetch(SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(user.id),{method:"PATCH",headers:{...headers,Prefer:"return=minimal"},body:JSON.stringify({full_name:fullName,phone,login_id:loginId,role,is_active:true})});
  if(!saved.ok){console.error("Profile update failed",saved.status,await saved.text());return json(res,500,{error:"Auth अकाउंट बन गया, लेकिन प्रोफाइल अपडेट नहीं हुआ। Owner से संपर्क करें।"});}
  const assigned=await fetch(SUPABASE_URL+"/rest/v1/school_access_codes?id=eq."+encodeURIComponent(codeId)+"&assigned_user_id=is.null",{method:"PATCH",headers:{...headers,Prefer:"return=minimal"},body:JSON.stringify({assigned_user_id:user.id,assigned_role:role,assigned_at:new Date().toISOString()})});
  if(!assigned.ok){console.error("Access code assignment failed",assigned.status);return json(res,500,{error:"अकाउंट बना, लेकिन कोड असाइन नहीं हुआ। Management से सहायता लें।"});}
  return json(res,201,{ok:true,user_id:loginId,access_code:accessCode,phone,role,message:"अकाउंट बना। यह Access Code यूजर को सुरक्षित रूप से दें।"});
 }catch(e){console.error("school-users endpoint",String(e?.message||e));return json(res,500,{error:"सर्वर में अस्थायी समस्या है।"});}
}
