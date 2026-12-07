// Legacy User-ID login only. Account creation and code issuance are handled exclusively by school-access.
const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const json=(res,status,body)=>res.status(status).json(body);
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
 const service=process.env.SUPABASE_SECRET_KEY;
 if(!service)return json(res,503,{error:"Management login सेवा कॉन्फ़िगर नहीं है।"});
 try{
  const body=typeof req.body==="string"?JSON.parse(req.body):(req.body||{});
  if(String(body.action||"")!=="login")return json(res,401,{error:"यह पुराना अकाउंट/कोड बनाने वाला रास्ता बंद है। Management-approved portal से ही अकाउंट बनाएँ।"});
  const loginId=String(body.login_id||"").trim(),password=String(body.password||"");
  if(!loginId||!password)return json(res,400,{error:"User ID और password दोनों भरें।"});
  const headers={apikey:service,"Content-Type":"application/json"};
  const lookup=await fetch(SUPABASE_URL+"/rest/v1/profiles?login_id=ilike."+encodeURIComponent(loginId)+"&select=phone,is_active,role&limit=1",{headers});
  const rows=await lookup.json().catch(()=>[]);
  if(!lookup.ok)return json(res,503,{error:"User ID जाँच नहीं हो सकी।"});
  const profile=rows?.[0];
  if(!profile||!profile.is_active||!profile.phone)return json(res,403,{error:"यह User ID अभी अप्रूव/सक्रिय नहीं है।"});
  if(!["owner","principal","management","accountant"].includes(profile.role))return json(res,403,{error:"इस भूमिका के लिए अपना स्वीकृत Access Code या Employee ID इस्तेमाल करें।"});
  const sign=await fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,"Content-Type":"application/json"},body:JSON.stringify({phone:String(profile.phone).replace(/^\+/,""),password})});
  const session=await sign.json().catch(()=>({}));
  if(!sign.ok)return json(res,401,{error:session.msg||session.message||session.error_description||"User ID या password गलत है।"});
  return json(res,200,{session:{access_token:session.access_token,refresh_token:session.refresh_token},role:profile.role});
 }catch(e){console.error("school-users login endpoint",String(e?.message||e));return json(res,500,{error:"सर्वर में अस्थायी समस्या है।"});}
}
