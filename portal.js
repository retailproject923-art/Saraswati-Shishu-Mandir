const ROLE=document.body.dataset.role;
const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
const labels={teacher:"शिक्षक पोर्टल",parent:"अभिभावक पोर्टल",student:"विद्यार्थी पोर्टल",staff:"कर्मचारी पोर्टल",accountant:"लेखाकार पोर्टल"};
const redirectToApp=()=>location.replace("/?portal="+encodeURIComponent(ROLE));
async function checkSession(session){
 if(!session||!client)return false;
 const {data,error}=await client.from("profiles").select("full_name,role,is_active").eq("id",session.user.id).single();
 const allowedRole=ROLE==="management"?["owner","principal","management","accountant"].includes(data?.role):data?.role===ROLE;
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
 e.preventDefault();const login=$("portalLoginId").value.trim(),password=$("portalPassword").value;
 if(!client){$("portalStatus").textContent="लॉगिन सेवा उपलब्ध नहीं है। पेज रीफ्रेश करें।";return}
 if(!login||!password){$("portalStatus").textContent="User ID / मोबाइल / ईमेल और पासवर्ड भरें।";return}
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
   const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-8),pageContext:{page:ROLE==="parent"?"Parent Portal / अभिभावक पोर्टल":"Teacher Portal / शिक्षक पोर्टल",visiblePageContent:ROLE==="parent"?"Parent login, child fees, attendance, report card, school store and donation information.":"Teacher login, attendance, homework upload, authorised student records, duty and salary information."},preferredLanguage:"hi"})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"AI सेवा अभी उपलब्ध नहीं है।");
   const answer=String(data.answer||"अभी जवाब नहीं मिला।");waiting.textContent=answer;history.push({role:"assistant",content:answer});status.textContent=data.grounded?"जवाब के साथ स्रोत उपलब्ध हैं।":"AI उत्तर गलत हो सकता है; स्कूल की आधिकारिक जानकारी Management से पुष्टि करें।";
  }catch(error){waiting.textContent=error.message||"AI सेवा में समस्या है।";status.textContent="कृपया कुछ देर बाद फिर प्रयास करें।"}
  finally{send.disabled=false;input.focus();list.scrollTop=list.scrollHeight}
 });
})();
// Keep every role portal connected to the shared school app shell for offline opening.
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(()=>{}));}
