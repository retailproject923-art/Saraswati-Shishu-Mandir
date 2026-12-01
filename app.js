const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const SCHOOL_ACCESS_ENDPOINT=SUPABASE_URL+"/functions/v1/school-access";
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
let disabledAccessLockShown=false;
async function verifyActiveSchoolAccount(){
 if(!client||disabledAccessLockShown)return;
 const {data:{session}}=await client.auth.getSession();if(!session)return;
 let statusResponse,statusData;
 try{
  statusResponse=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"check_account_status"})});
  statusData=await statusResponse.json();
 }catch{return}
 if(!statusResponse.ok||statusData.active!==false)return;
 disabledAccessLockShown=true;
 const lock=document.createElement("div");lock.id="disabledSchoolAccountLock";lock.setAttribute("role","alertdialog");lock.setAttribute("aria-modal","true");
 lock.style.cssText="position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:#16110f;color:#fff;text-align:center;font:600 18px system-ui";
 lock.innerHTML='<div><div style="font-size:48px">🔒</div><h2>Access Code बंद है</h2><p>Management ने आपका कोड Decline / बंद कर दिया है।<br>ऐप का एक्सेस रोक दिया गया है।</p><p style="font-size:14px;font-weight:400">दोबारा सक्रिय करने के लिए स्कूल Management से संपर्क करें।</p></div>';
 document.body.appendChild(lock);await client.auth.signOut();
}
if(client){setInterval(()=>verifyActiveSchoolAccount(),15000);window.addEventListener("focus",verifyActiveSchoolAccount);document.addEventListener("visibilitychange",()=>{if(!document.hidden)verifyActiveSchoolAccount()});}
const portalMode=new URLSearchParams(location.search).get("portal");
function fixRishikaName(value){return String(value??"").replace(/रीवीसा|रीविसा|रीवीशा|रीवीका|रीविका|रिवीसा|रीसिका|ऋषिका|रिशिका/g,"ऋषिका").replace(/Reevisa|Reevika|Reevica|Reevisha|Revisa|Rivisa|Rivika|Risika|Rishika/gi,"Rishika");}

$("year").textContent=new Date().getFullYear();
let currentAds=[],adIndex=0,slideTimer=null,editingId=null,pendingLoginRole=null,pendingModuleId=null;
const cachedAds=()=>{try{return JSON.parse(localStorage.getItem("school_ads_cache")||"[]")}catch{return []}};
function renderAds(ads){currentAds=ads||[];const section=$("adsSection"),slider=$("adSlider"),dots=$("adDots");if(!currentAds.length){section.classList.add("hidden");return}section.classList.remove("hidden");adIndex=0;showAd();dots.innerHTML=currentAds.map((_,i)=>`<span class="${i===0?"active":""}"></span>`).join("");}
function showAd(){if(!currentAds.length)return;const a=currentAds[adIndex];$("adSlider").innerHTML=`<article class="ad-card"><img src="${escapeAttr(a.image_path)}" alt="${escapeAttr(a.title)}" loading="lazy"><div class="ad-copy"><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.message||"")}</p>${a.target_url?'<a class="primary" rel="noopener" target="_blank" href="'+escapeAttr(a.target_url)+'">अधिक जानें</a>':""}</div></article>`;[...$("adDots").children].forEach((d,i)=>d.classList.toggle("active",i===adIndex));clearTimeout(slideTimer);slideTimer=setTimeout(()=>{adIndex=(adIndex+1)%currentAds.length;showAd()},Math.max(3,Number(a.duration_seconds)||5)*1000);}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}const escapeAttr=escapeHtml;
async function loadAds(){if(!client){renderAds(cachedAds());return}try{const {data,error}=await client.from("app_advertisements").select("id,title,message,image_path,target_url,display_order,duration_seconds,is_active,starts_at,ends_at").eq("is_active",true).order("display_order");if(error)throw error;const now=Date.now();const valid=(data||[]).filter(a=>(!a.starts_at||new Date(a.starts_at).getTime()<=now)&&(!a.ends_at||new Date(a.ends_at).getTime()>=now));localStorage.setItem("school_ads_cache",JSON.stringify(valid));renderAds(valid)}catch(e){console.warn("Ads offline/unavailable",e);renderAds(cachedAds())}}
function openRoleLogin(role,moduleId=null){closeModule();pendingLoginRole=role;pendingModuleId=moduleId;const codeOnly=["teacher","student","parent","staff"].includes(role);$("loginCodeLabel")?.classList.toggle("hidden",!codeOnly);$("loginEmail").parentElement.classList.toggle("hidden",codeOnly);$("loginPassword").parentElement.classList.toggle("hidden",codeOnly);$("forgotPasswordBtn").classList.toggle("hidden",codeOnly);const titles={teacher:"शिक्षक लॉगिन",student:"विद्यार्थी लॉगिन",parent:"अभिभावक लॉगिन",staff:"कर्मचारी लॉगिन",management:"प्रबंधन लॉगिन"};const title=$("loginDialogTitle");if(title)title.textContent=titles[role]||"प्रबंधन लॉगिन";$("loginStatus").textContent="";$("loginDialog").showModal();}
async function openAdmin(moduleId=null){closeModule();pendingLoginRole="management";pendingModuleId=moduleId;if(!client){alert("लॉगिन सेवा अभी उपलब्ध नहीं है।");return}const {data:{session}}=await client.auth.getSession();if(!session){openRoleLogin("management",moduleId);return}await showAdmin(session)}
function ensureManagementQuickActions(){
 const panel=$("adminPanel");if(!panel||$("managementQuickActions"))return;
 const bar=document.createElement("div");bar.id="managementQuickActions";bar.className="admin-quick-actions";
 const en=document.documentElement.lang==="en";bar.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:12px;margin:12px 0 18px";
 const actions=[["schoolUserForm","👤",en?"Add User":"यूजर जोड़ें"],["userApprovalSection","🔑","Access Codes"],["studentManagementForm","🎓",en?"Add Student":"विद्यार्थी जोड़ें"],["feeManagementSection","💳",en?"Fees & Records":"फीस / रिकॉर्ड"],["salaryManagementSection","💼",en?"Payroll":"पेरोल"],["teacherAttendanceSection","📍",en?"Attendance":"अटेंडेंस"],["schoolGallerySection","🖼️",en?"School Gallery":"स्कूल गैलरी"],["productForm","🛍️",en?"Store / Clothing":"स्टोर / कपड़े"],["managementAccessSection","🔐",en?"Permissions":"एक्सेस अनुमति"],["managementDonationSection","🙏",en?"Donations":"दान प्रबंधन"],["adForm","📣",en?"Advertisements":"विज्ञापन"],["store","🛒",en?"Open Store":"स्टोर खोलें"],["teacherClassAssignmentSection","👩‍🏫",en?"Class / Teacher":"कक्षा / टीचर"],["managementNoticeSection","📢",en?"Notices":"नोटिस"],["managementTaskSection","📋",en?"Tasks":"टास्क"],["liveClassManagementSection","🎥",en?"Live Class Report":"लाइव क्लास रिपोर्ट"]];
 const unique=[],seen=new Set();actions.forEach(([target,icon,label])=>{if(seen.has(target))return;seen.add(target);unique.push([target,icon,label])});
 unique.forEach(([target,icon,label])=>{const b=document.createElement("button");b.type="button";b.className="primary management-icon-only";b.textContent=icon;b.title=label;b.setAttribute("aria-label",label);b.dataset.quickAdmin=target;bar.appendChild(b)});
 const head=panel.querySelector(".section-head");if(head)head.after(bar);else panel.prepend(bar);
 ensureManagementNoticePanel();
 const focusBack=document.createElement("button");focusBack.type="button";focusBack.id="managementFocusBack";focusBack.className="outline";focusBack.textContent="↩️";focusBack.title="सभी आइकन";focusBack.setAttribute("aria-label","सभी आइकन दिखाएँ");focusBack.hidden=true;bar.prepend(focusBack);
 const hideManagementSections=()=>{[...panel.children].forEach(el=>{if(el===bar||el===head)el.style.display="";else el.style.display="none"});focusBack.hidden=true};
 function focusManagementSection(targetId){const target=$(targetId);if(!target)return;let root=target;while(root.parentElement&&root.parentElement!==panel)root=root.parentElement;[...panel.children].forEach(el=>{el.style.display=(el===root||el===bar||el===head)?"":"none"});focusBack.hidden=false;root.scrollIntoView({behavior:"smooth",block:"start"})}
 hideManagementSections();
 focusBack.addEventListener("click",()=>{hideManagementSections();panel.scrollIntoView({behavior:"smooth",block:"start"})});
 bar.addEventListener("click",e=>{const button=e.target.closest("[data-quick-admin]");const target=button?.dataset.quickAdmin;if(!target)return;if(target==="store"){openStorePage();$("moduleDetail").classList.remove("hidden");return}focusManagementSection(target)});
 ensureParentLinkField();
}
function ensureParentLinkField(){
 const form=$("studentManagementForm");if(!form||$("newStudentParentAccount"))return;
 const select=document.createElement("select");select.id="newStudentParentAccount";select.innerHTML="<option value=\"\">Parent Login जोड़ें (वैकल्पिक)</option>";
 const phone=$("newStudentPhone");if(phone)phone.after(select);else form.prepend(select);
 const studentSelect=document.createElement("select");studentSelect.id="newStudentStudentAccount";studentSelect.innerHTML="<option value=\"\">Student Login जोड़ें (वैकल्पिक)</option>";
 select.after(studentSelect);
 loadParentAccountOptions();
}
async function loadParentAccountOptions(){
 const select=$("newStudentParentAccount");if(!select||!client)return;
 const {data,error}=await client.from("profiles").select("id,full_name,phone,login_id").eq("role","parent").eq("is_active",true).order("full_name");
 if(error)return;
 select.innerHTML="<option value=\"\">Parent Login जोड़ें (वैकल्पिक)</option>"+(data||[]).map(p=>'<option value="'+escapeAttr(p.id)+'">'+escapeHtml(p.full_name||p.login_id||"Parent")+' — '+escapeHtml(p.login_id||p.phone||"")+'</option>').join("");
 loadStudentAccountOptions();
}
async function loadStudentAccountOptions(){
 const select=$("newStudentStudentAccount");if(!select||!client)return;
 const {data,error}=await client.from("profiles").select("id,full_name,login_id,phone").eq("role","student").eq("is_active",true).order("full_name");
 if(error)return;
 select.innerHTML="<option value=\"\">Student Login जोड़ें (वैकल्पिक)</option>"+(data||[]).map(p=>'<option value="'+escapeAttr(p.id)+'">'+escapeHtml(p.full_name||p.login_id||"Student")+' — '+escapeHtml(p.login_id||p.phone||"")+'</option>').join("");
}
function prepareAuthenticatedWorkspace(targetId){
 const body=document.body,main=document.querySelector("main");
 body.classList.remove("app-shell-mode");
 body.classList.add("authenticated-workspace");
 body.dataset.authWorkspace=targetId;
 if(main)[...main.children].forEach(el=>{
  if(el.id===targetId){el.classList.remove("hidden");el.setAttribute("aria-hidden","false");el.inert=false}
  else if(el.id==="moduleDetail"){
   const open=activeModuleId!==null;
   el.classList.toggle("hidden",!open);el.setAttribute("aria-hidden",String(!open));el.inert=!open;
  }else{el.classList.add("hidden");el.setAttribute("aria-hidden","true");el.inert=true}
 });
}
function ensureManagementTaskPanel(){
 const panel=$("adminPanel");if(!panel||$("managementTaskSection"))return;
 const section=document.createElement("section");section.id="managementTaskSection";section.className="admin-tool-card";
 section.innerHTML='<h2>📋 टास्क / कार्य असाइन करें</h2><p>Management किसी सक्रिय स्कूल यूजर को कार्य और अंतिम तिथि दे सकता है।</p><form id="managementTaskForm" class="form"><label>किसको टास्क देना है<select id="managementTaskAssignee" required><option value="">यूजर चुनें</option></select></label><label>टास्क का नाम<input id="managementTaskTitle" maxlength="180" required placeholder="कार्य का नाम"></label><label>विवरण<textarea id="managementTaskDescription" maxlength="3000" rows="3" placeholder="काम का विवरण"></textarea></label><label>अंतिम तिथि<input id="managementTaskDue" type="date"></label><button class="primary" type="submit">टास्क असाइन करें</button><p id="managementTaskStatus" role="status"></p></form><h3>असाइन किए गए टास्क</h3><div id="managementTaskList">टास्क लोड हो रहे हैं…</div>';
 panel.append(section);loadManagementTaskAssignees();loadManagementTasksAdmin();
 section.querySelector("#managementTaskForm").addEventListener("submit",async e=>{
  e.preventDefault();const status=$("managementTaskStatus"),assignee=$("managementTaskAssignee").value,title=$("managementTaskTitle").value.trim();
  if(!assignee||title.length<2){status.textContent="यूजर और टास्क का नाम भरें।";return}
  const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="कृपया दोबारा लॉगिन करें।";return}
  status.textContent="टास्क सेव हो रहा है…";
  const {error}=await client.from("school_tasks").insert({title,description:$("managementTaskDescription").value.trim()||null,assigned_to:assignee,assigned_by:session.user.id,due_date:$("managementTaskDue").value||null});
  status.textContent=error?"टास्क सेव नहीं हुआ: "+error.message:"टास्क सफलतापूर्वक असाइन हो गया।";
  if(!error){$("managementTaskTitle").value="";$("managementTaskDescription").value="";$("managementTaskDue").value="";loadManagementTasksAdmin()}
 });
}
async function loadManagementTaskAssignees(){
 const select=$("managementTaskAssignee");if(!select||!client)return;
 const {data,error}=await client.from("profiles").select("id,full_name,login_id,role").eq("is_active",true).order("full_name");
 if(error){$("managementTaskStatus").textContent="यूजर सूची नहीं खुली: "+error.message;return}
 select.innerHTML='<option value="">यूजर चुनें</option>'+(data||[]).map(p=>'<option value="'+p.id+'">'+escapeHtml(p.full_name||p.login_id||"User")+' · '+escapeHtml(p.role)+'</option>').join("");
}
async function loadManagementTasksAdmin(){
 const host=$("managementTaskList");if(!host||!client)return;
 const {data,error}=await client.from("school_tasks").select("id,title,description,due_date,status,created_at,assigned_to").order("created_at",{ascending:false}).limit(100);
 if(error){host.textContent="टास्क सूची नहीं खुली: "+error.message;return}
 const ids=[...new Set((data||[]).map(t=>t.assigned_to))];const users=ids.length?await client.from("profiles").select("id,full_name,login_id,role").in("id",ids):{data:[]};const byId=new Map((users.data||[]).map(p=>[p.id,p]));
 host.innerHTML=(data||[]).map(t=>{const p=byId.get(t.assigned_to);return '<article class="admin-record"><b>'+escapeHtml(t.title)+'</b><small>'+escapeHtml(p?.full_name||p?.login_id||"यूजर")+' · '+escapeHtml(p?.role||"")+' · अंतिम तिथि '+escapeHtml(roleDate(t.due_date))+' · '+escapeHtml(t.status)+'</small>'+(t.description?'<p>'+escapeHtml(t.description)+'</p>':"")+'</article>'}).join("")||"अभी कोई टास्क असाइन नहीं है।";
}
function liveMeetUrl(code){return "https://meet.jit.si/"+encodeURIComponent("SSM-"+code)}
function ensureLiveClassManagementPanel(){
 const p=$("adminPanel");if(!p||$("liveClassManagementSection"))return;
 const sec=document.createElement("section");sec.id="liveClassManagementSection";sec.className="admin-tool-card";
 sec.innerHTML='<h2>🎥 लाइव क्लास रिपोर्ट</h2><p>Management सभी लाइव क्लास और विद्यार्थी उपस्थिति देख सकता है। वीडियो Jitsi Meet पर खुलेगा; 80–100 विद्यार्थियों की क्षमता का वास्तविक टेस्ट जरूरी है।</p><button class="outline" id="refreshLiveClassReport">रिपोर्ट रीफ्रेश करें</button><div id="liveClassManagementReport">रिपोर्ट लोड हो रही है…</div>';
 $("managementQuickActions")?.after(sec)||p.append(sec);
 $("refreshLiveClassReport").onclick=loadLiveClassReport;
 sec.onclick=async e=>{const b=e.target.closest("[data-end-live]");if(!b)return;const r=await client.from("live_class_sessions").update({status:"ended",ended_at:new Date().toISOString()}).eq("id",b.dataset.endLive);if(r.error)alert(r.error.message);loadLiveClassReport()};
 loadLiveClassReport();
}
async function loadLiveClassReport(){
 const h=$("liveClassManagementReport");if(!h)return;
 const r=await client.from("live_class_sessions").select("id,title,subject,status,teacher_id,started_at,created_at,classes(class_name,section)").order("created_at",{ascending:false}).limit(100);
 if(r.error){h.textContent="रिपोर्ट नहीं खुली: "+r.error.message;return}
 const rows=r.data||[],ids=[...new Set(rows.map(x=>x.teacher_id))];
 const t=ids.length?await client.from("profiles").select("id,full_name,login_id").in("id",ids):{data:[]};const tm=new Map((t.data||[]).map(x=>[x.id,x]));
 const ar=rows.length?await client.from("live_class_attendance").select("session_id,student_name,login_id,joined_at,left_at").in("session_id",rows.map(x=>x.id)).order("joined_at"): {data:[]};
 const grouped=new Map();(ar.data||[]).forEach(x=>{if(!grouped.has(x.session_id))grouped.set(x.session_id,[]);grouped.get(x.session_id).push(x)});
 h.innerHTML=rows.map(x=>{const a=grouped.get(x.id)||[],cl=x.classes?(x.classes.class_name+(x.classes.section?"-"+x.classes.section:"")):"";return '<article class="admin-record"><b>'+escapeHtml(x.title)+'</b><small>'+escapeHtml(cl)+' · '+escapeHtml(x.subject||"")+' · '+escapeHtml(tm.get(x.teacher_id)?.full_name||"Teacher")+' · '+escapeHtml(x.status)+' · जुड़े: '+a.length+'</small><p>'+a.map(y=>escapeHtml(y.student_name)+" ("+escapeHtml(y.login_id)+") · "+new Date(y.joined_at).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"})+(y.left_at?" · "+Math.round((new Date(y.left_at)-new Date(y.joined_at))/60000)+" मिनट":" · उपस्थित")).join("<br>")+'</p>'+(x.status!=="ended"?'<button class="outline" data-end-live="'+x.id+'">क्लास समाप्त करें</button>':"")+'</article>'}).join("")||"अभी कोई लाइव क्लास नहीं।";
}
async function addLiveClassRoleUI(session,profile){
 const host=$("roleDashboardContent");if(!host||$("liveClassRoleSection"))return;
 const teacher=profile.role==="teacher",student=profile.role==="student",staff=profile.role==="staff";if(!teacher&&!student&&!staff)return;
 const sec=document.createElement("section");sec.id="liveClassRoleSection";sec.className="admin-section";
 if(teacher){
  const a=await client.from("class_subjects").select("class_id,classes(class_name,section),subjects(subject_name)").eq("teacher_id",session.user.id);const list=a.data||[];
  sec.innerHTML='<h3>🎥 Live Class शुरू करें</h3><form id="teacherLiveForm" class="login"><label>कक्षा / विषय<select id="liveAssignment" required><option value="">चुनें</option>'+list.map((x,i)=>'<option value="'+i+'">'+escapeHtml((x.classes?.class_name||"कक्षा")+(x.classes?.section?"-"+x.classes.section:"")+" · "+(x.subjects?.subject_name||""))+'</option>').join("")+'</select></label><label>क्लास का नाम<input id="liveTitle" required maxlength="160"></label><button class="primary">लाइव क्लास शुरू करें</button><p id="liveTeacherStatus"></p></form><div id="teacherLiveList"></div>';
  sec.querySelector("form").onsubmit=async e=>{e.preventDefault();const popup=window.open("about:blank","_blank"),x=list[Number($("liveAssignment").value)];if(!x){popup?.close();return}const code=crypto.randomUUID().replaceAll("-",""),title=$("liveTitle").value.trim();const r=await client.from("live_class_sessions").insert({title,class_id:x.class_id,subject:x.subjects?.subject_name||null,teacher_id:session.user.id,room_code:code,status:"live",started_at:new Date().toISOString()});if(r.error){$("liveTeacherStatus").textContent="क्लास शुरू नहीं हुई: "+r.error.message;popup?.close();return}$("liveTeacherStatus").textContent="क्लास लाइव है। विद्यार्थी जुड़ सकते हैं।";if(popup)popup.location.href=liveMeetUrl(code);else window.open(liveMeetUrl(code),"_blank","noopener");loadTeacherLiveList()};
  sec.addEventListener("click",e=>{const b=e.target.closest("[data-open-meet]");if(b)window.open(liveMeetUrl(b.dataset.openMeet),"_blank","noopener")});
  async function loadTeacherLiveList(){const r=await client.from("live_class_sessions").select("title,room_code,status,classes(class_name,section)").eq("teacher_id",session.user.id).order("created_at",{ascending:false}).limit(30);$("teacherLiveList").innerHTML=(r.data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.title)+'</b><small>'+escapeHtml(x.classes?.class_name||"")+' · '+escapeHtml(x.status)+'</small>'+(x.status==="live"?'<button class="outline" data-open-meet="'+escapeAttr(x.room_code)+'">क्लास खोलें</button>':"")+'</article>').join("")||"अभी कोई क्लास नहीं।"}
  loadTeacherLiveList();
 }else if(student){
  const st=await client.from("students").select("id,student_name,class_id,classes(class_name,section)").eq("student_user_id",session.user.id).eq("is_active",true);const kids=st.data||[];
  const p=await client.from("profiles").select("login_id").eq("id",session.user.id).maybeSingle();
  const ls=await client.from("live_class_sessions").select("id,title,subject,room_code,class_id,classes(class_name,section)").eq("status","live").order("started_at",{ascending:false}).limit(50);
  sec.innerHTML='<h3>🎥 Live Class में जुड़ें</h3><p>User ID, नाम और कक्षा की पुष्टि करें।</p><form id="studentLiveForm" class="login"><label>Student User ID<input id="liveLoginId" required value="'+escapeAttr(p.data?.login_id||"")+'"></label><label>नाम<input id="liveStudentName" required value="'+escapeAttr(kids[0]?.student_name||profile.full_name||"")+'"></label><label>कक्षा<select id="liveClassId" required><option value="">कक्षा चुनें</option>'+kids.map(x=>'<option value="'+x.class_id+'">'+escapeHtml((x.classes?.class_name||"कक्षा")+(x.classes?.section?"-"+x.classes.section:""))+'</option>').join("")+'</select></label><label>Live Class<select id="liveSessionId" required><option value="">लाइव क्लास चुनें</option>'+(ls.data||[]).map(x=>'<option value="'+x.id+'" data-room="'+escapeAttr(x.room_code)+'" data-class="'+x.class_id+'">'+escapeHtml(x.title+" · "+(x.classes?.class_name||"")+" · "+(x.subject||""))+'</option>').join("")+'</select></label><button class="primary">लाइव क्लास में जुड़ें</button><p id="liveStudentStatus" role="status"></p></form>';
  sec.querySelector("form").onsubmit=async e=>{e.preventDefault();const popup=window.open("about:blank","_blank"),login=$("liveLoginId").value.trim(),name=$("liveStudentName").value.trim(),classId=$("liveClassId").value,op=$("liveSessionId").selectedOptions[0],sessionId=$("liveSessionId").value;const profileRow=await client.from("profiles").select("login_id").eq("id",session.user.id).maybeSingle();if(!profileRow.data?.login_id||profileRow.data.login_id.toLowerCase()!==login.toLowerCase()||op.dataset.class!==classId){$("liveStudentStatus").textContent="User ID या कक्षा आपके अकाउंट से मेल नहीं खाती।";popup?.close();return}const studentRow=await client.from("students").select("id").eq("student_user_id",session.user.id).eq("class_id",classId).eq("is_active",true).maybeSingle();if(!studentRow.data){$("liveStudentStatus").textContent="इस कक्षा का विद्यार्थी रिकॉर्ड नहीं मिला।";popup?.close();return}const saved=await client.from("live_class_attendance").insert({session_id:sessionId,student_user_id:session.user.id,student_id:studentRow.data.id,student_name:name,login_id:login,class_id:classId});if(saved.error&&saved.error.code!=="23505"){$("liveStudentStatus").textContent="उपस्थिति दर्ज नहीं हुई: "+saved.error.message;popup?.close();return}$("liveStudentStatus").textContent="उपस्थिति दर्ज हो गई। वीडियो खुल रहा है…";if(popup)popup.location.href=liveMeetUrl(op.dataset.room);else window.open(liveMeetUrl(op.dataset.room),"_blank","noopener")};
 }else{
  sec.innerHTML="<h3>🎥 Live Classes / लाइव क्लास</h3><p>Staff लाइव क्लास में पर्यवेक्षक के रूप में जुड़ सकता है।</p><div id='staffLiveClasses'>लाइव क्लास लोड हो रही हैं…</div>";
  const live=await client.from("live_class_sessions").select("title,room_code,subject,classes(class_name,section)").eq("status","live").order("started_at",{ascending:false}).limit(50);
  const list=sec.querySelector("#staffLiveClasses");list.textContent="";
  (live.data||[]).forEach(x=>{const row=document.createElement("article");row.className="admin-record";const title=document.createElement("b");title.textContent=x.title;const detail=document.createElement("small");detail.textContent=(x.classes?.class_name||"कक्षा")+" · "+(x.subject||"");const btn=document.createElement("button");btn.type="button";btn.className="outline";btn.textContent="क्लास में जाएँ";btn.onclick=()=>window.open(liveMeetUrl(x.room_code),"_blank","noopener");row.append(title,detail,btn);list.append(row)});
 }
 host.prepend(sec);
}

async function showAdmin(session){
 const {data:profile,error}=await client.from("profiles").select("full_name,role,is_active").eq("id",session.user.id).single();
 if(error||!profile||!profile.is_active){$("loginStatus").textContent=error?"प्रोफाइल जाँच नहीं हुई: "+error.message:"यह अकाउंट सक्रिय नहीं है।";await client.auth.signOut();if(!$("loginDialog").open)$("loginDialog").showModal();return}
 if(portalMode){
  const allowedPortalRoles=({management:["owner","principal","management","accountant"],family:["parent","student"],teacherstaff:["teacher","staff"],accountant:["accountant"],parent:["parent"],student:["student"],teacher:["teacher"],staff:["staff"]})[portalMode]||[portalMode];
  if(!allowedPortalRoles.includes(profile.role)){await client.auth.signOut();location.replace("/"+(portalMode==="accountant"?"accountant":portalMode)+".html");return}
  document.body.classList.add("role-portal-mode");document.body.dataset.portalMode=portalMode;
 }
 if(pendingLoginRole){const allowed=pendingLoginRole==="management"?["owner","principal","management","accountant"].includes(profile.role):profile.role===pendingLoginRole;if(!allowed){$("loginStatus").textContent="इस सेक्शन के लिए सही भूमिका वाला अकाउंट इस्तेमाल करें।";await client.auth.signOut();$("loginDialog").showModal();return}}
 const requestedModule=pendingModuleId;pendingLoginRole=null;pendingModuleId=null;
 prepareAuthenticatedWorkspace("roleDashboard");
 if(!["owner","principal","management","accountant"].includes(profile.role)){
  await renderRoleDashboard(session,profile);
  $("roleDashboard").scrollIntoView({behavior:"smooth",block:"start"});
  return;
 }
 prepareAuthenticatedWorkspace("adminPanel");
 $("adminPanel").classList.remove("hidden");ensureManagementQuickActions();ensureManagementTaskPanel();ensureLiveClassManagementPanel();loadTeacherClassAssignmentOptions();loadManagementNotices();loadSchoolGalleryAdmin();loadSchoolDonationsAdmin();$("adminPanel").scrollIntoView({behavior:"smooth"});
 loadCodeAssignmentStudentOptions();loadAdminAds();loadPaymentAccountsAdmin();loadProductsAdmin();loadStoreOrdersAdmin();loadSchoolUsers();loadManagementDistributionAdmin();loadFeesAdmin();loadTeacherAttendanceAdmin();loadSalaryAdmin();loadSystemHealthAdmin();loadManagementAccessAdmin();
 const targets={overview:"adminPanel",users:"userApprovalSection",classes:"teacherClassAssignmentSection",tasks:"managementTaskSection",students:"studentManagementForm",parents:"userApprovalSection",fees:"feeManagementSection",paymentinfo:"paymentAccountForm",expenses:"adminPanel",salary:"salaryManagementSection",attendance:"teacherAttendanceSection",staffattendance:"teacherAttendanceSection",timetable:"adminPanel",results:"adminPanel",notices:"adminPanel",grievance:"adminPanel",ads:"adForm",store:"productForm"};
 const target=$(targets[requestedModule]||"adminPanel");target?.scrollIntoView({behavior:"smooth",block:"start"});
}

function ensureManagementNoticePanel(){
 const panel=$("adminPanel");if(!panel||$("managementNoticeSection"))return;
 const section=document.createElement("section");section.id="managementNoticeSection";section.className="admin-tool-card";
 section.innerHTML='<h2>📢 विद्यालय नोटिस / सूचना भेजें</h2><p>Teacher चुनने पर Teacher और Staff दोनों को नोटिस दिखाई देगा।</p><form id="managementNoticeForm" class="form"><label>नोटिस का शीर्षक<input id="managementNoticeTitle" maxlength="160" required placeholder="जैसे कल विद्यालय बंद रहेगा"></label><label>नोटिस / संदेश<textarea id="managementNoticeBody" maxlength="5000" required placeholder="पूरी सूचना लिखें…"></textarea></label><label>किसे भेजना है?<select id="managementNoticeAudience" required><option value="teacher">Teacher / शिक्षक + Staff</option><option value="parent">Parent / अभिभावक</option><option value="student">Student / विद्यार्थी</option><option value="all">ALL / सभी तीनों वर्ग</option></select></label><label class="check"><input id="managementNoticePublish" type="checkbox" checked> अभी प्रकाशित करें</label><button class="primary" type="submit">नोटिस प्रकाशित करें</button><p id="managementNoticeStatus" role="status"></p></form><div id="managementNoticeList"></div>';
 const quick=$("managementQuickActions");if(quick)quick.after(section);else panel.prepend(section);
 $("managementNoticeForm").addEventListener("submit",async e=>{
  e.preventDefault();const status=$("managementNoticeStatus");if(!client){status.textContent="डेटाबेस कनेक्शन उपलब्ध नहीं है।";return}
  const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
  const published=$("managementNoticePublish").checked;
  const payload={title:$("managementNoticeTitle").value.trim(),body:$("managementNoticeBody").value.trim(),target_audience:$("managementNoticeAudience").value,is_published:published,published_at:published?new Date().toISOString():null,created_by:session.user.id};
  if(!payload.title||!payload.body){status.textContent="शीर्षक और नोटिस दोनों लिखें।";return}
  status.textContent="नोटिस सेव हो रहा है…";
  const {error}=await client.from("notices").insert(payload);
  status.textContent=error?"सेव नहीं हुआ: "+error.message:(published?"नोटिस प्रकाशित हो गया।":"ड्राफ्ट सेव हो गया।");
  if(!error){$("managementNoticeForm").reset();$("managementNoticePublish").checked=true;loadManagementNotices();}
 });
}
async function loadManagementNotices(){
 const host=$("managementNoticeList");if(!host||!client)return;
 const {data,error}=await client.from("notices").select("id,title,body,target_audience,is_published,published_at").order("created_at",{ascending:false}).limit(50);
 if(error){host.textContent="नोटिस सूची नहीं खुली: "+error.message;return}
 const labels={teacher:"Teacher + Staff",parent:"Parents",student:"Students",all:"ALL"};
 host.innerHTML=(data||[]).map(n=>'<article class="admin-record"><b>'+escapeHtml(n.title)+'</b><small>प्राप्तकर्ता: '+escapeHtml(labels[n.target_audience]||"ALL")+' · '+(n.is_published?"Published":"Draft")+'</small><p>'+escapeHtml(n.body||"")+'</p><button class="outline" type="button" data-notice-delete="'+escapeAttr(n.id)+'">नोटिस हटाएँ</button></article>').join("")||'<p>अभी कोई नोटिस नहीं है।</p>';
 host.querySelectorAll("[data-notice-delete]").forEach(button=>button.addEventListener("click",async()=>{
  if(!confirm("क्या यह नोटिस हटाना है?"))return;
  const {error}=await client.from("notices").delete().eq("id",button.dataset.noticeDelete);
  if(error){$("managementNoticeStatus").textContent="नोटिस हटाया नहीं गया: "+error.message;return}
  loadManagementNotices();
 }));
}
async function loadSystemHealthAdmin(){
 const host=$("systemHealthList");if(!host||!client)return;
 host.textContent="सिस्टम रिकॉर्ड जाँचे जा रहे हैं…";
 const checks=await Promise.all([
  client.from("profiles").select("id",{count:"exact",head:true}).eq("role","teacher").eq("is_active",true),
  client.from("classes").select("id",{count:"exact",head:true}),
  client.from("students").select("id",{count:"exact",head:true}).eq("is_active",true),
  client.from("class_subjects").select("id",{count:"exact",head:true}),
  client.from("teacher_attendance").select("id",{count:"exact",head:true}),
  client.from("staff_salary").select("id",{count:"exact",head:true})
 ]);
 const labels=["सक्रिय टीचर अकाउंट","कक्षाएँ","सक्रिय विद्यार्थी","टीचर-कक्षा-विषय असाइनमेंट","टीचर उपस्थिति रिकॉर्ड","मासिक वेतन रिकॉर्ड"];
 const values=checks.map(x=>x.count??0);
 const errors=checks.map((x,i)=>x.error?labels[i]+": "+x.error.message:null).filter(Boolean);
 host.innerHTML='<div class="role-stats">'+labels.map((label,i)=>'<div class="admin-record"><b>'+values[i]+'</b><small>'+label+'</small></div>').join("")+'</div>'+(errors.length?'<p class="error">'+errors.map(escapeHtml).join("<br>")+'</p>':"")+(values[0]===0?'<p class="warning">अभी कोई सक्रिय टीचर अकाउंट नहीं है। पहले यूजर प्रबंधन में टीचर अकाउंट बनाएँ।</p>':"")+(values[3]===0?'<p class="warning">टीचर को कक्षा और विषय असाइन नहीं हैं। इसलिए टीचर डैशबोर्ड में कक्षा/विषय खाली रहेंगे।</p>':"")+(values[5]===0?'<p class="warning">अभी वेतन रिकॉर्ड नहीं है। मैनेजमेंट को हर महीने वेतन दर्ज करना होगा।</p>':"");
}
async function loadTeacherAttendanceAdmin(){
 const host=$("teacherAttendanceAdminList");if(!host||!client)return;
 host.textContent="शिक्षक उपस्थिति लोड हो रही है…";
 const {data,error}=await client.from("teacher_attendance").select("id,teacher_id,attendance_date,check_in,check_out,latitude,longitude,selfie_path,verification_status,distance_meters,location_accuracy_meters,selfie_verified").order("attendance_date",{ascending:false}).order("check_in",{ascending:false}).limit(100);
 if(error){host.textContent="उपस्थिति सूची नहीं खुली: "+error.message;return}
 const ids=[...new Set((data||[]).map(x=>x.teacher_id))];
 const users=ids.length?await client.from("profiles").select("id,full_name,login_id").in("id",ids):{data:[]};
 const names=new Map((users.data||[]).map(x=>[x.id,x.full_name||x.login_id||"Teacher"]));
 const cards=await Promise.all((data||[]).map(async row=>{
  let photo="";
  if(row.selfie_path){const signed=await client.storage.from("school-private").createSignedUrl(row.selfie_path,3600);if(!signed.error&&signed.data?.signedUrl)photo='<a href="'+escapeAttr(signed.data.signedUrl)+'" target="_blank" rel="noopener"><img class="attendance-selfie-preview" src="'+escapeAttr(signed.data.signedUrl)+'" alt="Teacher attendance selfie"></a>'}
  const time=row.check_in?new Date(row.check_in).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"—";
  return '<article class="admin-record attendance-admin-record"><div><b>'+escapeHtml(names.get(row.teacher_id)||"Teacher")+'</b><small>'+escapeHtml(roleDate(row.attendance_date))+' · '+escapeHtml(time)+' · '+escapeHtml(row.verification_status||"submitted")+'</small><small>स्कूल से दूरी: '+escapeHtml(row.distance_meters==null?"—":Math.round(Number(row.distance_meters))+" m")+' · GPS accuracy: '+escapeHtml(row.location_accuracy_meters==null?"—":Math.round(Number(row.location_accuracy_meters))+" m")+'</small>'+(row.verification_status==="submitted"?'<div class="record-actions"><button class="primary" data-attendance-review="'+row.id+'" data-review-value="approved">स्वीकृत करें</button><button class="outline" data-attendance-review="'+row.id+'" data-review-value="rejected">अस्वीकृत करें</button></div>':"")+'</div>'+photo+'</article>';
 }));
 host.innerHTML=cards.join("")||"अभी शिक्षक उपस्थिति का रिकॉर्ड नहीं है।";
 host.onclick=async e=>{const button=e.target.closest("[data-attendance-review]");if(!button)return;button.disabled=true;const id=button.dataset.attendanceReview,value=button.dataset.reviewValue;const {error}=await client.from("teacher_attendance").update({verification_status:value,selfie_verified:value==="approved"}).eq("id",id);if(error){button.disabled=false;alert("स्थिति अपडेट नहीं हुई: "+error.message);return}loadTeacherAttendanceAdmin()};
}
async function loadSalaryAdmin(){
 const staff=$("salaryStaff");if(!staff||!client)return;
 if($("salaryMonth")&&!$("salaryMonth").value)$("salaryMonth").value=new Date().toISOString().slice(0,7);
 const [users,rows]=await Promise.all([
  client.from("profiles").select("id,full_name,login_id,role").in("role",["teacher","staff"]).eq("is_active",true).order("full_name"),
  client.from("staff_salary").select("id,staff_user_id,salary_month,gross_amount,deductions,paid_amount,status,working_days").order("salary_month",{ascending:false}).limit(150)
 ]);
 if(users.error){staff.innerHTML='<option value="">स्टाफ सूची नहीं खुली</option>';return}
 staff.innerHTML='<option value="">टीचर / स्टाफ चुनें</option>'+(users.data||[]).map(u=>'<option value="'+u.id+'">'+escapeHtml(u.full_name||u.login_id||"Staff")+' — '+escapeHtml(u.role)+'</option>').join("");
 const names=new Map((users.data||[]).map(u=>[u.id,u.full_name||u.login_id||"Staff"]));
 const host=$("salaryAdminList");
 if(rows.error){host.textContent="वेतन सूची नहीं खुली: "+rows.error.message;return}
 host.innerHTML=(rows.data||[]).map(r=>'<div class="admin-record"><b>'+escapeHtml(names.get(r.staff_user_id)||"Staff")+'</b><small>'+escapeHtml(new Date(r.salary_month+"T00:00:00").toLocaleDateString("en-IN",{month:"long",year:"numeric"}))+' · वेतन ₹'+Number(r.gross_amount).toLocaleString("en-IN")+' · कार्य-दिन '+Number(r.working_days||26)+' · कटौती ₹'+Number(r.deductions).toLocaleString("en-IN")+' · भुगतान ₹'+Number(r.paid_amount).toLocaleString("en-IN")+' · '+escapeHtml(r.status)+'</small></div>').join("")||"अभी वेतन रिकॉर्ड नहीं है।";
}
$("salaryForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("salaryStatus");const gross=Number($("salaryGross").value),deductions=Number($("salaryDeductions").value)||0,paid=Number($("salaryPaid").value)||0;
 if(!$("salaryStaff").value||!$("salaryMonth").value||gross<0||deductions<0||paid<0||deductions+paid>gross||Number($("salaryWorkingDays").value)<1||Number($("salaryWorkingDays").value)>31){status.textContent="कृपया सही वेतन, कटौती और भुगतान भरें।";return}
 status.textContent="वेतन रिकॉर्ड सेव हो रहा है…";
 const month=$("salaryMonth").value+"-01";
 const {data:existing,error:findError}=await client.from("staff_salary").select("id").eq("staff_user_id",$("salaryStaff").value).eq("salary_month",month).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(findError){status.textContent="मौजूदा रिकॉर्ड जाँच नहीं हुआ: "+findError.message;return}
 const payload={staff_user_id:$("salaryStaff").value,salary_month:month,gross_amount:gross,working_days:Number($("salaryWorkingDays").value)||26,deductions,paid_amount:paid,status:paid>=gross-deductions?"paid":paid>0?"partial":"pending",paid_at:paid>0?new Date().toISOString():null};
 const result=existing?await client.from("staff_salary").update(payload).eq("id",existing.id):await client.from("staff_salary").insert(payload);
 status.textContent=result.error?"वेतन सेव नहीं हुआ: "+result.error.message:"मासिक वेतन रिकॉर्ड सेव हो गया।";
 if(!result.error){e.target.reset();$("salaryMonth").value=new Date().toISOString().slice(0,7);loadSalaryAdmin()}
});

const distributionRoleLinks={owner:"/management.html",principal:"/management.html",management:"/management.html",accountant:"/accountant.html",teacher:"/teacher.html",parent:"/parent.html",student:"/student.html",staff:"/staff.html"};
let distributionProfiles=[];
async function loadManagementDistributionAdmin(){
 const select=$("distributionUserSelect"),host=$("distributionPortalList"),section=$("managementDistributionSection");
 if(!select||!client)return;
 const {data:{session}}=await client.auth.getSession();
 if(!session){select.innerHTML='<option value="">Management लॉगिन जरूरी</option>';return}
 const {data:me,error:meError}=await client.from("profiles").select("role,is_active").eq("id",session.user.id).single();
 if(meError||!me||!me.is_active||!["owner","principal","management"].includes(me.role)){if(section)section.classList.add("hidden");select.innerHTML='<option value="">Management अनुमति आवश्यक</option>';return}
 if(section)section.classList.remove("hidden");
 const {data,error}=await client.from("profiles").select("id,full_name,phone,login_id,role,is_active").eq("is_active",true).order("full_name").limit(500);
 if(error){select.innerHTML='<option value="">यूजर सूची नहीं मिली</option>';host.textContent="यूजर सूची नहीं मिली: "+error.message;return}
 distributionProfiles=data||[];
 select.innerHTML='<option value="">यूजर चुनें…</option>'+distributionProfiles.map(u=>'<option value="'+escapeAttr(u.id)+'">'+escapeHtml(u.full_name||"नाम नहीं")+' · '+escapeHtml(u.role)+' · '+escapeHtml(u.phone||"फोन नहीं")+'</option>').join("");
 host.innerHTML='<div class="admin-record"><b>पोर्टल लिंक</b><small>Teacher: /teacher.html · Parent: /parent.html · Student: /student.html · Staff: /staff.html · Accountant: /accountant.html · Management: /management.html</small><small>अकाउंट बंद करने के लिए User Approval में लॉगिन बंद करें।</small></div>';
}
function distributionSelected(){
 const u=distributionProfiles.find(x=>x.id===$("distributionUserSelect").value);
 if(!u){$("distributionUserDetails").textContent="अकाउंट चुनें।";return null}
 const url=new URL(distributionRoleLinks[u.role]||"/",location.origin).href;
 $("distributionUserDetails").textContent="नाम: "+u.full_name+" · भूमिका: "+u.role+" · मोबाइल: "+(u.phone||"नहीं मिला")+" · लिंक: "+url;
 return {user:u,url:url};
}
$("distributionUserSelect")?.addEventListener("change",distributionSelected);
$("distributionOpenLink")?.addEventListener("click",()=>{const x=distributionSelected();if(x)window.open(x.url,"_blank","noopener")});
$("distributionCopyLink")?.addEventListener("click",async()=>{const x=distributionSelected();if(!x)return;try{await navigator.clipboard.writeText(x.url);$("distributionStatus").textContent="लिंक कॉपी हो गया।"}catch{$("distributionStatus").textContent="कॉपी नहीं हो पाया। लिंक: "+x.url}});
$("distributionSendSms")?.addEventListener("click",()=>{const x=distributionSelected();if(!x)return;const phone=String(x.user.phone||"").replace(/[^0-9+]/g,"");if(!phone){$("distributionStatus").textContent="मोबाइल नंबर उपलब्ध नहीं है।";return}const msg="Namaste "+(x.user.full_name||"")+" ji, Saraswati Shishu Mandir ka aapka authorized "+x.user.role+" portal link: "+x.url+". Management se mila Access Code use karke login karein. Code kisi aur se share na karein."; $("distributionStatus").textContent="SMS ऐप खुल रहा है। संदेश जाँचकर Send दबाएँ।";location.href="sms:"+phone+"?body="+encodeURIComponent(msg)});
async function shareManagementPortal(url,label){const title="सरस्वती शिशु मंदिर — "+label;const text=label+" का अधिकृत पोर्टल लिंक: "+url+"\nलॉगिन के लिए विद्यालय द्वारा दिया गया User ID और पासवर्ड इस्तेमाल करें। पासवर्ड साझा न करें।";try{if(navigator.share){await navigator.share({title,text,url});$("distributionStatus").textContent="Share विकल्प खुल गया।";return}await navigator.clipboard.writeText(url);$("distributionStatus").textContent="Share सुविधा उपलब्ध नहीं है; लिंक कॉपी हो गया।"}catch(error){if(error.name!=="AbortError")$("distributionStatus").textContent="शेयर नहीं हो पाया। लिंक कॉपी करने का विकल्प इस्तेमाल करें।"}}
$("distributionShareLink")?.addEventListener("click",()=>{const x=distributionSelected();if(x)shareManagementPortal(x.url,x.user.role+" पोर्टल")});
$("distributionShareParent")?.addEventListener("click",()=>shareManagementPortal(new URL("/parent.html",location.origin).href,"Parent पोर्टल"));
$("distributionShareTeacher")?.addEventListener("click",()=>shareManagementPortal(new URL("/teacher.html",location.origin).href,"Teacher पोर्टल"));
async function loadSchoolUsers(){
 const host=$("schoolUserList");if(!host||!client)return;
 const {data,error}=await client.from("profiles").select("id,full_name,phone,login_id,role,is_active,created_at").order("created_at",{ascending:false}).limit(150);
 if(error){host.textContent="यूजर सूची नहीं खुली: "+error.message;return}
 const portalUrls={owner:"/management.html",principal:"/management.html",management:"/management.html",accountant:"/accountant.html",teacher:"/teacher.html",parent:"/parent.html",student:"/student.html",staff:"/staff.html"};
 host.innerHTML=(data||[]).map(u=>{
  const url=portalUrls[u.role];
  const link=url?'<div class="record-actions"><a class="outline" href="'+url+'" target="_blank" rel="noopener">इस रोल का अलग ऐप / URL खोलें</a></div>':"";
  return '<div class="admin-record"><b>'+escapeHtml(u.full_name||"नाम नहीं")+'</b> — '+escapeHtml(u.role)+'<small>User ID: '+escapeHtml(u.login_id||"—")+' | फोन: '+escapeHtml(u.phone||"—")+' | स्थिति: '+(u.is_active?"Active":"Pending/Blocked")+'</small>'+link+((["owner","principal"].includes(u.role))?"":'<div class="record-actions"><button class="outline" data-user-toggle="'+u.id+'" data-active="'+u.is_active+'">'+(u.is_active?"लॉगिन बंद करें":"अप्रूव / चालू करें")+'</button></div>')+'</div>';
 }).join("")||"अभी कोई यूजर रिकॉर्ड नहीं है。";
 loadSchoolAccessCodes();loadEmployeeDirectory();
}
async function loadEmployeeDirectory(){
 const {data,error}=await client.from("school_employee_profiles").select("employee_id,employee_role,full_name,phone,details,is_approved,is_active,profile_id,created_at").order("created_at",{ascending:false}).limit(300);
 const render=(role,hostId)=>{const host=$(hostId);if(!host)return;if(error){host.textContent="कर्मचारी सूची नहीं खुली: "+error.message;return}const rows=(data||[]).filter(x=>x.employee_role===role);host.innerHTML=rows.map(x=>'<article class="admin-record"><b>'+escapeHtml(x.full_name)+'</b><small>Employee ID: '+escapeHtml(x.employee_id)+' · '+escapeHtml(x.is_approved?"Approved":"Pending Approval")+' · '+escapeHtml(x.is_active?"Active":"Inactive")+'</small><small>'+escapeHtml(x.details?.designation||"पद नहीं भरा")+' · '+escapeHtml(x.details?.department||"विभाग नहीं भरा")+' · '+escapeHtml(x.details?.subject||"")+'</small><small>'+escapeHtml(x.phone||"")+' · '+escapeHtml(x.details?.qualification||"")+'</small></article>').join("")||"अभी इस भूमिका का कोई कर्मचारी रिकॉर्ड नहीं है।"};
 render("teacher","teacherEmployeeList");render("staff","staffEmployeeList");
}

let accessCodesCache=[],accessCodesPage=0;
async function loadSchoolAccessCodes(){
 const host=$("schoolAccessCodeList");if(!host||!client)return;
 const {data:{session}}=await client.auth.getSession();if(!session){host.textContent="Management login आवश्यक है।";return}
 host.textContent="1,600 Access Codes लोड हो रहे हैं…";
 try{
  const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"list_codes"})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||"कोड सूची नहीं खुली।");
  accessCodesCache=result.codes||[];accessCodesPage=0;renderAccessCodes();
 }catch(error){host.textContent="Access Code सूची नहीं खुली: "+error.message}
}
let accessCodesCategory="teacherstaff";
function renderAccessCodes(){
 const host=$("schoolAccessCodeList");if(!host)return;
 const groups={
  teacherstaff:{title:"👩‍🏫 Teacher & Staff Codes / शिक्षक और स्टाफ",roles:["teacher","staff"],items:accessCodesCache.filter(x=>["teacher","staff"].includes(String(x.assigned_role||"").toLowerCase()))},
  family:{title:"🎒 Student & Parent Codes / विद्यार्थी और अभिभावक",roles:["student","parent"],items:accessCodesCache.filter(x=>["student","parent"].includes(String(x.assigned_role||"").toLowerCase()))},
  unused:{title:"🗃️ Unused Codes / अप्रयुक्त कोड",roles:[],items:accessCodesCache.filter(x=>!x.assigned_user_id)},
  other:{title:"Management & Accountant Codes / अन्य",roles:[],items:accessCodesCache.filter(x=>x.assigned_user_id&&!["teacher","staff","student","parent"].includes(String(x.assigned_role||"").toLowerCase()))}
 };
 const active=groups[accessCodesCategory]||groups.teacherstaff;
 const pageSize=100,start=accessCodesPage*pageSize,items=active.items.slice(start,start+pageSize);
 host.innerHTML='<p><b>'+accessCodesCache.length+'</b> कुल कोड · '+accessCodesCache.filter(x=>!x.assigned_user_id&&x.is_active).length+' अप्रयुक्त · '+accessCodesCache.filter(x=>x.assigned_user_id&&x.is_active).length+' जारी</p>'+
 '<div class="access-code-category-tabs">'+Object.entries(groups).map(([key,g])=>'<button type="button" class="'+(key===accessCodesCategory?"primary":"outline")+'" data-access-category="'+key+'">'+g.title+' ('+g.items.length+')</button>').join("")+'</div>'+
 '<section class="access-code-category"><h3>'+active.title+'</h3><p>इस सेक्शन में इसी भूमिका को जारी किए गए कोड दिखेंगे। अप्रयुक्त कोड अलग सेक्शन में हैं।</p>'+
 (items.length?'<div class="access-code-grid">'+items.map(x=>'<article class="admin-record access-code-item"><b>'+escapeHtml(x.code)+'</b><small>'+escapeHtml(x.assigned_role||"अप्रयुक्त")+' · '+(x.assigned_user_id?"जारी":"Available")+' · '+(x.is_active?"Active":"Declined")+'</small><div class="record-actions"><button class="outline" type="button" data-copy-access-code="'+escapeAttr(x.code)+'">कोड कॉपी</button><button class="'+(x.is_active?"outline":"primary")+'" type="button" data-access-status="'+escapeAttr(x.id)+'" data-next-active="'+(x.is_active?"false":"true")+'">'+(x.is_active?"Decline":"Activate")+'</button></div></article>').join("")+'</div>':'<p class="muted">इस सेक्शन में अभी कोई कोड जारी नहीं हुआ है। Management से इस भूमिका का अकाउंट बनाएँ, कोड यहाँ दिखाई देगा।</p>')+
 '<div class="record-actions"><button class="outline" type="button" id="accessCodesPrev" '+(accessCodesPage===0?"disabled":"")+'>पिछले 100</button><span>पेज '+(accessCodesPage+1)+' / '+Math.max(1,Math.ceil(active.items.length/pageSize))+'</span><button class="outline" type="button" id="accessCodesNext" '+(start+pageSize>=active.items.length?"disabled":"")+'>अगले 100</button></div></section>';
 host.querySelectorAll("[data-access-category]").forEach(b=>b.addEventListener("click",()=>{accessCodesCategory=b.dataset.accessCategory;accessCodesPage=0;renderAccessCodes()}));
 host.querySelector("#accessCodesPrev")?.addEventListener("click",()=>{accessCodesPage=Math.max(0,accessCodesPage-1);renderAccessCodes()});
 host.querySelector("#accessCodesNext")?.addEventListener("click",()=>{accessCodesPage++;renderAccessCodes()});
 host.querySelectorAll("[data-copy-access-code]").forEach(b=>b.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(b.dataset.copyAccessCode);b.textContent="कॉपी हो गया";}catch{alert("कोड: "+b.dataset.copyAccessCode)}}));
 host.querySelectorAll("[data-access-status]").forEach(button=>button.addEventListener("click",async()=>{
  const codeId=button.dataset.accessStatus,nextActive=button.dataset.nextActive==="true";
  const {data:{session}}=await client.auth.getSession();if(!session){alert("Management login आवश्यक है।");return}
  button.disabled=true;button.textContent="अपडेट हो रहा है…";
  try{
   const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"set_code_status",code_id:codeId,is_active:nextActive})});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"कोड स्थिति अपडेट नहीं हुई।");
   const row=accessCodesCache.find(x=>x.id===codeId);if(row)row.is_active=nextActive;
   renderAccessCodes();const note=document.createElement("p");note.setAttribute("role","status");note.style.cssText="padding:10px;border-radius:10px;background:#edf7ef;color:#1f6332";
   note.textContent=nextActive?"कोड Active कर दिया गया।":"कोड Decline कर दिया गया। यूजर का ऐप एक्सेस बंद है।";host.prepend(note);
  }catch(error){button.disabled=false;button.textContent=nextActive?"Activate":"Decline";alert(error.message)}
 }));
}
$("schoolUserList")?.addEventListener("click",async e=>{
 const id=e.target.dataset.userToggle;if(!id)return;const active=e.target.dataset.active==="true";
 let codeRow=accessCodesCache.find(x=>x.assigned_user_id===id);if(!codeRow){const lookup=await client.from("school_access_codes").select("id,assigned_user_id,is_active").eq("assigned_user_id",id).maybeSingle();codeRow=lookup.data||null;}
 if(codeRow){const {data:{session}}=await client.auth.getSession();if(!session){$("schoolUserStatus").textContent="Management login जरूरी है।";return}const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"set_code_status",code_id:codeRow.id,is_active:!active})});const result=await response.json();if(!response.ok){$("schoolUserStatus").textContent=result.error||"अप्रूवल अपडेट नहीं हुआ।";return}}
 else{const {error}=await client.from("profiles").update({is_active:!active}).eq("id",id);if(error){$("schoolUserStatus").textContent="स्थिति नहीं बदली: "+error.message;return}}
 if(!active){const emp=await client.from("school_employee_profiles").update({is_approved:true,updated_at:new Date().toISOString()}).eq("profile_id",id);if(emp.error)console.warn("Employee approval status",emp.error.message)}
 if(!active){const linkedStudents=await client.from("students").update({is_active:true}).or("student_user_id.eq."+id+",parent_user_id.eq."+id);if(linkedStudents.error)console.warn("Linked student activation",linkedStudents.error.message)}$("schoolUserStatus").textContent=!active?"यूजर और Access Code अप्रूव/Active हो गया।":"यूजर और Access Code बंद कर दिया गया।";loadSchoolUsers();
});
$("schoolUserForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("schoolUserStatus");status.textContent="अकाउंट बनाया जा रहा है…";
 const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
 let phone=$("newUserPhone").value.trim().replace(/[\s()-]/g,"");if(/^\d{10}$/.test(phone))phone="+91"+phone;
 const linkedStudentId=$("newUserLinkedStudent")?.value||null;const selectedRole=$("newUserRole").value;
 try{
  const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"create",full_name:$("newUserName").value.trim(),phone,role:selectedRole})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"अकाउंट नहीं बना।");
  let linkMessage="";if(linkedStudentId&&["student","parent"].includes(selectedRole)&&data.user_id){const field=selectedRole==="student"?"student_user_id":"parent_user_id";const linkedUpdate={[field]:data.user_id};if(selectedRole==="student")linkedUpdate.student_code=data.access_code;const {error:linkError}=await client.from("students").update(linkedUpdate).eq("id",linkedStudentId);linkMessage=linkError?" अकाउंट बन गया, लेकिन विद्यार्थी लिंक नहीं हुआ: "+linkError.message:" विद्यार्थी रिकॉर्ड से लिंक हो गया।"}
  let employeeNote="";if(["teacher","staff"].includes(selectedRole)&&data.user_id){const employeeId=createEmployeeId(selectedRole);const details={designation:$("employeeDesignation")?.value.trim()||null,department:$("employeeDepartment")?.value.trim()||null,qualification:$("employeeQualification")?.value.trim()||null,joining_date:$("employeeJoiningDate")?.value||null,address:$("employeeAddress")?.value.trim()||null,subject:selectedRole==="teacher"?($("employeeSubject")?.value.trim()||null):null};const savedEmployee=await client.from("school_employee_profiles").insert({profile_id:data.user_id,employee_id:employeeId,employee_role:selectedRole,full_name:$("newUserName").value.trim(),phone,details,is_approved:false,is_active:true});employeeNote=savedEmployee.error?" Employee ID "+employeeId+" बना, विवरण सेव नहीं हुआ: "+savedEmployee.error.message:" Employee ID: "+employeeId+" (Pending Approval)।"}status.textContent="अकाउंट/कोड बना है, पर अभी Pending Approval है। Access Code: "+(data.access_code||"—")+" | फोन: "+data.phone+" — Management Approve करने के बाद ही लॉगिन सक्रिय होगा।"+employeeNote+linkMessage;
  $("schoolUserForm").reset();setupEmployeeRoleFields();loadSchoolUsers();loadCodeAssignmentStudentOptions();
 }catch(error){status.textContent=error.message}
});
async function loadCodeAssignmentStudentOptions(){const select=$("newUserLinkedStudent");if(!select||!client)return;const {data,error}=await client.from("students").select("id,student_name,parent_name,admission_no,roll_number,parent_phone,class_id,classes(class_name,section)").eq("is_active",true).order("student_name");if(error){select.innerHTML='<option value="">विद्यार्थी सूची नहीं खुली</option>';return}select.innerHTML='<option value="">विद्यार्थी चुनें (वैकल्पिक)</option>'+(data||[]).map(s=>'<option value="'+s.id+'">'+escapeHtml(s.student_name)+' — '+escapeHtml(s.admission_no)+' — '+escapeHtml(s.classes?.class_name||"कक्षा")+(s.roll_number?' — Roll '+escapeHtml(s.roll_number):"")+(s.parent_name?' — पिता/अभिभावक: '+escapeHtml(s.parent_name):"")+'</option>').join("");select.onchange=()=>{const s=(data||[]).find(x=>x.id===select.value);$("newUserStudentDetails").textContent=s?("विद्यार्थी: "+s.student_name+" | पिता/अभिभावक: "+(s.parent_name||"—")+" | कक्षा: "+(s.classes?.class_name||"—")+" "+(s.classes?.section||"")+" | रोल नंबर: "+(s.roll_number||"—")+" | Admission: "+(s.admission_no||"—")+" | फोन: "+(s.parent_phone||"—")):"विद्यार्थी चुनने पर पिता का नाम, कक्षा, रोल नंबर और Admission Number दिखेगा।";};}
async function loadClassAndStudentManagement(){
 const classes=await client.from("classes").select("id,class_name,section,academic_year").order("class_name");
 const classSelect=$("newStudentClass");
 if(classSelect)classSelect.innerHTML='<option value="">कक्षा चुनें</option>'+(classes.data||[]).map(c=>'<option value="'+c.id+'">'+escapeHtml(c.class_name)+' - '+escapeHtml(c.section)+'</option>').join("");
 const list=$("classManagementList");
 if(list)list.innerHTML=(classes.data||[]).map(c=>'<div class="admin-record"><b>'+escapeHtml(c.class_name)+' - '+escapeHtml(c.section)+'</b><small>'+escapeHtml(c.academic_year)+'</small></div>').join("")||"अभी कक्षा नहीं जोड़ी गई है।";
 const students=await client.from("students").select("id,student_name,student_code,admission_no,roll_number,parent_name,parent_phone,is_active,classes(class_name,section)").order("student_name");
 const sh=$("studentManagementList");
 if(sh)sh.innerHTML=(students.data||[]).map(s=>'<div class="admin-record"><b>'+escapeHtml(s.student_name)+'</b><small>Student Code: '+escapeHtml(s.student_code||"अभी जारी नहीं")+' · Admission: '+escapeHtml(s.admission_no)+' · Roll: '+escapeHtml(s.roll_number||"—")+' · Class: '+escapeHtml(s.classes?.class_name||"कक्षा तय नहीं")+' · '+escapeHtml(s.parent_name||"")+' · '+escapeHtml(s.parent_phone||"")+' · स्थिति: '+escapeHtml(s.is_active?"Approved":"Pending Approval")+'</small><div class="record-actions"><button type="button" class="outline" data-student-approve="'+s.id+'" data-student-active="'+s.is_active+'">'+(s.is_active?"Deactivate":"Approve / Activate")+'</button></div></div>').join("")||"अभी विद्यार्थी नहीं जोड़े गए हैं।";
}
$("studentManagementList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-student-approve]");if(!b)return;
 const id=b.dataset.studentApprove,active=b.dataset.studentActive==="true",next=!active;
 b.disabled=true;b.textContent="अपडेट हो रहा है…";
 const {error}=await client.from("students").update({is_active:next}).eq("id",id);
 if(error){b.disabled=false;b.textContent=next?"Approve / Activate":"Deactivate";$("studentManagementStatus").textContent="विद्यार्थी स्थिति अपडेट नहीं हुई: "+error.message;return}
 $("studentManagementStatus").textContent=next?"विद्यार्थी रिकॉर्ड अप्रूव और सक्रिय हो गया।":"विद्यार्थी रिकॉर्ड निष्क्रिय कर दिया गया।";
 await loadClassAndStudentManagement();
});
