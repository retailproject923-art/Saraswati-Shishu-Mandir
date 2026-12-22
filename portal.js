const ROLE=document.body.dataset.role;
const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const SCHOOL_ACCESS_ENDPOINT=SUPABASE_URL+"/functions/v1/school-access";
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
const labels={teacher:"शिक्षक पोर्टल",parent:"अभिभावक पोर्टल",student:"विद्यार्थी पोर्टल",staff:"कर्मचारी पोर्टल",family:"अभिभावक एवं छात्र पोर्टल",teacherstaff:"शिक्षक एवं स्टाफ पोर्टल",accountant:"लेखाकार पोर्टल"};
const redirectToApp=()=>location.replace("/?portal="+encodeURIComponent(ROLE));
async function checkSession(session){
 if(!session||!client)return false;
 const {data,error}=await client.from("profiles").select("full_name,role,is_active").eq("id",session.user.id).single();
 const allowedRole=ROLE==="management"?["owner","principal","management","accountant"].includes(data?.role):ROLE==="family"?["parent","student"].includes(data?.role):ROLE==="teacherstaff"?["teacher","staff"].includes(data?.role):data?.role===ROLE;
 if(error||!data||!data.is_active||!allowedRole){
  await client.auth.signOut();
  $("portalStatus").textContent=error?"प्रोफाइल जाँच नहीं हुई: "+error.message:"यह लॉगिन इस पोर्टल की भूमिका के लिए नहीं है। सही रोल वाला अकाउंट इस्तेमाल करें।";
  return false;
 }
 redirectToApp();return true;
}
$("portalTitle").textContent=labels[ROLE]||"विद्यालय पोर्टल";
if(ROLE==="student"){document.querySelector(".features").innerHTML="<b>इस ऐप में</b><ul><li>अपनी उपस्थिति</li><li>होमवर्क और कॉपी/किताब की सूचना</li><li>अपना रिपोर्ट कार्ड</li><li>विद्यालय सूचना</li></ul>"}else if(ROLE==="staff"){document.querySelector(".features").innerHTML="<b>इस ऐप में</b><ul><li>Management द्वारा अधिकृत कर्मचारी सुविधा</li><li>विद्यालय सूचना</li><li>अपनी ड्यूटी जानकारी</li></ul>"}
$("portalRoleHint").textContent=ROLE==="teacher"?"अपनी उपस्थिति, कक्षा/विषय, होमवर्क अपलोड और केवल अधिकृत विद्यार्थी रिकॉर्ड।":ROLE==="parent"?"स्कूल स्टोर, दान और अपने बच्चे की फीस, उपस्थिति व रिपोर्ट।":ROLE==="student"?"अपनी उपस्थिति, होमवर्क, रिपोर्ट कार्ड और स्कूल सूचना।":ROLE==="staff"?"Management द्वारा अधिकृत कर्मचारी सेवाएँ और विद्यालय सूचना।":"लेखाकार लॉगिन से स्कूल के सभी मैनेजमेंट मॉड्यूल और खाते।";
$("portalLoginForm").addEventListener("submit",async e=>{
 e.preventDefault();const codeInput=$("portalAccessCode");
 if(codeInput){
  const code=codeInput.value.trim().toUpperCase();
  const employeePortal=ROLE==="teacher"||ROLE==="staff"||ROLE==="teacherstaff";
  const validEmployee=ROLE==="teacher"?/^TCH-\\d{4}-[A-F0-9]{8}$/.test(code):ROLE==="staff"?/^STF-\\d{4}-[A-F0-9]{8}$/.test(code):ROLE==="teacherstaff"?/^(?:TCH|STF)-\\d{4}-[A-F0-9]{8}$/.test(code):false;
  const validAccess=/^(?:SSM-[A-F0-9]{20}|STD-\\d{4}-[A-F0-9]{8})$/.test(code);
  if(employeePortal?!validEmployee:!validAccess){$("portalStatus").textContent=employeePortal?"सही Teacher/Staff Employee ID डालें।":"Management द्वारा दिया गया सही Parent/Student Access Code डालें।";return}
  $("portalStatus").textContent="Access Code जाँचा जा रहा है…";$("portalSubmit").disabled=true;
  try{
   const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY},body:JSON.stringify({action:"code_login",code})});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Access Code से प्रवेश नहीं हुआ।");
   const {data,error}=await client.auth.setSession(result.session);if(error)throw error;
   if(!await checkSession(data.session))return;
  }catch(error){$("portalStatus").textContent="लॉगिन नहीं हुआ: "+(error.message||"कोड जाँचें।")}
  finally{$("portalSubmit").disabled=false}
  return;
 }
 const login=$("portalLoginId").value.trim(),password=$("portalPassword").value;
 if(!client){$("portalStatus").textContent="लॉगिन सेवा उपलब्ध नहीं है। पेज रीफ्रेश करें।";return}
 if(!login||!password){$("portalStatus").textContent="User ID और password भरें।";return}
 $("portalStatus").textContent="लॉगिन जाँचा जा रहा है…";$("portalSubmit").disabled=true;
 try{
  let session=null;
  if(login.includes("@")){
   const {data,error}=await client.auth.signInWithPassword({email:login,password});
   if(error)throw error;session=data.session;
  }else{
   const response=await fetch("/api/school-users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"login",login_id:login,password})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"लॉगिन नहीं हुआ।");
   const {data:sessionData,error}=await client.auth.setSession(data.session);if(error)throw error;session=sessionData.session;
  }
  if(!await checkSession(session))return;
 }catch(error){$("portalStatus").textContent="लॉगिन नहीं हुआ: "+(error.message||"जानकारी जाँचें।")}
 finally{$("portalSubmit").disabled=false}
});
$("portalLogout").addEventListener("click",async()=>{await client?.auth.signOut();$("portalLoginForm").reset();$("portalStatus").textContent="लॉगआउट हो गया।"});
client?.auth.getSession().then(({data})=>{if(data.session)checkSession(data.session)});
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("portalInstall").classList.remove("hidden")});
$("portalInstall").addEventListener("click",async()=>{
 if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null}
 else $("portalStatus").textContent="Chrome के ऊपर ⋮ मेन्यू खोलें और 'Install app' या 'Add to Home screen' चुनें।";
});
window.addEventListener("appinstalled",()=>{$("portalInstall").classList.add("hidden");$("portalStatus").textContent="ऐप इंस्टॉल हो गया।"});

/* Role-specific AI helper on standalone parent/teacher login pages. */
(function initPortalAI(){
 const form=document.getElementById("portalAIForm"),input=document.getElementById("portalAIInput");
 const panel=document.getElementById("portalAI"),toggle=document.getElementById("portalAIChatToggle");
 if(panel&&toggle){const setOpen=open=>{panel.hidden=!open;toggle.setAttribute("aria-expanded",String(open));if(open)input?.focus();};toggle.addEventListener("click",()=>setOpen(panel.hidden));document.getElementById("portalAIMinimize")?.addEventListener("click",()=>setOpen(false));document.querySelectorAll("[data-portal-ai-prompt]").forEach(button=>button.addEventListener("click",()=>{if(input){input.value=button.dataset.portalAiPrompt||"";form?.requestSubmit();}}));}
 const list=document.getElementById("portalAIMessages"),status=document.getElementById("portalAIStatus"),send=document.getElementById("portalAISend");
 if(!form||!input||!list||!status||!send)return;
 const history=[];
 const addMessage=(role,text)=>{const node=document.createElement("div");node.className="ai-help-message"+(role==="user"?" user":"");node.textContent=text;list.appendChild(node);list.scrollTop=list.scrollHeight;return node};
 form.addEventListener("submit",async event=>{
  event.preventDefault();const text=input.value.trim();if(!text)return;
  addMessage("user",text);history.push({role:"user",content:text});input.value="";send.disabled=true;status.textContent="ऋषिका AI जवाब तैयार कर रही है…";
  const waiting=addMessage("assistant","सोच रही हूँ…");
  try{
   const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-8),pageContext:{page:ROLE==="parent"?"Parent Portal / अभिभावक पोर्टल":ROLE==="family"?"Parent & Student Portal / अभिभावक एवं छात्र पोर्टल":ROLE==="teacherstaff"?"Teacher & Staff Portal / शिक्षक एवं स्टाफ पोर्टल":"Teacher Portal / शिक्षक पोर्टल",visiblePageContent:ROLE==="parent"||ROLE==="family"?"Parent and student login, fees, attendance, report card, homework, school store and donation information.":"Teacher and staff login, attendance, homework, authorised student records, duty and salary information."},preferredLanguage:"hi"})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"AI सेवा अभी उपलब्ध नहीं है।");
   const answer=String(data.answer||"अभी जवाब नहीं मिला।");waiting.textContent=answer;history.push({role:"assistant",content:answer});status.textContent=data.grounded?"जवाब के साथ स्रोत उपलब्ध हैं।":"AI उत्तर गलत हो सकता है; स्कूल की आधिकारिक जानकारी Management से पुष्टि करें।";
  }catch(error){waiting.textContent=error.message||"AI सेवा में समस्या है।";status.textContent="कृपया कुछ देर बाद फिर प्रयास करें।"}
  finally{send.disabled=false;input.focus();list.scrollTop=list.scrollHeight}
 });
})();
$("portalShareBtn")?.addEventListener("click",async()=>{
 const url=location.origin+location.pathname,title="सरस्वती शिशु मंदिर — "+(labels[ROLE]||"School Portal");
 const text="यह विद्यालय का अधिकृत पोर्टल है। प्रवेश के लिए Management द्वारा जारी Access Code इस्तेमाल करें।";
 try{if(navigator.share){await navigator.share({title,text,url});return}await navigator.clipboard.writeText(url);$("portalStatus").textContent="पोर्टल लिंक कॉपी हो गया।"}catch(error){if(error.name!=="AbortError")$("portalStatus").textContent="शेयर नहीं हुआ। लिंक: "+url}
});
// Keep every role portal connected to the shared school app shell for offline opening.
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(()=>{}));}


/* Shared free-tier Gemini AI helper for roles that do not already have a chat widget. */
(function initSharedRoleAI(){
 if(document.getElementById("portalAIForm"))return;
 const roleNames={management:"Management / प्रबंधन",student:"Student / विद्यार्थी",staff:"Staff / कर्मचारी",family:"Parent & Student / अभिभावक एवं छात्र",teacherstaff:"Teacher & Staff / शिक्षक एवं स्टाफ",accountant:"Accountant / लेखाकार"};
 const roleName=roleNames[ROLE]||labels[ROLE]||"School Portal";
 const style=document.createElement("style");
 style.textContent=`
 #sharedRoleAI{position:fixed;right:14px;bottom:14px;z-index:1200;font-family:inherit}
 #sharedRoleAI button{font:inherit;cursor:pointer}
 #sharedRoleAI .srai-launch{border:0;border-radius:999px;background:#7b2d26;color:#fff;padding:12px 16px;font-weight:700;box-shadow:0 8px 28px #442c1530}
 #sharedRoleAI .srai-panel{width:min(360px,calc(100vw - 28px));height:min(480px,calc(100vh - 100px));display:flex;flex-direction:column;background:#fff;border:1px solid #e5ded4;border-radius:18px;box-shadow:0 12px 40px #442c1525;overflow:hidden;margin-bottom:10px}
 #sharedRoleAI .srai-panel[hidden]{display:none}
 #sharedRoleAI .srai-head{display:flex;align-items:center;gap:10px;background:#fffaf4;border-bottom:1px solid #ead9c9;padding:12px}
 #sharedRoleAI .srai-head strong{flex:1;color:#7b2d26}
 #sharedRoleAI .srai-head button{border:0;border-radius:8px;padding:5px 10px;background:#eee7df;color:#332a22}
 #sharedRoleAI .srai-messages{flex:1;overflow:auto;padding:12px;display:grid;align-content:start;gap:8px}
 #sharedRoleAI .srai-msg{padding:10px 12px;border-radius:12px;background:#f4eee7;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.92rem}
 #sharedRoleAI .srai-msg.user{background:#7b2d26;color:#fff;margin-left:12%}
 #sharedRoleAI .srai-suggestions{display:flex;gap:6px;padding:8px;overflow:auto}
 #sharedRoleAI .srai-suggestions button{white-space:nowrap;border:0;border-radius:999px;padding:7px 9px;background:#f4eee7;color:#7b2d26;font-size:.8rem}
 #sharedRoleAI .srai-form{display:flex;gap:6px;padding:10px;border-top:1px solid #eee7df}
 #sharedRoleAI textarea{flex:1;min-width:0;resize:none;border:1px solid #d8d0c5;border-radius:10px;padding:10px;font:inherit}
 #sharedRoleAI .srai-form button{border:0;border-radius:10px;background:#7b2d26;color:#fff;padding:10px 12px}
 #sharedRoleAI .srai-status{margin:0;padding:0 12px 8px;color:#7b2d26;font-size:.8rem;min-height:1.2em}
 #sharedRoleAI .srai-note{font-size:.72rem;color:#81796f;padding:0 12px 10px}
 `;
 document.head.appendChild(style);
 const root=document.createElement("div");root.id="sharedRoleAI";
 root.innerHTML=`
 <section class="srai-panel" id="sraiPanel" hidden aria-label="ऋषिका AI चैट">
  <header class="srai-head"><strong>✦ ऋषिका AI — ${roleName}</strong><button type="button" id="sraiClose" aria-label="चैट बंद करें">−</button></header>
  <div class="srai-messages" id="sraiMessages" aria-live="polite"><div class="srai-msg">नमस्ते! मैं ऋषिका AI हूँ। ${roleName} पोर्टल और सामान्य सवालों में मदद कर सकती हूँ।</div></div>
  <div class="srai-suggestions"><button type="button" data-srai-prompt="इस पोर्टल का उपयोग कैसे करें?">पोर्टल सहायता</button><button type="button" data-srai-prompt="स्कूल की जानकारी कहाँ मिलेगी?">स्कूल जानकारी</button></div>
  <form class="srai-form" id="sraiForm"><textarea id="sraiInput" rows="1" maxlength="1200" placeholder="अपना सवाल लिखें…" required aria-label="AI से सवाल पूछें"></textarea><button id="sraiSend" type="submit" aria-label="सवाल भेजें">➤</button></form>
  <p class="srai-status" id="sraiStatus" role="status"></p><div class="srai-note">AI उत्तर गलत हो सकते हैं। पासवर्ड, OTP या निजी छात्र रिकॉर्ड न लिखें।</div>
 </section><button class="srai-launch" id="sraiLaunch" type="button" aria-expanded="false">✦ ऋषिका AI</button>`;
 document.body.appendChild(root);
 const panel=document.getElementById("sraiPanel"),launch=document.getElementById("sraiLaunch"),input=document.getElementById("sraiInput"),form=document.getElementById("sraiForm"),list=document.getElementById("sraiMessages"),status=document.getElementById("sraiStatus"),send=document.getElementById("sraiSend");
 const history=[];
 const add=(role,text)=>{const node=document.createElement("div");node.className="srai-msg"+(role==="user"?" user":"");node.textContent=text;list.appendChild(node);list.scrollTop=list.scrollHeight;return node};
 const open=show=>{panel.hidden=!show;launch.setAttribute("aria-expanded",String(show));if(show)input.focus()};
 launch.addEventListener("click",()=>open(panel.hidden));document.getElementById("sraiClose").addEventListener("click",()=>open(false));
 root.querySelectorAll("[data-srai-prompt]").forEach(b=>b.addEventListener("click",()=>{input.value=b.dataset.sraiPrompt;form.requestSubmit()}));
 form.addEventListener("submit",async e=>{
  e.preventDefault();const question=input.value.trim();if(!question)return;
  add("user",question);history.push({role:"user",content:question});input.value="";send.disabled=true;status.textContent="ऋषिका AI जवाब तैयार कर रही है…";const waiting=add("assistant","सोच रही हूँ…");
  try{
   const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-8),pageContext:{page:roleName,visiblePageContent:document.querySelector("main")?.innerText?.slice(0,3000)||roleName},preferredLanguage:"hi"})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"AI सेवा अभी उपलब्ध नहीं है।");
   const answer=String(data.answer||"अभी जवाब नहीं मिला।");waiting.textContent=answer;history.push({role:"assistant",content:answer});status.textContent=data.grounded?"जवाब के साथ स्रोत उपलब्ध हैं।":"AI उत्तर गलत हो सकता है; आधिकारिक जानकारी Management से पुष्टि करें।";
  }catch(err){waiting.textContent=err.message||"AI सेवा में समस्या है।";status.textContent="कुछ देर बाद फिर प्रयास करें।"}
  finally{send.disabled=false;input.focus();list.scrollTop=list.scrollHeight}
 });
})();
