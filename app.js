const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const SCHOOL_ACCESS_ENDPOINT=SUPABASE_URL+"/functions/v1/school-access";
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);

/* Shared connection monitor: distinguish device connectivity from Supabase reachability. */
function initSchoolNetworkMonitor(){
 let banner=document.getElementById("schoolNetworkStatus");
 if(!banner){
  banner=document.createElement("div");banner.id="schoolNetworkStatus";banner.setAttribute("role","status");banner.setAttribute("aria-live","polite");
  banner.style.cssText="position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:none;padding:10px 14px;border-radius:12px;background:#38251f;color:#fff;box-shadow:0 6px 24px #0003;font:600 13px/1.45 system-ui;text-align:center";
  document.body.appendChild(banner);
 }
 let checkRunning=false,hideTimer=null,lastState="";
 function show(state,message){
  if(lastState!==state){lastState=state;banner.textContent=message}
  banner.style.display="block";clearTimeout(hideTimer);
  if(state==="connected")hideTimer=setTimeout(()=>{if(lastState==="connected")banner.style.display="none"},2500);
 }
 async function check(){
  if(checkRunning)return;checkRunning=true;
  try{
   if(!navigator.onLine){show("offline","इंटरनेट कनेक्शन उपलब्ध नहीं है। नेटवर्क लौटने पर दोबारा कोशिश करें।");return}
   show("checking","इंटरनेट चालू है — स्कूल सर्वर से कनेक्शन जाँचा जा रहा है…");
   const response=await fetch(SUPABASE_URL+"/auth/v1/health",{method:"GET",headers:{apikey:SUPABASE_KEY},cache:"no-store",signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw new Error("School service unavailable");
   show("connected","कनेक्शन फिर से चालू है। अब लंबित काम दोबारा खोलकर जाँचें।");
  }catch(error){
   show("server-unavailable","मोबाइल इंटरनेट चालू है, लेकिन स्कूल सर्वर से अभी संपर्क नहीं हो रहा। कुछ देर बाद फिर कोशिश करें।");
  }finally{checkRunning=false}
 }
 window.addEventListener("offline",()=>show("offline","इंटरनेट कनेक्शन उपलब्ध नहीं है। नेटवर्क लौटने पर दोबारा कोशिश करें。"));
 window.addEventListener("online",check);
 window.addEventListener("focus",()=>{if(!document.hidden)check()});
 window.addEventListener("pageshow",check);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});
 if(navigator.onLine)check();else show("offline","इंटरनेट कनेक्शन उपलब्ध नहीं है। नेटवर्क लौटने पर दोबारा कोशिश करें।");
 setInterval(()=>{if(!document.hidden)check()},60000);
}

initSchoolNetworkMonitor();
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

const yearLabel=$("year");if(yearLabel)yearLabel.textContent=String(new Date().getFullYear());
let currentAds=[],adIndex=0,slideTimer=null,editingId=null,pendingLoginRole=null,pendingModuleId=null;
const cachedAds=()=>{try{return JSON.parse(localStorage.getItem("school_ads_cache")||"[]")}catch{return []}};
function renderAds(ads){currentAds=ads||[];const section=$("adsSection"),slider=$("adSlider"),dots=$("adDots");if(!currentAds.length){section.classList.add("hidden");return}section.classList.remove("hidden");adIndex=0;showAd();dots.innerHTML=currentAds.map((_,i)=>`<span class="${i===0?"active":""}"></span>`).join("");}
function showAd(){if(!currentAds.length)return;const a=currentAds[adIndex];$("adSlider").innerHTML=`<article class="ad-card"><img src="${escapeAttr(a.image_path)}" alt="${escapeAttr(a.title)}" loading="lazy"><div class="ad-copy"><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.message||"")}</p>${a.target_url?'<a class="primary" rel="noopener" target="_blank" href="'+escapeAttr(a.target_url)+'">अधिक जानें</a>':""}</div></article>`;[...$("adDots").children].forEach((d,i)=>d.classList.toggle("active",i===adIndex));clearTimeout(slideTimer);slideTimer=setTimeout(()=>{adIndex=(adIndex+1)%currentAds.length;showAd()},Math.max(3,Number(a.duration_seconds)||5)*1000);}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}const escapeAttr=escapeHtml;
async function loadAds(){if(!client){renderAds(cachedAds());return}try{const {data,error}=await client.from("app_advertisements").select("id,title,message,image_path,target_url,display_order,duration_seconds,is_active,starts_at,ends_at").eq("is_active",true).order("display_order");if(error)throw error;const now=Date.now();const valid=(data||[]).filter(a=>(!a.starts_at||new Date(a.starts_at).getTime()<=now)&&(!a.ends_at||new Date(a.ends_at).getTime()>=now));localStorage.setItem("school_ads_cache",JSON.stringify(valid));renderAds(valid)}catch(e){console.warn("Ads offline/unavailable",e);renderAds(cachedAds())}}
function openRoleLogin(role,moduleId=null){closeModule();pendingLoginRole=role;pendingModuleId=moduleId;const codeOnly=["teacher","student","parent","staff","family"].includes(role);$("loginCodeLabel")?.classList.toggle("hidden",!codeOnly);$("loginAccessCode").required=codeOnly;$("loginEmail").required=!codeOnly;$("loginPassword").required=!codeOnly;$("loginEmail").parentElement.classList.toggle("hidden",codeOnly);$("loginPassword").parentElement.classList.toggle("hidden",codeOnly);$("forgotPasswordBtn").classList.toggle("hidden",codeOnly);const titles={teacher:"शिक्षक लॉगिन",student:"विद्यार्थी लॉगिन",parent:"अभिभावक + छात्र लॉगिन",family:"अभिभावक + छात्र लॉगिन",staff:"कर्मचारी लॉगिन",management:"प्रबंधन लॉगिन"};const title=$("loginDialogTitle");if(title)title.textContent=titles[role]||"प्रबंधन लॉगिन";$("loginStatus").textContent="";$("loginDialog").showModal();syncAppBackButton();}
async function openAdmin(moduleId=null){closeModule();pendingLoginRole="management";pendingModuleId=moduleId;if(!client){alert("लॉगिन सेवा अभी उपलब्ध नहीं है।");return}const {data:{session}}=await client.auth.getSession();if(!session){openRoleLogin("management",moduleId);return}await showAdmin(session)}
function ensureManagementWorkspaceLayout(){
 const panel=$("adminPanel");if(!panel||$("managementWorkspaceReady"))return;
 const toolsHost=panel.querySelector(".management-tools");if(!toolsHost)return;
 const make=(id,title,description="")=>{let s=$(id);if(!s){s=document.createElement("section");s.id=id;s.className="admin-tool-card management-workspace-page";s.innerHTML="<h2>"+title+"</h2>"+(description?"<p>"+description+"</p>":"");toolsHost.append(s)}return s};
 const move=(id,host)=>{const el=$(id);if(el&&el!==host&&!host.contains(el))host.append(el)};
 const pages={
  addUser:make("managementAddUserPage","👤 Add User / Management सदस्य जोड़ें","केवल पाँच Management सदस्य; ईमेल OTP सत्यापन के बाद ही पूरा एक्सेस।"),
  access:make("managementAccessCodesPage","🔑 Access Codes / ID अप्रूवल","1,500 विद्यार्थी, 100 शिक्षक और 100 स्टाफ ID; हर व्यक्ति का पूरा विवरण और अप्रूवल।"),
  student:make("managementAddStudentPage","🎓 Add Student / विद्यार्थी जोड़ें","विद्यार्थी का पूरा प्रवेश और अभिभावक विवरण।"),
  fees:make("managementFeesPage","💳 Fee Records / फीस रिकॉर्ड","कक्षा-वार फीस, छात्र की फीस हिस्ट्री और स्कूल बैंक / UPI / QR विवरण।"),
  payroll:make("managementPayrollPage","💼 Payroll / पेरोल","शिक्षक और स्टाफ की हाजिरी, वेतन और भुगतान रिकॉर्ड।"),
  gallery:make("managementGalleryPage","🖼️ School Gallery / स्कूल गैलरी","स्कूल का इतिहास, फोटो और वीडियो; विवरण 1 से 500 शब्द तक।"),
  store:make("managementStorePage","🛍️ School Store / स्कूल स्टोर","सामान जोड़ें/हटाएँ और किस विद्यार्थी ID से ऑर्डर आया, उसका रिकॉर्ड।"),
  donation:make("managementDonationPage","🙏 Donation / दान","दान के लिए बैंक, कार्ड/UPI और QR विवरण; सभी दानदाताओं के रिकॉर्ड।"),
  ads:make("managementAdsPage","📣 प्रचार / Advertisement","सभी यूजर के लिए प्रचार जोड़ें और प्रकाशित करें।"),
  notices:make("managementNoticesPage","📢 Notices / सूचना","सूचना को विद्यार्थी, अभिभावक, शिक्षक, स्टाफ या सभी तक भेजें।"),
  classes:make("managementClassesPage","📚 Classes / विषय और शिक्षक असाइन करें","हर कक्षा में विषय और शिक्षक का रिकॉर्ड।"),
  live:make("managementLivePage","🎥 Live Class / लाइव क्लास रिपोर्ट","किस शिक्षक ने कितनी लाइव क्लास की, उसका रिकॉर्ड।"),
  books:make("managementBookDonationPage","📚 Kitabdaan / किताब दान","विद्यार्थियों की दान की गई किताबों का विवरण।"),
  expenses:make("managementExpensesPage","🧾 Expenses / खर्च","स्कूल के खर्च जोड़ें, रिकॉर्ड देखें और हटाएँ।"),
  contacts:make("managementContactsPage","☎️ School Contacts / स्कूल संपर्क","संपर्क व्यक्ति, मोबाइल नंबर और विवरण जोड़ें।"),
  manual:make("managementManualPage","📖 App User Manual / ऐप उपयोग विधि","Management, शिक्षक, स्टाफ, विद्यार्थी और अभिभावक के लिए ऐप चलाने की विधि।"),
  payments:make("managementPaymentInboxPage","💬 Payment Inbox / भुगतान संदेश","फीस, डोनेशन और स्टोर के नए ऑर्डर, रसीदें, UTR और बैंक पुष्टि एक जगह।")
 };
 const userApproval=$("userApprovalSection");
 const assignmentForm=$("schoolUserForm");
 if(assignmentForm&&!$("assignmentHistoryFields")){
  const extra=document.createElement("div");extra.id="assignmentHistoryFields";
  extra.innerHTML='<div class="admin-record"><h3>व्यक्ति / कोड की पूरी जानकारी</h3><label>पूरा पता / Address<textarea id="newUserAssignmentAddress" rows="2" maxlength="500" placeholder="पूरा पता"></textarea></label><div id="assignmentTeacherFields" class="hidden"><label>पढ़ाने की कक्षा / Class<input id="newUserAssignmentClass" maxlength="80" placeholder="जैसे कक्षा 5-A"></label><label>विषय / Subject<input id="newUserAssignmentSubject" maxlength="120" placeholder="जैसे गणित, विज्ञान, हिंदी"></label><label>पद / Designation<input id="newUserDesignation" maxlength="120"></label><label>विभाग / Department<input id="newUserDepartment" maxlength="120"></label><label>योग्यता / Qualification<input id="newUserQualification" maxlength="200"></label><label>Joining Date<input id="newUserJoiningDate" type="date"></label></div><div id="assignmentStaffFields" class="hidden"><label>पद / Designation<input id="newUserStaffDesignation" maxlength="120"></label><label>विभाग / Department<input id="newUserStaffDepartment" maxlength="120"></label><label>योग्यता / Qualification<input id="newUserStaffQualification" maxlength="200"></label><label>Joining Date<input id="newUserStaffJoiningDate" type="date"></label></div><div id="assignmentStudentFields" class="hidden"><label>कक्षा / Class<input id="newUserStudentClass" maxlength="80" placeholder="जैसे कक्षा 5-A"></label><label>Roll Number<input id="newUserAssignmentRoll" maxlength="40"></label><label>Admission Number<input id="newUserAssignmentAdmission" maxlength="80"></label><label>पिता / अभिभावक का नाम<input id="newUserParentName" maxlength="120"></label><label>अभिभावक का फोन<input id="newUserParentPhone" type="tel" maxlength="20"></label></div><div id="assignmentParentFields" class="hidden"><label>बच्चे की कक्षा / Child Class<input id="newUserParentClass" maxlength="80"></label><label>बच्चे का Admission Number<input id="newUserParentAdmission" maxlength="80"></label><label>बच्चे का नाम<input id="newUserChildName" maxlength="120"></label></div></div>';
  const submit=assignmentForm.querySelector('button[type="submit"]');assignmentForm.insertBefore(extra,submit||null);
 }
 move("schoolUserForm",pages.access);move("schoolUserList",pages.access);
 move("teacherEmployeeSection",pages.access);move("staffEmployeeSection",pages.access);move("schoolAccessCodeList",pages.access);
 if(userApproval)userApproval.remove();
 move("studentManagementForm",pages.student);
 move("feeManagementSection",pages.fees);
 move("teacherClassAssignmentSection",pages.classes);
 move("salaryManagementSection",pages.payroll);move("teacherAttendanceSection",pages.payroll);
 move("schoolGallerySection",pages.gallery);
 move("managementDonationSection",pages.donation);move("paymentAccountForm",pages.donation);move("paymentAccountList",pages.donation);
 move("productForm",pages.store);move("productAdminList",pages.store);move("storeAdminOrders",pages.store);
 pages.store.innerHTML+='<section class="admin-tool-card" id="storePaymentSettings"><h3>🏦 स्टोर भुगतान बैंक / UPI / QR</h3><p>स्कूल स्टोर के ऑर्डर के लिए अलग भुगतान विवरण सेट करें। Parent/Student को यही QR और UPI दिखेगा।</p><form id="storePaymentAccountForm" class="form"><label>बैंक खाताधारक का नाम<input id="storePayHolder" required></label><label>UPI / QR पर दिखने वाला नाम<input id="storePayUpiHolder" placeholder="जैसे Shivam Mishra"></label><label>बैंक का नाम<input id="storePayBank" required></label><label>बैंक अकाउंट नंबर<input id="storePayNumber" required></label><label>IFSC कोड<input id="storePayIfsc"></label><label>UPI ID<input id="storePayUpi" placeholder="school@upi"></label><label>स्टोर QR फोटो<input id="storePayQrFile" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"></label><small>JPG, PNG या WEBP, 5 MB तक।</small><div id="storePayQrPreview"></div><label>भुगतान निर्देश<textarea id="storePayInstructions" rows="3"></textarea></label><label class="check"><input id="storePayActive" type="checkbox" checked> Parent/Student स्टोर में दिखाएँ</label><button class="primary" type="submit">स्टोर भुगतान विवरण सेव करें</button><button class="outline" id="storePayReset" type="button">नया विवरण</button><p id="storePayStatus" role="status"></p></form><div id="storePaymentAccountList">स्टोर भुगतान विवरण लोड होंगे…</div></section>';
 bindStorePaymentAccountUI();
 move("adForm",pages.ads);move("adminAds",pages.ads);
 move("managementNoticeSection",pages.notices);
 move("liveClassManagementSection",pages.live);
 const hiddenSections=["systemHealthSection","managementDistributionSection","managementAccessSection","managementTaskSection"];
 hiddenSections.forEach(id=>{const el=$(id);if(el)el.hidden=true});
 pages.books.innerHTML+='<form id="bookDonationAdminForm" class="form"><label>विद्यार्थी / दानदाता का नाम<input id="bookDonorName" required maxlength="120"></label><label>Student ID<input id="bookDonorId" maxlength="40"></label><label>कक्षा<input id="bookDonorClass" maxlength="40"></label><label>किताब का नाम<input id="bookTitle" required maxlength="180"></label><label>किताबों की संख्या<input id="bookQuantity" type="number" min="1" value="1" required></label><label>स्थिति / विवरण<textarea id="bookCondition" maxlength="500"></textarea></label><button class="primary" type="submit">किताब दान रिकॉर्ड सेव करें</button><p id="bookDonationStatus" role="status"></p></form><div id="bookDonationList"></div>';
 pages.expenses.innerHTML+='<form id="managementExpenseForm" class="form"><label>तारीख<input id="expenseDate" type="date" required></label><label>खर्च की श्रेणी<input id="expenseCategory" required maxlength="100"></label><label>विवरण<input id="expenseDescription" required maxlength="500"></label><label>किसको भुगतान<input id="expenseVendor" maxlength="120"></label><label>राशि ₹<input id="expenseAmount" type="number" min="0.01" step="0.01" required></label><label>भुगतान माध्यम<select id="expensePaymentMode"><option>UPI</option><option>Bank Transfer</option><option>Cash</option><option>Card</option></select></label><button class="primary" type="submit">खर्च सेव करें</button><p id="expenseAdminStatus" role="status"></p></form><div id="managementExpenseList"></div>';
 pages.contacts.innerHTML+='<form id="schoolContactAdminForm" class="form"><label>नाम / विभाग<input id="schoolContactName" required maxlength="120"></label><label>पद / संबंध<input id="schoolContactRole" maxlength="120"></label><label>मोबाइल नंबर<input id="schoolContactPhone" type="tel" required maxlength="20"></label><label>ईमेल<input id="schoolContactEmail" type="email" maxlength="160"></label><label>पता / विवरण<textarea id="schoolContactDetails" maxlength="500"></textarea></label><button class="primary" type="submit">संपर्क सेव करें</button><p id="schoolContactStatus" role="status"></p></form><div id="schoolContactList"></div>';
 pages.manual.innerHTML+='<div class="admin-record"><h3>Management</h3><p>यूजर और ID जारी करें, विद्यार्थी जोड़ें, फीस और बैंक विवरण सेट करें, पेरोल/हाजिरी देखें, गैलरी/स्टोर/दान/प्रचार/नोटिस/कक्षाएँ/लाइव क्लास/किताब दान/खर्च/संपर्क संभालें।</p><h3>Teacher और Staff</h3><p>अपने जारी किए गए Employee ID / Access Code से लॉगिन करें। शिक्षक को असाइन की गई कक्षा और विषय, लाइव क्लास, हाजिरी, वेतन और स्कूल नोटिस देखें।</p><h3>Student और Parent</h3><p>जारी Student ID / Parent login से लॉगिन करें। फीस रिकॉर्ड, स्कूल स्टोर, दान, किताब दान, नोटिस और उपलब्ध कक्षा सेवाएँ देखें।</p><p>सुरक्षा के लिए अपना OTP, पासवर्ड या Access Code किसी अनधिकृत व्यक्ति से साझा न करें।</p></div>';
 $("managementWorkspaceReady")?.remove();
 const marker=document.createElement("span");marker.id="managementWorkspaceReady";marker.hidden=true;panel.append(marker);
 ensureManagementNoticePanel();move("managementNoticeSection",pages.notices);
}

let paymentInboxRefreshTimer=null;
async function loadPaymentReviewInbox(){
 const host=$("managementPaymentInboxPage");if(!host||!client)return;
 let panel=host.querySelector("#paymentReviewInboxList");
 if(!panel){panel=document.createElement("div");panel.id="paymentReviewInboxList";host.append(panel)}
 panel.textContent="भुगतान और ऑर्डर रिकॉर्ड लोड हो रहे हैं…";
 const [fees,donations,orders]=await Promise.all([
  client.from("fee_payment_requests").select("id,student_name,admission_no,class_name,section,parent_phone,fee_month,amount,transaction_reference,status,receipt_no,created_at,payment_proof_path").order("created_at",{ascending:false}).limit(150),
  client.from("school_donations").select("id,donor_name,donor_phone,purpose,amount,transaction_reference,payment_status,receipt_no,created_at,payment_proof_path").order("created_at",{ascending:false}).limit(150),
  client.from("store_orders").select("id,total_amount,payment_status,order_status,payment_reference,created_at,payment_proof_path,students(student_name,admission_no),store_order_items(product_name,quantity,line_total)").order("created_at",{ascending:false}).limit(150)
 ]);
 const errs=[fees.error,donations.error,orders.error].filter(Boolean);
 const all=[];
 for(const x of fees.data||[])all.push({kind:"fee",id:x.id,status:x.status,amount:x.amount,name:x.student_name,detail:"फीस · "+(x.class_name||"")+" "+(x.section||"")+" · "+(x.fee_month||""),ref:x.transaction_reference,proof:x.payment_proof_path,created:x.created_at,receipt:x.receipt_no});
 for(const x of donations.data||[])all.push({kind:"donation",id:x.id,status:x.payment_status,amount:x.amount,name:x.donor_name||"गुमनाम दानदाता",detail:"डोनेशन · "+(x.purpose||""),ref:x.transaction_reference,proof:x.payment_proof_path,created:x.created_at,receipt:x.receipt_no});
 for(const x of orders.data||[])all.push({kind:"store",id:x.id,status:x.payment_status,amount:x.total_amount,name:x.students?.student_name||"Parent / Student",detail:"स्टोर ऑर्डर · "+(x.store_order_items||[]).map(i=>i.product_name+" × "+i.quantity).join(", "),ref:x.payment_reference,proof:x.payment_proof_path,created:x.created_at,order:x.order_status});
 all.sort((a,b)=>new Date(b.created||0)-new Date(a.created||0));
 const pending=all.filter(x=>["pending","awaiting_payment","processing"].includes(String(x.status||"").toLowerCase()));
 const inboxButton=$("managementQuickActions")?.querySelector('[data-quick-admin="managementPaymentInboxPage"]');
 if(inboxButton){let badge=inboxButton.querySelector("[data-payment-inbox-count]");if(!badge){badge=document.createElement("em");badge.dataset.paymentInboxCount="1";inboxButton.append(badge)}badge.textContent=String(pending.length);badge.hidden=pending.length===0;inboxButton.setAttribute("aria-label","पेमेंट संदेश, "+pending.length+" लंबित");}
 if(!paymentInboxRefreshTimer){paymentInboxRefreshTimer=setInterval(()=>{const page=$("managementPaymentInboxPage");if(page&&!page.hidden&&$("adminPanel")&&!$("adminPanel").classList.contains("hidden"))loadPaymentReviewInbox()},30000)}

 panel.innerHTML='<div class="role-stats"><article class="admin-record"><b>'+all.length+'</b><small>कुल भुगतान / ऑर्डर</small></article><article class="admin-record"><b>'+pending.length+'</b><small>लंबित पुष्टि</small></article><article class="admin-record"><b>₹'+pending.reduce((n,x)=>n+Number(x.amount||0),0).toLocaleString("en-IN")+'</b><small>लंबित राशि</small></article></div><button type="button" class="outline" id="refreshPaymentInbox">रीफ्रेश करें</button><div id="paymentInboxRecords"></div>';
 const list=panel.querySelector("#paymentInboxRecords");
 if(errs.length){list.textContent="कुछ रिकॉर्ड लोड नहीं हुए: "+errs.map(e=>e.message).join(" · ");return}
 list.innerHTML=all.map(x=>'<article class="admin-record"><b>'+({fee:"💳 फीस",donation:"🙏 डोनेशन",store:"🛍️ स्टोर"}[x.kind])+' · ₹'+Number(x.amount||0).toLocaleString("en-IN")+' · '+escapeHtml(x.name||"—")+'</b><small>'+escapeHtml(x.detail)+' · '+escapeHtml(x.created?new Date(x.created).toLocaleString("hi-IN"):"")+'</small><small>स्थिति: '+escapeHtml(x.status||"pending")+' · UTR: '+escapeHtml(x.ref||"नहीं दिया")+(x.receipt?" · रसीद: "+escapeHtml(x.receipt):"")+'</small>'+(x.proof?'<button type="button" class="outline" data-payment-proof="'+escapeAttr(x.proof)+'">रसीद / स्क्रीनशॉट देखें</button>':'<small>रसीद अपलोड नहीं की गई</small>')+((x.kind==="fee"&&x.status==="pending")?'<button type="button" class="primary" data-payment-approve="fee" data-payment-id="'+x.id+'">फीस Confirm करें</button>':"")+((x.kind==="donation"&&x.status==="pending")?'<button type="button" class="primary" data-payment-approve="donation" data-payment-id="'+x.id+'">डोनेशन Verified करें</button>':"")+((x.kind==="store"&&x.status==="pending")?'<button type="button" class="primary" data-payment-approve="store" data-payment-id="'+x.id+'">स्टोर भुगतान Confirm करें</button>':"")+'</article>').join("")||"अभी कोई भुगतान या ऑर्डर नहीं आया है।";
 if(panel.dataset.bound!=="1"){panel.dataset.bound="1";panel.addEventListener("click",async e=>{
  if(e.target.id==="refreshPaymentInbox"){await loadPaymentReviewInbox();return}
  const proof=e.target.closest("[data-payment-proof]");if(proof){const {data,error}=await client.storage.from("payment-proofs").createSignedUrl(proof.dataset.paymentProof,3600);if(error||!data?.signedUrl){alert("रसीद नहीं खुली: "+(error?.message||"फाइल उपलब्ध नहीं"));return}window.open(data.signedUrl,"_blank","noopener");return}
  const btn=e.target.closest("[data-payment-approve]");if(!btn)return;
  const kind=btn.dataset.paymentApprove,id=btn.dataset.paymentId;
  const label={fee:"फीस",donation:"डोनेशन",store:"स्टोर"}[kind];
  if(!confirm("क्या आपने बैंक / UPI ऐप में वास्तविक भुगतान जाँच लिया है? पुष्टि करने पर "+label+" Paid / Confirmed हो जाएगा।"))return;
  btn.disabled=true;const {data:{session}}=await client.auth.getSession();let result;
  if(kind==="fee")result=await client.from("fee_payment_requests").update({status:"confirmed",confirmed_at:new Date().toISOString(),confirmed_by:session?.user?.id||null}).eq("id",id).eq("status","pending");
  if(kind==="donation")result=await client.from("school_donations").update({payment_status:"verified",verified_by:session?.user?.id||null}).eq("id",id).eq("payment_status","pending");
  if(kind==="store")result=await client.from("store_orders").update({payment_status:"paid"}).eq("id",id).eq("payment_status","pending");
  if(result?.error){alert(label+" Confirm नहीं हुआ: "+result.error.message);btn.disabled=false;return}
  await loadPaymentReviewInbox();if(kind==="donation")await loadSchoolDonationsAdmin();if(kind==="store")await loadStoreOrdersAdmin();if(kind==="fee")await loadFeePaymentHistoryAdmin();
 }) }
}

function ensureManagementQuickActions(){
 const panel=$("adminPanel");if(!panel||$("managementQuickActions"))return;
 ensureManagementWorkspaceLayout();
 const bar=document.createElement("div");bar.id="managementQuickActions";bar.className="admin-quick-actions management-dashboard-grid";
 const en=document.documentElement.lang==="en";
 const actions=[
  ["managementAddUserPage","👤",en?"Add User":"यूजर जोड़ें"],
  ["managementAccessCodesPage","🔑",en?"Access Codes":"एक्सेस कोड"],
  ["managementAddStudentPage","🎓",en?"Add Student":"विद्यार्थी जोड़ें"],
  ["managementFeesPage","💳",en?"Fee Records":"फीस रिकॉर्ड"],
  ["managementPayrollPage","💼",en?"Payroll":"पेरोल"],
  ["managementGalleryPage","🖼️",en?"School Gallery":"स्कूल गैलरी"],
  ["managementStorePage","🛍️",en?"School Store":"स्कूल स्टोर"],
  ["managementDonationPage","🙏",en?"Donation":"डोनेशन"],
  ["managementAdsPage","📣",en?"Advertisement":"प्रचार"],
  ["managementNoticesPage","📢",en?"Notices":"नोटिस"],
  ["managementClassesPage","📚",en?"Classes":"क्लास / विषय"],
  ["managementLivePage","🎥",en?"Live Class":"लाइव क्लास"],
  ["managementBookDonationPage","📖",en?"Book Donation":"किताबदान"],
  ["managementExpensesPage","🧾",en?"Expenses":"एक्सपेंस"],
  ["managementContactsPage","☎️",en?"School Contacts":"स्कूल संपर्क"],
  ["managementManualPage","📘",en?"App User Manual":"ऐप यूजर मेनू"],
  ["managementPaymentInboxPage","💬",en?"Payment Inbox":"पेमेंट संदेश"]
 ];
 actions.forEach(([target,icon,label])=>{const b=document.createElement("button");b.type="button";b.className="primary management-icon-only";b.innerHTML='<span aria-hidden="true">'+icon+'</span><small>'+escapeHtml(label)+'</small>';b.title=label;b.setAttribute("aria-label",label);b.dataset.quickAdmin=target;bar.appendChild(b)});
 const head=panel.querySelector(".section-head");if(head)head.after(bar);else panel.prepend(bar);
 const back=document.createElement("button");back.type="button";back.id="managementFocusBack";back.className="outline management-back";back.textContent="← Back";back.hidden=true;bar.after(back);
 const toolsHost=panel.querySelector(".management-tools");
 const pages=[...panel.querySelectorAll("#managementAddUserPage, #managementAccessCodesPage, #managementAddStudentPage, #managementFeesPage, #managementPayrollPage, #managementGalleryPage, #managementStorePage, #managementDonationPage, #managementAdsPage, #managementNoticesPage, #managementClassesPage, #managementLivePage, #managementBookDonationPage, #managementExpensesPage, #managementContactsPage, #managementManualPage, #managementPaymentInboxPage")];
 // Keep the lower 16-option dashboard and its pages; hide legacy/duplicate panels.
 pages.forEach(p=>{p.classList.add("management-workspace-page");if(toolsHost&&p.parentElement!==toolsHost)toolsHost.append(p)});
 if(toolsHost)[...toolsHost.children].forEach(el=>{if(!pages.includes(el))el.hidden=true});
 const showHome=()=>{pages.forEach(p=>p.hidden=true);bar.hidden=false;back.hidden=true;panel.scrollIntoView({behavior:"smooth",block:"start"})};
 const showPage=id=>{const page=$(id);if(!page)return;pages.forEach(p=>p.hidden=p!==page);bar.hidden=true;back.hidden=false;page.scrollIntoView({behavior:"smooth",block:"start"})};
 showHome();
 bar.addEventListener("click",e=>{const b=e.target.closest("[data-quick-admin]");if(b)showPage(b.dataset.quickAdmin)});
 back.addEventListener("click",showHome);
 ensureParentLinkField();
}


function bindManagementExtraModules(){
 const panel=$("adminPanel");if(!panel||panel.dataset.extraModulesBound==="1")return;panel.dataset.extraModulesBound="1";
 const exp=$("managementExpenseForm");if(exp){$("expenseDate").value=new Date().toISOString().slice(0,10);exp.addEventListener("submit",async e=>{e.preventDefault();const status=$("expenseAdminStatus");const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}const payload={expense_date:$("expenseDate").value,category:$("expenseCategory").value.trim(),description:$("expenseDescription").value.trim(),vendor_name:$("expenseVendor").value.trim()||null,amount:Number($("expenseAmount").value),payment_mode:$("expensePaymentMode").value,created_by:session.user.id};status.textContent="खर्च सेव हो रहा है…";const {error}=await client.from("expense_records").insert(payload);status.textContent=error?"खर्च सेव नहीं हुआ: "+error.message:"खर्च रिकॉर्ड सेव हो गया।";if(!error){exp.reset();$("expenseDate").value=new Date().toISOString().slice(0,10);loadManagementExpenses()}})}
 const books=$("bookDonationAdminForm");if(books)books.addEventListener("submit",async e=>{e.preventDefault();const status=$("bookDonationStatus");const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}const payload={donor_user_id:session.user.id,donor_name:$("bookDonorName").value.trim(),student_code:$("bookDonorId").value.trim()||null,class_name:$("bookDonorClass").value.trim()||null,book_title:$("bookTitle").value.trim(),quantity:Number($("bookQuantity").value),book_condition:$("bookCondition").value.trim()||null};const {error}=await client.from("school_book_donations").insert(payload);status.textContent=error?"रिकॉर्ड सेव नहीं हुआ: "+error.message:"किताब दान रिकॉर्ड सेव हो गया।";if(!error){books.reset();loadManagementBookDonations()}});
 const contacts=$("schoolContactAdminForm");if(contacts)contacts.addEventListener("submit",async e=>{e.preventDefault();const status=$("schoolContactStatus");const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}const payload={contact_name:$("schoolContactName").value.trim(),contact_role:$("schoolContactRole").value.trim()||null,phone:$("schoolContactPhone").value.trim(),email:$("schoolContactEmail").value.trim()||null,details:$("schoolContactDetails").value.trim()||null,created_by:session.user.id};const {error}=await client.from("school_contacts").insert(payload);status.textContent=error?"संपर्क सेव नहीं हुआ: "+error.message:"संपर्क सेव हो गया।";if(!error){contacts.reset();loadManagementContacts()}});
 loadManagementExpenses();loadManagementBookDonations();loadManagementContacts();
}
async function loadManagementExpenses(){
 const host=$("managementExpenseList");if(!host||!client)return;const {data,error}=await client.from("expense_records").select("id,expense_date,category,description,vendor_name,amount,payment_mode").order("expense_date",{ascending:false}).limit(200);if(error){host.textContent="खर्च रिकॉर्ड नहीं खुला: "+error.message;return}
 host.innerHTML=(data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.category)+' · ₹'+Number(x.amount).toLocaleString("en-IN")+'</b><small>'+escapeHtml(x.expense_date)+' · '+escapeHtml(x.vendor_name||"")+' · '+escapeHtml(x.payment_mode||"")+'</small><p>'+escapeHtml(x.description)+'</p><button class="outline" data-expense-delete="'+x.id+'">रिकॉर्ड हटाएँ</button></article>').join("")||"अभी कोई खर्च रिकॉर्ड नहीं है.";
 host.querySelectorAll("[data-expense-delete]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("क्या यह खर्च रिकॉर्ड हटाना है?"))return;const {error}=await client.from("expense_records").delete().eq("id",b.dataset.expenseDelete);if(error)alert("हटाया नहीं जा सका: "+error.message);loadManagementExpenses()}));
}
async function loadManagementBookDonations(){
 const host=$("bookDonationList");if(!host||!client)return;const {data,error}=await client.from("school_book_donations").select("id,donor_name,student_code,class_name,book_title,quantity,book_condition,status,created_at").order("created_at",{ascending:false}).limit(200);if(error){host.textContent="किताबदान रिकॉर्ड नहीं खुला: "+error.message;return}
 host.innerHTML=(data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.book_title)+' × '+x.quantity+'</b><small>'+escapeHtml(x.donor_name)+' · '+escapeHtml(x.student_code||"")+' · '+escapeHtml(x.class_name||"")+' · '+escapeHtml(x.status)+'</small><p>'+escapeHtml(x.book_condition||"")+'</p><button class="outline" data-book-status="'+x.id+'" data-status="'+(x.status==="accepted"?"declined":"accepted")+'">'+(x.status==="accepted"?"अस्वीकार करें":"स्वीकार करें")+'</button><button class="outline" data-book-delete="'+x.id+'">हटाएँ</button></article>').join("")||"अभी किताब दान रिकॉर्ड नहीं है.";
 host.querySelectorAll("[data-book-status]").forEach(b=>b.addEventListener("click",async()=>{const {error}=await client.from("school_book_donations").update({status:b.dataset.status}).eq("id",b.dataset.bookStatus);if(error)alert(error.message);loadManagementBookDonations()}));host.querySelectorAll("[data-book-delete]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("किताब दान रिकॉर्ड हटाएँ?"))return;const {error}=await client.from("school_book_donations").delete().eq("id",b.dataset.bookDelete);if(error)alert(error.message);loadManagementBookDonations()}));
}
async function loadManagementContacts(){
 const host=$("schoolContactList");if(!host||!client)return;const {data,error}=await client.from("school_contacts").select("id,contact_name,contact_role,phone,email,details,is_active").order("contact_name").limit(200);if(error){host.textContent="संपर्क सूची नहीं खुली: "+error.message;return}
 host.innerHTML=(data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.contact_name)+'</b><small>'+escapeHtml(x.contact_role||"")+' · '+escapeHtml(x.phone)+' · '+escapeHtml(x.email||"")+'</small><p>'+escapeHtml(x.details||"")+'</p><button class="outline" data-contact-toggle="'+x.id+'" data-active="'+(!x.is_active)+'">'+(x.is_active?"छिपाएँ":"सक्रिय करें")+'</button><button class="outline" data-contact-delete="'+x.id+'">हटाएँ</button></article>').join("")||"अभी कोई स्कूल संपर्क नहीं है.";
 host.querySelectorAll("[data-contact-toggle]").forEach(b=>b.addEventListener("click",async()=>{const {error}=await client.from("school_contacts").update({is_active:b.dataset.active==="true"}).eq("id",b.dataset.contactToggle);if(error)alert(error.message);loadManagementContacts()}));host.querySelectorAll("[data-contact-delete]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("संपर्क हटाएँ?"))return;const {error}=await client.from("school_contacts").delete().eq("id",b.dataset.contactDelete);if(error)alert(error.message);loadManagementContacts()}));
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
 const body=document.body,main=document.querySelector("main"),nav=document.querySelector(".main-nav");
 if(nav){if(targetId==="adminPanel"){nav.hidden=true;nav.style.setProperty("display","none","important")}else{nav.hidden=false;nav.style.removeProperty("display")}}
 body.classList.remove("app-shell-mode");
 body.classList.add("authenticated-workspace");
 body.dataset.authWorkspace=targetId;
 if(main)[...main.children].forEach(el=>{
  if(el.id===targetId||(targetId==="adminPanel"&&el.id==="schoolApps")){el.classList.remove("hidden");el.setAttribute("aria-hidden","false");el.inert=false}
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
 const teacher=profile.role==="teacher",student=profile.role==="student"||profile.role==="parent",staff=profile.role==="staff";if(!teacher&&!student&&!staff)return;
 const sec=document.createElement("section");sec.id="liveClassRoleSection";sec.className="admin-section";
 if(teacher){
  const a=await client.from("class_subjects").select("class_id,classes(class_name,section),subjects(subject_name)").eq("teacher_id",session.user.id);const list=a.data||[];
  sec.innerHTML='<h3>🎥 Live Class शुरू करें</h3><form id="teacherLiveForm" class="login"><label>कक्षा / विषय<select id="liveAssignment" required><option value="">चुनें</option>'+list.map((x,i)=>'<option value="'+i+'">'+escapeHtml((x.classes?.class_name||"कक्षा")+(x.classes?.section?"-"+x.classes.section:"")+" · "+(x.subjects?.subject_name||""))+'</option>').join("")+'</select></label><label>क्लास का नाम<input id="liveTitle" required maxlength="160"></label><button class="primary">लाइव क्लास शुरू करें</button><p id="liveTeacherStatus"></p></form><div id="teacherLiveList"></div>';
  sec.querySelector("form").onsubmit=async e=>{e.preventDefault();const popup=window.open("about:blank","_blank"),x=list[Number($("liveAssignment").value)];if(!x){popup?.close();return}const code=crypto.randomUUID().replaceAll("-",""),title=$("liveTitle").value.trim();const r=await client.from("live_class_sessions").insert({title,class_id:x.class_id,subject:x.subjects?.subject_name||null,teacher_id:session.user.id,room_code:code,status:"live",started_at:new Date().toISOString()});if(r.error){$("liveTeacherStatus").textContent="क्लास शुरू नहीं हुई: "+r.error.message;popup?.close();return}$("liveTeacherStatus").textContent="क्लास लाइव है। विद्यार्थी जुड़ सकते हैं।";if(popup)popup.location.href=liveMeetUrl(code);else window.open(liveMeetUrl(code),"_blank","noopener");loadTeacherLiveList()};
  sec.addEventListener("click",e=>{const b=e.target.closest("[data-open-meet]");if(b)window.open(liveMeetUrl(b.dataset.openMeet),"_blank","noopener")});
  async function loadTeacherLiveList(){const r=await client.from("live_class_sessions").select("title,room_code,status,classes(class_name,section)").eq("teacher_id",session.user.id).order("created_at",{ascending:false}).limit(30);$("teacherLiveList").innerHTML=(r.data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.title)+'</b><small>'+escapeHtml(x.classes?.class_name||"")+' · '+escapeHtml(x.status)+'</small>'+(x.status==="live"?'<button class="outline" data-open-meet="'+escapeAttr(x.room_code)+'">क्लास खोलें</button>':"")+'</article>').join("")||"अभी कोई क्लास नहीं।"}
  loadTeacherLiveList();
 }else if(student){
  const st=await client.from("students").select("id,student_name,class_id,classes(class_name,section)").eq(profile.role==="parent"?"parent_user_id":"student_user_id",session.user.id).eq("is_active",true).order("student_name");
  const kids=st.data||[];
  const p=await client.from("profiles").select("login_id").eq("id",session.user.id).maybeSingle();
  const ls=await client.from("live_class_sessions").select("id,title,subject,room_code,class_id,classes(class_name,section)").eq("status","live").order("started_at",{ascending:false}).limit(50);
  if(st.error||!kids.length){
   sec.innerHTML='<h3>🎥 Live Class में जुड़ें</h3><p class="warning">'+(st.error?"विद्यार्थी लिंक लोड नहीं हुआ: "+escapeHtml(st.error.message):"इस Parent/Student अकाउंट से कोई सक्रिय विद्यार्थी लिंक नहीं है। Management से लिंक ठीक करवाएँ।")+'</p>';
  }else{
   const uniqueClasses=[...new Map(kids.filter(x=>x.class_id).map(x=>[x.class_id,x])).values()];
   sec.innerHTML='<h3>🎥 Live Class में जुड़ें</h3><p>User ID और सही विद्यार्थी चुनें। उपस्थिति उसी विद्यार्थी के नाम से दर्ज होगी।</p><form id="studentLiveForm" class="login"><label>User ID<input id="liveLoginId" required value="'+escapeAttr(p.data?.login_id||"")+'"></label><label>विद्यार्थी चुनें<select id="liveStudentId" required><option value="">विद्यार्थी चुनें</option>'+kids.map(x=>'<option value="'+escapeAttr(x.id)+'" data-class="'+escapeAttr(x.class_id||"")+'">'+escapeHtml(x.student_name||"विद्यार्थी")+' · '+escapeHtml((x.classes?.class_name||"कक्षा")+(x.classes?.section?"-"+x.classes.section:""))+'</option>').join("")+'</select></label><label>नाम<input id="liveStudentName" readonly required value="'+escapeAttr(kids[0]?.student_name||"")+'"></label><label>कक्षा<select id="liveClassId" required><option value="">कक्षा चुनें</option>'+uniqueClasses.map(x=>'<option value="'+escapeAttr(x.class_id)+'">'+escapeHtml((x.classes?.class_name||"कक्षा")+(x.classes?.section?"-"+x.classes.section:""))+'</option>').join("")+'</select></label><label>Live Class<select id="liveSessionId" required><option value="">लाइव क्लास चुनें</option>'+(ls.data||[]).map(x=>'<option value="'+escapeAttr(x.id)+'" data-room="'+escapeAttr(x.room_code)+'" data-class="'+escapeAttr(x.class_id)+'">'+escapeHtml(x.title+" · "+(x.classes?.class_name||"")+" · "+(x.subject||""))+'</option>').join("")+'</select></label><button class="primary">लाइव क्लास में जुड़ें</button><p id="liveStudentStatus" role="status"></p></form>';
   $("liveStudentId").addEventListener("change",()=>{
    const chosen=kids.find(x=>x.id===$("liveStudentId").value);
    $("liveStudentName").value=chosen?.student_name||"";
    $("liveClassId").value=chosen?.class_id||"";
   });
   sec.querySelector("form").onsubmit=async e=>{
    e.preventDefault();
    const popup=window.open("about:blank","_blank");
    const login=$("liveLoginId").value.trim(),studentId=$("liveStudentId").value,classId=$("liveClassId").value,op=$("liveSessionId").selectedOptions[0],sessionId=$("liveSessionId").value;
    const selectedStudent=kids.find(x=>x.id===studentId);
    const profileRow=await client.from("profiles").select("login_id").eq("id",session.user.id).maybeSingle();
    if(!selectedStudent||!selectedStudent.class_id||selectedStudent.class_id!==classId||!op||op.dataset.class!==classId||!profileRow.data?.login_id||profileRow.data.login_id.toLowerCase()!==login.toLowerCase()){
     $("liveStudentStatus").textContent="User ID, विद्यार्थी या कक्षा आपके अकाउंट से मेल नहीं खाते।";popup?.close();return;
    }
    const liveCheck=await client.from("live_class_sessions").select("id,room_code").eq("id",sessionId).eq("class_id",classId).eq("status","live").maybeSingle();
    if(liveCheck.error||!liveCheck.data){
     $("liveStudentStatus").textContent="यह लाइव क्लास अब उपलब्ध नहीं है। सूची रीफ्रेश करके दोबारा चुनें।";popup?.close();return;
    }
    const saved=await client.from("live_class_attendance").insert({session_id:sessionId,student_user_id:session.user.id,student_id:selectedStudent.id,student_name:selectedStudent.student_name,login_id:login,class_id:classId});
    if(saved.error&&saved.error.code!=="23505"){$("liveStudentStatus").textContent="उपस्थिति दर्ज नहीं हुई: "+saved.error.message;popup?.close();return}
    $("liveStudentStatus").textContent=saved.error?"आपकी उपस्थिति पहले से दर्ज है। वीडियो खुल रहा है…":"उपस्थिति दर्ज हो गई। वीडियो खुल रहा है…";
    if(popup)popup.location.href=liveMeetUrl(liveCheck.data.room_code);else window.open(liveMeetUrl(liveCheck.data.room_code),"_blank","noopener");
   };
  }
 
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
  // A portal query chooses the initial swipe page only; it must never restrict valid login roles.
  document.body.classList.add("role-portal-mode");document.body.dataset.portalMode=portalMode;
 }
 if(pendingLoginRole){const allowed=pendingLoginRole==="management"?["owner","principal","management","accountant"].includes(profile.role):pendingLoginRole==="family"?["parent","student"].includes(profile.role):profile.role===pendingLoginRole;if(!allowed){$("loginStatus").textContent="इस सेक्शन के लिए सही भूमिका वाला अकाउंट इस्तेमाल करें।";await client.auth.signOut();$("loginDialog").showModal();return}}
 const requestedModule=pendingModuleId;pendingLoginRole=null;pendingModuleId=null;
 prepareAuthenticatedWorkspace("roleDashboard");
 if(!["owner","principal","management"].includes(profile.role)){
  await renderRoleDashboard(session,profile);
  /* Keep the current portal viewport stable after authentication. */
  return;
 }
 const portalTrack=document.getElementById("portalSlideTrack");
 document.querySelectorAll(".portal-slide").forEach(slide=>{slide.hidden=false;slide.style.display="";slide.setAttribute("aria-hidden","false")});
 document.body.classList.remove("single-role-portal");
 if(portalTrack){portalTrack.style.overflowX="";portalTrack.style.scrollSnapType="";portalTrack.style.touchAction="";}
 prepareAuthenticatedWorkspace("adminPanel");
 $("adminPanel").classList.remove("hidden");syncAppBackButton();ensureManagementQuickActions();bindManagementExtraModules();ensureManagementTaskPanel();if($("managementTaskSection"))$("managementTaskSection").hidden=true;ensureLiveClassManagementPanel();const livePage=$("managementLivePage");if(livePage&&$("liveClassManagementSection"))livePage.append($("liveClassManagementSection"));loadTeacherClassAssignmentOptions();loadManagementNotices();loadSchoolGalleryAdmin();loadSchoolDonationsAdmin();loadPaymentReviewInbox();$("adminPanel").scrollIntoView({behavior:"smooth"});
 loadCodeAssignmentStudentOptions();loadAdminAds();loadPaymentAccountsAdmin();loadProductsAdmin();loadStoreOrdersAdmin();loadSchoolUsers();loadManagementDistributionAdmin();loadFeesAdmin();loadTeacherAttendanceAdmin();loadSalaryAdmin();loadSystemHealthAdmin();loadManagementAccessAdmin();
 const targets={overview:null,users:"managementAddUserPage",access:"managementAccessCodesPage",classes:"managementClassesPage",tasks:"managementTaskSection",students:"managementAddStudentPage",parents:"managementAccessCodesPage",fees:"managementFeesPage",paymentinfo:"managementFeesPage",expenses:"managementExpensesPage",salary:"managementPayrollPage",attendance:"managementPayrollPage",staffattendance:"managementPayrollPage",timetable:"managementClassesPage",results:"managementFeesPage",notices:"managementNoticesPage",grievance:"managementNoticesPage",ads:"managementAdsPage",store:"managementStorePage",live:"managementLivePage",donation:"managementDonationPage",gallery:"managementGalleryPage",books:"managementBookDonationPage",contacts:"managementContactsPage",manual:"managementManualPage",payments:"managementPaymentInboxPage"};
 const pageId=targets[requestedModule];if(pageId){const quick=$("managementQuickActions")?.querySelector('[data-quick-admin="'+pageId+'"]');if(quick)quick.click();else $(pageId)?.scrollIntoView({behavior:"smooth",block:"start"});}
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

const distributionRoleLinks={owner:"/?portal=management",principal:"/?portal=management",management:"/?portal=management",accountant:"/?portal=management",teacher:"/?portal=teacherstaff",staff:"/?portal=teacherstaff",parent:"/?portal=family",student:"/?portal=family"};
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
 const portalUrls={owner:"/?portal=management",principal:"/?portal=management",management:"/?portal=management",accountant:"/?portal=management",teacher:"/?portal=teacherstaff",staff:"/?portal=teacherstaff",parent:"/?portal=family",student:"/?portal=family"};
 host.innerHTML=(data||[]).map(u=>{
  const url=portalUrls[u.role];
  const link=url?'<div class="record-actions"><a class="outline" href="'+url+'" target="_blank" rel="noopener">इस रोल का अलग ऐप / URL खोलें</a></div>':"";
  return '<div class="admin-record"><b>'+escapeHtml(u.full_name||"नाम नहीं")+'</b> — '+escapeHtml(u.role)+'<small>User ID: '+escapeHtml(u.login_id||"—")+' | फोन: '+escapeHtml(u.phone||"—")+' | स्थिति: '+(u.is_active?"Active":"Pending/Blocked")+'</small>'+link+((["owner","principal"].includes(u.role))?"":'<div class="record-actions"><button class="outline" data-user-toggle="'+u.id+'" data-active="'+u.is_active+'">'+(u.is_active?"लॉगिन बंद करें":"अप्रूव / चालू करें")+'</button></div>')+'</div>';
 }).join("")||"अभी कोई यूजर रिकॉर्ड नहीं है。";
 loadSchoolAccessCodes();loadEmployeeDirectory();
}
async function loadEmployeeDirectory(){
 const {data,error}=await client.from("school_employee_profiles").select("employee_id,employee_role,full_name,phone,details,is_approved,is_active,profile_id,created_at").order("created_at",{ascending:false}).limit(300);
 const render=(role,hostId)=>{const host=$(hostId);if(!host)return;if(error){host.textContent="कर्मचारी सूची नहीं खुली: "+error.message;return}const rows=(data||[]).filter(x=>x.employee_role===role);host.innerHTML=rows.map(x=>'<article class="admin-record"><b>'+escapeHtml(x.full_name)+'</b><small>Employee ID: '+escapeHtml(x.employee_id)+' · '+escapeHtml(x.is_approved?"Approved":"Pending Approval")+' · '+escapeHtml(x.is_active?"Active":"Inactive")+'</small><small>'+escapeHtml(x.details?.designation||"पद नहीं भरा")+' · '+escapeHtml(x.details?.department||"विभाग नहीं भरा")+' · '+escapeHtml(x.details?.class_name||"कक्षा नहीं भरी")+' · '+escapeHtml(x.details?.subject||"विषय नहीं भरा")+'</small><small>'+escapeHtml(x.phone||"")+' · '+escapeHtml(x.details?.address||"पता नहीं भरा")+' · '+escapeHtml(x.details?.qualification||"")+'</small><div class="record-actions"><button class="outline" type="button" data-employee-status="'+escapeAttr(x.profile_id)+'" data-next-active="'+(!x.is_active)+'">'+(x.is_active?"Decline":"Activate")+'</button></div></article>').join("")||"अभी इस भूमिका का कोई कर्मचारी रिकॉर्ड नहीं है।"};
 render("teacher","teacherEmployeeList");render("staff","staffEmployeeList");
}
document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-employee-status]");if(!b)return;
 const {data:{session}}=await client.auth.getSession();if(!session){alert("Management login आवश्यक है।");return}
 const active=b.dataset.nextActive==="true";b.disabled=true;
 try{const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"set_employee_status",profile_id:b.dataset.employeeStatus,is_active:active})});const result=await response.json();if(!response.ok)throw new Error(result.error||"स्थिति अपडेट नहीं हुई");loadEmployeeDirectory();}catch(err){b.disabled=false;alert(err.message)}
});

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
 (items.length?'<div class="access-code-grid">'+items.map(x=>'<article class="admin-record access-code-item"><b>'+escapeHtml(x.code)+'</b><small>'+escapeHtml(x.assigned_role||"अप्रयुक्त")+' · '+(x.assigned_user_id?"जारी":"Available")+' · '+(x.is_active?"Active":"Declined")+'</small>'+(x.assigned_user_id?'<small>नाम: '+escapeHtml(x.assigned_full_name||"—")+' · फोन: '+escapeHtml(x.assigned_phone||"—")+'</small><small>पता: '+escapeHtml(x.assigned_address||"—")+' · कक्षा: '+escapeHtml(x.assigned_class||"—")+' · विषय: '+escapeHtml(x.assigned_subject||"—")+'</small><small>Admission: '+escapeHtml(x.assigned_admission_no||"—")+' · Roll: '+escapeHtml(x.assigned_roll_number||"—")+'</small><small>अभिभावक: '+escapeHtml(x.assigned_parent_name||"—")+' · अभिभावक फोन: '+escapeHtml(x.assigned_parent_phone||"—")+' · बच्चा: '+escapeHtml(x.assigned_child_name||"—")+'</small><small>पद: '+escapeHtml(x.assigned_designation||"—")+' · विभाग: '+escapeHtml(x.assigned_department||"—")+'</small>':"")+'<div class="record-actions"><button class="outline" type="button" data-copy-access-code="'+escapeAttr(x.code)+'">कोड कॉपी</button><button class="'+(x.is_active?"outline":"primary")+'" type="button" data-access-status="'+escapeAttr(x.id)+'" data-next-active="'+(x.is_active?"false":"true")+'">'+(x.is_active?"Decline":"Activate")+'</button></div></article>').join("")+'</div>':'<p class="muted">इस सेक्शन में अभी कोई कोड जारी नहीं हुआ है। Management से इस भूमिका का अकाउंट बनाएँ, कोड यहाँ दिखाई देगा।</p>')+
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
function setupEmployeeRoleFields(){
 const role=$("newUserRole")?.value||"";
 const toggle=(id,show)=>{const el=$(id);if(el)el.classList.toggle("hidden",!show)};
 toggle("assignmentTeacherFields",role==="teacher");
 toggle("assignmentStaffFields",role==="staff");
 toggle("assignmentStudentFields",role==="student");
 toggle("assignmentParentFields",role==="parent");
}
$("newUserRole")?.addEventListener("change",setupEmployeeRoleFields);
setupEmployeeRoleFields();
$("schoolUserForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("schoolUserStatus");status.textContent="अकाउंट बनाया जा रहा है…";
 const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
 let phone=$("newUserPhone").value.trim().replace(/[\s()-]/g,"");if(/^\d{10}$/.test(phone))phone="+91"+phone;
 const linkedStudentId=$("newUserLinkedStudent")?.value||null;const selectedRole=$("newUserRole").value;
 try{
  const response=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"create",full_name:$("newUserName").value.trim(),phone,role:selectedRole,assignment_details:{address:$("newUserAssignmentAddress")?.value.trim()||"",class_name:selectedRole==="parent"?($("newUserParentClass")?.value.trim()||""):(selectedRole==="student"?($("newUserStudentClass")?.value.trim()||""):($("newUserAssignmentClass")?.value.trim()||"")),admission_no:selectedRole==="parent"?($("newUserParentAdmission")?.value.trim()||""):($("newUserAssignmentAdmission")?.value.trim()||""),roll_number:$("newUserAssignmentRoll")?.value.trim()||"",subject:$("newUserAssignmentSubject")?.value.trim()||"",parent_name:$("newUserParentName")?.value.trim()||"",parent_phone:$("newUserParentPhone")?.value.trim()||"",child_name:$("newUserChildName")?.value.trim()||""},employee_details:["teacher","staff"].includes(selectedRole)?{designation:selectedRole==="teacher"?($("newUserDesignation")?.value.trim()||null):($("newUserStaffDesignation")?.value.trim()||null),department:selectedRole==="teacher"?($("newUserDepartment")?.value.trim()||null):($("newUserStaffDepartment")?.value.trim()||null),qualification:selectedRole==="teacher"?($("newUserQualification")?.value.trim()||null):($("newUserStaffQualification")?.value.trim()||null),joining_date:selectedRole==="teacher"?($("newUserJoiningDate")?.value||null):($("newUserStaffJoiningDate")?.value||null),address:$("newUserAssignmentAddress")?.value.trim()||null,subject:selectedRole==="teacher"?($("newUserAssignmentSubject")?.value.trim()||null):null,class_name:selectedRole==="teacher"?($("newUserAssignmentClass")?.value.trim()||null):null}:{}})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"अकाउंट नहीं बना।");
  let linkMessage="";if(linkedStudentId&&["student","parent"].includes(selectedRole)&&data.user_id){const field=selectedRole==="student"?"student_user_id":"parent_user_id";const linkedUpdate={[field]:data.user_id};if(selectedRole==="student")linkedUpdate.student_code=data.access_code;const {error:linkError}=await client.from("students").update(linkedUpdate).eq("id",linkedStudentId);linkMessage=linkError?" अकाउंट बन गया, लेकिन विद्यार्थी लिंक नहीं हुआ: "+linkError.message:" विद्यार्थी रिकॉर्ड से लिंक हो गया।"}
  let employeeNote="";if(["teacher","staff"].includes(selectedRole)){employeeNote=" Employee ID: "+(data.employee_id||"—")+" (Pending Approval)।"}status.textContent="अकाउंट/कोड बना है, पर अभी Pending Approval है। Access Code: "+(data.access_code||"—")+" | फोन: "+data.phone+" — Management Approve करने के बाद ही लॉगिन सक्रिय होगा।"+employeeNote+linkMessage;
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
async function loadTeacherClassAssignmentOptions(){
 const classSelect=$("assignClassId"),teacherSelect=$("assignTeacherId");if(!classSelect||!teacherSelect||!client)return;
 const [classes,teachers]=await Promise.all([
  client.from("classes").select("id,class_name,section,academic_year").order("class_name"),
  client.from("profiles").select("id,full_name,login_id,role").eq("is_active",true).in("role",["teacher","staff"]).order("full_name")
 ]);
 if(classes.error||teachers.error){$("teacherClassAssignmentStatus").textContent="कक्षा/टीचर सूची नहीं खुली: "+(classes.error?.message||teachers.error?.message);return}
 classSelect.innerHTML='<option value="">कक्षा चुनें</option>'+(classes.data||[]).map(x=>'<option value="'+x.id+'">'+escapeHtml(x.class_name)+' - '+escapeHtml(x.section)+' ('+escapeHtml(x.academic_year||"")+')</option>').join("");
 teacherSelect.innerHTML='<option value="">टीचर चुनें</option>'+(teachers.data||[]).map(x=>'<option value="'+x.id+'">'+escapeHtml(x.full_name||x.login_id||"Teacher")+' · '+escapeHtml(x.role)+'</option>').join("");
 await loadTeacherClassAssignmentList();
}
async function loadTeacherClassAssignmentList(){
 const host=$("teacherClassAssignmentList");if(!host||!client)return;
 const {data,error}=await client.from("class_subjects").select("id,class_id,subject_id,teacher_id,classes(class_name,section),subjects(subject_name)").order("created_at",{ascending:false}).limit(100);
 if(error){host.textContent="असाइनमेंट सूची नहीं खुली: "+error.message;return}
 const ids=[...new Set((data||[]).map(x=>x.teacher_id).filter(Boolean))];const users=ids.length?await client.from("profiles").select("id,full_name,login_id").in("id",ids):{data:[]};const byId=new Map((users.data||[]).map(p=>[p.id,p]));
 host.innerHTML=(data||[]).map(x=>'<div class="admin-record"><b>'+escapeHtml((x.classes?.class_name||"कक्षा")+" - "+(x.classes?.section||""))+'</b><small>'+escapeHtml(x.subjects?.subject_name||"विषय")+' · '+escapeHtml(byId.get(x.teacher_id)?.full_name||byId.get(x.teacher_id)?.login_id||"टीचर")+'</small></div>').join("")||"अभी कोई टीचर-कक्षा-विषय असाइनमेंट नहीं है।";
}
$("teacherClassAssignmentForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("teacherClassAssignmentStatus");status.textContent="असाइनमेंट सेव हो रहा है…";
 const classId=$("assignClassId").value,teacherId=$("assignTeacherId").value,subjectName=$("assignSubjectName").value.trim();
 if(!classId||!teacherId||!subjectName){status.textContent="कक्षा, टीचर और विषय भरें।";return}
 const {data:subject,error:subjectErr}=await client.from("subjects").select("id").ilike("subject_name",subjectName).maybeSingle();
 let subjectId=subject?.id;if(subjectErr){status.textContent="विषय जाँच नहीं हुई: "+subjectErr.message;return}
 if(!subjectId){const created=await client.from("subjects").insert({subject_name:subjectName,is_active:true}).select("id").single();if(created.error){status.textContent="विषय सेव नहीं हुआ: "+created.error.message;return}subjectId=created.data.id}
 const classUpdate=await client.from("classes").update({class_teacher_id:teacherId}).eq("id",classId);
 if(classUpdate.error){status.textContent="कक्षा शिक्षक सेट नहीं हुआ: "+classUpdate.error.message;return}
 const existing=await client.from("class_subjects").select("id").eq("class_id",classId).eq("subject_id",subjectId).maybeSingle();
 if(existing.error){status.textContent="पुराना असाइनमेंट जाँच नहीं हुआ: "+existing.error.message;return}
 const save=existing.data?await client.from("class_subjects").update({teacher_id:teacherId}).eq("id",existing.data.id):await client.from("class_subjects").insert({class_id:classId,subject_id:subjectId,teacher_id:teacherId});
 status.textContent=save.error?"असाइनमेंट सेव नहीं हुआ: "+save.error.message:"कक्षा शिक्षक और विषय का टीचर असाइन हो गया।";
 if(!save.error){$("assignSubjectName").value="";await loadTeacherClassAssignmentOptions()}
});
$("classManagementForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("classManagementStatus");status.textContent="कक्षा सेव हो रही है…";
 const payload={class_name:$("newClassName").value.trim(),section:$("newClassSection").value.trim()||"A",academic_year:$("newClassYear").value.trim()};
 const {error}=await client.from("classes").insert(payload);
 status.textContent=error?"कक्षा सेव नहीं हुई: "+error.message:"कक्षा सेव हो गई।";
 if(!error){e.target.reset();$("newClassSection").value="A";$("newClassYear").value="2026-27";loadClassAndStudentManagement()}
});
$("studentManagementForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("studentManagementStatus");status.textContent="विद्यार्थी सेव हो रहा है…";
 const payload={student_name:$("newStudentName").value.trim(),admission_no:$("newStudentAdmission").value.trim(),roll_number:$("newStudentRoll").value.trim()||null,date_of_birth:$("newStudentDob")?.value||null,gender:$("newStudentGender")?.value||null,father_name:$("newStudentFather")?.value.trim()||null,mother_name:$("newStudentMother")?.value.trim()||null,guardian_relation:$("newStudentGuardianRelation")?.value.trim()||null,guardian_email:$("newStudentGuardianEmail")?.value.trim()||null,emergency_contact:$("newStudentEmergency")?.value.trim()||null,class_id:$("newStudentClass").value,parent_name:$("newStudentParent").value.trim()||null,parent_phone:$("newStudentPhone").value.trim()||null,parent_user_id:$("newStudentParentAccount")?.value||null,student_user_id:$("newStudentStudentAccount")?.value||null,address:$("newStudentAddress").value.trim()||null,is_active:false};
 const {error}=await client.from("students").insert(payload);
 status.textContent=error?"विद्यार्थी सेव नहीं हुआ: "+error.message:"विद्यार्थी सेव हो गया।";
 if(!error){e.target.reset();loadParentAccountOptions();loadStudentAccountOptions();loadClassAndStudentManagement();loadFeesAdmin()}
});
async function loadFeesAdmin(){
 if(!client)return;
 await loadClassAndStudentManagement();
 const [rates,students]=await Promise.all([
  client.from("fee_class_rates").select("*").order("class_name"),
  client.from("students").select("id,student_name,admission_no,roll_number,parent_name,parent_phone,class_id,student_user_id,classes(class_name,section)").eq("is_active",true).order("student_name")
 ]);
 if(rates.error)$("feeRateList").textContent="कक्षा फीस नहीं खुली: "+rates.error.message;
 else $("feeRateList").innerHTML=(rates.data||[]).map(r=>'<div class="admin-record"><b>'+escapeHtml(r.class_name)+' — '+escapeHtml(r.academic_year)+'</b><small>Admission ₹'+Number(r.admission_fee).toFixed(2)+' | Monthly ₹'+Number(r.monthly_fee).toFixed(2)+' | Annual ₹'+Number(r.annual_fee).toFixed(2)+' | Other ₹'+Number(r.other_fee).toFixed(2)+'</small><small>'+escapeHtml(r.notes||"")+'</small></div>').join("")||"अभी कक्षा फीस दर्ज नहीं है।";
 const select=$("feeStudent");
 if(students.error){select.innerHTML='<option value="">विद्यार्थी सूची नहीं खुली</option>'}
 else select.innerHTML='<option value="">विद्यार्थी चुनें</option>'+(students.data||[]).map(s=>'<option value="'+s.id+'">'+escapeHtml(s.student_name)+' — '+escapeHtml(s.admission_no)+' — '+escapeHtml(s.classes?.class_name||"कक्षा तय नहीं")+(s.roll_number?' — Roll '+escapeHtml(s.roll_number):"")+'</option>').join("");
 await loadStudentFeeCards();
 await loadFeePaymentAccountsAdmin();await loadFeePaymentHistoryAdmin();
 const assignmentPreview=$("feeStudentAssignmentPreview"),studentSelect=$("feeStudent");if(studentSelect&&assignmentPreview){studentSelect.onchange=async()=>{const selected=(students.data||[]).find(x=>x.id===studentSelect.value);if(!selected){assignmentPreview.textContent="विद्यार्थी चुनने पर नाम, पिता का नाम, कक्षा, रोल नंबर और User ID यहाँ दिखेंगे।";return}let loginId="—";if(selected.student_user_id){const {data:profile}=await client.from("profiles").select("login_id").eq("id",selected.student_user_id).maybeSingle();loginId=profile?.login_id||"—"}assignmentPreview.innerHTML="<b>विद्यार्थी:</b> "+escapeHtml(selected.student_name)+" | <b>पिता/अभिभावक:</b> "+escapeHtml(selected.parent_name||"—")+" | <b>कक्षा:</b> "+escapeHtml(selected.classes?.class_name||"—")+" "+escapeHtml(selected.classes?.section||"")+" | <b>रोल नंबर:</b> "+escapeHtml(selected.roll_number||"—")+" | <b>Admission:</b> "+escapeHtml(selected.admission_no||"—")+" | <b>User ID:</b> "+escapeHtml(loginId)};if(studentSelect.value)studentSelect.dispatchEvent(new Event("change"))}
}

/* Dedicated fee-payment bank / QR / UPI settings and full payment history */
let editingFeePayAccountId=null,editingFeePayQrUrl=null;
function resetFeePayAccountForm(){
 editingFeePayAccountId=null;editingFeePayQrUrl=null;
 ["feePayHolder","feePayUpiHolder","feePayBank","feePayNumber","feePayIfsc","feePayUpi","feePayInstructions"].forEach(id=>{const el=$(id);if(el)el.value=""});
 const file=$("feePayQrFile");if(file)file.value="";
 const preview=$("feePayQrPreview");if(preview)preview.innerHTML="";
 const active=$("feePayActive");if(active)active.checked=true;
}
$("feePayQrFile")?.addEventListener("change",e=>{
 const file=e.target.files?.[0],host=$("feePayQrPreview");if(!host)return;host.innerHTML="";
 if(!file)return;
 if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){e.target.value="";$("feePayAccountStatus").textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}
 const img=document.createElement("img");img.alt="फीस QR Preview";img.style.cssText="max-width:180px;max-height:180px;object-fit:contain;border-radius:10px";img.src=URL.createObjectURL(file);host.append(img);
});
async function loadFeePaymentAccountsAdmin(){
 const host=$("feePaymentAccountList");if(!host||!client)return;
 const {data,error}=await client.from("school_payment_accounts").select("*").eq("account_purpose","fee").order("updated_at",{ascending:false});
 if(error){host.textContent="फीस भुगतान अकाउंट नहीं खुले: "+error.message;return}
 host.innerHTML=(data||[]).map(a=>'<article class="admin-record"><b>'+escapeHtml(a.account_holder)+' — '+escapeHtml(a.bank_name)+'</b><small>Account: '+escapeHtml(a.account_number)+' | IFSC: '+escapeHtml(a.ifsc_code||"—")+' | UPI: '+escapeHtml(a.upi_id||"—")+' | '+(a.is_active?"Active":"Inactive")+(a.qr_image_url?" | QR फोटो उपलब्ध":" | QR नहीं")+'</small><button type="button" class="outline" data-fee-account-edit="'+a.id+'">बदलें</button> <button type="button" class="outline" data-fee-account-toggle="'+a.id+'" data-active="'+a.is_active+'">'+(a.is_active?"बंद करें":"चालू करें")+'</button></article>').join("")||"अभी फीस के लिए बैंक/QR/UPI विवरण सेव नहीं हैं।";
}
$("feePaymentAccountForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("feePayAccountStatus"),file=$("feePayQrFile")?.files?.[0];
 const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
 let qrUrl=editingFeePayQrUrl;
 if(file){
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){status.textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path="fee-payment-qr/"+session.user.id+"/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
  const {error:uploadError}=await client.storage.from("school-store-products").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){status.textContent="फीस QR फोटो अपलोड नहीं हुई: "+uploadError.message;return}
  qrUrl=client.storage.from("school-store-products").getPublicUrl(path).data.publicUrl;
 }
 const payload={account_purpose:"fee",account_holder:$("feePayHolder").value.trim(),upi_holder_name:$("feePayUpiHolder").value.trim()||null,bank_name:$("feePayBank").value.trim(),account_number:$("feePayNumber").value.trim(),ifsc_code:$("feePayIfsc").value.trim()||null,upi_id:$("feePayUpi").value.trim()||null,qr_image_url:qrUrl||null,payment_instructions:$("feePayInstructions").value.trim()||null,is_active:$("feePayActive").checked,created_by:session.user.id};
 const q=editingFeePayAccountId?client.from("school_payment_accounts").update(payload).eq("account_purpose","fee").eq("id",editingFeePayAccountId):client.from("school_payment_accounts").insert(payload);
 const {error}=await q;status.textContent=error?"सेव नहीं हुआ: "+error.message:"फीस भुगतान बैंक/QR/UPI विवरण सेव हो गया।";
 if(!error){resetFeePayAccountForm();await loadFeePaymentAccountsAdmin();await renderParentPaymentInfo($("detailContent"))}
});
$("feePayReset")?.addEventListener("click",resetFeePayAccountForm);
$("feePaymentAccountList")?.addEventListener("click",async e=>{
 const edit=e.target.dataset.feeAccountEdit,toggle=e.target.dataset.feeAccountToggle,id=edit||toggle;if(!id)return;
 if(edit){
  const {data,error}=await client.from("school_payment_accounts").select("*").eq("account_purpose","fee").eq("id",id).single();
  if(error||!data){$("feePayAccountStatus").textContent="फीस अकाउंट रिकॉर्ड नहीं खुला।";return}
  resetFeePayAccountForm();editingFeePayAccountId=id;editingFeePayQrUrl=data.qr_image_url||null;
  $("feePayHolder").value=data.account_holder||"";$("feePayUpiHolder").value=data.upi_holder_name||"";$("feePayBank").value=data.bank_name||"";$("feePayNumber").value=data.account_number||"";$("feePayIfsc").value=data.ifsc_code||"";$("feePayUpi").value=data.upi_id||"";$("feePayInstructions").value=data.payment_instructions||"";$("feePayActive").checked=!!data.is_active;
  if(editingFeePayQrUrl){const img=document.createElement("img");img.alt="मौजूदा फीस QR";img.src=editingFeePayQrUrl;img.style.cssText="max-width:180px;max-height:180px";$("feePayQrPreview").append(img)}
  $("feePaymentAccountForm").scrollIntoView({behavior:"smooth",block:"start"});
 }else{
  const active=e.target.dataset.active==="true";
  const {error}=await client.from("school_payment_accounts").update({is_active:!active}).eq("account_purpose","fee").eq("id",id);
  $("feePayAccountStatus").textContent=error?"स्थिति अपडेट नहीं हुई: "+error.message:"फीस अकाउंट की स्थिति अपडेट हो गई।";await loadFeePaymentAccountsAdmin();
 }
});
async function loadFeePaymentHistoryAdmin(){
 const host=$("feePaymentHistoryAdmin");if(!host||!client)return;
 host.textContent="फीस हिस्ट्री लोड हो रही है…";
 const {data,error}=await client.from("fee_payments").select("id,amount,payment_mode,transaction_reference,payment_status,paid_at,created_at,fee_invoices(invoice_no,description,fee_month,student_name_snapshot,admission_no_snapshot,roll_number_snapshot,user_id_snapshot,class_name_snapshot,section_snapshot,students(student_name,admission_no,roll_number,student_user_id,classes(class_name,section)))").order("created_at",{ascending:false}).limit(500);
 if(error){host.textContent="फीस हिस्ट्री नहीं खुली: "+error.message;return}
 host.innerHTML=(data||[]).map(p=>{
  const i=p.fee_invoices||{},st=i.students||{},cl=st.classes||{};
  const name=i.student_name_snapshot||st.student_name||"—",admission=i.admission_no_snapshot||st.admission_no||"—";
  const klass=(i.class_name_snapshot||cl.class_name||"—")+" "+(i.section_snapshot||cl.section||"");
  const roll=i.roll_number_snapshot||st.roll_number||"—";
  return '<article class="admin-record"><b>₹'+Number(p.amount||0).toFixed(2)+' — '+escapeHtml(name)+'</b><small>Student ID: '+escapeHtml(i.user_id_snapshot||st.student_user_id||"—")+' | Admission ID: '+escapeHtml(admission)+' | Class: '+escapeHtml(klass.trim())+' | Roll: '+escapeHtml(roll)+'</small><small>फीस: '+escapeHtml(i.description||i.invoice_no||"—")+' | महीना: '+escapeHtml(i.fee_month||"—")+'</small><small>भुगतान: '+escapeHtml(p.payment_mode||"—")+' | Transaction/UTR: '+escapeHtml(p.transaction_reference||"—")+' | स्थिति: '+escapeHtml(p.payment_status||"—")+' | तारीख: '+escapeHtml(p.paid_at?new Date(p.paid_at).toLocaleString("en-IN"):p.created_at?new Date(p.created_at).toLocaleString("en-IN"):"—")+'</small></article>';
 }).join("")||"अभी कोई फीस भुगतान रिकॉर्ड नहीं है।";
}

$("feeRateForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("feeRateStatus");status.textContent="फीस सेव हो रही है…";
 const name=$("feeClassName").value.trim(),year=$("feeAcademicYear").value.trim();
 const {data:userData}=await client.auth.getUser();
 const payload={class_name:name,academic_year:year,admission_fee:Number($("feeAdmission").value)||0,monthly_fee:Number($("feeMonthly").value)||0,annual_fee:Number($("feeAnnual").value)||0,other_fee:Number($("feeOther").value)||0,notes:$("feeNotes").value.trim()||null,created_by:userData.user?.id};
 const {data:existing,error:findError}=await client.from("fee_class_rates").select("id").ilike("class_name",name).eq("academic_year",year).maybeSingle();
 if(findError){status.textContent="जाँच नहीं हुई: "+findError.message;return}
 const result=existing?await client.from("fee_class_rates").update(payload).eq("id",existing.id):await client.from("fee_class_rates").insert(payload);
 status.textContent=result.error?"फीस सेव नहीं हुई: "+result.error.message:"कक्षा की फीस सेव हो गई।";
 if(!result.error){e.target.reset();$("feeAcademicYear").value="2026-27";["feeAdmission","feeMonthly","feeAnnual","feeOther"].forEach(id=>$(id).value="0");loadFeesAdmin()}
});
$("studentFeeForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("studentFeeStatus");const studentId=$("feeStudent").value;if(!studentId){status.textContent="विद्यार्थी चुनें।";return}
 status.textContent="फीस कार्ड बनाया जा रहा है…";
 const {data:student,error:studentError}=await client.from("students").select("id,student_name,parent_name,admission_no,roll_number,student_user_id,classes(class_name,section)").eq("id",studentId).single();if(studentError||!student){status.textContent="विद्यार्थी विवरण नहीं मिला।";return}let assignedLoginId=null;if(student.student_user_id){const {data:profile}=await client.from("profiles").select("login_id").eq("id",student.student_user_id).maybeSingle();assignedLoginId=profile?.login_id||null}const payload={student_id:studentId,invoice_no:"SSM-"+Date.now(),fee_month:$("feeInvoiceMonth").value,amount:Number($("feeInvoiceAmount").value),due_date:$("feeDueDate").value||null,status:"pending",description:$("feeInvoiceNote").value.trim()||null,student_name_snapshot:student.student_name,parent_name_snapshot:student.parent_name||null,class_name_snapshot:student.classes?.class_name||null,section_snapshot:student.classes?.section||null,admission_no_snapshot:student.admission_no||null,roll_number_snapshot:student.roll_number||null,user_id_snapshot:assignedLoginId};
 const {error}=await client.from("fee_invoices").insert(payload);
 status.textContent=error?"फीस कार्ड नहीं बना: "+error.message:"बच्चे का फीस कार्ड बन गया।";
 if(!error){e.target.reset();loadStudentFeeCards()}
});
async function loadStudentFeeCards(){
 const host=$("studentFeeCards");if(!host)return;
 const {data,error}=await client.from("fee_invoices").select("id,invoice_no,fee_month,amount,due_date,status,description,student_name_snapshot,parent_name_snapshot,class_name_snapshot,section_snapshot,admission_no_snapshot,roll_number_snapshot,user_id_snapshot,students(student_name,admission_no,roll_number,parent_name,classes(class_name,section)),fee_payments(amount,payment_status,payment_mode,transaction_reference,paid_at)").order("fee_month",{ascending:false}).limit(200);
 if(error){host.textContent="फीस कार्ड नहीं खुले: "+error.message;return}
 host.innerHTML=(data||[]).map(i=>{
  const paid=(i.fee_payments||[]).filter(p=>p.payment_status==="verified").reduce((n,p)=>n+Number(p.amount),0),due=Math.max(0,Number(i.amount)-paid);
  const payControls=due>0?'<div class="record-actions"><input type="number" min="1" max="'+due+'" step="0.01" placeholder="जमा रकम ₹" id="pay-'+i.id+'" style="max-width:140px"><select id="mode-'+i.id+'" style="max-width:130px"><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank</option><option value="card">Card (Manual Entry — No Online Gateway)</option></select><input id="ref-'+i.id+'" placeholder="Transaction ID / UTR (यदि हो)" style="max-width:190px"><button class="outline" data-fee-pay="'+i.id+'" data-total="'+i.amount+'">भुगतान दर्ज करें</button></div>':"";
  const studentLabel=i.student_name_snapshot||i.students?.student_name||"विद्यार्थी";const parentLabel=i.parent_name_snapshot||i.students?.parent_name||"—";const classLabel=(i.class_name_snapshot||i.students?.classes?.class_name||"कक्षा")+(i.section_snapshot||i.students?.classes?.section?" · "+(i.section_snapshot||i.students?.classes?.section):"");const rollLabel=i.roll_number_snapshot||i.students?.roll_number||"—";const admissionLabel=i.admission_no_snapshot||i.students?.admission_no||"—";return '<div class="admin-record"><b>'+escapeHtml(studentLabel)+' — '+escapeHtml(admissionLabel)+'</b><small>पिता/अभिभावक: '+escapeHtml(parentLabel)+' | कक्षा: '+escapeHtml(classLabel)+' | रोल नंबर: '+escapeHtml(rollLabel)+' | User ID: '+escapeHtml(i.user_id_snapshot||"—")+'</small><small>'+escapeHtml(i.description||i.invoice_no)+' | महीना: '+escapeHtml(i.fee_month)+'</small><small>कुल फीस ₹'+Number(i.amount).toFixed(2)+' | जमा ₹'+paid.toFixed(2)+' | बाकी ₹'+due.toFixed(2)+' | स्थिति: '+(due===0?"Paid":paid>0?"Partial":"Pending")+'</small><button class="outline" type="button" data-fee-receipt="'+i.id+'">रसीद देखें / Print</button>'+payControls+'</div>';
 }).join("")||"अभी कोई फीस कार्ड नहीं बना है।";
}
$("studentFeeCards")?.addEventListener("click",async e=>{
 const receiptId=e.target.dataset.feeReceipt;if(receiptId){const {data:invoice,error}=await client.from("fee_invoices").select("*,students(student_name,parent_name,admission_no,roll_number,classes(class_name,section)),fee_payments(amount,payment_mode,transaction_reference,payment_status,paid_at)").eq("id",receiptId).single();if(error||!invoice){alert("रसीद रिकॉर्ड नहीं खुला।");return}const paidRows=(invoice.fee_payments||[]).filter(p=>p.payment_status==="verified");const paidTotal=paidRows.reduce((n,p)=>n+Number(p.amount),0);const esc=escapeHtml;const win=window.open("","_blank");if(!win){alert("रसीद प्रिंट करने के लिए Pop-up अनुमति दें।");return}const s=invoice.students||{};const nm=invoice.student_name_snapshot||s.student_name||"—";const father=invoice.parent_name_snapshot||s.parent_name||"—";const cls=(invoice.class_name_snapshot||s.classes?.class_name||"—")+" "+(invoice.section_snapshot||s.classes?.section||"");const roll=invoice.roll_number_snapshot||s.roll_number||"—";const uid=invoice.user_id_snapshot||"—";win.document.write("<html><head><title>Fee Receipt</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#222}h1,h2{text-align:center}table{width:100%;border-collapse:collapse;margin:18px 0}td,th{border:1px solid #aaa;padding:8px;text-align:left}.print{margin:16px 0}@media print{.print{display:none}}</style></head><body><h1>सरस्वती शिशु मंदिर</h1><h2>फीस रसीद / Fee Receipt</h2><p><b>रसीद नंबर:</b> "+esc(invoice.invoice_no||"—")+" &nbsp; <b>महीना:</b> "+esc(invoice.fee_month||"—")+"</p><table><tr><th>विद्यार्थी का नाम</th><td>"+esc(nm)+"</td></tr><tr><th>पिता / अभिभावक</th><td>"+esc(father)+"</td></tr><tr><th>कक्षा</th><td>"+esc(cls)+"</td></tr><tr><th>रोल नंबर</th><td>"+esc(roll)+"</td></tr><tr><th>Admission Number</th><td>"+esc(invoice.admission_no_snapshot||s.admission_no||"—")+"</td></tr><tr><th>User ID</th><td>"+esc(uid)+"</td></tr></table><table><tr><th>कुल फीस</th><td>₹"+Number(invoice.amount||0).toFixed(2)+"</td></tr><tr><th>जमा</th><td>₹"+paidTotal.toFixed(2)+"</td></tr><tr><th>बाकी</th><td>₹"+Math.max(0,Number(invoice.amount||0)-paidTotal).toFixed(2)+"</td></tr></table><h3>भुगतान हिस्ट्री</h3><table><tr><th>तारीख</th><th>माध्यम</th><th>Transaction ID</th><th>राशि</th></tr>"+paidRows.map(p=>"<tr><td>"+esc(p.paid_at?new Date(p.paid_at).toLocaleDateString("en-IN"):"—")+"</td><td>"+esc(p.payment_mode||"—")+"</td><td>"+esc(p.transaction_reference||"—")+"</td><td>₹"+Number(p.amount||0).toFixed(2)+"</td></tr>").join("")+"</table><button class=print onclick=window.print()>Print / PDF Save</button><p>यह रसीद विद्यालय के रिकॉर्ड के आधार पर बनाई गई है।</p></body></html>");win.document.close();return}
 const id=e.target.dataset.feePay;if(!id)return;
 const amount=Number($("pay-"+id)?.value),mode=$("mode-"+id)?.value||"cash",reference=$("ref-"+id)?.value.trim()||null;if(!(amount>0)){alert("जमा रकम भरें।");return}
 const {error}=await client.from("fee_payments").insert({invoice_id:id,amount,payment_mode:mode,transaction_reference:reference,payment_status:"verified",paid_at:new Date().toISOString()});
 if(error){alert("भुगतान दर्ज नहीं हुआ: "+error.message);return}
 const {data:payments}=await client.from("fee_payments").select("amount,payment_status").eq("invoice_id",id);
 const paid=(payments||[]).filter(p=>p.payment_status==="verified").reduce((n,p)=>n+Number(p.amount),0);
 const total=Number(e.target.dataset.total||0);
 await client.from("fee_invoices").update({status:paid>=total?"paid":paid>0?"partial":"pending"}).eq("id",id);
 loadStudentFeeCards();loadFeePaymentHistoryAdmin();
});

let editingAdImagePath=null;
async function loadAdminAds(){const {data,error}=await client.from("app_advertisements").select("*").order("display_order");$("adminAds").innerHTML=error?"विज्ञापन सूची लोड नहीं हुई।":(data||[]).map(a=>`<div class="ad-row"><b>${escapeHtml(a.title)}</b> — ${a.is_active?"प्रकाशित":"बंद"} ${a.image_path?" · फोटो अपलोड है":" · फोटो नहीं"} <button class="outline" data-edit="${a.id}">बदलें</button> <button class="outline" data-toggle="${a.id}" data-active="${a.is_active}">${a.is_active?"बंद करें":"चालू करें"}</button></div>`).join("");}
$("adImageFile")?.addEventListener("change",e=>{const file=e.target.files?.[0],host=$("adImagePreview");if(!host)return;host.innerHTML="";if(!file)return;if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){e.target.value="";$("adminStatus").textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}const img=document.createElement("img");img.alt="विज्ञापन फोटो का Preview";img.style.cssText="max-width:220px;max-height:180px;object-fit:contain;border-radius:10px";img.src=URL.createObjectURL(file);host.append(img)});
$("adminAds").addEventListener("click",async e=>{const edit=e.target.dataset.edit,toggle=e.target.dataset.toggle;if(edit){const {data}=await client.from("app_advertisements").select("*").eq("id",edit).single();if(data){editingId=data.id;editingAdImagePath=data.image_path||null;$("adTitle").value=data.title;$("adMessage").value=data.message||"";$("adTarget").value=data.target_url||"";$("adOrder").value=data.display_order;$("adDuration").value=data.duration_seconds;$("adActive").checked=data.is_active;$("adImagePreview").innerHTML="";if(editingAdImagePath){const img=document.createElement("img");img.alt="मौजूदा विज्ञापन फोटो";img.style.cssText="max-width:220px;max-height:180px;object-fit:contain;border-radius:10px";img.src=editingAdImagePath;$("adImagePreview").append(img);const note=document.createElement("p");note.textContent="मौजूदा फोटो रहेगी। नई फोटो चुनने पर बदल जाएगी।";$("adImagePreview").append(note)}$("adForm").scrollIntoView({behavior:"smooth"})}}if(toggle){const active=e.target.dataset.active==="true";const {error}=await client.from("app_advertisements").update({is_active:!active}).eq("id",toggle);$("adminStatus").textContent=error?error.message:"स्थिति अपडेट हो गई।";loadAdminAds();loadAds()}});
$("adForm").addEventListener("submit",async e=>{e.preventDefault();const status=$("adminStatus"),file=$("adImageFile")?.files?.[0];const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}let imagePath=editingAdImagePath;if(file){if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){status.textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";const path="school-ads/"+session.user.id+"/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;const {error:uploadError}=await client.storage.from("school-store-products").upload(path,file,{contentType:file.type,upsert:false});if(uploadError){status.textContent="विज्ञापन फोटो अपलोड नहीं हुई: "+uploadError.message;return}imagePath=client.storage.from("school-store-products").getPublicUrl(path).data.publicUrl}if(!imagePath){status.textContent="विज्ञापन की फोटो खींचें या गैलरी से चुनें।";return}const payload={title:$("adTitle").value.trim(),message:$("adMessage").value.trim(),image_path:imagePath,target_url:$("adTarget").value.trim()||null,display_order:Number($("adOrder").value)||0,duration_seconds:Math.min(30,Math.max(3,Number($("adDuration").value)||5)),is_active:$("adActive").checked};let q=editingId?client.from("app_advertisements").update(payload).eq("id",editingId):client.from("app_advertisements").insert(payload);const {error}=await q;status.textContent=error?"सेव नहीं हुआ: "+error.message:"विज्ञापन फोटो और विवरण सेव हो गए।";if(!error){e.target.reset();editingId=null;editingAdImagePath=null;$("adImagePreview").innerHTML="";$("adDuration").value=5;loadAdminAds();loadAds()}});
$("loginOpen")?.addEventListener("click",openAdmin);$("closeLogin").addEventListener("click",()=>$("loginDialog").close());
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!client){$("loginStatus").textContent="लॉगिन सेवा से कनेक्शन नहीं हुआ। पेज रीफ्रेश करके फिर प्रयास करें।";return}
 $("loginStatus").textContent="जाँच हो रही है…";let session=null;
 if(["teacher","student","parent","staff","family"].includes(pendingLoginRole)){
  const code=$("loginAccessCode").value.trim().toUpperCase();
  if(!/^(?:SSM-[A-F0-9]{20}|STD-\d{4}-[A-F0-9]{8}|(?:TCH|STF)-\d{4}-[A-F0-9]{8})$/.test(code)){$("loginStatus").textContent="Management से मिला सही Student Code या Employee ID डालें।";return}
  try{const r=await fetch(SCHOOL_ACCESS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",apikey:SUPABASE_KEY,Authorization:"Bearer "+SUPABASE_KEY},body:JSON.stringify({action:"code_login",code})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Access Code से प्रवेश नहीं हुआ।");const {data,error}=await client.auth.setSession(d.session);if(error)throw error;session=data.session}catch(error){$("loginStatus").textContent="लॉगिन नहीं हुआ: "+error.message;return}
 }else{
  const login=$("loginEmail").value.trim(),password=$("loginPassword").value;
  if(login.includes("@")){const {data,error}=await client.auth.signInWithPassword({email:login,password});if(error){$("loginStatus").textContent="लॉगिन नहीं हुआ: "+error.message;return}session=data.session}
  else{try{const r=await fetch("/api/school-users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"login",login_id:login,password})});const d=await r.json();if(!r.ok)throw new Error(d.error||"लॉगिन नहीं हुआ।");const {data,error}=await client.auth.setSession(d.session);if(error)throw error;session=data.session}catch(error){$("loginStatus").textContent="लॉगिन नहीं हुआ: "+error.message;return}}
 }
 $("loginDialog").close();await showAdmin(session)
});
$("forgotPasswordBtn").addEventListener("click",async()=>{const email=$("loginEmail").value.trim();if(!email){$("loginStatus").textContent="पहले अपना Owner ईमेल लिखें।";$("loginEmail").focus();return}if(!client){$("loginStatus").textContent="लॉगिन सेवा उपलब्ध नहीं है।";return}$("loginStatus").textContent="रीसेट लिंक भेजा जा रहा है…";const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:"https://saraswati-shishu-mandir-retailproject923-6937.vercel.app"});$("loginStatus").textContent=error?("लिंक नहीं भेजा गया: "+error.message):"यदि यह ईमेल पंजीकृत है, तो उस पर पासवर्ड रीसेट लिंक भेज दिया गया है। Gmail का Inbox/Spam देखें।"});
client?.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){$("resetDialog").showModal();$("resetStatus").textContent="सुरक्षित लिंक सत्यापित है। नया पासवर्ड बनाएँ。"}if(event==="INITIAL_SESSION"&&session){setTimeout(()=>showAdmin(session),250)}});
$("resetForm").addEventListener("submit",async e=>{e.preventDefault();const p=$("newPassword").value;if(p!==$("confirmPassword").value){$("resetStatus").textContent="दोनों पासवर्ड एक जैसे नहीं हैं।";return}if(p.length<8){$("resetStatus").textContent="कम-से-कम 8 अक्षर का पासवर्ड रखें।";return}$("resetStatus").textContent="पासवर्ड सेव हो रहा है…";const {error}=await client.auth.updateUser({password:p});if(error){$("resetStatus").textContent="पासवर्ड सेव नहीं हुआ: "+error.message;return}$("resetDialog").close();$("loginDialog").showModal();$("loginStatus").textContent="नया पासवर्ड सेव हो गया। अब नए पासवर्ड से लॉगिन करें।";$("loginPassword").value="";$("newPassword").value="";$("confirmPassword").value="";await client.auth.signOut()});
$("logoutBtn").addEventListener("click",async()=>{await client.auth.signOut();$("adminPanel").classList.add("hidden");document.body.classList.remove("authenticated-workspace");showPortal("home")});
$("roleLogoutBtn")?.addEventListener("click",async()=>{await client.auth.signOut();$("roleDashboard").classList.add("hidden");document.body.classList.remove("authenticated-workspace");showPortal("home")});
window.addEventListener("online",loadAds);loadAds();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(console.warn));
let deferredPrompt;$("installBtn").addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;$("installBtn").classList.add("hidden")});window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("installBtn").classList.remove("hidden")});


// Bilingual Help Center and first-stage FAQ assistant.
const uiText={
hi:{helpEyebrow:"सहायता केंद्र",helpTitle:"Help / User Manual",helpIntro:"ऐप और वेबसाइट चलाने की आसान जानकारी। अपनी भाषा चुनें।",ownerGuide:"मालिक / Owner",ownerStep1:"अपने अधिकृत ईमेल और पासवर्ड से लॉगिन करें।",ownerStep2:"प्रबंधन पैनल में उपलब्ध सेटिंग देखें।",ownerStep3:"विज्ञापन जोड़ें, बदलें या बंद करें।",teacherGuide:"शिक्षक / Teacher",teacherStep1:"अपने दिए गए लॉगिन से प्रवेश करें।",teacherStep2:"अपनी कक्षा और विषय चुनें।",teacherStep3:"होमवर्क, उपस्थिति और परिणाम के विकल्प उपयोग करें।",parentGuide:"अभिभावक / Parent & Student",parentStep1:"विद्यालय से मिली ID और पासवर्ड से लॉगिन करें।",parentStep2:"होमवर्क, सूचना, फीस और परिणाम देखें।",parentStep3:"समस्या होने पर सहायता चैट या विद्यालय से संपर्क करें।",quickHelp:"त्वरित सहायता",faqLogin:"लॉगिन समस्या: अपनी ID/पासवर्ड की पुष्टि करें; पासवर्ड रीसेट के लिए विद्यालय प्रबंधन से संपर्क करें।",faqPrivacy:"डेटा सुरक्षा: हर यूजर को केवल अपनी अनुमति के अनुसार जानकारी दिखनी चाहिए।",faqOffline:"इंटरनेट न हो: वेबसाइट की कुछ फाइलें पहले से खुले डिवाइस पर उपलब्ध रह सकती हैं। नए रिकॉर्ड ऑफलाइन सेव करके इंटरनेट लौटने पर अपने-आप सिंक करने की सुविधा अभी सक्रिय नहीं है। जरूरी फीस, उपस्थिति या छात्र रिकॉर्ड के लिए इंटरनेट आने तक प्रतीक्षा करें।",assistantEyebrow:"डिजिटल सहायता",assistantTitle:"ऋषिका मिश्रा AI",assistantIntro:"हिंदी या English में कोई भी सवाल पूछें। ऋषिका मिश्रा आपकी मदद करेंगी।",chatWelcome:"नमस्ते! मैं ऋषिका मिश्रा हूँ। आप फीस, होमवर्क, लॉगिन या अटेंडेंस के बारे में पूछ सकते हैं।",send:"भेजें",aiNotice:"यह AI सहायता सर्वर से जवाब देती है। निजी छात्र रिकॉर्ड देखने के लिए अधिकृत लॉगिन जरूरी है।",helpLink:"Help / सहायता",chatPlaceholder:"अपना सवाल लिखें…",chatLogin:"लॉगिन के लिए विद्यालय से मिली अधिकृत ID और पासवर्ड डालें। समस्या बनी रहे तो प्रबंधन से पासवर्ड रीसेट करवाएँ।",chatFees:"फीस और बकाया देखने के लिए अपने Parent/Student खाते में Fees विकल्प खोलें। भुगतान सुविधा सक्रिय न हो तो विद्यालय कार्यालय से संपर्क करें।",chatHomework:"होमवर्क देखने के लिए अपने खाते में Homework विकल्प खोलें और कक्षा/विषय चुनें।",chatAttendance:"उपस्थिति देखने के लिए Attendance विकल्प खोलें। गलत उपस्थिति दिखे तो संबंधित शिक्षक या कार्यालय को सूचित करें।",chatResult:"रिजल्ट प्रकाशित होने के बाद Results विकल्प में दिखाई देगा। अभी न दिखे तो कक्षा शिक्षक से पूछें।",chatTeacher:"शिक्षक अपने अधिकृत खाते में लॉगिन करके निर्धारित कक्षा/विषय के विकल्प देखेंगे।",chatHuman:"इस प्रश्न के लिए कृपया विद्यालय कार्यालय या अधिकृत प्रबंधन से संपर्क करें।"},
en:{helpEyebrow:"HELP CENTER",helpTitle:"Help / User Manual",helpIntro:"Simple instructions for using the app and website. Choose your language.",ownerGuide:"Owner / School Admin",ownerStep1:"Sign in with your authorised email and password.",ownerStep2:"Review the settings available in the management panel.",ownerStep3:"Add, edit, publish or disable advertisements.",teacherGuide:"Teacher",teacherStep1:"Sign in using the account issued by the school.",teacherStep2:"Choose your assigned class and subject.",teacherStep3:"Use the homework, attendance and results options.",parentGuide:"Parent & Student",parentStep1:"Sign in with the ID and password issued by the school.",parentStep2:"View homework, notices, fees and results.",parentStep3:"If you need help, use the assistant or contact the school.",quickHelp:"Quick Help",faqLogin:"Login issue: check your ID and password. Contact school management for a password reset.",faqPrivacy:"Data privacy: each user should only see information permitted for their account.",faqOffline:"Offline use: the cached app shell may open without internet, but new attendance, fees, salary or student records are not saved offline and do not auto-sync. Connect to the internet before entering or changing school records.",assistantEyebrow:"DIGITAL SUPPORT",assistantTitle:"Rishika Mishra AI",assistantIntro:"Ask any question in Hindi or English. Rishika Mishra is here to help.",chatWelcome:"Hello! I am Rishika Mishra. Ask me about fees, homework, login or attendance.",send:"Send",aiNotice:"This AI assistant responds through the server. Authorised login is required for private student records.",helpLink:"Help / User Manual",chatPlaceholder:"Type your question…",chatLogin:"Use the authorised ID and password issued by the school. If login still fails, ask management to reset your password.",chatFees:"Open Fees in your Parent/Student account to view fees and dues. If online payment is not enabled, contact the school office.",chatHomework:"Open Homework in your account and choose your class or subject to view assignments.",chatAttendance:"Open Attendance in your account. If a record looks incorrect, inform the class teacher or school office.",chatResult:"Results appear under Results after the school publishes them. If unavailable, contact your class teacher.",chatTeacher:"Teachers should sign in to their authorised account to view assigned class and subject options.",chatHuman:"Please contact the school office or authorised management for help with this question."}
};
const schoolHiToEn={"सरस्वती शिशु मंदिर":"Saraswati Shishu Mandir","रसूलपुर, मऊ, उत्तर प्रदेश":"Rasulpur, Mau, Uttar Pradesh","माँ सरस्वती":"Goddess Saraswati","चित्र स्रोत: Wikimedia Commons (CC0)":"Image source: Wikimedia Commons (CC0)","ज्ञान • संस्कार • शिक्षा":"Knowledge • Values • Education","आपका स्वागत है":"Welcome","शिक्षा, अनुशासन और संस्कारों के साथ उज्ज्वल भविष्य की ओर।":"Towards a bright future through education, discipline and values.","विद्यालय सूचना देखें":"View School Notices","किसी सिस्टम पर टैप करके उसकी जानकारी और विकल्प खोलें।":"Tap a system to open its information and options.","जिस विषय में सहायता चाहिए, उस पर टैप करें।":"Tap the topic you need help with.","विद्यालय सहयोग / Donation":"School Support / Donation","विद्यालय की शिक्षा, बच्चों की सुविधाओं और विकास कार्यों में स्वेच्छा से सहयोग करें।":"Contribute voluntarily to education, student facilities and school development.","दान का विवरण भरें":"Enter Donation Details","दान का उद्देश्य":"Donation Purpose","विद्यालय विकास":"School Development","गरीब एवं जरूरतमंद बच्चों की शिक्षा":"Education for Underprivileged Children","पुस्तकें एवं स्टेशनरी":"Books and Stationery","भवन एवं आधारभूत सुविधाएँ":"Building and Facilities","सामान्य दान":"General Donation","दान राशि (₹)":"Donation Amount (₹)","जैसे 501":"e.g. 501","दानदाता का नाम (वैकल्पिक)":"Donor Name (Optional)","अपना नाम लिखें":"Enter your name","मोबाइल नंबर (वैकल्पिक)":"Mobile Number (Optional)","मोबाइल नंबर":"Mobile Number","भुगतान विकल्प देखें":"View Payment Options","भुगतान से पहले प्राप्तकर्ता का नाम और राशि जाँच लें। भुगतान के बाद रसीद/पुष्टि के लिए विद्यालय प्रबंधन से संपर्क करें।":"Check the recipient name and amount before paying. Contact school management for a receipt or confirmation after payment.","विद्यालय अपडेट":"School Updates","विशेष सूचना एवं विज्ञापन":"Featured Notices & Advertisements","हमारा विद्यालय":"Our School","शिक्षा के साथ संस्कार":"Education with Values","विद्यालय से संबंधित महत्वपूर्ण सूचनाएँ, गतिविधियाँ और घोषणाएँ यहाँ प्रकाशित की जाएँगी।":"Important school notices, activities and announcements will be published here.","गुणवत्तापूर्ण शिक्षा":"Quality Education","सीखने और आगे बढ़ने का अवसर।":"Opportunities to learn and grow.","संस्कार एवं अनुशासन":"Values and Discipline","अच्छे विचार और जिम्मेदार नागरिकता।":"Good values and responsible citizenship.","विद्यालय गतिविधियाँ":"School Activities","कार्यक्रमों और उपलब्धियों की जानकारी।":"Updates about events and achievements.","विद्यालय प्रबंधन":"School Management","प्रबंधन लॉगिन":"Management Login","अधिकृत प्रबंधन सदस्य ही विज्ञापन प्रकाशित और नियंत्रित कर सकते हैं।":"Only authorised management members can publish and manage advertisements.","लॉगिन खोलें":"Open Login","विज्ञापन प्रबंधन":"Advertisement Management","लॉगआउट":"Log Out","यूजर अप्रूवल एवं अकाउंट बनाएं":"User Approval & Account Creation","यहाँ से स्वीकृत यूजर का फोन नंबर, User ID और पासवर्ड बनाएं। यूजर अपने User ID और पासवर्ड से लॉगिन कर सकेगा।":"Create an approved user's phone number, User ID and password here. The user can sign in with their User ID and password.","पूरा नाम":"Full Name","फोन नंबर (+91 सहित)":"Phone Number (including +91)","नया User ID (4–32 अक्षर)":"New User ID (4–32 characters)","पासवर्ड (कम-से-कम 8 अक्षर)":"Password (at least 8 characters)","भूमिका चुनें":"Select Role","अकाउंट बनाएं और अप्रूव करें":"Create Account & Approve","फीस सेटिंग एवं फीस कार्ड":"Fee Settings & Fee Cards","कक्षा के अनुसार एडमिशन फीस, मासिक फीस, वार्षिक फीस और अन्य शुल्क सेव करें। फिर बच्चे के नाम पर फीस बिल बनाएं।":"Save admission, monthly, annual and other fees by class. Then create a fee bill for the student.","पहले कक्षा और विद्यार्थी का रिकॉर्ड जोड़ें":"First Add Class and Student Records","कक्षा (जैसे Nursery / Class 1)":"Class (e.g. Nursery / Class 1)","सेक्शन":"Section","शैक्षणिक सत्र":"Academic Year","कक्षा सेव करें":"Save Class","बच्चे का पूरा नाम":"Student Full Name","Admission Number":"Admission Number","कक्षा चुनें":"Select Class","अभिभावक का नाम":"Parent Name","अभिभावक का फोन":"Parent Phone","पता":"Address","विद्यार्थी सेव करें":"Save Student","कक्षा की फीस तय करें":"Set Class Fees","एडमिशन फीस ₹":"Admission Fee ₹","मासिक फीस ₹":"Monthly Fee ₹","वार्षिक फीस ₹":"Annual Fee ₹","अन्य शुल्क ₹":"Other Charges ₹","फीस संबंधी विवरण / किस्त आदि (वैकल्पिक)":"Fee details / instalments (optional)","कक्षा की फीस सेव करें":"Save Class Fees","बच्चे का फीस कार्ड / फीस बिल":"Student Fee Card / Invoice","विद्यार्थी चुनें":"Select Student","इस बिल की कुल फीस ₹":"Total Fee for this Invoice ₹","विवरण (जैसे Admission Fee / April Fee)":"Description (e.g. Admission Fee / April Fee)","फीस कार्ड / बिल बनाएं":"Create Fee Card / Invoice","विज्ञापन शीर्षक":"Advertisement Title","विवरण / संदेश":"Description / Message","चित्र का HTTPS लिंक":"HTTPS Image URL","लिंक (वैकल्पिक)":"Link (Optional)","दिखाने का क्रम":"Display Order","समय (सेकंड)":"Duration (seconds)","प्रकाशित करें":"Publish","विज्ञापन सेव करें":"Save Advertisement","बैंक अकाउंट एवं QR प्रबंधन":"Bank Account & QR Management","यहाँ सेव किया गया सक्रिय अकाउंट अभिभावक अपने Fees सेक्शन में देख सकेंगे।":"Parents can view the active account saved here in their Fees section.","खाताधारक का नाम":"Account Holder Name","बैंक का नाम":"Bank Name","बैंक अकाउंट नंबर":"Bank Account Number","IFSC कोड":"IFSC Code","UPI ID (वैकल्पिक)":"UPI ID (Optional)","QR इमेज का HTTPS लिंक (वैकल्पिक)":"HTTPS QR Image URL (Optional)","भुगतान निर्देश":"Payment Instructions","अभिभावकों को दिखाएँ (Active)":"Show to Parents (Active)","अकाउंट सेव करें":"Save Account","नया अकाउंट":"New Account","विद्यालय स्टोर प्रबंधन / School Store":"School Store Management","सामान का नाम":"Product Name","श्रेणी जैसे Uniform, Books":"Category e.g. Uniform, Books","सामान का विवरण":"Product Description","किस कक्षा के लिए (वैकल्पिक)":"For Which Class (Optional)","साइज (वैकल्पिक)":"Size (Optional)","कीमत ₹":"Price ₹","स्टॉक मात्रा":"Stock Quantity","फोटो का HTTPS लिंक":"HTTPS Photo URL","बिक्री के लिए उपलब्ध":"Available for Sale","सामान सेव करें":"Save Product","नया सामान":"New Product","स्टोर ऑर्डर / Store Orders":"Store Orders","आपका अकाउंट सक्रिय है। आपके रोल के अनुसार स्कूल मॉड्यूल अलग-अलग चरणों में जोड़े जा रहे हैं।":"Your account is active. School modules are being added in stages according to your role.","विद्यालय यूजर":"School User","नया पासवर्ड बनाएँ":"Create a New Password","ईमेल से मिले सुरक्षित लिंक के बाद यहाँ नया पासवर्ड सेट करें।":"Set a new password here after opening the secure link sent by email.","नया पासवर्ड":"New Password","पासवर्ड दोबारा लिखें":"Confirm Password","नया पासवर्ड सेव करें":"Save New Password","ऋषिका मिश्रा":"Rishika Mishra","आपका AI सहायक":"Your AI Assistant","चैट बंद करें":"Close Chat","चैट साफ करें":"Clear Chat","नमस्ते! 🙏":"Hello! 🙏","मैं ऋषिका मिश्रा हूँ। स्कूल, प्रवेश, फीस प्रक्रिया, होमवर्क और वेबसाइट इस्तेमाल करने में मदद कर सकता हूँ। अपना सवाल हिंदी या English में पूछें।":"I am Rishika Mishra. I can help with school, admission, fee procedures, homework and using the website. Ask your question in Hindi or English.","एडमिशन":"Admissions","फीस":"Fees","होमवर्क":"Homework","अपना सवाल लिखें या माइक दबाकर बोलें...":"Type your question or tap the microphone to speak...","आवाज़ की भाषा बदलें":"Change Voice Language","बोलकर सवाल पूछें":"Ask by Voice","भेजें":"Send","भाषा: हिंदी":"Language: Hindi","हिंदी":"Hindi","English":"English","Home":"होम","Management":"प्रबंधन","Students":"विद्यार्थी","Teachers":"शिक्षक","Fees & Accounts":"फीस एवं खाते","दान / Donation":"दान","School Store":"विद्यालय स्टोर","Attendance":"उपस्थिति","Reports":"रिपोर्ट","Help":"सहायता","School Systems":"विद्यालय सिस्टम","School Management Systems":"विद्यालय प्रबंधन सिस्टम","Help / User Manual":"सहायता / उपयोगकर्ता मार्गदर्शिका","SCHOOL ERP":"विद्यालय ERP","HELP CENTER":"सहायता केंद्र","SCHOOL SUPPORT":"विद्यालय सहयोग","DIGITAL SUPPORT":"डिजिटल सहायता","Quick Help":"त्वरित सहायता","User ID / ईमेल / फोन नंबर":"User ID / Email / Phone Number","पासवर्ड":"Password","लॉगिन करें":"Sign In","पासवर्ड भूल गए? ईमेल पर रीसेट लिंक भेजें":"Forgot password? Send a reset link by email","Close":"बंद करें","मुख्य डैशबोर्ड":"Main Dashboard","यूजर एवं लॉगिन प्रबंधन":"User & Login Management","कक्षा, सेक्शन एवं विषय":"Classes, Sections & Subjects","विद्यार्थी रिकॉर्ड":"Student Records","अभिभावक पोर्टल":"Parent Portal","होमवर्क एवं असाइनमेंट":"Homework & Assignments","शिक्षक डैशबोर्ड":"Teacher Dashboard","टाइमटेबल":"Timetable","फीस एवं रसीद":"Fees & Receipts","बैंक अकाउंट एवं QR":"Bank Account & QR","विद्यालय स्टोर":"School Store","खर्च एवं लेखा":"Expenses & Accounts","वेतन एवं पेरोल":"Salary & Payroll","विद्यार्थी उपस्थिति":"Student Attendance","शिक्षक एवं स्टाफ उपस्थिति":"Teacher & Staff Attendance","परीक्षा एवं परिणाम":"Exams & Results","नोटिस एवं घोषणाएँ":"Notices & Announcements","शिकायत एवं सुझाव":"Complaints & Suggestions","किसी सिस्टम पर टैप करें। उसकी जानकारी, उपयोग और उपलब्धता खुलेगी।":"Tap a system to view its details, usage and availability.","अभी AI जवाब नहीं दे पाया:":"AI could not answer right now:","जवाब तैयार हो रहा है…":"Preparing an answer…","आपकी आवाज़ समझी जा रही है…":"Processing your voice…","अभी कोई यूजर रिकॉर्ड नहीं है।":"No user records yet.","अकाउंट बनाया जा रहा है…":"Creating account…","लॉगिन सेवा अभी उपलब्ध नहीं है।":"Login service is currently unavailable.","यह अकाउंट सक्रिय नहीं है।":"This account is not active.","पहले Management लॉगिन करें।":"Please sign in to Management first.","भुगतान विवरण लोड हो रहा है…":"Loading payment details…","भुगतान विवरण अभी उपलब्ध नहीं हैं। विद्यालय प्रबंधन से संपर्क करें।":"Payment details are currently unavailable. Contact school management.","विद्यालय ने अभी दान के लिए बैंक/UPI विवरण प्रकाशित नहीं किए हैं।":"The school has not published bank/UPI details for donations yet.","विद्यालय की कुल स्थिति, आज की गतिविधियाँ और जरूरी अलर्ट।":"School overview, today's activities and important alerts.","कुल विद्यार्थी और स्टाफ का सारांश":"Summary of students and staff","आज की उपस्थिति और फीस स्थिति":"Today's attendance and fee status","नए नोटिस और जरूरी अलर्ट":"New notices and important alerts","डैशबोर्ड डेटा कनेक्ट होना बाकी है":"Dashboard data connection is pending","शिक्षक, कर्मचारी, विद्यार्थी और अभिभावक के अकाउंट।":"Accounts for teachers, staff, students and parents.","नया यूजर और भूमिका चुनना":"Create a user and select a role","ID/पासवर्ड जारी करना":"Issue ID/password","अकाउंट चालू या बंद करना":"Activate or deactivate an account","Management से स्वीकृत यूजर अकाउंट और लॉगिन ID प्रबंधन":"Management-approved user accounts and login ID management","कक्षाएँ, सेक्शन, विषय और कक्षा-शिक्षक व्यवस्था।":"Classes, sections, subjects and class-teacher assignments.","कक्षा और सेक्शन जोड़ना":"Add a class and section","विषय तय करना":"Set subjects","शिक्षक को कक्षा/विषय देना":"Assign a teacher to a class/subject","फॉर्म और डेटा कनेक्शन बाकी":"Form and data connection pending","प्रत्येक विद्यार्थी का सुरक्षित प्रोफाइल और रिकॉर्ड।":"Secure profile and record for each student.","नया विद्यार्थी जोड़ना":"Add a new student","कक्षा/सेक्शन और अभिभावक लिंक":"Link class/section and parent","प्रोफाइल और दस्तावेज देखना":"View profile and documents","विद्यार्थी फॉर्म और रिकॉर्ड जोड़ना बाकी":"Student form and record entry pending","अभिभावक अपने बच्चे की जानकारी देख सकेंगे।":"Parents will be able to view their child's information.","बच्चे की उपस्थिति":"Child's attendance","होमवर्क और नोटिस":"Homework and notices","फीस और परिणाम":"Fees and results","अभिभावक लॉगिन/लिंकिंग बाकी":"Parent login/linking pending","कक्षा और विषय के अनुसार होमवर्क और नोट्स।":"Homework and notes by class and subject.","शिक्षक होमवर्क अपलोड करें":"Teachers upload homework","विद्यार्थी/अभिभावक देखें":"Students/parents view","जमा करने की स्थिति ट्रैक":"Track submission status","यूजर स्क्रीन और अपलोड फॉर्म बाकी":"User screen and upload form pending","शिक्षक को निर्धारित कक्षाएँ और विषय दिखेंगे।":"Teachers will see their assigned classes and subjects.","अपनी कक्षा/विषय देखना":"View assigned class/subject","होमवर्क और नोटिस देना":"Assign homework and notices","उपस्थिति और अंक दर्ज करना":"Record attendance and marks","शिक्षक लॉगिन और डैशबोर्ड बाकी":"Teacher login and dashboard pending","कक्षा, विषय और शिक्षक के अनुसार समय-सारणी।":"Timetable by class, subject and teacher.","पीरियड और समय सेट करना":"Set periods and times","कक्षा का टाइमटेबल देखना":"View class timetable","बदलाव प्रकाशित करना":"Publish changes","टाइमटेबल स्क्रीन बाकी":"Timetable screen pending","फीस संरचना, भुगतान, बकाया और रसीद।":"Fee structure, payments, dues and receipts.","विद्यार्थी की फीस तय करना":"Set student fees","भुगतान दर्ज करना":"Record payment","रसीद और बकाया रिपोर्ट":"Receipt and dues report","कक्षा फीस, एडमिशन फीस और विद्यार्थी फीस कार्ड उपलब्ध":"Class fees, admission fees and student fee cards are available","अभिभावक स्कूल फीस जमा करने के लिए वर्तमान बैंक अकाउंट और QR देख सकते हैं।":"Parents can view the current bank account and QR to pay school fees.","वर्तमान सक्रिय बैंक अकाउंट देखना":"View current active bank account","UPI ID और QR से भुगतान करना":"Pay using UPI ID and QR","भुगतान से पहले स्कूल के निर्देश पढ़ना":"Read school instructions before payment","सक्रिय भुगतान विवरण लोड होगा":"Active payment details will load","यूनिफॉर्म, किताबें और अन्य सामान देखें और बच्चे के लिए ऑर्डर करें।":"Browse uniforms, books and other items and order for your child.","सामान की फोटो और कीमत देखना":"View product photos and prices","बच्चे के लिए सामान ऑर्डर करना":"Order items for your child","UPI/QR से भुगतान विवरण देखना":"View payment details using UPI/QR","स्टोर कैटलॉग और ऑर्डर मॉड्यूल":"Store catalogue and order module","विद्यालय के खर्च, आय और लेखा रिकॉर्ड।":"School expenses, income and accounting records.","खर्च की एंट्री":"Enter an expense","श्रेणी और तारीख के अनुसार रिकॉर्ड":"Records by category and date","मासिक आय-व्यय सारांश":"Monthly income and expense summary","लेखा फॉर्म और रिपोर्ट बाकी":"Accounting form and report pending","स्टाफ वेतन और भुगतान रिकॉर्ड।":"Staff salary and payment records.","स्टाफ वेतन तय करना":"Set staff salary","मासिक भुगतान रिकॉर्ड":"Record monthly payments","वेतन स्टेटमेंट":"Salary statement","पेरोल स्क्रीन बाकी":"Payroll screen pending","कक्षा/सेक्शन के अनुसार दैनिक उपस्थिति।":"Daily attendance by class/section.","Present/Absent दर्ज करना":"Mark Present/Absent","महीने के अनुसार रिपोर्ट":"Monthly report","अभिभावक को सूचना":"Notify parent","उपस्थिति स्क्रीन बाकी":"Attendance screen pending","शिक्षक और कर्मचारियों की उपस्थिति।":"Attendance for teachers and staff.","दैनिक उपस्थिति":"Daily attendance","मासिक रिपोर्ट":"Monthly report","वेतन से संबंधित सारांश":"Salary-related summary","स्टाफ उपस्थिति स्क्रीन बाकी":"Staff attendance screen pending","परीक्षा, विषयवार अंक और रिपोर्ट कार्ड।":"Exams, subject-wise marks and report cards.","परीक्षा/टेस्ट बनाना":"Create exam/test","विषयवार अंक दर्ज करना":"Enter subject-wise marks","रिपोर्ट कार्ड प्रकाशित करना":"Publish report card","परिणाम फॉर्म और प्रिंट टेम्पलेट बाकी":"Results form and print template pending","विद्यालय की सामान्य और जरूरी सूचनाएँ।":"General and important school notices.","नोटिस लिखना":"Write a notice","कक्षा/सभी यूजर को भेजना":"Send to a class/all users","पुराने नोटिस देखना":"View previous notices","नोटिस मैनेजमेंट स्क्रीन बाकी":"Notice management screen pending","अभिभावक/विद्यार्थी की शिकायतों का प्रबंधन।":"Manage parent/student complaints.","शिकायत दर्ज करना":"Submit a complaint","प्रबंधन को असाइन करना":"Assign to management","स्थिति और जवाब अपडेट करना":"Update status and response","शिकायत पोर्टल बाकी":"Complaint portal pending","मुख्य पेज के विज्ञापन नियंत्रित करना।":"Manage advertisements on the home page.","विज्ञापन जोड़ना/बदलना":"Add/edit an advertisement","चालू या बंद करना":"Enable or disable","क्रम और अवधि सेट करना":"Set order and duration","मौजूदा मालिक विज्ञापन पैनल उपलब्ध":"Existing owner advertisement panel is available","आज की गतिविधियाँ":"Today's activities","विद्यालय की कुल स्थिति":"School overview","कुल विद्यार्थी":"Total students","कुल स्टाफ":"Total staff","शिक्षा और स्कूल सेवाएँ":"Education and school services","अभी उपलब्ध नहीं":"Not available yet","कनेक्शन बाकी":"Connection pending","सरस्वती शिशु मंदिर | रसूलपुर, मऊ":"Saraswati Shishu Mandir | Rasulpur, Mau","ऐप इंस्टॉल करें":"Install App","Help / सहायता":"Help / Support","ऐप और वेबसाइट चलाने की आसान जानकारी। अपनी भाषा चुनें।":"Simple instructions for using the app and website. Choose your language.","मालिक / Owner":"Owner / Administrator","अपने अधिकृत ईमेल और पासवर्ड से लॉगिन करें।":"Sign in with your authorised email and password.","प्रबंधन पैनल में उपलब्ध सेटिंग देखें।":"Review the settings available in the management panel.","विज्ञापन जोड़ें, बदलें या बंद करें।":"Add, edit or disable advertisements.","शिक्षक / Teacher":"Teacher","अपने दिए गए लॉगिन से प्रवेश करें।":"Sign in using the account issued to you.","अपनी कक्षा और विषय चुनें।":"Choose your class and subject.","होमवर्क, उपस्थिति और परिणाम के विकल्प उपयोग करें।":"Use the homework, attendance and results options.","अभिभावक / Parent & Student":"Parent & Student","विद्यालय से मिली ID और पासवर्ड से लॉगिन करें।":"Sign in with the ID and password issued by the school.","होमवर्क, सूचना, फीस और परिणाम देखें।":"View homework, notices, fees and results.","समस्या होने पर सहायता चैट या विद्यालय से संपर्क करें।":"If you have a problem, use the help chat or contact the school.","लॉगिन समस्या: अपनी ID/पासवर्ड की पुष्टि करें; पासवर्ड रीसेट के लिए विद्यालय प्रबंधन से संपर्क करें।":"Login issue: verify your ID and password. Contact school management to reset your password.","डेटा सुरक्षा: हर यूजर को केवल अपनी अनुमति के अनुसार जानकारी दिखनी चाहिए।":"Data security: each user should only see information permitted for their account.","इंटरनेट न हो: उपलब्ध ऑफलाइन सुविधाएँ डिवाइस में सेव रहेंगी और कनेक्शन लौटने पर सिंक होंगी (जहाँ सुविधा सक्रिय हो)।":"Offline use: supported offline features stay saved on the device and sync when connectivity returns, where enabled.","ऋषिका मिश्रा AI Assistant":"Rishika Mishra AI Assistant","हिंदी या English में किसी भी विषय का सवाल पूछें। ऋषिका सामान्य ज्ञान, पढ़ाई और रोज़मर्रा के सवालों में मदद करती हैं।":"Ask a question on any topic in Hindi or English. Rishika helps with general knowledge, learning and everyday questions.","नमस्ते! मैं ऋषिका मिश्रा हूँ। आप किसी भी विषय का सवाल पूछ सकते हैं—मैं आसान भाषा में समझाने की कोशिश करूँगी।":"Hello! I am Rishika Mishra. Ask me about any topic and I will try to explain it simply.","ऋषिका AI सामान्य सवालों और पढ़ाई के विषयों का जवाब देती है। स्कूल के निजी रिकॉर्ड के लिए अधिकृत लॉगिन आवश्यक है।":"Rishika AI answers general questions and study topics. Authorised login is required for private school records.","Accountant":"लेखाकार","Teacher":"शिक्षक","Staff":"कर्मचारी","Parent":"अभिभावक","Student":"विद्यार्थी","विद्यालय. सर्वाधिकार सुरक्षित।":"School. All rights reserved.","Design by":"डिजाइन द्वारा","ऋषिका AI":"Rishika AI","माइक दबाकर बोलें।":"Tap the microphone to speak.","AI उत्तर गलत हो सकते हैं। निजी छात्र रिकॉर्ड देखने के लिए अधिकृत लॉगिन आवश्यक है।":"AI answers may be incorrect. Authorised login is required to view private student records.","🎓 एडमिशन":"🎓 Admissions","💳 फीस":"💳 Fees","📚 होमवर्क":"📚 Homework"};
const schoolEnToHi={"Saraswati Shishu Mandir":"सरस्वती शिशु मंदिर","Rasulpur, Mau, Uttar Pradesh":"रसूलपुर, मऊ, उत्तर प्रदेश","Goddess Saraswati":"माँ सरस्वती","Image source: Wikimedia Commons (CC0)":"चित्र स्रोत: Wikimedia Commons (CC0)","Knowledge • Values • Education":"ज्ञान • संस्कार • शिक्षा","Welcome":"आपका स्वागत है","Towards a bright future through education, discipline and values.":"शिक्षा, अनुशासन और संस्कारों के साथ उज्ज्वल भविष्य की ओर।","View School Notices":"विद्यालय सूचना देखें","Tap a system to open its information and options.":"किसी सिस्टम पर टैप करके उसकी जानकारी और विकल्प खोलें।","Tap the topic you need help with.":"जिस विषय में सहायता चाहिए, उस पर टैप करें।","School Support / Donation":"विद्यालय सहयोग / Donation","Contribute voluntarily to education, student facilities and school development.":"विद्यालय की शिक्षा, बच्चों की सुविधाओं और विकास कार्यों में स्वेच्छा से सहयोग करें।","Enter Donation Details":"दान का विवरण भरें","Donation Purpose":"दान का उद्देश्य","School Development":"विद्यालय विकास","Education for Underprivileged Children":"गरीब एवं जरूरतमंद बच्चों की शिक्षा","Books and Stationery":"पुस्तकें एवं स्टेशनरी","Building and Facilities":"भवन एवं आधारभूत सुविधाएँ","General Donation":"सामान्य दान","Donation Amount (₹)":"दान राशि (₹)","e.g. 501":"जैसे 501","Donor Name (Optional)":"दानदाता का नाम (वैकल्पिक)","Enter your name":"अपना नाम लिखें","Mobile Number (Optional)":"मोबाइल नंबर (वैकल्पिक)","Mobile Number":"मोबाइल नंबर","View Payment Options":"भुगतान विकल्प देखें","Check the recipient name and amount before paying. Contact school management for a receipt or confirmation after payment.":"भुगतान से पहले प्राप्तकर्ता का नाम और राशि जाँच लें। भुगतान के बाद रसीद/पुष्टि के लिए विद्यालय प्रबंधन से संपर्क करें।","School Updates":"विद्यालय अपडेट","Featured Notices & Advertisements":"विशेष सूचना एवं विज्ञापन","Our School":"हमारा विद्यालय","Education with Values":"शिक्षा के साथ संस्कार","Important school notices, activities and announcements will be published here.":"विद्यालय से संबंधित महत्वपूर्ण सूचनाएँ, गतिविधियाँ और घोषणाएँ यहाँ प्रकाशित की जाएँगी।","Quality Education":"गुणवत्तापूर्ण शिक्षा","Opportunities to learn and grow.":"सीखने और आगे बढ़ने का अवसर।","Values and Discipline":"संस्कार एवं अनुशासन","Good values and responsible citizenship.":"अच्छे विचार और जिम्मेदार नागरिकता।","School Activities":"विद्यालय गतिविधियाँ","Updates about events and achievements.":"कार्यक्रमों और उपलब्धियों की जानकारी।","School Management":"विद्यालय प्रबंधन","Management Login":"प्रबंधन लॉगिन","Only authorised management members can publish and manage advertisements.":"अधिकृत प्रबंधन सदस्य ही विज्ञापन प्रकाशित और नियंत्रित कर सकते हैं।","Open Login":"लॉगिन खोलें","Advertisement Management":"विज्ञापन प्रबंधन","Log Out":"लॉगआउट","User Approval & Account Creation":"यूजर अप्रूवल एवं अकाउंट बनाएं","Create an approved user's phone number, User ID and password here. The user can sign in with their User ID and password.":"यहाँ से स्वीकृत यूजर का फोन नंबर, User ID और पासवर्ड बनाएं। यूजर अपने User ID और पासवर्ड से लॉगिन कर सकेगा।","Full Name":"पूरा नाम","Phone Number (including +91)":"फोन नंबर (+91 सहित)","New User ID (4–32 characters)":"नया User ID (4–32 अक्षर)","Password (at least 8 characters)":"पासवर्ड (कम-से-कम 8 अक्षर)","Select Role":"भूमिका चुनें","Create Account & Approve":"अकाउंट बनाएं और अप्रूव करें","Fee Settings & Fee Cards":"फीस सेटिंग एवं फीस कार्ड","Save admission, monthly, annual and other fees by class. Then create a fee bill for the student.":"कक्षा के अनुसार एडमिशन फीस, मासिक फीस, वार्षिक फीस और अन्य शुल्क सेव करें। फिर बच्चे के नाम पर फीस बिल बनाएं।","First Add Class and Student Records":"पहले कक्षा और विद्यार्थी का रिकॉर्ड जोड़ें","Class (e.g. Nursery / Class 1)":"कक्षा (जैसे Nursery / Class 1)","Section":"सेक्शन","Academic Year":"शैक्षणिक सत्र","Save Class":"कक्षा सेव करें","Student Full Name":"बच्चे का पूरा नाम","Admission Number":"Admission Number","Select Class":"कक्षा चुनें","Parent Name":"अभिभावक का नाम","Parent Phone":"अभिभावक का फोन","Address":"पता","Save Student":"विद्यार्थी सेव करें","Set Class Fees":"कक्षा की फीस तय करें","Admission Fee ₹":"एडमिशन फीस ₹","Monthly Fee ₹":"मासिक फीस ₹","Annual Fee ₹":"वार्षिक फीस ₹","Other Charges ₹":"अन्य शुल्क ₹","Fee details / instalments (optional)":"फीस संबंधी विवरण / किस्त आदि (वैकल्पिक)","Save Class Fees":"कक्षा की फीस सेव करें","Student Fee Card / Invoice":"बच्चे का फीस कार्ड / फीस बिल","Select Student":"विद्यार्थी चुनें","Total Fee for this Invoice ₹":"इस बिल की कुल फीस ₹","Description (e.g. Admission Fee / April Fee)":"विवरण (जैसे Admission Fee / April Fee)","Create Fee Card / Invoice":"फीस कार्ड / बिल बनाएं","Advertisement Title":"विज्ञापन शीर्षक","Description / Message":"विवरण / संदेश","HTTPS Image URL":"चित्र का HTTPS लिंक","Link (Optional)":"लिंक (वैकल्पिक)","Display Order":"दिखाने का क्रम","Duration (seconds)":"समय (सेकंड)","Publish":"प्रकाशित करें","Save Advertisement":"विज्ञापन सेव करें","Bank Account & QR Management":"बैंक अकाउंट एवं QR प्रबंधन","Parents can view the active account saved here in their Fees section.":"यहाँ सेव किया गया सक्रिय अकाउंट अभिभावक अपने Fees सेक्शन में देख सकेंगे।","Account Holder Name":"खाताधारक का नाम","Bank Name":"बैंक का नाम","Bank Account Number":"बैंक अकाउंट नंबर","IFSC Code":"IFSC कोड","UPI ID (Optional)":"UPI ID (वैकल्पिक)","HTTPS QR Image URL (Optional)":"QR इमेज का HTTPS लिंक (वैकल्पिक)","Payment Instructions":"भुगतान निर्देश","Show to Parents (Active)":"अभिभावकों को दिखाएँ (Active)","Save Account":"अकाउंट सेव करें","New Account":"नया अकाउंट","School Store Management":"विद्यालय स्टोर प्रबंधन / School Store","Product Name":"सामान का नाम","Category e.g. Uniform, Books":"श्रेणी जैसे Uniform, Books","Product Description":"सामान का विवरण","For Which Class (Optional)":"किस कक्षा के लिए (वैकल्पिक)","Size (Optional)":"साइज (वैकल्पिक)","Price ₹":"कीमत ₹","Stock Quantity":"स्टॉक मात्रा","HTTPS Photo URL":"फोटो का HTTPS लिंक","Available for Sale":"बिक्री के लिए उपलब्ध","Save Product":"सामान सेव करें","New Product":"नया सामान","Store Orders":"स्टोर ऑर्डर / Store Orders","Your account is active. School modules are being added in stages according to your role.":"आपका अकाउंट सक्रिय है। आपके रोल के अनुसार स्कूल मॉड्यूल अलग-अलग चरणों में जोड़े जा रहे हैं।","School User":"विद्यालय यूजर","Create a New Password":"नया पासवर्ड बनाएँ","Set a new password here after opening the secure link sent by email.":"ईमेल से मिले सुरक्षित लिंक के बाद यहाँ नया पासवर्ड सेट करें।","New Password":"नया पासवर्ड","Confirm Password":"पासवर्ड दोबारा लिखें","Save New Password":"नया पासवर्ड सेव करें","Rishika Mishra":"ऋषिका मिश्रा","Your AI Assistant":"आपका AI सहायक","Close Chat":"चैट बंद करें","Clear Chat":"चैट साफ करें","Hello! 🙏":"नमस्ते! 🙏","I am Rishika Mishra. I can help with school, admission, fee procedures, homework and using the website. Ask your question in Hindi or English.":"मैं ऋषिका मिश्रा हूँ। स्कूल, प्रवेश, फीस प्रक्रिया, होमवर्क और वेबसाइट इस्तेमाल करने में मदद कर सकता हूँ। अपना सवाल हिंदी या English में पूछें।","Admissions":"एडमिशन","Fees":"फीस","Homework":"होमवर्क","Type your question or tap the microphone to speak...":"अपना सवाल लिखें या माइक दबाकर बोलें...","Change Voice Language":"आवाज़ की भाषा बदलें","Ask by Voice":"बोलकर सवाल पूछें","Send":"भेजें","Language: Hindi":"भाषा: हिंदी","Hindi":"हिंदी","English":"English","होम":"Home","प्रबंधन":"Management","विद्यार्थी":"Student","शिक्षक":"Teacher","फीस एवं खाते":"Fees & Accounts","दान":"दान / Donation","विद्यालय स्टोर":"School Store","उपस्थिति":"Attendance","रिपोर्ट":"Reports","सहायता":"Help","विद्यालय सिस्टम":"School Systems","विद्यालय प्रबंधन सिस्टम":"School Management Systems","सहायता / उपयोगकर्ता मार्गदर्शिका":"Help / User Manual","विद्यालय ERP":"SCHOOL ERP","सहायता केंद्र":"HELP CENTER","विद्यालय सहयोग":"SCHOOL SUPPORT","डिजिटल सहायता":"DIGITAL SUPPORT","त्वरित सहायता":"Quick Help","User ID / Email / Phone Number":"User ID / ईमेल / फोन नंबर","Password":"पासवर्ड","Sign In":"लॉगिन करें","Forgot password? Send a reset link by email":"पासवर्ड भूल गए? ईमेल पर रीसेट लिंक भेजें","बंद करें":"Close","Main Dashboard":"मुख्य डैशबोर्ड","User & Login Management":"यूजर एवं लॉगिन प्रबंधन","Classes, Sections & Subjects":"कक्षा, सेक्शन एवं विषय","Student Records":"विद्यार्थी रिकॉर्ड","Parent Portal":"अभिभावक पोर्टल","Homework & Assignments":"होमवर्क एवं असाइनमेंट","Teacher Dashboard":"शिक्षक डैशबोर्ड","Timetable":"टाइमटेबल","Fees & Receipts":"फीस एवं रसीद","Bank Account & QR":"बैंक अकाउंट एवं QR","School Store":"विद्यालय स्टोर","Expenses & Accounts":"खर्च एवं लेखा","Salary & Payroll":"वेतन एवं पेरोल","Student Attendance":"विद्यार्थी उपस्थिति","Teacher & Staff Attendance":"शिक्षक एवं स्टाफ उपस्थिति","Exams & Results":"परीक्षा एवं परिणाम","Notices & Announcements":"नोटिस एवं घोषणाएँ","Complaints & Suggestions":"शिकायत एवं सुझाव","Tap a system to view its details, usage and availability.":"किसी सिस्टम पर टैप करें। उसकी जानकारी, उपयोग और उपलब्धता खुलेगी।","AI could not answer right now:":"अभी AI जवाब नहीं दे पाया:","Preparing an answer…":"जवाब तैयार हो रहा है…","Processing your voice…":"आपकी आवाज़ समझी जा रही है…","No user records yet.":"अभी कोई यूजर रिकॉर्ड नहीं है।","Creating account…":"अकाउंट बनाया जा रहा है…","Login service is currently unavailable.":"लॉगिन सेवा अभी उपलब्ध नहीं है।","This account is not active.":"यह अकाउंट सक्रिय नहीं है।","Please sign in to Management first.":"पहले Management लॉगिन करें।","Loading payment details…":"भुगतान विवरण लोड हो रहा है…","Payment details are currently unavailable. Contact school management.":"भुगतान विवरण अभी उपलब्ध नहीं हैं। विद्यालय प्रबंधन से संपर्क करें।","The school has not published bank/UPI details for donations yet.":"विद्यालय ने अभी दान के लिए बैंक/UPI विवरण प्रकाशित नहीं किए हैं।","School overview, today's activities and important alerts.":"विद्यालय की कुल स्थिति, आज की गतिविधियाँ और जरूरी अलर्ट।","Summary of students and staff":"कुल विद्यार्थी और स्टाफ का सारांश","Today's attendance and fee status":"आज की उपस्थिति और फीस स्थिति","New notices and important alerts":"नए नोटिस और जरूरी अलर्ट","Dashboard data connection is pending":"डैशबोर्ड डेटा कनेक्ट होना बाकी है","Accounts for teachers, staff, students and parents.":"शिक्षक, कर्मचारी, विद्यार्थी और अभिभावक के अकाउंट।","Create a user and select a role":"नया यूजर और भूमिका चुनना","Issue ID/password":"ID/पासवर्ड जारी करना","Activate or deactivate an account":"अकाउंट चालू या बंद करना","Management-approved user accounts and login ID management":"Management से स्वीकृत यूजर अकाउंट और लॉगिन ID प्रबंधन","Classes, sections, subjects and class-teacher assignments.":"कक्षाएँ, सेक्शन, विषय और कक्षा-शिक्षक व्यवस्था।","Add a class and section":"कक्षा और सेक्शन जोड़ना","Set subjects":"विषय तय करना","Assign a teacher to a class/subject":"शिक्षक को कक्षा/विषय देना","Form and data connection pending":"फॉर्म और डेटा कनेक्शन बाकी","Secure profile and record for each student.":"प्रत्येक विद्यार्थी का सुरक्षित प्रोफाइल और रिकॉर्ड।","Add a new student":"नया विद्यार्थी जोड़ना","Link class/section and parent":"कक्षा/सेक्शन और अभिभावक लिंक","View profile and documents":"प्रोफाइल और दस्तावेज देखना","Student form and record entry pending":"विद्यार्थी फॉर्म और रिकॉर्ड जोड़ना बाकी","Parents will be able to view their child's information.":"अभिभावक अपने बच्चे की जानकारी देख सकेंगे।","Child's attendance":"बच्चे की उपस्थिति","Homework and notices":"होमवर्क और नोटिस","Fees and results":"फीस और परिणाम","Parent login/linking pending":"अभिभावक लॉगिन/लिंकिंग बाकी","Homework and notes by class and subject.":"कक्षा और विषय के अनुसार होमवर्क और नोट्स।","Teachers upload homework":"शिक्षक होमवर्क अपलोड करें","Students/parents view":"विद्यार्थी/अभिभावक देखें","Track submission status":"जमा करने की स्थिति ट्रैक","User screen and upload form pending":"यूजर स्क्रीन और अपलोड फॉर्म बाकी","Teachers will see their assigned classes and subjects.":"शिक्षक को निर्धारित कक्षाएँ और विषय दिखेंगे।","View assigned class/subject":"अपनी कक्षा/विषय देखना","Assign homework and notices":"होमवर्क और नोटिस देना","Record attendance and marks":"उपस्थिति और अंक दर्ज करना","Teacher login and dashboard pending":"शिक्षक लॉगिन और डैशबोर्ड बाकी","Timetable by class, subject and teacher.":"कक्षा, विषय और शिक्षक के अनुसार समय-सारणी।","Set periods and times":"पीरियड और समय सेट करना","View class timetable":"कक्षा का टाइमटेबल देखना","Publish changes":"बदलाव प्रकाशित करना","Timetable screen pending":"टाइमटेबल स्क्रीन बाकी","Fee structure, payments, dues and receipts.":"फीस संरचना, भुगतान, बकाया और रसीद।","Set student fees":"विद्यार्थी की फीस तय करना","Record payment":"भुगतान दर्ज करना","Receipt and dues report":"रसीद और बकाया रिपोर्ट","Class fees, admission fees and student fee cards are available":"कक्षा फीस, एडमिशन फीस और विद्यार्थी फीस कार्ड उपलब्ध","Parents can view the current bank account and QR to pay school fees.":"अभिभावक स्कूल फीस जमा करने के लिए वर्तमान बैंक अकाउंट और QR देख सकते हैं।","View current active bank account":"वर्तमान सक्रिय बैंक अकाउंट देखना","Pay using UPI ID and QR":"UPI ID और QR से भुगतान करना","Read school instructions before payment":"भुगतान से पहले स्कूल के निर्देश पढ़ना","Active payment details will load":"सक्रिय भुगतान विवरण लोड होगा","Browse uniforms, books and other items and order for your child.":"यूनिफॉर्म, किताबें और अन्य सामान देखें और बच्चे के लिए ऑर्डर करें।","View product photos and prices":"सामान की फोटो और कीमत देखना","Order items for your child":"बच्चे के लिए सामान ऑर्डर करना","View payment details using UPI/QR":"UPI/QR से भुगतान विवरण देखना","Store catalogue and order module":"स्टोर कैटलॉग और ऑर्डर मॉड्यूल","School expenses, income and accounting records.":"विद्यालय के खर्च, आय और लेखा रिकॉर्ड।","Enter an expense":"खर्च की एंट्री","Records by category and date":"श्रेणी और तारीख के अनुसार रिकॉर्ड","Monthly income and expense summary":"मासिक आय-व्यय सारांश","Accounting form and report pending":"लेखा फॉर्म और रिपोर्ट बाकी","Staff salary and payment records.":"स्टाफ वेतन और भुगतान रिकॉर्ड।","Set staff salary":"स्टाफ वेतन तय करना","Record monthly payments":"मासिक भुगतान रिकॉर्ड","Salary statement":"वेतन स्टेटमेंट","Payroll screen pending":"पेरोल स्क्रीन बाकी","Daily attendance by class/section.":"कक्षा/सेक्शन के अनुसार दैनिक उपस्थिति।","Mark Present/Absent":"Present/Absent दर्ज करना","Monthly report":"मासिक रिपोर्ट","Notify parent":"अभिभावक को सूचना","Attendance screen pending":"उपस्थिति स्क्रीन बाकी","Attendance for teachers and staff.":"शिक्षक और कर्मचारियों की उपस्थिति।","Daily attendance":"दैनिक उपस्थिति","Salary-related summary":"वेतन से संबंधित सारांश","Staff attendance screen pending":"स्टाफ उपस्थिति स्क्रीन बाकी","Exams, subject-wise marks and report cards.":"परीक्षा, विषयवार अंक और रिपोर्ट कार्ड।","Create exam/test":"परीक्षा/टेस्ट बनाना","Enter subject-wise marks":"विषयवार अंक दर्ज करना","Publish report card":"रिपोर्ट कार्ड प्रकाशित करना","Results form and print template pending":"परिणाम फॉर्म और प्रिंट टेम्पलेट बाकी","General and important school notices.":"विद्यालय की सामान्य और जरूरी सूचनाएँ।","Write a notice":"नोटिस लिखना","Send to a class/all users":"कक्षा/सभी यूजर को भेजना","View previous notices":"पुराने नोटिस देखना","Notice management screen pending":"नोटिस मैनेजमेंट स्क्रीन बाकी","Manage parent/student complaints.":"अभिभावक/विद्यार्थी की शिकायतों का प्रबंधन।","Submit a complaint":"शिकायत दर्ज करना","Assign to management":"प्रबंधन को असाइन करना","Update status and response":"स्थिति और जवाब अपडेट करना","Complaint portal pending":"शिकायत पोर्टल बाकी","Manage advertisements on the home page.":"मुख्य पेज के विज्ञापन नियंत्रित करना।","Add/edit an advertisement":"विज्ञापन जोड़ना/बदलना","Enable or disable":"चालू या बंद करना","Set order and duration":"क्रम और अवधि सेट करना","Existing owner advertisement panel is available":"मौजूदा मालिक विज्ञापन पैनल उपलब्ध","Today's activities":"आज की गतिविधियाँ","School overview":"विद्यालय की कुल स्थिति","Total students":"कुल विद्यार्थी","Total staff":"कुल स्टाफ","Education and school services":"शिक्षा और स्कूल सेवाएँ","Not available yet":"अभी उपलब्ध नहीं","Connection pending":"कनेक्शन बाकी","Saraswati Shishu Mandir | Rasulpur, Mau":"सरस्वती शिशु मंदिर | रसूलपुर, मऊ","Install App":"ऐप इंस्टॉल करें","Help / Support":"Help / सहायता","Simple instructions for using the app and website. Choose your language.":"ऐप और वेबसाइट चलाने की आसान जानकारी। अपनी भाषा चुनें।","Owner / Administrator":"मालिक / Owner","Sign in with your authorised email and password.":"अपने अधिकृत ईमेल और पासवर्ड से लॉगिन करें।","Review the settings available in the management panel.":"प्रबंधन पैनल में उपलब्ध सेटिंग देखें।","Add, edit or disable advertisements.":"विज्ञापन जोड़ें, बदलें या बंद करें।","Teacher":"शिक्षक / Teacher","Sign in using the account issued to you.":"अपने दिए गए लॉगिन से प्रवेश करें।","Choose your class and subject.":"अपनी कक्षा और विषय चुनें।","Use the homework, attendance and results options.":"होमवर्क, उपस्थिति और परिणाम के विकल्प उपयोग करें।","Parent & Student":"अभिभावक / Parent & Student","Sign in with the ID and password issued by the school.":"विद्यालय से मिली ID और पासवर्ड से लॉगिन करें।","View homework, notices, fees and results.":"होमवर्क, सूचना, फीस और परिणाम देखें।","If you have a problem, use the help chat or contact the school.":"समस्या होने पर सहायता चैट या विद्यालय से संपर्क करें।","Login issue: verify your ID and password. Contact school management to reset your password.":"लॉगिन समस्या: अपनी ID/पासवर्ड की पुष्टि करें; पासवर्ड रीसेट के लिए विद्यालय प्रबंधन से संपर्क करें।","Data security: each user should only see information permitted for their account.":"डेटा सुरक्षा: हर यूजर को केवल अपनी अनुमति के अनुसार जानकारी दिखनी चाहिए।","Offline use: supported offline features stay saved on the device and sync when connectivity returns, where enabled.":"इंटरनेट न हो: उपलब्ध ऑफलाइन सुविधाएँ डिवाइस में सेव रहेंगी और कनेक्शन लौटने पर सिंक होंगी (जहाँ सुविधा सक्रिय हो)।","Rishika Mishra AI Assistant":"ऋषिका मिश्रा AI Assistant","Ask a question on any topic in Hindi or English. Rishika helps with general knowledge, learning and everyday questions.":"हिंदी या English में किसी भी विषय का सवाल पूछें। ऋषिका सामान्य ज्ञान, पढ़ाई और रोज़मर्रा के सवालों में मदद करती हैं।","Hello! I am Rishika Mishra. Ask me about any topic and I will try to explain it simply.":"नमस्ते! मैं ऋषिका मिश्रा हूँ। आप किसी भी विषय का सवाल पूछ सकते हैं—मैं आसान भाषा में समझाने की कोशिश करूँगी।","Rishika AI answers general questions and study topics. Authorised login is required for private school records.":"ऋषिका AI सामान्य सवालों और पढ़ाई के विषयों का जवाब देती है। स्कूल के निजी रिकॉर्ड के लिए अधिकृत लॉगिन आवश्यक है।","लेखाकार":"Accountant","कर्मचारी":"Staff","अभिभावक":"Parent","School. All rights reserved.":"विद्यालय. सर्वाधिकार सुरक्षित।","डिजाइन द्वारा":"Design by","Rishika AI":"ऋषिका AI","Tap the microphone to speak.":"माइक दबाकर बोलें।","AI answers may be incorrect. Authorised login is required to view private student records.":"AI उत्तर गलत हो सकते हैं। निजी छात्र रिकॉर्ड देखने के लिए अधिकृत लॉगिन आवश्यक है।","🎓 Admissions":"🎓 एडमिशन","💳 Fees":"💳 फीस","📚 Homework":"📚 होमवर्क"};
const managementTranslations={"यूजर अप्रूवल एवं अकाउंट बनाएं":"User Approval & Account Creation","यहाँ से स्वीकृत यूजर का फोन नंबर, User ID और पासवर्ड बनाएं। यूजर अपने User ID और पासवर्ड से लॉगिन कर सकेगा।":"Create an approved user's phone number, User ID and password here. The user can sign in with their User ID and password.","फीस सेटिंग एवं फीस कार्ड":"Fee Settings & Fee Cards","कक्षा के अनुसार एडमिशन फीस, मासिक फीस, वार्षिक फीस और अन्य शुल्क सेव करें। फिर बच्चे के नाम पर फीस बिल बनाएं।":"Save admission, monthly, annual and other fees by class. Then create a fee bill for a student.","पहले कक्षा और विद्यार्थी का रिकॉर्ड जोड़ें":"First add a class and student record","कक्षा सेव करें":"Save Class","कक्षा सेव हो रही है…":"Saving class…","कक्षा सेव हो गई।":"Class saved.","कक्षा सेव नहीं हुई: ":"Class could not be saved: ","कक्षा चुनें":"Select class","अभी कक्षा नहीं जोड़ी गई है।":"No classes have been added yet.","विद्यार्थी सेव करें":"Save Student","विद्यार्थी सेव हो रहा है…":"Saving student…","विद्यार्थी सेव हो गया।":"Student saved.","विद्यार्थी सेव नहीं हुआ: ":"Student could not be saved: ","अभी विद्यार्थी नहीं जोड़े गए हैं।":"No students have been added yet.","कक्षा की फीस तय करें":"Set class fees","एडमिशन फीस":"Admission Fee","मासिक फीस":"Monthly Fee","वार्षिक फीस":"Annual Fee","अन्य शुल्क":"Other Charges","कक्षा की फीस सेव करें":"Save Class Fees","कक्षा की फीस सेव हो गई।":"Class fees saved.","कक्षा फीस नहीं खुली: ":"Could not load class fees: ","बच्चे का फीस कार्ड / फीस बिल":"Student Fee Card / Fee Bill","विद्यार्थी चुनें":"Select student","फीस कार्ड / बिल बनाएं":"Create Fee Card / Bill","फीस कार्ड बनाया जा रहा है…":"Creating fee card…","बच्चे का फीस कार्ड बन गया।":"Student fee card created.","फीस कार्ड नहीं बना: ":"Could not create fee card: ","अभी कोई फीस कार्ड नहीं बना है।":"No fee cards have been created yet.","फीस कार्ड नहीं खुले: ":"Could not load fee cards: ","विज्ञापन प्रबंधन":"Advertisement Management","विज्ञापन सेव करें":"Save Advertisement","विज्ञापन सेव हो गया।":"Advertisement saved.","विज्ञापन शीर्षक":"Advertisement Title","विवरण / संदेश":"Description / Message","चित्र का HTTPS लिंक":"HTTPS image link","लिंक (वैकल्पिक)":"Link (optional)","दिखाने का क्रम":"Display order","समय (सेकंड)":"Duration (seconds)","प्रकाशित करें":"Publish","बैंक अकाउंट एवं QR प्रबंधन":"Bank Account & QR Management","यहाँ सेव किया गया सक्रिय अकाउंट अभिभावक अपने Fees सेक्शन में देख सकेंगे।":"Parents can view the active account saved here in their Fees section.","खाताधारक का नाम":"Account Holder Name","बैंक का नाम":"Bank Name","बैंक अकाउंट नंबर":"Bank Account Number","IFSC कोड":"IFSC Code","UPI ID (वैकल्पिक)":"UPI ID (optional)","QR इमेज का HTTPS लिंक (वैकल्पिक)":"QR image HTTPS link (optional)","भुगतान निर्देश":"Payment Instructions","अभिभावकों को दिखाएँ (Active)":"Show to parents (Active)","अकाउंट सेव करें":"Save Account","नया अकाउंट":"New Account","विद्यालय स्टोर प्रबंधन / School Store":"School Store Management","सामान का नाम":"Product Name","श्रेणी जैसे Uniform, Books":"Category, e.g. Uniform, Books","सामान का विवरण":"Product Description","किस कक्षा के लिए (वैकल्पिक)":"For which class (optional)","साइज (वैकल्पिक)":"Size (optional)","कीमत ₹":"Price ₹","स्टॉक मात्रा":"Stock quantity","फोटो का HTTPS लिंक":"HTTPS photo link","बिक्री के लिए उपलब्ध":"Available for sale","सामान सेव करें":"Save Product","नया सामान":"New Product","स्टोर ऑर्डर / Store Orders":"Store Orders","लॉगआउट":"Log out","प्रबंधन लॉगिन":"Management Login","लॉगिन खोलें":"Open Login","लॉगिन करें":"Sign in","पासवर्ड भूल गए? ईमेल पर रीसेट लिंक भेजें":"Forgot password? Send reset link by email","अकाउंट बनाएं और अप्रूव करें":"Create and approve account","पूरा नाम":"Full name","फोन नंबर (+91 सहित)":"Phone number (including +91)","नया User ID (4–32 अक्षर)":"New User ID (4–32 characters)","पासवर्ड (कम-से-कम 8 अक्षर)":"Password (at least 8 characters)","भूमिका चुनें":"Select role","वर्तमान स्थिति: ":"Current status: ","यह पेज अभी मॉड्यूल की जानकारी दिखाता है। वास्तविक रिकॉर्ड जोड़ने/बदलने की सुविधा तैयार और टेस्ट होने के बाद ही सक्रिय होगी।":"This page currently shows module information. Record creation and editing will be enabled after the features are built and tested.","इस सिस्टम को खोलने से क्या होगा?":"What can you do in this system?","वापस जाएँ":"Go back","उपलब्ध: सीमित कार्य":"Available: limited functions","निर्माणाधीन — अभी सक्रिय नहीं":"In development — not active yet","आपका AI सहायक":"Your AI assistant","माइक दबाकर बोलें।":"Tap the microphone to speak.","भाषा: हिंदी":"Language: Hindi","जवाब तैयार हो रहा है…":"Preparing your answer…","अभी जवाब नहीं मिला: ":"No answer yet: ","अभी AI जवाब नहीं दे पाया: ":"AI could not answer: ","जवाब मिल गया। नीचे 🔊 जवाब सुनें दबाएँ।":"Answer received. Tap 🔊 Listen to answer below.","जवाब मिल गया। अब जवाब सुनें।":"Answer received. Listen to the answer now."};
const canonicalLanguagePairs={"ऋषिका मिश्रा":"Rishika Mishra","ऋषिका मिश्रा AI":"Rishika Mishra AI","ऋषिका AI":"Rishika AI","डिजाइन द्वारा":"Design by","होम":"Home","प्रबंधन":"Management","विद्यार्थी":"Students","शिक्षक":"Teachers","फीस और खाते":"Fees & Accounts","दान / Donation":"Donation","विद्यालय स्टोर":"School Store","उपस्थिति":"Attendance","रिपोर्ट":"Reports","सहायता":"Help","मुख्य मेन्यू":"Main Menu","माँ सरस्वती":"Goddess Saraswati","विद्यालय सूचना देखें":"View School Notices","लॉगिन करें":"Sign in"};
Object.entries(canonicalLanguagePairs).forEach(([hi,en])=>{schoolHiToEn[hi]=en;schoolEnToHi[en]=hi;});
Object.entries(managementTranslations).forEach(([hi,en])=>{schoolHiToEn[hi]=en;schoolEnToHi[en]=hi;});
// Rebuild both dictionaries from a clean set of language pairs.
// Do not mutate a dictionary while iterating over it: that caused entries to
// be inserted in the opposite direction and made the language buttons invert.
const containsDevanagari=value=>/[\u0900-\u097F]/.test(String(value));
const languagePairSources=[schoolHiToEn,schoolEnToHi,managementTranslations,canonicalLanguagePairs];
const cleanHiToEn={},cleanEnToHi={};
languagePairSources.forEach(source=>Object.entries(source).forEach(([key,value])=>{
 const keyIsHindi=containsDevanagari(key),valueIsHindi=containsDevanagari(value);
 if(keyIsHindi&&!valueIsHindi){cleanHiToEn[key]=value;cleanEnToHi[value]=key;}
 else if(!keyIsHindi&&valueIsHindi){cleanEnToHi[key]=value;cleanHiToEn[value]=key;}
}));
Object.keys(schoolHiToEn).forEach(key=>delete schoolHiToEn[key]);
Object.keys(schoolEnToHi).forEach(key=>delete schoolEnToHi[key]);
Object.assign(schoolHiToEn,cleanHiToEn);
Object.assign(schoolEnToHi,cleanEnToHi);
function translateWholePage(lang){
 const map=lang==="en"?schoolHiToEn:schoolEnToHi;
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())){
  const parent=node.parentElement;
  if(!parent||parent.closest("script,style,textarea,option[data-user-value],input,select[data-dynamic-value],#ai-user-placeholder,.chat-messages .chat-user,.ai-messages .ai-user"))continue;
  if(node.__schoolLastText!==undefined&&node.nodeValue!==node.__schoolLastText)node.__schoolOriginalText=node.nodeValue;
  if(node.__schoolOriginalText===undefined)node.__schoolOriginalText=node.nodeValue;
  const original=node.__schoolOriginalText;
  const trimmed=original.trim();
  const translated=map[trimmed]??trimmed;
  if(translated!==undefined){const lead=original.match(/^\s*/)?.[0]||"";const tail=original.match(/\s*$/)?.[0]||"";const output=lead+translated+tail;if(node.nodeValue!==output)node.nodeValue=output;}
  node.__schoolLastText=node.nodeValue;
 }
 document.querySelectorAll("[placeholder],[aria-label],[title],img[alt]").forEach(el=>{
  ["placeholder","aria-label","title","alt"].forEach(attr=>{
   if(!el.hasAttribute(attr))return;
   const key="__schoolAttr_"+attr;
   if(el[key+"_last"]!==undefined&&el.getAttribute(attr)!==el[key+"_last"])el[key+"_original"]=el.getAttribute(attr);
   if(el[key+"_original"]===undefined)el[key+"_original"]=el.getAttribute(attr);
   const original=el[key+"_original"];
   el.setAttribute(attr,map[original]||original);
   el[key+"_last"]=el.getAttribute(attr);
  });
 });
 if(lang==="en"){
  document.title="Saraswati Shishu Mandir | Rasulpur, Mau";
 }else{
  document.title="सरस्वती शिशु मंदिर | रसूलपुर, मऊ";
 }
}
function setLanguage(lang){lang=lang==="en"?"en":"hi";const dict=uiText[lang]||uiText.hi;document.documentElement.lang=lang;const navLabels=lang==="en"?{home:"Home",management:"Management",students:"Students",teachers:"Teachers",fees:"Fees & Accounts",donation:"Donation",store:"School Store",attendance:"Attendance",reports:"Reports",help:"Help"}:{home:"होम",management:"प्रबंधन",students:"विद्यार्थी",teachers:"शिक्षक",fees:"फीस एवं खाते",donation:"दान",store:"विद्यालय स्टोर",attendance:"उपस्थिति",reports:"रिपोर्ट",help:"सहायता"};document.querySelectorAll(".nav-item").forEach(el=>{const label=navLabels[el.dataset.page];if(label)el.textContent=label});document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(dict[key])el.textContent=dict[key]});translateWholePage(lang);document.querySelectorAll("[data-brand-ai]").forEach(el=>el.textContent=lang==="en"?"Rishika AI":"ऋषिका AI");$("chatInput").placeholder=dict.chatPlaceholder;$("langHi").setAttribute("aria-pressed",String(lang==="hi"));$("langEn").setAttribute("aria-pressed",String(lang==="en"));localStorage.setItem("school_ui_language",lang);window.schoolAiVoiceLanguage=lang==="en"?"en-IN":"hi-IN";const voiceLangButton=document.getElementById("aiVoiceLang");if(voiceLangButton)voiceLangButton.textContent=lang==="en"?"Language: English":"भाषा: हिंदी";if(typeof syncAppBackButton==="function")syncAppBackButton();}
$("langHi").addEventListener("click",()=>setLanguage("hi"));$("langEn").addEventListener("click",()=>setLanguage("en"));
setLanguage(localStorage.getItem("school_ui_language")==="en"?"en":"hi");
const schoolLanguageObserver=new MutationObserver(()=>translateWholePage(document.documentElement.lang==="en"?"en":"hi"));
schoolLanguageObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
function assistantAnswer(question){const q=String(question||"").toLowerCase();const dict=uiText[document.documentElement.lang==="en"?"en":"hi"];if(/login|लॉग.?इन|पासवर्ड|password|id/.test(q))return dict.chatLogin;if(/fee|फीस|शुल्क|payment|भुगतान|dues|बकाया/.test(q))return dict.chatFees;if(/homework|होम.?वर्क|गृहकार्य|assignment|असाइन/.test(q))return dict.chatHomework;if(/attendance|उपस्थिति|हाजिरी/.test(q))return dict.chatAttendance;if(/result|रिजल्ट|परिणाम|marks|अंक/.test(q))return dict.chatResult;if(/teacher|शिक्षक|अध्यापक|class|कक्षा|subject|विषय/.test(q))return dict.chatTeacher;return dict.chatHuman}
let aiHistory=[];
$("chatForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const field=$("chatInput"),question=field.value.trim();
 if(!question)return;
 const box=$("chatMessages"),send=$("chatForm").querySelector('button[type="submit"]');
 const user=document.createElement("div");user.className="chat-bubble user";user.textContent=question;box.appendChild(user);
 field.value="";field.disabled=true;if(send)send.disabled=true;
 const reply=document.createElement("div");reply.className="chat-bubble bot";reply.textContent="जवाब तैयार हो रहा है…";box.appendChild(reply);box.scrollTop=box.scrollHeight;
 aiHistory.push({role:"user",content:question});
 try{
  const activePage=typeof activeSchoolPortalMode==="string"?activeSchoolPortalMode:(document.querySelector(".nav-item.active")?.dataset.page||"home");
  const roleMemory=await getRoleAIMemory(question);
  const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:aiHistory.slice(-6),preferredLanguage:localStorage.getItem("school_ui_language")==="en"?"en":"hi",pageContext:{page:activePage,visiblePageContent:"Saraswati Shishu Mandir school portal. Current portal: "+activePage+". Use only this signed-in role's authorized app records below; never infer records from another role.\n"+roleMemory}}),signal:AbortSignal.timeout(35000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"AI सेवा अभी उपलब्ध नहीं है।");
  const answer=cleanAIAnswer(data.answer);if(!answer)throw new Error("AI ने खाली जवाब दिया।");
  reply.textContent=answer;aiHistory.push({role:"assistant",content:answer});
 }catch(err){reply.textContent="अभी AI जवाब नहीं दे पाया: "+(err.message||"कृपया थोड़ी देर बाद प्रयास करें।");aiHistory.pop();}
 finally{field.disabled=false;if(send)send.disabled=false;field.focus();box.scrollTop=box.scrollHeight;}
});

// ERP navigation: module cards open descriptive detail screens.
const moduleData=[
{id:"overview",group:"management",title:"मुख्य डैशबोर्ड",en:"Main Dashboard",desc:"विद्यालय की कुल स्थिति, आज की गतिविधियाँ और जरूरी अलर्ट।",what:["कुल विद्यार्थी और स्टाफ का सारांश","आज की उपस्थिति और फीस स्थिति","नए नोटिस और जरूरी अलर्ट"],status:"डैशबोर्ड डेटा कनेक्ट होना बाकी है",img:"https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900"},
{id:"users",group:"management",title:"यूजर जोड़ें",en:"Add User",desc:"अधिकृत Management सदस्य जोड़ें और यूजर अकाउंट संभालें।",what:["Management यूजर जोड़ना","अकाउंट की स्थिति देखना","यूजर विवरण अपडेट करना"],status:"Management यूजर प्रबंधन",ready:true,img:"https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900"},
{id:"access",group:"management",title:"एक्सेस कोड",en:"Access Codes",desc:"विद्यार्थी, शिक्षक और स्टाफ के ID/Access Code जारी और अप्रूव करें।",what:["1500 विद्यार्थी कोड","100 शिक्षक और 100 स्टाफ कोड","Active / Decline और व्यक्ति विवरण"],status:"एक्सेस कोड प्रबंधन",ready:true,img:"https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=900"},
{id:"classes",group:"management",title:"कक्षा, सेक्शन एवं विषय",en:"Classes & Subjects",desc:"कक्षाएँ, सेक्शन, विषय और कक्षा-शिक्षक व्यवस्था।",what:["कक्षा और सेक्शन जोड़ना","विषय तय करना","शिक्षक को कक्षा/विषय देना"],status:"फॉर्म और डेटा कनेक्शन बाकी",img:"https://images.unsplash.com/photo-1509062522246-3755977927d7?w=900"},
{id:"students",group:"students",title:"विद्यार्थी जोड़ें",en:"Add Student",desc:"प्रत्येक विद्यार्थी का सुरक्षित प्रोफाइल और प्रवेश रिकॉर्ड।",what:["नया विद्यार्थी जोड़ना","कक्षा/सेक्शन और अभिभावक लिंक","Admission और Roll Number"],status:"विद्यार्थी प्रबंधन फॉर्म उपलब्ध",ready:true,img:"https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=900"},
{id:"books",group:"students",title:"किताब दान",en:"Book Donation",desc:"विद्यालय को किताबें दान करने का विवरण भेजें।",what:["दाता और विद्यार्थी का विवरण","किताब का नाम और संख्या","दान की स्थिति"],status:"किताब दान फॉर्म उपलब्ध",ready:true,img:"https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=900"},
{id:"contacts",group:"students",title:"स्कूल संपर्क",en:"School Contacts",desc:"विद्यालय के प्रकाशित फोन और संपर्क विवरण देखें।",what:["संपर्क व्यक्ति और विभाग","फोन और ईमेल","विद्यालय से संपर्क"],status:"प्रकाशित स्कूल संपर्क सूची",ready:true,img:"https://images.unsplash.com/photo-1521791136064-7986c2920216?w=900"},
{id:"manual",group:"students",title:"यूजर मैनुअल",en:"User Manual",desc:"ऐप के सभी जरूरी विकल्प चलाने की आसान जानकारी।",what:["लॉगिन और पोर्टल उपयोग","फीस, होमवर्क और स्टोर","सहायता और सुरक्षा निर्देश"],status:"Help / User Manual",ready:true,img:"https://images.unsplash.com/photo-1455390582262-044cdead277a?w=900"},
{id:"parents",group:"students",title:"अभिभावक पोर्टल",en:"Parent Portal",desc:"अभिभावक अपने बच्चे की जानकारी देख सकेंगे।",what:["बच्चे की उपस्थिति","होमवर्क और नोटिस","फीस और परिणाम"],status:"अभिभावक लॉगिन/लिंकिंग बाकी",img:"https://images.unsplash.com/photo-1491013516836-7db643ee125a?w=900"},
{id:"homework",group:"students",title:"होमवर्क एवं असाइनमेंट",en:"Homework & Assignments",desc:"कक्षा और विषय के अनुसार होमवर्क और नोट्स।",what:["शिक्षक होमवर्क अपलोड करें","विद्यार्थी/अभिभावक देखें","जमा करने की स्थिति ट्रैक"],status:"यूजर स्क्रीन और अपलोड फॉर्म बाकी",img:"https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=900"},
{id:"teacher",group:"teachers",title:"शिक्षक डैशबोर्ड",en:"Teacher Dashboard",desc:"शिक्षक को निर्धारित कक्षाएँ और विषय दिखेंगे।",what:["अपनी कक्षा/विषय देखना","होमवर्क और नोटिस देना","उपस्थिति और अंक दर्ज करना"],status:"शिक्षक लॉगिन और डैशबोर्ड बाकी",img:"https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=900"},
{id:"timetable",group:"teachers",title:"टाइमटेबल",en:"Class Timetable",desc:"कक्षा, विषय और शिक्षक के अनुसार समय-सारणी।",what:["पीरियड और समय सेट करना","कक्षा का टाइमटेबल देखना","बदलाव प्रकाशित करना"],status:"टाइमटेबल स्क्रीन बाकी",img:"https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=900"},
{id:"fees",group:"fees",title:"फीस एवं रसीद",en:"Fees & Receipts",desc:"फीस संरचना, भुगतान, बकाया और रसीद।",what:["विद्यार्थी की फीस तय करना","भुगतान दर्ज करना","रसीद और बकाया रिपोर्ट"],status:"कक्षा फीस, एडमिशन फीस और विद्यार्थी फीस कार्ड उपलब्ध",ready:true,img:"https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=900"},
{id:"paymentinfo",group:"fees",title:"बैंक अकाउंट एवं QR",en:"Bank Account & QR",desc:"अभिभावक स्कूल फीस जमा करने के लिए वर्तमान बैंक अकाउंट और QR देख सकते हैं।",what:["वर्तमान सक्रिय बैंक अकाउंट देखना","UPI ID और QR से भुगतान करना","भुगतान से पहले स्कूल के निर्देश पढ़ना"],status:"सक्रिय भुगतान विवरण लोड होगा",img:"https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=900",ready:true},
{id:"store",group:"store",title:"विद्यालय स्टोर",en:"School Store",desc:"यूनिफॉर्म, किताबें और अन्य सामान देखें और बच्चे के लिए ऑर्डर करें।",what:["सामान की फोटो और कीमत देखना","बच्चे के लिए सामान ऑर्डर करना","UPI/QR से भुगतान विवरण देखना"],status:"स्टोर कैटलॉग और ऑर्डर मॉड्यूल",img:"https://images.unsplash.com/photo-1544816155-12df9643f363?w=900",ready:true},
{id:"expenses",group:"fees",title:"खर्च एवं लेखा",en:"Expenses & Accounts",desc:"विद्यालय के खर्च, आय और लेखा रिकॉर्ड।",what:["खर्च की एंट्री","श्रेणी और तारीख के अनुसार रिकॉर्ड","मासिक आय-व्यय सारांश"],status:"लेखा फॉर्म और रिपोर्ट बाकी",img:"https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=900"},
{id:"salary",group:"fees",title:"वेतन एवं पेरोल",en:"Salary & Payroll",desc:"स्टाफ वेतन और भुगतान रिकॉर्ड।",what:["स्टाफ वेतन तय करना","मासिक भुगतान रिकॉर्ड","वेतन स्टेटमेंट"],status:"पेरोल स्क्रीन बाकी",img:"https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=900"},
{id:"attendance",group:"attendance",title:"विद्यार्थी उपस्थिति",en:"Student Attendance",desc:"कक्षा/सेक्शन के अनुसार दैनिक उपस्थिति।",what:["Present/Absent दर्ज करना","महीने के अनुसार रिपोर्ट","अभिभावक को सूचना"],status:"उपस्थिति स्क्रीन बाकी",img:"https://images.unsplash.com/photo-1577896851231-70ef18881754?w=900"},
{id:"staffattendance",group:"attendance",title:"शिक्षक एवं स्टाफ उपस्थिति",en:"Staff Attendance",desc:"शिक्षक और कर्मचारियों की उपस्थिति।",what:["दैनिक उपस्थिति","मासिक रिपोर्ट","वेतन से संबंधित सारांश"],status:"स्टाफ उपस्थिति स्क्रीन बाकी",img:"https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900"},
{id:"results",group:"reports",title:"परीक्षा एवं परिणाम",en:"Exams & Results",desc:"परीक्षा, विषयवार अंक और रिपोर्ट कार्ड।",what:["परीक्षा/टेस्ट बनाना","विषयवार अंक दर्ज करना","रिपोर्ट कार्ड प्रकाशित करना"],status:"परिणाम फॉर्म और प्रिंट टेम्पलेट बाकी",img:"https://images.unsplash.com/photo-1513258496099-48168024d0e5?w=900"},
{id:"notices",group:"reports",title:"नोटिस एवं घोषणाएँ",en:"Notices & Announcements",desc:"विद्यालय की सामान्य और जरूरी सूचनाएँ।",what:["नोटिस लिखना","कक्षा/सभी यूजर को भेजना","पुराने नोटिस देखना"],status:"नोटिस मैनेजमेंट स्क्रीन बाकी",img:"https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=900"},
{id:"grievance",group:"reports",title:"शिकायत एवं सुझाव",en:"Complaints & Suggestions",desc:"अभिभावक/विद्यार्थी की शिकायतों का प्रबंधन।",what:["शिकायत दर्ज करना","प्रबंधन को असाइन करना","स्थिति और जवाब अपडेट करना"],status:"शिकायत पोर्टल बाकी",img:"https://images.unsplash.com/photo-1521791136064-7986c2920216?w=900"},
{id:"tasks",group:"management",title:"टास्क / कार्य असाइनमेंट",en:"Task Assignment",desc:"Management किसी शिक्षक या कर्मचारी को काम और समय-सीमा असाइन कर सकता है।",what:["किसी सक्रिय यूजर को टास्क देना","टास्क की अंतिम तिथि तय करना","टास्क की स्थिति देखना"],status:"टास्क असाइनमेंट",ready:true,img:"https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=900"},
{id:"ads",group:"management",title:"विज्ञापन प्रबंधन",en:"Advertisement Manager",desc:"मुख्य पेज के विज्ञापन नियंत्रित करना।",what:["विज्ञापन जोड़ना/बदलना","चालू या बंद करना","क्रम और अवधि सेट करना"],status:"मौजूदा मालिक विज्ञापन पैनल उपलब्ध",img:"https://images.unsplash.com/photo-1558655146-d09347e92766?w=900",ready:true}
];
const navGroups={home:null,management:"management",students:"students",teachers:"teachers",fees:"fees",store:"store",attendance:"attendance",reports:"reports"};
const navLabels={management:"Management",students:"Students",teachers:"Teachers",fees:"Fees & Accounts",attendance:"Attendance",reports:"Reports",store:"School Store"};
async function renderDonationPage(){
 const host=$("donationPaymentOptions");
 host.innerHTML="<p>भुगतान विवरण लोड हो रहा है…</p>";
 const {data,error}=await client.from("school_payment_accounts").select("account_holder,upi_holder_name,bank_name,account_number,ifsc_code,upi_id,qr_image_url,payment_instructions").eq("is_active",true).eq("account_purpose","donation").order("updated_at",{ascending:false});
 if(error){host.textContent="भुगतान विवरण अभी उपलब्ध नहीं हैं। विद्यालय प्रबंधन से संपर्क करें।";return}
 if(!data?.length){host.textContent="विद्यालय ने अभी दान के लिए बैंक/UPI विवरण प्रकाशित नहीं किए हैं।";return}
 host.innerHTML=data.map(a=>`<article class="payment-public-card"><h3>🏦 ${escapeHtml(a.bank_name||"विद्यालय बैंक खाता")}</h3><p><b>खाताधारक का नाम:</b> ${escapeHtml(a.account_holder)}</p><p><b>बैंक अकाउंट नंबर:</b> <span class="account-number">${escapeHtml(a.account_number)}</span></p><p><b>IFSC कोड:</b> ${escapeHtml(a.ifsc_code||"—")}</p><p><b>UPI ID:</b> <span class="account-number">${escapeHtml(a.upi_id||"—")}</span></p>${a.qr_image_url?`<h4>दान QR कोड</h4><img class="payment-qr" src="${escapeAttr(a.qr_image_url)}" alt="विद्यालय दान QR कोड" loading="lazy">`:""}${a.upi_id?`<p><a class="primary donation-pay" href="upi://pay?pa=${encodeURIComponent(a.upi_id)}&pn=${encodeURIComponent(a.upi_holder_name||a.account_holder||"Saraswati Shishu Mandir")}&cu=INR">UPI ऐप से भुगतान करें</a></p>`:""}<p>${escapeHtml(a.payment_instructions||"दान करने से पहले प्राप्तकर्ता का नाम, बैंक विवरण और राशि की पुष्टि करें।")}</p><div class="donation-upi-link" data-upi="${escapeAttr(a.upi_id||"")}" data-holder="${escapeAttr(a.upi_holder_name||a.account_holder)}"></div></article>`).join("");
}
$("donationPurpose")?.addEventListener("change",()=>{const wrap=$("donationOtherPurposeWrap"),field=$("donationOtherPurpose");if(!wrap||!field)return;const custom=$("donationPurpose").value==="अन्य";wrap.classList.toggle("hidden",!custom);field.required=custom;if(!custom)field.value=""});
$("donationForm")?.addEventListener("submit",async e=>{
 e.preventDefault();
 const amount=Number($("donationAmount").value),name=$("donorName").value.trim();let purpose=$("donationPurpose").value;if(purpose==="अन्य"){purpose=$("donationOtherPurpose")?.value.trim()||"";if(!purpose){$("donationStatus").textContent="कृपया दान का विशेष उद्देश्य लिखें।";return}}
 if(!Number.isFinite(amount)||amount<1){$("donationStatus").textContent="कृपया सही राशि भरें।";return}
 const phone=$("donorPhone")?.value.trim()||null;
 $("donationStatus").textContent="दान अनुरोध सेव हो रहा है…";
 const {data:{session:donorSession}}=await client.auth.getSession();const {data:donation,error:saveError}=await client.from("school_donations").insert({donor_name:name||"गुमनाम दानदाता",donor_phone:phone,purpose,amount,payment_status:"pending",payment_method:"UPI",donor_user_id:donorSession?.user?.id||null}).select("id,donation_tracking_token").single();
 if(saveError){$("donationStatus").textContent="दान अनुरोध सेव नहीं हुआ: "+(saveError.message||"कृपया दोबारा प्रयास करें");return}
 const links=$("donationPaymentOptions").querySelectorAll(".donation-upi-link");let count=0;
 links.forEach(el=>{
  const upi=el.dataset.upi;if(!upi)return;
  const params=new URLSearchParams({pa:upi,pn:el.dataset.holder||"Saraswati Shishu Mandir",am:amount.toFixed(2),cu:"INR",tn:"Donation - "+purpose+" - Ref "+donation.id.slice(0,8)});
  const a=document.createElement("a");a.className="primary donation-pay";a.href="upi://pay?"+params.toString();a.textContent="₹"+amount+" दान करें (UPI ऐप)";a.target="_blank";el.replaceChildren(a);count++;
 });
 $("donationStatus").textContent=count?"दान अनुरोध दर्ज हो गया है। अब UPI लिंक/QR से भुगतान करें। भुगतान की पुष्टि विद्यालय प्रबंधन करेगा।":"दान अनुरोध दर्ज हो गया है, लेकिन UPI ID नहीं मिली। बैंक/QR विवरण से भुगतान करें और प्रबंधन से पुष्टि कराएँ।";
 const trackingPanel=$("donationTrackingPanel");if(trackingPanel&&donation.donation_tracking_token){trackingPanel.classList.remove("hidden");trackingPanel.dataset.token=donation.donation_tracking_token;$("donationTrackingLink").value=location.origin+location.pathname+"?donation_status="+donation.donation_tracking_token;$("donationReferenceForm").classList.remove("hidden");$("donationReferenceStatus").textContent="UPI भुगतान के बाद UTR जमा करें। जमा करने के बाद 4 घंटे के भीतर Management बैंक में मिलान करके पुष्टि करेगा।";loadDonationStatus(donation.donation_tracking_token);}
});
async function loadDonationStatus(token){
 const host=$("donationStatusCard");if(!host||!client||!token)return;
 host.classList.remove("hidden");host.textContent="डोनेशन की स्थिति जाँची जा रही है…";
 const {data,error}=await client.rpc("get_school_donation_status",{p_token:token});
 const d=Array.isArray(data)?data[0]:data;
 if(error||!d){host.textContent="डोनेशन की स्थिति नहीं मिली। सुरक्षित लिंक सही होने की पुष्टि करें।";return}
 const verified=d.payment_status==="verified";
 host.replaceChildren();
 const card=document.createElement("article");card.className="admin-record";
 const title=document.createElement("b");title.textContent="डोनेशन स्थिति: "+(verified?"Confirmed / Verified":d.payment_status||"Pending");card.append(title);
 const details=document.createElement("p");details.textContent="राशि: ₹"+Number(d.amount||0).toLocaleString("en-IN")+" · उद्देश्य: "+(d.purpose||"");card.append(details);
 if(d.transaction_reference){const ref=document.createElement("p");ref.textContent="UTR: "+d.transaction_reference;card.append(ref)}
 const deadline=document.createElement("p");deadline.textContent=d.confirmation_deadline_at?"पुष्टि की समय-सीमा: "+new Date(d.confirmation_deadline_at).toLocaleString("en-IN"):"UTR जमा करने के बाद 4 घंटे के भीतर बैंक मिलान/पुष्टि होगी।";card.append(deadline);
 if(verified){
  const receipt=document.createElement("p");receipt.textContent="डोनेशन रसीद संख्या: "+(d.receipt_no||"");card.append(receipt);
  const print=document.createElement("button");print.type="button";print.className="primary";print.textContent="रसीद प्रिंट / PDF";
  print.addEventListener("click",()=>{const w=window.open("","_blank","width=700,height=700");if(!w){alert("रसीद प्रिंट करने के लिए पॉप-अप अनुमति दें।");return}w.document.body.textContent=["सरस्वती शिशु मंदिर","रसूलपुर, मऊ, उत्तर प्रदेश","डोनेशन रसीद / Donation Receipt","रसीद संख्या: "+(d.receipt_no||""),"दानदाता: "+(d.donor_name||"गुमनाम दानदाता"),"दान राशि: ₹"+Number(d.amount||0).toLocaleString("en-IN"),"उद्देश्य: "+(d.purpose||""),"Transaction/UTR: "+(d.transaction_reference||""),"पुष्टि दिनांक: "+(d.verified_at?new Date(d.verified_at).toLocaleString("en-IN"):""),"यह रसीद भुगतान की पुष्टि के बाद जारी की गई है।","विद्यालय मुहर / प्रबंधन"].join("\n");w.document.body.style.cssText="font:16px Arial,sans-serif;white-space:pre-wrap;padding:32px;line-height:2";w.print()});
  card.append(print);
 }else{
  const pending=document.createElement("p");pending.textContent="रसीद केवल Management द्वारा बैंक भुगतान Confirm करने के बाद जारी होगी।";card.append(pending);
 }
 host.append(card);
}
$("donationReferenceForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const token=$("donationTrackingPanel")?.dataset.token||new URLSearchParams(location.search).get("donation_status"),ref=$("donationTransactionReference")?.value.trim();
 if(!token||!ref){$("donationReferenceStatus").textContent="UTR / Transaction ID भरें।";return}
 const {data,error}=await client.rpc("submit_school_donation_reference",{p_token:token,p_reference:ref});
 if(error||data!==true){$("donationReferenceStatus").textContent="UTR सेव नहीं हुआ। कृपया Management से संपर्क करें।";return}
 $("donationReferenceStatus").textContent="UTR सेव हो गया। Management 4 घंटे के भीतर बैंक में मिलान करके Confirm करेगा।";loadDonationStatus(token)
});
$("uploadDonationProof")?.addEventListener("click",async()=>{const token=$("donationTrackingPanel")?.dataset.token||new URLSearchParams(location.search).get("donation_status"),file=$("donationPaymentProof")?.files?.[0],status=$("donationReferenceStatus"),button=$("uploadDonationProof");if(!token){status.textContent="पहले डोनेशन अनुरोध सेव करें।";return}if(!file){status.textContent="गैलरी या Files से स्क्रीनशॉट / रसीद चुनें।";return}if(!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type)||file.size>5*1024*1024){status.textContent="केवल JPG, PNG, WEBP या PDF, अधिकतम 5 MB।";return}button.disabled=true;status.textContent="रसीद अपलोड हो रही है…";const ext=file.type==="application/pdf"?"pdf":file.type.split("/")[1].replace("jpeg","jpg"),path="donation/"+token+"/"+crypto.randomUUID()+"."+ext;const {error:uploadError}=await client.storage.from("payment-proofs").upload(path,file,{contentType:file.type,upsert:false});if(uploadError){status.textContent="अपलोड नहीं हुआ: "+uploadError.message;button.disabled=false;return}const {data,error}=await client.rpc("submit_school_donation_proof",{p_token:token,p_path:path});if(error||data!==true){status.textContent="रसीद अनुरोध से लिंक नहीं हुई। Management से संपर्क करें।";button.disabled=false;return}status.textContent="रसीद सुरक्षित जमा हो गई। Management बैंक मिलान के बाद पुष्टि करेगा।";$("donationPaymentProof").value="";button.disabled=false;loadDonationStatus(token)});
$("copyDonationTrackingLink")?.addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText($("donationTrackingLink").value);$("donationReferenceStatus").textContent="स्थिति लिंक कॉपी हो गया।"}
 catch{$("donationReferenceStatus").textContent="लिंक को कॉपी करके सुरक्षित रखें।"}
});
const donationStatusToken=new URLSearchParams(location.search).get("donation_status");
if(donationStatusToken){$("donationPage")?.classList.remove("hidden");loadDonationStatus(donationStatusToken)}

async function loadSchoolDonationsAdmin(){
 const host=$("schoolDonationsAdminList");if(!host||!client)return;host.textContent="दान रिकॉर्ड लोड हो रहे हैं…";
 const {data,error}=await client.from("school_donations").select("id,donor_name,donor_phone,purpose,amount,payment_method,transaction_reference,payment_status,receipt_no,created_at,payment_submitted_at,confirmation_deadline_at").order("created_at",{ascending:false}).limit(200);
 if(error){host.textContent="दान रिकॉर्ड नहीं खुला: "+error.message;return}
 host.innerHTML=(data||[]).map(x=>'<article class="admin-record donation-admin-record"><b>'+escapeHtml(x.donor_name||"गुमनाम दानदाता")+' · ₹'+Number(x.amount||0).toLocaleString("en-IN")+'</b><small>'+escapeHtml(x.purpose||"विद्यालय सहयोग")+' · '+escapeHtml(x.payment_status||"pending")+' · '+escapeHtml(x.payment_method||"UPI")+' · '+escapeHtml(x.created_at?new Date(x.created_at).toLocaleDateString("en-IN"):"")+(x.confirmation_deadline_at?" · पुष्टि की समय-सीमा: "+new Date(x.confirmation_deadline_at).toLocaleString("en-IN"):" · UTR जमा करने पर 4 घंटे की समय-सीमा शुरू होगी")+(x.transaction_reference?" · Ref: "+escapeHtml(x.transaction_reference):"")+(x.receipt_no?" · Receipt: "+escapeHtml(x.receipt_no):"")+'</small>'+(x.payment_status==="pending"?'<label>Transaction Ref (यदि उपलब्ध)<input data-donation-ref="'+escapeAttr(x.id)+'" maxlength="120" placeholder="UTR / Reference"></label><button type="button" class="primary" data-donation-verify="'+escapeAttr(x.id)+'">भुगतान जाँचकर Verified करें</button>':"")+'</article>').join("")||"अभी कोई दान रिकॉर्ड नहीं है।";
 host.querySelectorAll("[data-donation-verify]").forEach(b=>b.addEventListener("click",async()=>{const id=b.dataset.donationVerify,ref=host.querySelector('[data-donation-ref="'+id+'"]')?.value.trim()||null;if(!confirm("क्या आपने बैंक/UPI में भुगतान जाँच लिया है और इसे Verified करना चाहते हैं?"))return;const {data:{session}}=await client.auth.getSession();const {error}=await client.from("school_donations").update({payment_status:"verified",transaction_reference:ref,verified_by:session?.user?.id||null}).eq("id",id);if(error){alert("Verified नहीं हुआ: "+error.message);return}loadSchoolDonationsAdmin()}));
}

async function loadSchoolGalleryAdmin(){
 const host=$("schoolGalleryAdminList");if(!host||!client)return;host.textContent="पोस्ट लोड हो रही हैं…";
 const {data,error}=await client.from("school_gallery").select("id,title,description,image_path,image_type,media_kind,is_published,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){host.textContent="गैलरी लोड नहीं हुई: "+error.message;return}
 host.innerHTML=(data||[]).map(x=>{const url=client.storage.from("school-gallery").getPublicUrl(x.image_path).data.publicUrl;const preview=x.media_kind==="pdf"?'<div class="gallery-admin-pdf">📄 PDF</div>':'<img src="'+escapeAttr(url)+'" alt="'+escapeAttr(x.title||"विद्यालय फोटो")+'">';return '<article class="gallery-admin-item">'+preview+'<div><b>'+escapeHtml(x.title||"विद्यालय पोस्ट")+'</b><small>'+(x.media_kind==="pdf"?"PDF दस्तावेज़":"फोटो")+' · '+(x.is_published?"Published":"Hidden")+'</small><p>'+escapeHtml(x.description||"")+'</p><button type="button" class="outline" data-gallery-delete="'+escapeAttr(x.id)+'" data-gallery-path="'+escapeAttr(x.image_path)+'">पोस्ट हटाएँ</button></div></article>'}).join("")||"अभी कोई पोस्ट अपलोड नहीं है।";
 host.querySelectorAll("[data-gallery-delete]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("क्या यह पोस्ट और फ़ाइल हटानी है?"))return;const {error:de}=await client.from("school_gallery").delete().eq("id",b.dataset.galleryDelete);if(de){alert("पोस्ट नहीं हटाई: "+de.message);return}await client.storage.from("school-gallery").remove([b.dataset.galleryPath]);loadSchoolGalleryAdmin();loadSchoolGalleryPublic()}));
}
async function loadSchoolGalleryPublic(){
 const host=$("schoolGalleryPublicGrid");if(!host||!client)return;
 const {data,error}=await client.from("school_gallery").select("title,description,image_path,image_type,media_kind,created_at").eq("is_published",true).order("created_at",{ascending:false}).limit(100);
 if(error){host.innerHTML='<p class="gallery-empty">गैलरी अभी लोड नहीं हो सकी। इंटरनेट चालू करके दोबारा खोलें।</p>';return}
 const rows=data||[];$("schoolGalleryPostCount").textContent=rows.length+" पोस्ट";
 host.innerHTML=rows.map(x=>{const url=client.storage.from("school-gallery").getPublicUrl(x.image_path).data.publicUrl;const media=x.media_kind==="pdf"?'<div class="school-gallery-pdf"><span>📄</span><b>PDF दस्तावेज़</b><a class="primary" href="'+escapeAttr(url)+'" target="_blank" rel="noopener">PDF खोलें</a></div>':'<img src="'+escapeAttr(url)+'" alt="'+escapeAttr(x.title||"विद्यालय गतिविधि")+'" loading="lazy">';return '<article class="school-gallery-card">'+media+'<div class="school-gallery-card-copy"><time>'+escapeHtml(x.created_at?new Date(x.created_at).toLocaleDateString("hi-IN"):"")+'</time><h3>'+escapeHtml(x.title||"विद्यालय गतिविधि")+'</h3><p>'+escapeHtml(x.description||"")+'</p></div></article>'}).join("")||'<p class="gallery-empty">विद्यालय की पहली फोटो, उपलब्धि या सूचना यहाँ प्रकाशित होगी।</p>';
}

async function uploadSchoolGalleryPost(form){
 const status=$("schoolGalleryPostStatus"),title=$("schoolGalleryPostTitle").value.trim(),description=$("schoolGalleryPostDescription").value.trim(),file=$("schoolGalleryPostFile").files?.[0];
 const wordCount=description?description.split(/\s+/).filter(Boolean).length:0;
 if(!title||!description||wordCount<1||wordCount>500){status.textContent="शीर्षक और 1 से 500 शब्द तक विवरण भरें।";return}
 if(!file){status.textContent="फोटो या PDF चुनें।";return}
 const imageTypes=["image/jpeg","image/png","image/webp"],isImage=imageTypes.includes(file.type),isPdf=file.type==="application/pdf";
 if((!isImage&&!isPdf)||file.size>15*1024*1024){status.textContent="JPG/PNG/WEBP फोटो या PDF, अधिकतम 15 MB चुनें।";return}
 const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="Management login जरूरी है।";return}
 status.textContent="फाइल अपलोड हो रही है…";
 const safe=file.name.replace(/[^A-Za-z0-9._-]/g,"_").slice(-90)||"school-gallery-file",path="gallery/"+session.user.id+"/"+Date.now()+"_"+safe;
 const upload=await client.storage.from("school-gallery").upload(path,file,{contentType:file.type,upsert:false});
 if(upload.error){status.textContent="अपलोड नहीं हुआ: "+upload.error.message;return}
 const saved=await client.from("school_gallery").insert({title,description,image_path:path,image_type:"gallery",media_kind:isPdf?"pdf":"image",is_published:true,uploaded_by:session.user.id});
 if(saved.error){await client.storage.from("school-gallery").remove([path]);status.textContent="पोस्ट सेव नहीं हुई: "+saved.error.message;return}
 status.textContent="पोस्ट प्रकाशित हो गई। School Gallery में दिखाई दे रही है।";form.reset();$("schoolGalleryWordCount").textContent="0 / 500 शब्द";loadSchoolGalleryAdmin();loadSchoolGalleryPublic();
}
const galleryDescription=$("schoolGalleryPostDescription");
galleryDescription?.addEventListener("input",()=>{const count=galleryDescription.value.trim()?galleryDescription.value.trim().split(/\s+/).filter(Boolean).length:0;$("schoolGalleryWordCount").textContent=count+" / 500 शब्द";$("schoolGalleryWordCount").style.color=count>500?"#b42318":""});
$("schoolGalleryPostForm")?.addEventListener("submit",e=>{e.preventDefault();uploadSchoolGalleryPost(e.currentTarget)});
function ensureAppBackButton(){
 let b=$("appBackButton");if(b)return b;
 b=document.createElement("button");b.id="appBackButton";b.type="button";b.className="outline";b.textContent="← Back";
 b.setAttribute("aria-label","पिछले पेज पर वापस जाएँ");
 b.style.cssText="position:fixed;top:max(12px,env(safe-area-inset-top));left:12px;z-index:2147483000;border-radius:999px;padding:10px 16px;background:#fff;color:#17324d;border:1px solid #cbd5e1;box-shadow:0 4px 16px rgba(0,0,0,.16);font-weight:700";
 b.hidden=true;
 b.addEventListener("click",async()=>{
  if($("loginDialog")?.open){$("loginDialog").close();syncAppBackButton();return}
  if($("resetDialog")?.open){$("resetDialog").close();syncAppBackButton();return}
  if($("moduleDetail")&&!$("moduleDetail").classList.contains("hidden")){closeModule();return}
  if($("roleDashboard")&&!$("roleDashboard").classList.contains("hidden")){await client?.auth.signOut();showPortal("home");return}
  if($("adminPanel")&&!$("adminPanel").classList.contains("hidden")){
   const innerBack=$("managementFocusBack");if(innerBack&&!innerBack.hidden){innerBack.click();return}
   showPortal("home");return;
  }
  if(portalMode){location.href="/";return}
  showPortal("home");
 });
 document.body.append(b);return b;
}
function syncAppBackButton(){
 const b=ensureAppBackButton();
 const visible=id=>!!$(id)&&!$(id).classList.contains("hidden");
 const dialogOpen=!!$("loginDialog")?.open||!!$("resetDialog")?.open;
 b.textContent=document.documentElement.lang==="en"?"← Back":"← वापस";
 b.setAttribute("aria-label",document.documentElement.lang==="en"?"Go back":"पिछले पेज पर वापस जाएँ");
 b.inert=false;b.removeAttribute("inert");
 const shouldShow=dialogOpen||visible("roleDashboard")||visible("adminPanel")||visible("donationPage")||visible("schoolGalleryPublic")||visible("helpPortal")||visible("modulePortal")||visible("moduleDetail")||!!portalMode;
 const moduleDetailOpen=visible("moduleDetail");
 b.hidden=moduleDetailOpen||!shouldShow;
 if(!moduleDetailOpen&&shouldShow){b.removeAttribute("hidden");b.style.setProperty("display","inline-flex","important")}else{b.style.removeProperty("display")}
}
function showPortal(page){
 closeModule();
 const mainNav=document.querySelector(".main-nav");if(mainNav){mainNav.hidden=false;mainNav.style.removeProperty("display")}
 document.body.classList.remove("authenticated-workspace","role-portal-mode");
 delete document.body.dataset.authWorkspace;delete document.body.dataset.portalMode;
 document.querySelectorAll("main>*").forEach(el=>{el.inert=false;el.removeAttribute("aria-hidden")});
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 const home=page==="home",donation=page==="donation",schoolGallery=page==="schoolGallery";
 document.body.classList.toggle("portal-app-mode",home);
 $("donationPage")?.classList.toggle("hidden",!donation);
 $("schoolGalleryPublic")?.classList.toggle("hidden",!schoolGallery);
 $("heroSection")?.classList.toggle("hidden",schoolGallery);
 $("schoolApps")?.classList.toggle("hidden",schoolGallery);
 $("modulePortal").classList.toggle("hidden",home||page==="help"||schoolGallery);
 $("helpPortal").classList.toggle("hidden",page!=="help");
 ["adsSection","notices","help","assistant","adminPanel","roleDashboard"].forEach(id=>{const el=$(id);if(el)el.classList.add("hidden")});
 if(home){document.body.classList.remove("app-shell-mode");$("adsSection").classList.remove("hidden");$("notices").classList.remove("hidden");$("help").classList.add("hidden")}
 if(schoolGallery){loadSchoolGalleryPublic();$("schoolGalleryPublic").scrollIntoView({behavior:"auto",block:"start"});syncAppBackButton();return}
 if(page==="help"){renderHelpOptions();$("helpPortal").scrollIntoView({behavior:"smooth"});syncAppBackButton();return}
 if(donation){renderDonationPage();$("donationPage").scrollIntoView({behavior:"smooth"});syncAppBackButton();return}
 if(!home){$("portalTitle").textContent=navLabels[page]||"School Systems";$("portalIntro").textContent="किसी सिस्टम पर टैप करें। उसकी जानकारी, उपयोग और उपलब्धता खुलेगी।";renderModules(moduleData.filter(m=>m.group===navGroups[page]));$("modulePortal").scrollIntoView({behavior:"smooth"})}
 syncAppBackButton();
}
moduleData.forEach(m=>{if(m.en){schoolHiToEn[m.title]=m.en;schoolEnToHi[m.en]=m.title;}});
function renderModules(items){
 const grid=$("moduleGrid");grid.innerHTML="";
 const english=document.documentElement.lang==="en";
 const icons={overview:"🏠",users:"🛡️",classes:"🏫",students:"🎓",parents:"👨‍👩‍👧",homework:"📚",teacher:"👩‍🏫",timetable:"🗓️",fees:"💳",paymentinfo:"🏦",store:"🛍️",expenses:"🧾",salary:"💼",attendance:"✅",staffattendance:"🕘",results:"📊",notices:"📢",grievance:"💬",ads:"📣"};
 items.forEach(m=>{
  const b=document.createElement("button");b.type="button";b.className="module-card";b.dataset.module=m.id;
  const icon=document.createElement("span");icon.className="module-app-icon";icon.setAttribute("aria-hidden","true");icon.textContent=icons[m.id]||"📱";
  const h=document.createElement("strong");h.textContent=english?(m.en||m.title):m.title;
  b.append(icon,h);grid.append(b);
 });
}
let activeModuleId=null, moduleReturnFocus=null, moduleScrollY=0, moduleInertSnapshot=[];
function isolateModuleDialog(){
 moduleInertSnapshot=[];
 const main=document.querySelector("main");
 [...document.body.children].forEach(el=>{if(el!==main&&el.id!=="appBackButton"){moduleInertSnapshot.push([el,el.inert]);el.inert=true}});
 if(main)[...main.children].forEach(el=>{if(el!==$("moduleDetail")){moduleInertSnapshot.push([el,el.inert]);el.inert=true}});
 document.body.classList.add("module-dialog-open");
}
function restoreModuleDialog(){
 moduleInertSnapshot.forEach(([el,wasInert])=>{el.inert=wasInert});moduleInertSnapshot=[];
 document.body.classList.remove("module-dialog-open");
}
function openModule(id){
 const m=moduleData.find(x=>x.id===id);if(!m)return;
 const detail=$("moduleDetail");
 const wasOpen=activeModuleId!==null;
 if(!wasOpen){moduleReturnFocus=document.activeElement;moduleScrollY=window.scrollY}
 activeModuleId=id;
 if(detail){detail.dataset.activeModule=id;detail.classList.remove("hidden");detail.setAttribute("aria-hidden","false");if(!wasOpen)isolateModuleDialog()}syncAppBackButton();
 const host=$("detailContent");host.innerHTML="";
 const english=document.documentElement.lang==="en";
 const addText=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;host.append(el);return el};
 addText("span","SCHOOL ERP MODULE").className="eyebrow";
 addText("h2",english?(m.en||m.title):m.title);
 addText("p",english?(schoolHiToEn[m.desc]||m.desc):m.desc);
 addText("h3",english?"Choose login / action":"लॉगिन या काम चुनें");
 const ul=document.createElement("ul");m.what.forEach(x=>{const li=document.createElement("li");li.textContent=english?(schoolHiToEn[x]||x):x;ul.append(li)});host.append(ul);
 const status=document.createElement("p");status.className="module-status";status.textContent=m.ready?(english?"Connected module. Open the relevant screen below.":"यह मॉड्यूल जुड़ा हुआ है। नीचे सही विकल्प खोलें।"):(english?"Some functions in this module are still being connected.":"इस मॉड्यूल के कुछ काम अभी जोड़े जाने बाकी हैं।");host.append(status);
 const actions=document.createElement("div");actions.className="module-actions";actions.style.cssText="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px";
 const button=(label,fn,kind="primary")=>{const b=document.createElement("button");b.type="button";b.className=kind;b.textContent=label;b.addEventListener("click",fn);actions.append(b)};
 const mgmt=(target=id)=>{if(activeSchoolPortalMode==="management")button(english?"Management Login":"मैनेजमेंट लॉगिन",()=>openAdmin(target));};
 const role=(r,label,target=id)=>{const allowed=activeSchoolPortalMode==="management"?[]:activeSchoolPortalMode==="family"?["parent","student"]:["teacher","staff"];if(!allowed.includes(r))return;const loginRole=activeSchoolPortalMode==="family"?"family":r;button(label||(activeSchoolPortalMode==="family"?"अभिभावक + छात्र लॉगिन":({teacher:"शिक्षक लॉगिन",staff:"स्टाफ लॉगिन",student:"विद्यार्थी लॉगिन",parent:"अभिभावक लॉगिन"}[r])),()=>openRoleLogin(loginRole,target));};
 switch(id){
  case "tasks": mgmt("tasks"); break;
  case "access": mgmt("access"); break;
  case "salary": mgmt("salary");role("teacher",english?"Teacher Login":"शिक्षक लॉगिन");role("staff",english?"Staff Login":"स्टाफ लॉगिन");break;
  case "books": role("parent",english?"Parent + Student Login":"अभिभावक + छात्र लॉगिन");mgmt("books");break;
  case "contacts": if(activeSchoolPortalMode==="management")mgmt("contacts");else{const list=document.createElement("div");list.textContent="स्कूल संपर्क लोड हो रहे हैं…";host.append(list);client.from("school_contacts").select("contact_name,contact_role,phone,email,details").eq("is_active",true).order("contact_name").limit(100).then(({data,error})=>{list.innerHTML=error?"संपर्क सूची नहीं खुली।":(data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.contact_name)+'</b><small>'+escapeHtml(x.contact_role||"विद्यालय संपर्क")+'</small><p>'+escapeHtml(x.details||"")+'</p><p>'+(x.phone?'<a href="tel:'+escapeAttr(x.phone)+'">'+escapeHtml(x.phone)+'</a> ':"")+(x.email?'<a href="mailto:'+escapeAttr(x.email)+'">'+escapeHtml(x.email)+'</a>':"")+'</p></article>').join("")||"विद्यालय ने अभी संपर्क विवरण प्रकाशित नहीं किए हैं।"});}break;
  case "manual": if(activeSchoolPortalMode==="management")mgmt("manual");else button(english?"Open User Manual":"यूजर मैनुअल खोलें",()=>showPortal("help"));break;
  case "teacher": role("teacher",english?"Teacher Login":"शिक्षक लॉगिन"); break;
  case "parents": role("parent",english?"Parent Login":"अभिभावक लॉगिन"); break;
  case "homework": role("teacher",english?"Teacher: Assign homework":"शिक्षक लॉगिन: होमवर्क दें");role("student",english?"Student: View homework":"विद्यार्थी लॉगिन: होमवर्क देखें");role("parent",english?"Parent: View child's homework":"अभिभावक लॉगिन: बच्चे का होमवर्क");break;
  case "students": mgmt("students");role("student",english?"Student Login":"विद्यार्थी लॉगिन");break;
  case "timetable": mgmt("timetable");role("teacher",english?"Teacher Login":"शिक्षक लॉगिन");break;
  case "fees": mgmt("fees");role("parent",english?"Parent: View fees":"अभिभावक लॉगिन: फीस देखें");break;
  case "paymentinfo": mgmt("paymentinfo");role("parent",english?"Parent: Payment details":"अभिभावक लॉगिन: भुगतान विवरण");break;
  case "store": button(english?"Open School Store":"स्कूल स्टोर खोलें",async()=>{closeModule();await openStorePage();$("moduleDetail").classList.remove("hidden")});role("parent",english?"Parent Login to order":"ऑर्डर के लिए अभिभावक लॉगिन");mgmt("store");break;
  case "attendance": mgmt("attendance");role("teacher",english?"Teacher Login":"शिक्षक लॉगिन");role("staff",english?"Staff Login":"स्टाफ लॉगिन");role("student",english?"Student Login":"विद्यार्थी लॉगिन");break;
  case "staffattendance": mgmt("staffattendance");role("teacher",english?"Teacher Login":"शिक्षक लॉगिन");role("staff",english?"Staff Login":"स्टाफ लॉगिन");break;
  case "results": mgmt("results");role("student",english?"Student: View result":"विद्यार्थी लॉगिन: परिणाम देखें");role("parent",english?"Parent: View result":"अभिभावक लॉगिन: परिणाम देखें");break;
  case "notices": mgmt("notices");role("student",english?"Parent + Student Login":"अभिभावक + छात्र लॉगिन");role("teacher",english?"Teacher Login":"शिक्षक लॉगिन");role("staff",english?"Staff Login":"स्टाफ लॉगिन");break;
  case "grievance": mgmt("grievance");role("parent",english?"Parent + Student: Submit issue":"अभिभावक + छात्र लॉगिन: शिकायत दें");role("teacher",english?"Teacher Login":"शिक्षक लॉगिन");role("staff",english?"Staff Login":"स्टाफ लॉगिन");break;
  default: if(activeSchoolPortalMode==="management")mgmt(id);else if(activeSchoolPortalMode==="teacherstaff")role("teacher",english?"Teacher / Staff Login":"शिक्षक / स्टाफ लॉगिन");else {role("parent",english?"Parent Login":"अभिभावक लॉगिन");role("student",english?"Student Login":"विद्यार्थी लॉगिन");}
 }
 host.append(actions);
 const back=document.createElement("button");back.type="button";back.className="outline detail-bottom-back";back.textContent=english?"← Back":"← वापस";back.setAttribute("aria-label",english?"Go back":"पिछले पेज पर वापस जाएँ");back.addEventListener("click",closeModule);host.append(back);
}
function closeModule(){
 const detail=$("moduleDetail");
 if(detail){detail.classList.add("hidden");detail.setAttribute("aria-hidden","true");delete detail.dataset.activeModule}
 activeModuleId=null;restoreModuleDialog();
 if(moduleReturnFocus&&moduleReturnFocus.isConnected){moduleReturnFocus.focus({preventScroll:true})}
 moduleReturnFocus=null;window.scrollTo({top:moduleScrollY,behavior:"auto"});syncAppBackButton();
}
document.addEventListener("keydown",e=>{
 const detail=$("moduleDetail");if(!detail||detail.classList.contains("hidden"))return;
 if(e.key==="Escape"){e.preventDefault();closeModule();return}
 if(e.key!=="Tab")return;
 const focusables=[...detail.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.offsetParent!==null);
 if(!focusables.length){e.preventDefault();detail.focus();return}
 const first=focusables[0],last=focusables[focusables.length-1];
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
const helpItems=[
{id:"manual",title:"पूरा User Manual",en:"Complete User Manual",desc:"सभी यूजर के लिए चरण-दर-चरण गाइड।",body:"पहले अपनी भूमिका चुनें। विद्यालय द्वारा जारी ID और पासवर्ड से लॉगिन करें। लॉगिन के बाद केवल आपकी अनुमति वाले मेन्यू दिखने चाहिए। किसी जानकारी में गलती हो तो विद्यालय कार्यालय से संपर्क करें।"},
{id:"ownerhelp",title:"Owner / मालिक गाइड",en:"Owner Guide",desc:"यूजर, कक्षाएँ, सेटिंग और विज्ञापन।",body:"मालिक यूजर अकाउंट, कक्षा, विषय, स्टाफ भूमिका, विज्ञापन और रिपोर्ट नियंत्रित करेगा। अकाउंट प्रबंधन सुविधा सुरक्षित रूप से तैयार होने के बाद लाइव होगी।"},
{id:"teacherhelp",title:"Teacher / शिक्षक गाइड",en:"Teacher Guide",desc:"उपस्थिति, होमवर्क, नोटिस और अंक।",body:"शिक्षक अपने अधिकृत अकाउंट से प्रवेश करें। निर्धारित कक्षा और विषय चुनें। फिर होमवर्क, नोटिस, उपस्थिति और अंक विकल्प उपयोग करें।"},
{id:"studenthelp",title:"Student / विद्यार्थी गाइड",en:"Student Guide",desc:"होमवर्क, टाइमटेबल, नोटिस और रिजल्ट।",body:"विद्यार्थी अपनी ID से लॉगिन करके होमवर्क, विषय, टाइमटेबल, नोटिस और प्रकाशित परिणाम देख सकेगा।"},
{id:"parenthelp",title:"Parent / अभिभावक गाइड",en:"Parent Guide",desc:"बच्चे की फीस, उपस्थिति और पढ़ाई।",body:"अभिभावक अपने खाते से जुड़े बच्चे की फीस, रसीद, उपस्थिति, होमवर्क और परिणाम देख सकेंगे।"},
{id:"feeshelp",title:"Fees / फीस सहायता",en:"Fees Help",desc:"फीस, भुगतान और रसीद की जानकारी।",body:"फीस मॉड्यूल में विद्यार्थी चुनकर फीस विवरण, भुगतान और बकाया देखा जा सकेगा। ऑनलाइन भुगतान तभी उपलब्ध होगा जब सुरक्षित भुगतान गेटवे जोड़ा जाएगा।"},
{id:"attendancehelp",title:"Attendance / उपस्थिति सहायता",en:"Attendance Help",desc:"विद्यार्थी और स्टाफ उपस्थिति।",body:"उपस्थिति में तारीख और कक्षा चुनकर रिकॉर्ड दर्ज/देखा जाएगा। गलत एंट्री के सुधार के लिए अधिकृत शिक्षक या प्रबंधन से संपर्क करें।"},
{id:"chathelp",title:"AI Assistant",en:"AI Assistant",desc:"सामान्य सवालों के तुरंत जवाब।",body:"AI Assistant अब स्कूल वेबसाइट के सामान्य सवालों का जवाब देने के लिए सर्वर API से जुड़ा है। निजी फीस/छात्र रिकॉर्ड अभी नहीं दिखाता।"},
{id:"accounthelp",title:"Login और सुरक्षा",en:"Login & Security",desc:"पासवर्ड, अकाउंट और डेटा सुरक्षा।",body:"अपना पासवर्ड साझा न करें। लॉगिन न हो तो ID जाँचें और विद्यालय प्रबंधन से पासवर्ड रीसेट करवाएँ। काम पूरा होने के बाद लॉगआउट करें।"}
];
function renderHelpOptions(){
 const box=$("helpOptions");box.innerHTML="";
 const icons={manual:"📘",ownerhelp:"👑",teacherhelp:"👩‍🏫",studenthelp:"🎓",parenthelp:"👨‍👩‍👧",feeshelp:"💳",storehelp:"🛍️",chathelp:"🤖"};
 helpItems.forEach(h=>{const b=document.createElement("button");b.className="help-option";b.dataset.help=h.id;const icon=document.createElement("span");icon.className="help-app-icon";icon.setAttribute("aria-hidden","true");icon.textContent=icons[h.id]||"❔";const strong=document.createElement("strong");strong.textContent=h.title+" / "+h.en;b.append(icon,strong);box.append(b)});
 $("helpDetail").classList.add("hidden");$("helpDetail").innerHTML=""
}
function openHelp(id){
 const h=helpItems.find(x=>x.id===id);if(!h)return;
 const box=$("helpDetail");box.innerHTML="";const title=document.createElement("h3");title.textContent=h.title+" / "+h.en;const p=document.createElement("p");p.textContent=h.body;box.append(title,p);
 if(id==="chathelp"){const b=document.createElement("button");b.className="primary";b.textContent="Assistant खोलें";b.addEventListener("click",()=>{$("helpPortal").classList.add("hidden");$("assistant").classList.remove("hidden");$("assistant").scrollIntoView({behavior:"smooth"})});box.append(b)}
 box.classList.remove("hidden");box.scrollIntoView({behavior:"smooth",block:"nearest"})
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="management"){location.assign("/management.html");return}showPortal(b.dataset.page)}));
$("moduleGrid").addEventListener("click",e=>{const card=e.target.closest("[data-module]");if(card)openModule(card.dataset.module)});
$("helpOptions").addEventListener("click",e=>{const card=e.target.closest("[data-help]");if(card)openHelp(card.dataset.help)});
$("closeDetail").addEventListener("click",closeModule);
$("moduleDetail").addEventListener("click",e=>{if(e.target===$("moduleDetail"))closeModule()});
showPortal("home");

/* School bank account and QR management — direct camera/gallery upload */
let editingPaymentId=null;
let editingPaymentQrUrl=null;
function resetPaymentForm(){
 editingPaymentId=null;editingPaymentQrUrl=null;
 ["payHolder","payUpiHolder","payBank","payNumber","payIfsc","payUpi","payInstructions"].forEach(id=>$(id).value="");
 const input=$("payQrFile");if(input)input.value="";
 const preview=$("payQrPreview");if(preview)preview.innerHTML="";
 $("payActive").checked=true;
}
$("payQrFile")?.addEventListener("change",e=>{
 const file=e.target.files?.[0],host=$("payQrPreview");if(!host)return;host.innerHTML="";
 if(!file)return;
 if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){e.target.value="";$("paymentAdminStatus").textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}
 const img=document.createElement("img");img.alt="चुने गए QR की फोटो";img.style.cssText="max-width:180px;max-height:180px;object-fit:contain;border-radius:10px";img.src=URL.createObjectURL(file);host.append(img);
});
async function loadPaymentAccountsAdmin(){
 if(!client)return;
 const {data,error}=await client.from("school_payment_accounts").select("*").eq("account_purpose","donation").order("updated_at",{ascending:false});
 $("paymentAccountList").innerHTML=error?"अकाउंट सूची लोड नहीं हुई: "+escapeHtml(error.message):(data||[]).map(a=>`<div class="ad-row"><b>${escapeHtml(a.account_holder)}</b> — ${escapeHtml(a.bank_name)} — ${a.is_active?"Active":"Inactive"} ${a.qr_image_url?" · QR फोटो अपलोड है":" · QR फोटो नहीं"} · ${a.upi_id?"UPI ID उपलब्ध":"UPI ID नहीं"} <button class="outline" data-pay-edit="${a.id}">बदलें</button> <button class="outline" data-pay-toggle="${a.id}" data-active="${a.is_active}">${a.is_active?"बंद करें":"चालू करें"}</button></div>`).join("");
}
$("paymentAccountForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const status=$("paymentAdminStatus"),file=$("payQrFile")?.files?.[0];
 const {data:{session}}=await client.auth.getSession();
 if(!session){status.textContent="पहले Management लॉगिन करें।";return}
 let qrUrl=editingPaymentQrUrl;
 if(file){
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){status.textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path="payment-qr/"+session.user.id+"/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
  const {error:uploadError}=await client.storage.from("school-store-products").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){status.textContent="QR फोटो अपलोड नहीं हुई: "+uploadError.message;return}
  qrUrl=client.storage.from("school-store-products").getPublicUrl(path).data.publicUrl;
 }
 const payload={account_purpose:"donation",account_holder:$("payHolder").value.trim(),upi_holder_name:$("payUpiHolder").value.trim()||null,bank_name:$("payBank").value.trim(),account_number:$("payNumber").value.trim(),ifsc_code:$("payIfsc").value.trim()||null,upi_id:$("payUpi").value.trim()||null,qr_image_url:qrUrl||null,payment_instructions:$("payInstructions").value.trim()||null,is_active:$("payActive").checked,created_by:session.user.id};
 const q=editingPaymentId?client.from("school_payment_accounts").update(payload).eq("id",editingPaymentId):client.from("school_payment_accounts").insert(payload);
 const {error}=await q;
 status.textContent=error?"सेव नहीं हुआ: "+error.message:"बैंक अकाउंट और QR विवरण सेव हो गए।";
 if(!error){resetPaymentForm();await loadPaymentAccountsAdmin()}
});
$("payReset").addEventListener("click",resetPaymentForm);
$("paymentAccountList").addEventListener("click",async e=>{
 const id=e.target.dataset.payEdit||e.target.dataset.payToggle;if(!id)return;
 if(e.target.dataset.payEdit){
  const {data,error}=await client.from("school_payment_accounts").select("*").eq("account_purpose","donation").eq("id",id).single();
  if(error||!data){$("paymentAdminStatus").textContent="रिकॉर्ड नहीं खुला।";return}
  resetPaymentForm();editingPaymentId=id;editingPaymentQrUrl=data.qr_image_url||null;
  $("payHolder").value=data.account_holder;$("payUpiHolder").value=data.upi_holder_name||"";$("payBank").value=data.bank_name;$("payNumber").value=data.account_number;$("payIfsc").value=data.ifsc_code||"";$("payUpi").value=data.upi_id||"";$("payInstructions").value=data.payment_instructions||"";$("payActive").checked=data.is_active;
  if(editingPaymentQrUrl){const img=document.createElement("img");img.alt="मौजूदा QR फोटो";img.style.cssText="max-width:180px;max-height:180px;object-fit:contain;border-radius:10px";img.src=editingPaymentQrUrl;$("payQrPreview").append(img);const note=document.createElement("p");note.textContent="मौजूदा QR रखा रहेगा। नया QR चुनें तो फोटो बदल जाएगी।";$("payQrPreview").append(note)}
  $("paymentAccountForm").scrollIntoView({behavior:"smooth"});
 }else{
  const active=e.target.dataset.active==="true";
  const {error}=await client.from("school_payment_accounts").update({is_active:!active}).eq("account_purpose","donation").eq("id",id);
  $("paymentAdminStatus").textContent=error?"स्थिति नहीं बदली: "+error.message:"स्थिति अपडेट हो गई।";
  await loadPaymentAccountsAdmin();
 }
});
async function renderParentPaymentInfo(host){
 host.innerHTML="<h2>स्कूल फीस भुगतान / School Fee Payment</h2><p>अभिभावक वर्तमान सक्रिय बैंक अकाउंट या QR से भुगतान कर सकते हैं। भुगतान करने से पहले विवरण की पुष्टि विद्यालय कार्यालय से कर लें।</p><div class='payment-public-list'>लोड हो रहा है…</div>";
 const list=host.querySelector(".payment-public-list");
 const {data,error}=await client.from("school_payment_accounts").select("account_holder,upi_holder_name,bank_name,account_number,ifsc_code,upi_id,qr_image_url,payment_instructions").eq("is_active",true).eq("account_purpose","fee").order("updated_at",{ascending:false});
 if(error){list.textContent="भुगतान विवरण अभी उपलब्ध नहीं हैं। कृपया विद्यालय कार्यालय से संपर्क करें।";return}
 if(!data?.length){list.textContent="अभी विद्यालय ने बैंक अकाउंट/QR प्रकाशित नहीं किया है।";return}
 list.innerHTML=data.map(a=>`<article class="payment-public-card"><h3>${escapeHtml(a.bank_name)}</h3><p><b>खाताधारक:</b> ${escapeHtml(a.account_holder)}</p><p><b>अकाउंट नंबर:</b> <span class="account-number">${escapeHtml(a.account_number)}</span></p><p><b>IFSC:</b> ${escapeHtml(a.ifsc_code||"—")}</p><p><b>UPI ID:</b> ${escapeHtml(a.upi_id||"—")}</p>${a.qr_image_url?`<img class="payment-qr" src="${escapeAttr(a.qr_image_url)}" alt="School fee payment QR code" loading="lazy">`:""}${a.upi_id?`<p><a class="primary" href="upi://pay?pa=${encodeURIComponent(a.upi_id)}&pn=${encodeURIComponent(a.account_holder)}&cu=INR">UPI ऐप से भुगतान करें (PhonePe / Google Pay / BHIM आदि)</a></p>`:""}<p>${escapeHtml(a.payment_instructions||"भुगतान के बाद Transaction ID / UTR सुरक्षित रखें और विद्यालय से भुगतान की पुष्टि करवाएँ।")}</p></article>`).join("");
}
const originalOpenModule=openModule;
openModule=function(id){
 if(id!=="paymentinfo")return originalOpenModule(id);
 const host=$("detailContent");host.innerHTML="";
 const title=document.createElement("h2");title.textContent="बैंक अकाउंट एवं QR / Bank Account & QR";
 const intro=document.createElement("p");intro.textContent="अभिभावक यहाँ विद्यालय द्वारा प्रकाशित वर्तमान भुगतान विवरण देख सकते हैं।";
 const img=document.createElement("img");img.className="detail-hero";img.src="https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=900";img.alt="Digital payment";
 host.append(title,intro,img);renderParentPaymentInfo(host);$("moduleDetail").classList.remove("hidden");
};

/* School Store: catalogue, parent ordering, manual UPI verification */
let editingProductId=null,storeCurrentUserId=null,storeCart=(()=>{try{return JSON.parse(localStorage.getItem("school_store_cart")||"[]")}catch{return []}})();
function saveStoreCart(){try{localStorage.setItem("school_store_cart",JSON.stringify(storeCart))}catch{}}
function resetProductForm(){editingProductId=null;["productName","productCategory","productDescription","productClass","productSize","productPrice","productStock"].forEach(id=>$(id).value="");$("productPhoto").value="";$("productPhotoPreview").innerHTML="";$("productActive").checked=true}
async function loadProductsAdmin(){
 const {data,error}=await client.from("store_products").select("*").order("created_at",{ascending:false});
 $("productAdminList").innerHTML=error?escapeHtml(error.message):(data||[]).map(p=>`<div class="ad-row"><b>${escapeHtml(p.product_name)}</b> ₹${p.price} | स्टॉक: ${p.stock_quantity} | ${p.is_active?"Active":"Inactive"} ${p.image_path?'<img src="'+escapeAttr(p.image_path)+'" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;vertical-align:middle">':""} <button class="outline" data-product-edit="${p.id}">बदलें</button><button class="outline" data-product-toggle="${p.id}" data-active="${p.is_active}">${p.is_active?"हटाएँ (Archive)":"वापस लाएँ"}</button></div>`).join("");
 await loadStorePaymentAccountsAdmin();
}
$("productPhoto")?.addEventListener("change",e=>{const f=e.target.files?.[0],host=$("productPhotoPreview");if(!host)return;host.innerHTML="";if(!f)return;if(!/^image\/(jpeg|png|webp)$/i.test(f.type)||f.size>5*1024*1024){e.target.value="";$("productStatus").textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}const img=document.createElement("img");img.alt="चुनी गई सामान की फोटो";img.style.cssText="max-width:180px;max-height:180px;object-fit:contain;border-radius:10px";img.src=URL.createObjectURL(f);host.append(img)});
$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();const status=$("productStatus"),file=$("productPhoto").files?.[0];status.textContent="सामान सेव हो रहा है…";
 const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
 if(!editingProductId&&!file){status.textContent="नया सामान जोड़ने के लिए उसकी फोटो खींचें या चुनें।";$("productPhoto").focus();return}
 let imagePath=null;
 if(file){
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){status.textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path=session.user.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
  const {error:uploadError}=await client.storage.from("school-store-products").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){status.textContent="फोटो अपलोड नहीं हुई: "+uploadError.message;return}
  imagePath=client.storage.from("school-store-products").getPublicUrl(path).data.publicUrl;
 }
 const payload={product_name:$("productName").value.trim(),category:$("productCategory").value.trim()||null,description:$("productDescription").value.trim()||null,class_applicable:$("productClass").value.trim()||null,size_label:$("productSize").value.trim()||null,price:Number($("productPrice").value),stock_quantity:Number($("productStock").value),...(imagePath?{image_path:imagePath}:{}),is_active:$("productActive").checked};
 const q=editingProductId?client.from("store_products").update(payload).eq("id",editingProductId):client.from("store_products").insert(payload);
 const {error}=await q;status.textContent=error?"सेव नहीं हुआ: "+error.message:"सामान और उसकी फोटो स्कूल स्टोर में सेव हो गए।";if(!error){resetProductForm();loadProductsAdmin()}
});
$("productReset").addEventListener("click",resetProductForm);
$("productAdminList").addEventListener("click",async e=>{
 const id=e.target.dataset.productEdit||e.target.dataset.productToggle;if(!id)return;
 if(e.target.dataset.productEdit){const {data,error}=await client.from("store_products").select("*").eq("id",id).single();if(error||!data)return;editingProductId=id;$("productName").value=data.product_name;$("productCategory").value=data.category||"";$("productDescription").value=data.description||"";$("productClass").value=data.class_applicable||"";$("productSize").value=data.size_label||"";$("productPrice").value=data.price;$("productStock").value=data.stock_quantity;$("productPhoto").value="";$("productPhotoPreview").innerHTML=data.image_path?'<img src="'+escapeAttr(data.image_path)+'" alt="वर्तमान फोटो" style="max-width:180px;max-height:180px;object-fit:contain;border-radius:10px">':"";$("productActive").checked=data.is_active;$("productForm").scrollIntoView({behavior:"smooth"})}
 else{const active=e.target.dataset.active==="true";if(active&&!confirm("इस सामान को Parent/Student स्टोर से हटाकर Archive करना है? पुराने ऑर्डर और हिस्ट्री सुरक्षित रहेंगे।"))return;const {error}=await client.from("store_products").update({is_active:!active}).eq("id",id);$("productStatus").textContent=error?"स्थिति अपडेट नहीं हुई: "+error.message:(active?"सामान स्टोर से हट गया; पुराने ऑर्डर सुरक्षित हैं।":"सामान फिर से स्टोर में दिखेगा।");loadProductsAdmin()}
});
async function loadStoreOrdersAdmin(){
 const host=$("storeAdminOrders");if(!host||!client)return;
 const {data,error}=await client.from("store_orders").select("id,parent_user_id,student_id,total_amount,payment_status,order_status,payment_reference,created_at,students(student_name,admission_no),store_order_items(product_name,quantity,unit_price,line_total)").order("created_at",{ascending:false}).limit(200);
 if(error){host.textContent="ऑर्डर हिस्ट्री नहीं खुली: "+error.message;return}
 const paymentLabels={pending:"भुगतान बाकी",paid:"Paid",failed:"Failed",refunded:"Refunded"};
 const orderLabels={placed:"ऑर्डर मिला",processing:"तैयार हो रहा है",ready_for_pickup:"लेने के लिए तैयार",delivered:"डिलीवर",cancelled:"रद्द"};
 host.innerHTML=(data||[]).map(o=>{
  const child=o.students||{};
  const items=(o.store_order_items||[]).map(i=>escapeHtml(i.product_name)+" × "+Number(i.quantity||0)+" = ₹"+Number(i.line_total||0).toFixed(2)).join("<br>")||"आइटम विवरण उपलब्ध नहीं";
  const pay=o.payment_status||"pending",state=o.order_status||"placed";
  return '<article class="store-order"><b>ऑर्डर #'+escapeHtml(o.id.slice(0,8))+' — ₹'+Number(o.total_amount||0).toFixed(2)+'</b><small>विद्यार्थी: '+escapeHtml(child.student_name||"—")+' | Admission: '+escapeHtml(child.admission_no||"—")+' | '+(o.created_at?new Date(o.created_at).toLocaleString("hi-IN"):"")+'</small><p>'+items+'</p><p>Payment Ref / UTR: '+escapeHtml(o.payment_reference||"अभी नहीं दिया")+'</p><div class="store-controls"><label>भुगतान<select data-order-payment="'+o.id+'"><option value="pending" '+(pay==="pending"?"selected":"")+'>'+paymentLabels.pending+'</option><option value="paid" '+(pay==="paid"?"selected":"")+'>'+paymentLabels.paid+'</option><option value="failed" '+(pay==="failed"?"selected":"")+'>'+paymentLabels.failed+'</option><option value="refunded" '+(pay==="refunded"?"selected":"")+'>'+paymentLabels.refunded+'</option></select></label><label>ऑर्डर स्थिति<select data-order-status="'+o.id+'" '+(state==="cancelled"?"disabled":"")+'><option value="placed" '+(state==="placed"?"selected":"")+'>'+orderLabels.placed+'</option><option value="processing" '+(state==="processing"?"selected":"")+'>'+orderLabels.processing+'</option><option value="ready_for_pickup" '+(state==="ready_for_pickup"?"selected":"")+'>'+orderLabels.ready_for_pickup+'</option><option value="delivered" '+(state==="delivered"?"selected":"")+'>'+orderLabels.delivered+'</option><option value="cancelled" '+(state==="cancelled"?"selected":"")+'>'+orderLabels.cancelled+'</option></select></label><button class="outline" data-order-save="'+o.id+'">अपडेट</button></div></article>';
 }).join("")||"अभी कोई स्टोर ऑर्डर नहीं आया है।";
}
$("storeAdminOrders")?.addEventListener("click",async e=>{
 const id=e.target.dataset.orderSave;if(!id)return;
 const pay=$("storeAdminOrders").querySelector('[data-order-payment="'+id+'"]')?.value;
 const status=$("storeAdminOrders").querySelector('[data-order-status="'+id+'"]')?.value;
 if(!pay||!status)return;
 const {error}=await client.from("store_orders").update({payment_status:pay,order_status:status}).eq("id",id);
 $("storeAdminOrders").querySelector('[data-order-save="'+id+'"]').textContent=error?"फिर कोशिश करें":"सेव हो गया";
 if(error)alert("अपडेट नहीं हुआ: "+error.message);else await loadStoreOrdersAdmin();
});
let editingStorePayAccountId=null,editingStorePayQrUrl=null,storePayUIBound=false;
function resetStorePayAccountForm(){
 editingStorePayAccountId=null;editingStorePayQrUrl=null;
 ["storePayHolder","storePayUpiHolder","storePayBank","storePayNumber","storePayIfsc","storePayUpi","storePayInstructions"].forEach(id=>{const el=$(id);if(el)el.value=""});
 if($("storePayQrFile"))$("storePayQrFile").value="";
 if($("storePayQrPreview"))$("storePayQrPreview").innerHTML="";
 if($("storePayActive"))$("storePayActive").checked=true;
}
async function loadStorePaymentAccountsAdmin(){
 const host=$("storePaymentAccountList");if(!host||!client)return;
 const {data,error}=await client.from("school_payment_accounts").select("*").eq("account_purpose","store").order("updated_at",{ascending:false});
 if(error){host.textContent="स्टोर भुगतान विवरण नहीं खुले: "+error.message;return}
 host.innerHTML=(data||[]).map(a=>'<article class="admin-record"><b>'+escapeHtml(a.account_holder)+' — '+escapeHtml(a.bank_name)+'</b><small>Account: '+escapeHtml(a.account_number)+' | IFSC: '+escapeHtml(a.ifsc_code||"—")+' | UPI: '+escapeHtml(a.upi_id||"—")+' | '+(a.is_active?"Active":"Inactive")+(a.qr_image_url?" | QR फोटो उपलब्ध":" | QR नहीं")+'</small><button type="button" class="outline" data-store-pay-edit="'+a.id+'">बदलें</button> <button type="button" class="outline" data-store-pay-toggle="'+a.id+'" data-active="'+a.is_active+'">'+(a.is_active?"बंद करें":"चालू करें")+'</button></article>').join("")||"अभी स्टोर के लिए बैंक/QR/UPI विवरण सेव नहीं हैं।";
}
function bindStorePaymentAccountUI(){
 if(storePayUIBound||!$("storePaymentAccountForm"))return;storePayUIBound=true;
 $("storePayQrFile")?.addEventListener("change",e=>{const file=e.target.files?.[0],host=$("storePayQrPreview");if(!host)return;host.innerHTML="";if(!file)return;if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){e.target.value="";$("storePayStatus").textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}const img=document.createElement("img");img.alt="स्टोर QR Preview";img.style.cssText="max-width:180px;max-height:180px;object-fit:contain;border-radius:10px";img.src=URL.createObjectURL(file);host.append(img)});
 $("storePaymentAccountForm").addEventListener("submit",async e=>{
  e.preventDefault();const status=$("storePayStatus"),file=$("storePayQrFile")?.files?.[0],{data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
  let qrUrl=editingStorePayQrUrl;
  if(file){if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>5*1024*1024){status.textContent="केवल JPG, PNG या WEBP फोटो (5 MB तक) चुनें।";return}const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path="store-payment-qr/"+session.user.id+"/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;const upload=await client.storage.from("school-store-products").upload(path,file,{contentType:file.type,upsert:false});if(upload.error){status.textContent="स्टोर QR अपलोड नहीं हुआ: "+upload.error.message;return}qrUrl=client.storage.from("school-store-products").getPublicUrl(path).data.publicUrl}
  const payload={account_purpose:"store",account_holder:$("storePayHolder").value.trim(),upi_holder_name:$("storePayUpiHolder").value.trim()||null,bank_name:$("storePayBank").value.trim(),account_number:$("storePayNumber").value.trim(),ifsc_code:$("storePayIfsc").value.trim()||null,upi_id:$("storePayUpi").value.trim()||null,qr_image_url:qrUrl||null,payment_instructions:$("storePayInstructions").value.trim()||null,is_active:$("storePayActive").checked,created_by:session.user.id};
  const q=editingStorePayAccountId?client.from("school_payment_accounts").update(payload).eq("account_purpose","store").eq("id",editingStorePayAccountId):client.from("school_payment_accounts").insert(payload);
  const {error}=await q;status.textContent=error?"स्टोर भुगतान विवरण सेव नहीं हुआ: "+error.message:"स्टोर भुगतान विवरण सेव हो गया।";
  if(!error){resetStorePayAccountForm();await loadStorePaymentAccountsAdmin()}
 });
 $("storePayReset")?.addEventListener("click",resetStorePayAccountForm);
 $("storePaymentAccountList")?.addEventListener("click",async e=>{
  const edit=e.target.dataset.storePayEdit,toggle=e.target.dataset.storePayToggle,id=edit||toggle;if(!id)return;
  if(edit){const {data,error}=await client.from("school_payment_accounts").select("*").eq("account_purpose","store").eq("id",id).single();if(error||!data){$("storePayStatus").textContent="स्टोर अकाउंट रिकॉर्ड नहीं खुला।";return}resetStorePayAccountForm();editingStorePayAccountId=id;editingStorePayQrUrl=data.qr_image_url||null;$("storePayHolder").value=data.account_holder||"";$("storePayUpiHolder").value=data.upi_holder_name||"";$("storePayBank").value=data.bank_name||"";$("storePayNumber").value=data.account_number||"";$("storePayIfsc").value=data.ifsc_code||"";$("storePayUpi").value=data.upi_id||"";$("storePayInstructions").value=data.payment_instructions||"";$("storePayActive").checked=!!data.is_active;if(editingStorePayQrUrl){const img=document.createElement("img");img.alt="मौजूदा स्टोर QR";img.src=editingStorePayQrUrl;img.style.cssText="max-width:180px;max-height:180px";$("storePayQrPreview").append(img)}$("storePaymentAccountForm").scrollIntoView({behavior:"smooth",block:"start"})}
  else{const active=e.target.dataset.active==="true";const {error}=await client.from("school_payment_accounts").update({is_active:!active}).eq("account_purpose","store").eq("id",id);$("storePayStatus").textContent=error?"स्थिति अपडेट नहीं हुई: "+error.message:"स्टोर भुगतान अकाउंट की स्थिति अपडेट हो गई।";await loadStorePaymentAccountsAdmin()}
 });
}
async function renderParentStorePaymentInfo(host){
 host.innerHTML="<h3>स्कूल स्टोर भुगतान / School Store Payment</h3><p>ऑर्डर की राशि स्कूल के प्रकाशित स्टोर बैंक अकाउंट या QR पर जमा करें। UTR भरकर ऑर्डर भेजें; मैनेजमेंट बैंक में जाँचकर भुगतान Confirm करेगा।</p><div class='payment-public-list'>लोड हो रहा है…</div>";
 const list=host.querySelector(".payment-public-list");
 const {data,error}=await client.from("school_payment_accounts").select("account_holder,upi_holder_name,bank_name,account_number,ifsc_code,upi_id,qr_image_url,payment_instructions").eq("is_active",true).eq("account_purpose","store").order("updated_at",{ascending:false});
 if(error){list.textContent="स्टोर भुगतान विवरण अभी उपलब्ध नहीं हैं। विद्यालय कार्यालय से संपर्क करें।";return}
 if(!data?.length){list.textContent="अभी स्टोर के लिए बैंक अकाउंट/QR प्रकाशित नहीं है। विद्यालय कार्यालय से संपर्क करें।";return}
 list.innerHTML=data.map(a=>'<article class="payment-public-card"><h4>'+escapeHtml(a.bank_name)+'</h4><p><b>खाताधारक:</b> '+escapeHtml(a.account_holder)+'</p><p><b>अकाउंट नंबर:</b> '+escapeHtml(a.account_number)+'</p><p><b>IFSC:</b> '+escapeHtml(a.ifsc_code||"—")+'</p><p><b>UPI ID:</b> '+escapeHtml(a.upi_id||"—")+'</p>'+(a.qr_image_url?'<img class="payment-qr" src="'+escapeAttr(a.qr_image_url)+'" alt="School store payment QR code" loading="lazy">':"")+(a.upi_id?'<p><a class="primary" href="upi://pay?pa='+encodeURIComponent(a.upi_id)+'&pn='+encodeURIComponent(a.account_holder)+'&cu=INR">UPI ऐप से भुगतान करें</a></p>':"")+'<p>'+escapeHtml(a.payment_instructions||"भुगतान के बाद Transaction ID / UTR दर्ज करें।")+'</p></article>').join("");
}
async function loadParentStoreOrderHistory(userId){
 const host=$("parentStoreOrderHistory");if(!host||!client||!userId)return;
 host.innerHTML="<h3>आपके पुराने ऑर्डर / Order History</h3><button type=\"button\" class=\"outline\" id=\"parentStoreOrderRefresh\">हिस्ट्री रीफ्रेश करें</button><p>हिस्ट्री लोड हो रही है…</p>";
 const {data,error}=await client.from("store_orders").select("id,total_amount,payment_status,order_status,payment_reference,payment_method,created_at,students(student_name,admission_no),store_order_items(product_name,quantity,unit_price,line_total)").order("created_at",{ascending:false}).limit(100);
 if(error){host.innerHTML="<h3>आपके पुराने ऑर्डर / Order History</h3><p>हिस्ट्री नहीं खुली: "+escapeHtml(error.message)+"</p>";return}
 if(host.dataset.utrHandler!=="1"){host.dataset.utrHandler="1";host.addEventListener("click",async e=>{if(e.target?.id==="parentStoreOrderRefresh")await loadParentStoreOrderHistory(userId)});host.addEventListener("submit",async e=>{const form=e.target.closest("[data-store-utr-form]");if(!form)return;e.preventDefault();const orderId=form.dataset.storeUtrForm,field=form.querySelector('[name="utr"]'),file=form.querySelector('[name="proof"]')?.files?.[0],status=form.querySelector('[role="status"]'),reference=(field?.value||"").trim(),submit=form.querySelector('button[type="submit"]');if(!reference&&!file){if(status)status.textContent="UTR लिखें या पेमेंट स्क्रीनशॉट / रसीद चुनें।";return}if(reference&&(reference.length<4||reference.length>120)){if(status)status.textContent="सही UTR नंबर लिखें (4–120 अक्षर)।";return}if(file&&(!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type)||file.size>5*1024*1024)){if(status)status.textContent="केवल JPG, PNG, WEBP या PDF, अधिकतम 5 MB।";return}if(submit)submit.disabled=true;if(status)status.textContent="भुगतान विवरण जमा हो रहा है…";if(reference){const {data,error}=await client.rpc("submit_store_order_reference",{p_order_id:orderId,p_reference:reference});if(error||data!==true){if(status)status.textContent="UTR जमा नहीं हुआ। दोबारा प्रयास करें।";if(submit)submit.disabled=false;return}}if(file){const ext=file.type==="application/pdf"?"pdf":file.type.split("/")[1].replace("jpeg","jpg"),path="store/"+userId+"/"+orderId+"/"+crypto.randomUUID()+"."+ext,{error:uploadError}=await client.storage.from("payment-proofs").upload(path,file,{contentType:file.type,upsert:false});if(uploadError){if(status)status.textContent="रसीद अपलोड नहीं हुई: "+uploadError.message;if(submit)submit.disabled=false;return}const {data,error}=await client.rpc("submit_store_order_proof",{p_order_id:orderId,p_path:path});if(error||data!==true){if(status)status.textContent="रसीद ऑर्डर से लिंक नहीं हुई। Management से संपर्क करें।";if(submit)submit.disabled=false;return}}if(status)status.textContent="UTR / रसीद जमा हो गई। Management बैंक मिलान के बाद भुगतान Confirm करेगा।";await loadParentStoreOrderHistory(userId)})}
 const pay={pending:"भुगतान की पुष्टि बाकी",paid:"भुगतान पुष्टि",failed:"भुगतान असफल",refunded:"रिफंड"};
 const state={placed:"ऑर्डर मिला",processing:"तैयार हो रहा है",ready_for_pickup:"लेने के लिए तैयार",delivered:"डिलीवर",cancelled:"रद्द"};
 host.innerHTML="<h3>आपके पुराने ऑर्डर / Order History</h3><button type=\"button\" class=\"outline\" id=\"parentStoreOrderRefresh\">हिस्ट्री रीफ्रेश करें</button>"+((data||[]).map(o=>'<article class="store-order"><b>ऑर्डर #'+escapeHtml(o.id.slice(0,8))+' — ₹'+Number(o.total_amount||0).toFixed(2)+'</b><small>बच्चा: '+escapeHtml(o.students?.student_name||"—")+' | '+(o.created_at?new Date(o.created_at).toLocaleString("hi-IN"):"")+'</small><p>'+(o.store_order_items||[]).map(i=>escapeHtml(i.product_name)+" × "+Number(i.quantity||0)+" — ₹"+Number(i.line_total||0).toFixed(2)).join("<br>")+'</p><small>भुगतान: '+escapeHtml(pay[o.payment_status]||o.payment_status||"—")+' | ऑर्डर: '+escapeHtml(state[o.order_status]||o.order_status||"—")+'</small><small>UTR: '+escapeHtml(o.payment_reference||"अभी दर्ज नहीं")+'</small>'+((o.payment_method==="upi"&&o.payment_status==="pending"&&!o.payment_reference)?'<form class="store-utr-form" data-store-utr-form="'+o.id+'"><label>UPI Transaction ID / UTR<input type="text" name="utr" minlength="4" maxlength="120" autocomplete="off" placeholder="भुगतान के बाद UTR नंबर"></label><label>स्क्रीनशॉट / रसीद (Gallery / Files)<input type="file" name="proof" accept="image/jpeg,image/png,image/webp,application/pdf"></label><small>JPG, PNG, WEBP या PDF · अधिकतम 5 MB</small><button type="submit" class="outline">UTR / रसीद जमा करें</button><small data-store-utr-status="'+o.id+'" role="status"></small></form>':"")+'</article>').join("")||"<p>अभी कोई पुराना ऑर्डर नहीं है।</p>");
}
async function openStorePage(){
 const {data:{session}}=await client.auth.getSession();storeCurrentUserId=session?.user?.id||null;
 const host=$("detailContent");host.innerHTML="";
 const heading=document.createElement("h2");heading.textContent="सरस्वती शिशु मंदिर स्टोर / School Store";
 const intro=document.createElement("p");intro.textContent="किताबें, यूनिफॉर्म और विद्यालय का अन्य सामान यहाँ देखें। ऑर्डर करने के लिए Parent/Student लॉगिन जरूरी है।";
 const grid=document.createElement("div");grid.id="storeCatalog";grid.className="store-grid";
 const status=document.createElement("p");status.id="storeStatus";status.className="store-note";status.textContent=session?"आप लॉगिन हैं। सामान चुनें और बच्चे के लिए ऑर्डर करें।":"सामान देखने के लिए लॉगिन जरूरी नहीं। ऑर्डर के लिए Parent/Student ID से लॉगिन करें।";
 const login=document.createElement("button");login.className="primary";login.textContent=session?"अकाउंट बदलें / लॉगआउट":"Parent / Student Login";login.addEventListener("click",async()=>{if(session){await client.auth.signOut();openStorePage()}else openRoleLogin("family")});
 const cart=document.createElement("div");cart.id="storeCart";cart.className="store-order";cart.innerHTML="<h3>आपका कार्ट</h3><div id='storeCartLines'>अभी कार्ट खाली है।</div>";
 host.append(heading,intro,status,login,grid,cart);
 if(session){
  const {data:profile}=await client.from("profiles").select("role,is_active").eq("id",session.user.id).single();
  if(!["parent","student"].includes(profile?.role)||!profile.is_active){status.textContent="ऑर्डर के लिए सक्रिय Parent/Student अकाउंट से लॉगिन करें।"}
  else{
   const {data:children,error:childrenError}=await client.from("students").select("id,student_name,admission_no,class_id").eq(profile.role==="parent"?"parent_user_id":"student_user_id",session.user.id).eq("is_active",true);
   if(childrenError){status.textContent="बच्चे का रिकॉर्ड नहीं खुला: "+childrenError.message;return}
   const select=document.createElement("select");select.id="storeChild";select.required=true;select.innerHTML="<option value=''>बच्चे का चयन करें</option>"+(children||[]).map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.student_name)+' — '+escapeHtml(s.admission_no||"")+'</option>').join("");cart.prepend(select);
   if((children||[]).length===1)select.value=children[0].id;
   const method=document.createElement("select");method.id="storePaymentMethod";method.innerHTML="<option value=\"upi\">UPI — PhonePe / Google Pay / अन्य UPI</option><option value=\"cash_on_delivery\">Cash on Delivery (डिलीवरी पर नकद)</option><option value=\"card\" disabled>Credit / Debit Card — भुगतान गेटवे सेट होने पर</option>";cart.append(method);
   const ref=document.createElement("input");ref.id="storePaymentRef";ref.placeholder="UPI Transaction ID / UTR (भुगतान के बाद)";cart.append(ref);
   const checkout=document.createElement("button");checkout.className="primary";checkout.textContent="ऑर्डर करें और भुगतान विकल्प खोलें";checkout.addEventListener("click",placeStoreOrder);cart.append(checkout);
   const payment=document.createElement("div");payment.id="storePaymentInfo";cart.append(payment);renderParentStorePaymentInfo(payment);
   const history=document.createElement("section");history.id="parentStoreOrderHistory";history.className="store-order";host.append(history);await loadParentStoreOrderHistory(session.user.id);
  }
 }
 const {data:products,error}=await client.from("store_products").select("*").eq("is_active",true).order("product_name");
 if(error){grid.textContent="स्टोर लोड नहीं हुआ: "+error.message;return}
 grid.innerHTML=(products||[]).map(p=>'<article class="store-card">'+(p.image_path?'<img src="'+escapeAttr(p.image_path)+'" alt="'+escapeAttr(p.product_name)+'" loading="lazy">':'<div class="store-product-placeholder" aria-label="फोटो उपलब्ध नहीं">📦</div>')+'<div class="store-card-body"><h3>'+escapeHtml(p.product_name)+'</h3><p>'+escapeHtml(p.description||p.category||"विद्यालय स्टोर")+'</p>'+(p.size_label?'<small>साइज: '+escapeHtml(p.size_label)+'</small>':"")+(p.class_applicable?'<small>कक्षा: '+escapeHtml(p.class_applicable)+'</small>':"")+'<p class="store-price">₹'+Number(p.price).toFixed(2)+'</p><small>स्टॉक: '+Number(p.stock_quantity)+'</small><div class="store-controls"><input type="number" min="1" max="'+Number(p.stock_quantity)+'" value="1" id="qty-'+p.id+'" aria-label="Quantity"><button class="primary" data-add-cart="'+p.id+'" '+(p.stock_quantity<=0?"disabled":"")+'>कार्ट में जोड़ें</button></div></div></article>').join("")||"अभी स्टोर में कोई सामान उपलब्ध नहीं है।";
 grid.addEventListener("click",e=>{const id=e.target.dataset.addCart;if(!id)return;const p=products.find(x=>x.id===id);if(!p)return;const qty=Math.max(1,Math.min(p.stock_quantity,Number($("qty-"+id).value)||1));const old=storeCart.find(x=>x.id===id);if(old)old.qty=Math.min(p.stock_quantity,old.qty+qty);else storeCart.push({id,name:p.product_name,price:Number(p.price),qty,stock:p.stock_quantity});saveStoreCart();renderStoreCart()});
 renderStoreCart();
}
function renderStoreCart(){const lines=$("storeCartLines");if(!lines)return;const total=storeCart.reduce((s,x)=>s+x.price*x.qty,0);lines.innerHTML=storeCart.map(x=>`<p>${escapeHtml(x.name)} × ${x.qty} = ₹${(x.price*x.qty).toFixed(2)} <button class="outline" data-remove-cart="${x.id}">हटाएँ</button></p>`).join("")+`<b>कुल: ₹${total.toFixed(2)}</b>`;lines.onclick=e=>{const id=e.target.dataset.removeCart;if(id){storeCart=storeCart.filter(x=>x.id!==id);saveStoreCart();renderStoreCart()}}}
async function placeStoreOrder(){
 const {data:{session}}=await client.auth.getSession();if(!session){$("loginDialog").showModal();return}
 const studentId=$("storeChild")?.value;if(!studentId){$("storeStatus").textContent="कृपया बच्चे का चयन करें।";return}
 if(!storeCart.length){$("storeStatus").textContent="कार्ट खाली है।";return}
 const items=storeCart.map(x=>({product_id:x.id,quantity:x.qty}));
 const paymentMethod=$("storePaymentMethod")?.value||"upi";
 const {data:orderId,error}=await client.rpc("place_school_store_order_v2",{p_student_id:studentId,p_items:items,p_payment_reference:$("storePaymentRef")?.value.trim()||null,p_payment_method:paymentMethod});
 if(error){$("storeStatus").textContent="ऑर्डर नहीं बना: "+error.message;return}
 const {data:confirmedOrder,error:orderReadError}=await client.from("store_orders").select("total_amount").eq("id",orderId).single();
 if(orderReadError||!confirmedOrder){$("storeStatus").textContent="ऑर्डर #"+String(orderId).slice(0,8)+" बन गया है, लेकिन सर्वर से अंतिम राशि नहीं पढ़ी जा सकी। दोबारा ऑर्डर न बनाएँ; Order History रीफ्रेश करें या विद्यालय से संपर्क करें।";storeCart=[];saveStoreCart();renderStoreCart();if(storeCurrentUserId)await loadParentStoreOrderHistory(storeCurrentUserId);return}
 const total=Number(confirmedOrder.total_amount);
 $("storeStatus").textContent="ऑर्डर #"+String(orderId).slice(0,8)+" भेज दिया गया। सर्वर द्वारा पुष्टि की गई कुल राशि ₹"+total.toFixed(2)+"। "+(paymentMethod==="cash_on_delivery"?"Cash on Delivery चुना गया है। डिलीवरी पर नकद दें।":"अब UPI ऐप में भुगतान पूरा करें; Order History में UTR जमा करें।");
 if(paymentMethod==="upi"){
  const {data:accounts}=await client.from("school_payment_accounts").select("account_holder,upi_holder_name,upi_id").eq("account_purpose","store").eq("is_active",true).not("upi_id","is",null).limit(1);
  const account=accounts?.[0];
  if(account?.upi_id){const link="upi://pay?pa="+encodeURIComponent(account.upi_id)+"&pn="+encodeURIComponent(account.upi_holder_name||account.account_holder||"School Store")+"&am="+encodeURIComponent(total.toFixed(2))+"&cu=INR&tn="+encodeURIComponent("School Store Order "+String(orderId).slice(0,8));const a=document.createElement("a");a.href=link;a.className="primary";a.textContent="PhonePe / Google Pay / UPI से ₹"+total.toFixed(2)+" भुगतान करें";$("storeStatus").append(document.createTextNode(" "),a)}
  else $("storeStatus").append(document.createTextNode(" स्कूल का UPI ID अभी सेट नहीं है; QR/अकाउंट विवरण देखकर भुगतान करें।"));
 }
 storeCart=[];saveStoreCart();renderStoreCart();if(storeCurrentUserId)await loadParentStoreOrderHistory(storeCurrentUserId);
}

const priorOpenModule=openModule;
openModule=function(id){if(id==="store"){openStorePage();$("moduleDetail").classList.remove("hidden");return}priorOpenModule(id)};




// Floating AI chatbot wiring: connects the visible chat widget to the secure server endpoint.
const floatingAIHistory=[];
const aiWindow=$("aiWindow"),aiMessages=$("aiMessages"),aiForm=$("aiForm"),aiInput=$("aiInput");
aiWindow?.classList.add("hidden");aiWindow?.classList.remove("ai-open");aiWindow?.setAttribute("aria-hidden","true");

 // Persistent, role-scoped AI recall. Data remains in Supabase and is re-read on demand
 // through the signed-in user's RLS policies; it is not used to train the model.
 async function getRoleAIMemory(question){
  if(!client)return "";
  try{
   const {data:{session}}=await client.auth.getSession();if(!session)return "";
   const profileResult=await client.from("profiles").select("role,is_active").eq("id",session.user.id).maybeSingle();
   const role=profileResult.data?.role;if(!role||!profileResult.data.is_active)return "";
   const patterns={notices:/सूचना|नोटिस|notice|announcement|holiday|छुट्टी/i,homework:/होमवर्क|गृहकार्य|homework|assignment|कार्य/i,live:/लाइव|live class|क्लास|class|meeting/i,fees:/फीस|शुल्क|fee|invoice|payment|भुगतान|बकाया/i,students:/विद्यार्थी|छात्र|student|admission|प्रवेश|अभिभावक|parent|रिकॉर्ड|record|नाम|name|आईडी|user id|code/i,attendance:/उपस्थिति|हाजिरी|hazri|attendance|present|absent/i,results:/रिजल्ट|परिणाम|अंक|marks|result|report card/i,salary:/वेतन|सैलरी|salary|payroll/i,timetable:/टाइमटेबल|समय.?सारणी|timetable|period|पीरियड/i,tasks:/टास्क|काम|कार्य|task|assigned/i,store:/स्टोर|दुकान|सामान|ऑर्डर|order|store|uniform|product/i,donation:/दान|donation|किताब दान|book donation/i,grievance:/शिकायत|complaint|grievance/i,gallery:/गैलरी|फोटो|gallery|photo/i,contacts:/संपर्क|contact|फोन|phone|number/i,expenses:/खर्च|expense|vendor|भुगतान|payment/i,ads:/प्रचार|विज्ञापन|advertisement|ads/i,lessons:/पाठ|अध्याय|प्रश्न|उत्तर|lesson|chapter|question|answer|science|math|गणित|विज्ञान/i,school:/स्कूल का नाम|पता|address|school settings|विद्यालय पता/i};
   const all={
    management:[["notices","title,body,target_audience,published_at","published_at","सूचनाएँ"],["chapter_qa","subject,chapter_title,question,answer,lesson_photo_path,created_at","created_at","पाठ के प्रश्न-उत्तर"],["students","student_name,admission_no,roll_number,section,father_name,is_active","created_at","विद्यार्थी रिकॉर्ड"],["fee_invoices","invoice_no,fee_month,amount,status,description,student_name_snapshot,class_name_snapshot,admission_no_snapshot","created_at","फीस रिकॉर्ड"],["homework","title,subject,instructions,due_date,class_id","created_at","होमवर्क"],["live_class_sessions","title,subject,status,scheduled_at,started_at,class_id","started_at","लाइव क्लास"],["teacher_attendance","attendance_date,check_in,check_out,verification_status,teacher_id","attendance_date","शिक्षक उपस्थिति"],["student_attendance","attendance_date,status,remarks,student_id","attendance_date","विद्यार्थी उपस्थिति"],["staff_salary","salary_month,gross_amount,deductions,paid_amount,status,staff_user_id","salary_month","वेतन रिकॉर्ड"],["results","exam_name,subject,marks_obtained,maximum_marks,remarks,published_at,student_id","published_at","परिणाम"],["school_tasks","title,description,due_date,status,assigned_to","created_at","स्कूल कार्य"],["store_products","product_name,category,class_applicable,size_label,price,stock_quantity,is_active,description","created_at","स्टोर सामान"],["store_orders","total_amount,payment_status,order_status,created_at,delivery_note","created_at","स्टोर ऑर्डर"],["school_donations","donor_name,purpose,amount,payment_status,receipt_no,created_at","created_at","दान रिकॉर्ड"],["school_book_donations","donor_name,student_code,class_name,book_title,quantity,book_condition,status,created_at","created_at","किताब दान"],["grievances","category,subject,description,status,created_at","created_at","शिकायतें"],["school_contacts","contact_name,contact_role,phone,email,details,is_active","created_at","स्कूल संपर्क"],["school_gallery","title,description,media_kind,is_published,created_at","created_at","स्कूल गैलरी"],["app_advertisements","title,message,is_active,starts_at,ends_at","created_at","विज्ञापन"],["expense_records","expense_date,category,description,vendor_name,amount,payment_mode","created_at","स्कूल खर्च"],["fee_class_rates","class_name,academic_year,monthly_fee,annual_fee,other_fee,notes,is_active","created_at","कक्षा फीस दर"],["school_payment_accounts","account_holder,bank_name,upi_id,payment_instructions,is_active,account_purpose","created_at","भुगतान खाते"]],
    teacher:[["homework","title,subject,instructions,due_date,class_id","created_at","होमवर्क"],["chapter_qa","subject,chapter_title,question,answer,lesson_photo_path,created_at","created_at","पाठ के प्रश्न-उत्तर"],["class_timetable","weekday,period_no,starts_at,ends_at,room_label,class_id","weekday","समय-सारणी"],["live_class_sessions","title,subject,status,scheduled_at,started_at,class_id","started_at","लाइव क्लास"],["notices","title,body,target_audience,published_at","published_at","सूचनाएँ"],["teacher_attendance","attendance_date,check_in,check_out,verification_status","attendance_date","आपकी उपस्थिति"],["school_tasks","title,description,due_date,status","created_at","आपके कार्य"],["school_contacts","contact_name,contact_role,phone,email,details,is_active","created_at","स्कूल संपर्क"],["school_gallery","title,description,media_kind,is_published,created_at","created_at","स्कूल गैलरी"]],
    staff:[["notices","title,body,target_audience,published_at","published_at","सूचनाएँ"],["live_class_sessions","title,subject,status,scheduled_at,started_at,class_id","started_at","लाइव क्लास"],["school_tasks","title,description,due_date,status","created_at","आपके कार्य"],["staff_salary","salary_month,gross_amount,deductions,paid_amount,status","salary_month","आपका वेतन"],["school_contacts","contact_name,contact_role,phone,email,details,is_active","created_at","स्कूल संपर्क"]],
    parent:[["students","student_name,admission_no,roll_number,section,class_id,is_active","created_at","आपके बच्चे का रिकॉर्ड"],["chapter_qa","subject,chapter_title,question,answer,lesson_photo_path,created_at","created_at","पाठ के प्रश्न-उत्तर"],["homework","title,subject,instructions,due_date,class_id","created_at","होमवर्क"],["fee_invoices","invoice_no,fee_month,amount,status,description,student_name_snapshot,class_name_snapshot","created_at","आपके बच्चे की फीस"],["results","exam_name,subject,marks_obtained,maximum_marks,remarks,published_at,student_id","published_at","परिणाम"],["student_attendance","attendance_date,status,remarks,student_id","attendance_date","उपस्थिति"],["notices","title,body,target_audience,published_at","published_at","सूचनाएँ"],["live_class_sessions","title,subject,status,scheduled_at,started_at,class_id","started_at","लाइव क्लास"],["store_products","product_name,category,class_applicable,size_label,price,stock_quantity,is_active,description","created_at","स्टोर सामान"],["store_orders","total_amount,payment_status,order_status,created_at,delivery_note","created_at","आपके ऑर्डर"],["school_donations","donor_name,purpose,amount,payment_status,receipt_no,created_at","created_at","आपका दान"],["school_book_donations","donor_name,student_code,class_name,book_title,quantity,book_condition,status,created_at","created_at","किताब दान"],["grievances","category,subject,description,status,created_at","created_at","आपकी शिकायत"],["school_gallery","title,description,media_kind,is_published,created_at","created_at","स्कूल गैलरी"],["school_contacts","contact_name,contact_role,phone,email,details,is_active","created_at","स्कूल संपर्क"]],
    student:[["students","student_name,admission_no,roll_number,section,class_id,is_active","created_at","आपका विद्यार्थी रिकॉर्ड"],["chapter_qa","subject,chapter_title,question,answer,lesson_photo_path,created_at","created_at","पाठ के प्रश्न-उत्तर"],["homework","title,subject,instructions,due_date,class_id","created_at","होमवर्क"],["fee_invoices","invoice_no,fee_month,amount,status,description,student_name_snapshot,class_name_snapshot","created_at","आपकी फीस"],["results","exam_name,subject,marks_obtained,maximum_marks,remarks,published_at","published_at","परिणाम"],["student_attendance","attendance_date,status,remarks","attendance_date","उपस्थिति"],["notices","title,body,target_audience,published_at","published_at","सूचनाएँ"],["live_class_sessions","title,subject,status,scheduled_at,started_at,class_id","started_at","लाइव क्लास"],["school_gallery","title,description,media_kind,is_published,created_at","created_at","स्कूल गैलरी"],["school_contacts","contact_name,contact_role,phone,email,details,is_active","created_at","स्कूल संपर्क"]]
   };
   const group=role==="accountant"?all.management.filter(([table])=>["notices","fee_invoices","staff_salary","teacher_attendance","live_class_sessions"].includes(table)):(all[role]||[]);if(!group.length)return "";
   const selected=group.filter(([table])=>{const category=({notices:"notices",homework:"homework",live_class_sessions:"live",fee_invoices:"fees",students:"students",student_attendance:"attendance",teacher_attendance:"attendance",staff_salary:"salary",results:"results",class_timetable:"timetable",school_tasks:"tasks",store_products:"store",store_orders:"store",school_donations:"donation",school_book_donations:"donation",grievances:"grievance",school_contacts:"contacts",school_gallery:"gallery",app_advertisements:"ads",expense_records:"expenses",fee_class_rates:"fees",school_payment_accounts:"fees",chapter_qa:"lessons"})[table];return Object.entries(patterns).some(([key,re])=>key===category&&re.test(String(question||"")))});
   const chosen=(selected.length?selected:group.filter(([table])=>["notices","homework","live_class_sessions","class_timetable","school_gallery","school_contacts"].includes(table)).slice(0,3)).slice(0,5);
   const sections=await Promise.all(chosen.map(async([table,fields,order,label])=>{try{const result=await client.from(table).select(fields).order(order,{ascending:false}).limit(5);if(result.error||!result.data?.length)return "";return label+": "+JSON.stringify(result.data)}catch{return ""}}));
   const memoryText=sections.filter(Boolean).join("\n");
   return memoryText?"भूमिका: "+role+". नीचे केवल आपके लॉगिन की अनुमति (Supabase RLS) के अनुसार उपलब्ध ऐप रिकॉर्ड हैं। इन्हें स्थायी ऐप डेटा से पढ़ा गया है; उत्तर इन्हीं रिकॉर्ड से दें, अनुमान न लगाएँ।\n"+memoryText:"";
  }catch(error){console.warn("Role-scoped AI memory unavailable",error);return ""}
 }

function addFloatingAIMessage(role,text){
 if(!aiMessages)return;
 const node=document.createElement("div");
 node.className=role==="user"?"ai-msg ai-user":"ai-msg ai-bot";
 node.textContent=text;
 aiMessages.appendChild(node);
 aiMessages.scrollTop=aiMessages.scrollHeight;
 return node;
}
function appendAISources(container,sources,searchAttempted){
 const valid=(Array.isArray(sources)?sources:[]).filter(s=>s&&/^https:\/\//i.test(s.url));
 if(!container||(!valid.length&&!searchAttempted))return;
 const wrap=document.createElement("div");wrap.className="ai-sources";
 const label=document.createElement("strong");label.textContent="स्रोत / Sources:";wrap.appendChild(label);
 if(!valid.length){const note=document.createElement("span");note.textContent="इस बार सत्यापित वेब स्रोत नहीं मिले; ताज़ा जानकारी की पुष्टि करें।";wrap.appendChild(note)}
 valid.slice(0,5).forEach(source=>{const a=document.createElement("a");a.href=source.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=source.title||new URL(source.url).hostname;wrap.appendChild(a)});
 container.appendChild(wrap);
}
function renderAIAnswer(container,raw){
 if(!container)return;
 const answer=fixRishikaName(String(raw||"")),tick=String.fromCharCode(96).repeat(3);
 container.replaceChildren();
 const addText=(txt)=>{
  const imagePattern=/!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)/g;
  txt.split(/\n\n+/).forEach(line=>{
   line=line.trim();if(!line)return;
   let cursor=0,match;
   while((match=imagePattern.exec(line))){
    const before=line.slice(cursor,match.index).trim();
    if(before){const p=document.createElement("p");p.textContent=cleanAIAnswer(before);container.appendChild(p)}
    const fig=document.createElement("figure");fig.className="ai-answer-image";
    const img=document.createElement("img");img.src=match[2];img.alt=match[1]||"Illustration";img.loading="lazy";img.referrerPolicy="no-referrer";
    img.addEventListener("error",()=>{fig.replaceChildren();const cap=document.createElement("figcaption");cap.textContent="चित्र का स्रोत उपलब्ध नहीं है।";fig.appendChild(cap)},{once:true});
    fig.appendChild(img);if(match[1]){const cap=document.createElement("figcaption");cap.textContent=match[1];fig.appendChild(cap)}
    container.appendChild(fig);cursor=match.index+match[0].length;
   }
   const tail=line.slice(cursor).trim();if(tail){const p=document.createElement("p");p.textContent=cleanAIAnswer(tail);container.appendChild(p)}
  });
 };
 const renderIndiaMap=()=>{
  const fig=document.createElement("figure");fig.className="ai-answer-chart ai-india-map";
  const title=document.createElement("figcaption");title.textContent="भारत का मानचित्र";fig.appendChild(title);
  const img=document.createElement("img");img.className="india-map-asset";img.src="/india-map.svg";img.alt="भारत की रूपरेखा तथा राज्यों और केंद्र शासित प्रदेशों की सीमाएँ";img.loading="eager";img.decoding="async";
  img.addEventListener("error",()=>{img.remove();const note=document.createElement("p");note.setAttribute("role","status");note.textContent="भारत का मानचित्र अभी लोड नहीं हो पाया। कृपया पेज रीफ़्रेश करें।";fig.appendChild(note)},{once:true});
  fig.appendChild(img);
  const credit=document.createElement("small");credit.className="india-map-credit";credit.textContent="मानचित्र डेटा: Abhinav Swami (MIT) • शैक्षिक उपयोग; आधिकारिक सीमाओं हेतु Survey of India से मिलान करें।";fig.appendChild(credit);
  container.appendChild(fig);
 };
 const renderChart=(c)=>{
  const labels=(c.labels||[]).slice(0,8),vals=(c.values||[]).slice(0,8).map(Number);
  if(!labels.length||labels.length!==vals.length||!vals.every(Number.isFinite))throw Error("invalid chart");
  const fig=document.createElement("figure"),title=document.createElement("figcaption");fig.className="ai-answer-chart";title.textContent=c.title||"Graph";fig.appendChild(title);
  const type=String(c.type||"bar").toLowerCase(),max=Math.max(1,...vals),min=Math.min(0,...vals);
  if(type==="pie"){
   const total=vals.reduce((s,v)=>s+Math.max(0,v),0);if(!total)throw Error("zero pie data");
   let acc=0;const stops=vals.map((v,i)=>{const a=acc;acc+=Math.max(0,v)/total*100;return "hsl("+((i*67+12)%360)+" 55% 52%) "+a+"% "+acc+"%"}).join(",");
   const pie=document.createElement("div");pie.className="ai-pie-chart";pie.style.background="conic-gradient("+stops+")";pie.setAttribute("role","img");pie.setAttribute("aria-label",labels.map((l,i)=>l+": "+vals[i]).join(", "));fig.appendChild(pie);
   labels.forEach((label,i)=>{const row=document.createElement("p");row.className="ai-chart-legend";row.textContent=String(label)+": "+vals[i];fig.appendChild(row)});
  }else if(type==="line"){
   const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 320 160");svg.setAttribute("role","img");svg.setAttribute("aria-label",labels.map((l,i)=>l+": "+vals[i]).join(", "));
   const points=vals.map((v,i)=>(20+i*(280/Math.max(1,vals.length-1)))+","+(140-(v-min)/Math.max(1,max-min)*115)).join(" ");
   const line=document.createElementNS(svg.namespaceURI,"polyline");line.setAttribute("points",points);line.setAttribute("fill","none");line.setAttribute("stroke","#8b5143");line.setAttribute("stroke-width","4");line.setAttribute("stroke-linecap","round");line.setAttribute("stroke-linejoin","round");svg.appendChild(line);
   vals.forEach((v,i)=>{const dot=document.createElementNS(svg.namespaceURI,"circle");dot.setAttribute("cx",20+i*(280/Math.max(1,vals.length-1)));dot.setAttribute("cy",140-(v-min)/Math.max(1,max-min)*115);dot.setAttribute("r","4");dot.setAttribute("fill","#7b2d26");svg.appendChild(dot)});
   fig.appendChild(svg);labels.forEach((label,i)=>{const row=document.createElement("p");row.className="ai-chart-legend";row.textContent=String(label)+": "+vals[i];fig.appendChild(row)});
  }else{
   labels.forEach((label,i)=>{const row=document.createElement("div");row.className="ai-chart-row";const name=document.createElement("span");name.textContent=String(label).slice(0,24);const track=document.createElement("div");track.className="ai-chart-track";const bar=document.createElement("div");bar.className="ai-chart-bar";bar.style.width=Math.max(0,Math.min(100,vals[i]/max*100))+"%";track.appendChild(bar);const value=document.createElement("b");value.textContent=String(vals[i]);row.append(name,track,value);fig.appendChild(row)});
  }
  container.appendChild(fig);
 };
 let pos=0;
 while(pos<answer.length){
  const chartAt=answer.indexOf(tick+"chart",pos),mapAt=answer.indexOf("[[INDIA_MAP]]",pos);
  const next=[chartAt,mapAt].filter(i=>i>=0).sort((a,b)=>a-b)[0];
  if(next===undefined){addText(answer.slice(pos));break}
  addText(answer.slice(pos,next));
  if(next===mapAt){renderIndiaMap();pos=mapAt+"[[INDIA_MAP]]".length;continue}
  const dataStart=chartAt+(tick+"chart").length,close=answer.indexOf(tick,dataStart);
  if(close<0){addText(answer.slice(chartAt));break}
  try{renderChart(JSON.parse(answer.slice(dataStart,close).trim()))}catch{addText("Graph could not be displayed. Please check the values and try again.")}
  pos=close+tick.length;
 }
}
function cleanAIAnswer(text){
 return String(text||"")
  .replace(/\[([^\]]+)\]\((?:https?:\/\/[^)]+)\)/g,"$1")
  .replace(/(^|\s)#{1,6}\s*/g,"$1")
  .replace(/\*{1,3}([^*]+)\*{1,3}/g,"$1")
  .replace(/_{1,2}([^_]+)_{1,2}/g,"$1")
  .replace(/[\*_\x60~]/g,"")
  .replace(/^[\s•▪◦*-]+/gm,"")
  .replace(/\b([\p{L}\p{M}]+)(?:[\s,;:]+\1\b)+/giu,"$1")
  .replace(/([.!?।])(?:\s*\1)+/g,"$1")
  .replace(/\s{2,}/g," ")
  .trim();
}
function speakSaraswatiAnswer(text){
 if(!("speechSynthesis" in window)){if(aiVoiceStatus)aiVoiceStatus.textContent="इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है।";return}
 window.speechSynthesis.cancel();
 const spoken=cleanAIAnswer(text);
 if(!spoken)return;
 const english=!/[\u0900-\u097F]/.test(spoken);
 const voices=window.speechSynthesis.getVoices();
 if(!voices.length){window.speechSynthesis.onvoiceschanged=()=>{window.speechSynthesis.onvoiceschanged=null;speakSaraswatiAnswer(text)};if(aiVoiceStatus)aiVoiceStatus.textContent="आवाज़ की भाषा लोड हो रही है…";return}
 const voice=english
  ? voices.find(v=>/^en-IN$/i.test(v.lang))||voices.find(v=>/^en-/i.test(v.lang))
  : voices.find(v=>/^hi-IN$/i.test(v.lang))||voices.find(v=>/^hi(?:-|$)/i.test(v.lang));
 if(!voice){
  if(aiVoiceStatus)aiVoiceStatus.textContent=english?"इस डिवाइस में English आवाज़ उपलब्ध नहीं है।":"इस डिवाइस में Hindi आवाज़ इंस्टॉल नहीं है। Android Settings में Hindi text-to-speech voice डाउनलोड करें।";
  return;
 }
 const utterance=new SpeechSynthesisUtterance(spoken);
 utterance.lang=voice.lang;
 utterance.voice=voice;
 utterance.rate=0.92;
 utterance.onerror=()=>{if(aiVoiceStatus)aiVoiceStatus.textContent="आवाज़ नहीं चल पाई। डिवाइस की भाषा/आवाज़ सेटिंग जाँचें।"};
 window.speechSynthesis.speak(utterance);
}
const aiVoiceStatus=$("aiVoiceStatus");
const aiMic=$("aiMic");
const aiVoiceLang=$("aiVoiceLang");
let aiMediaRecorder=null,aiAudioChunks=[],aiMicStream=null,aiRecordingTimer=null;
let aiVoiceLanguage=window.schoolAiVoiceLanguage||"hi-IN";
if(aiVoiceLang)aiVoiceLang.addEventListener("click",()=>{setLanguage(localStorage.getItem("school_ui_language")==="en"?"hi":"en");aiVoiceLanguage=window.schoolAiVoiceLanguage;});
async function sendVoiceToAI(blob){
 if(!blob||!blob.size){if(aiVoiceStatus)aiVoiceStatus.textContent="आवाज़ रिकॉर्ड नहीं हुई। फिर से प्रयास करें।";return}
 if(blob.size>1800000){if(aiVoiceStatus)aiVoiceStatus.textContent="रिकॉर्डिंग बड़ी है। कृपया 10–12 सेकंड में बोलें।";return}
 const pending=addFloatingAIMessage("assistant","आपकी आवाज़ समझी जा रही है…");
 addFloatingAIMessage("user","🎙️ आवाज़ से पूछा गया सवाल");
 try{
  const audioBase64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");reader.onerror=reject;reader.readAsDataURL(blob)});
  const activePage=typeof activeSchoolPortalMode==="string"?activeSchoolPortalMode:(document.querySelector(".nav-item.active")?.dataset.page||"home");
  const roleMemory=await getRoleAIMemory("voice query");
  const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:floatingAIHistory.slice(-10),preferredLanguage:localStorage.getItem("school_ui_language")==="en"?"en":"hi",audioBase64,mimeType:blob.type||"audio/webm",voiceLanguage:window.schoolAiVoiceLanguage||aiVoiceLanguage,pageContext:{page:activePage,visiblePageContent:"Saraswati Shishu Mandir, Rasulpur, Mau school website.\n"+roleMemory}})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"Voice AI अभी जवाब नहीं दे सका।");
  const answer=cleanAIAnswer(data.answer);if(!answer)throw new Error("आवाज़ का जवाब खाली मिला।");
  if(pending){renderAIAnswer(pending,answer);appendAISources(pending,data.sources,data.searchAttempted);const b=document.createElement("button");b.type="button";b.className="ai-speak-button";b.textContent="🔊 जवाब सुनें";b.addEventListener("click",()=>speakSaraswatiAnswer(answer));pending.append(document.createElement("br"),b)}
  floatingAIHistory.push({role:"assistant",content:answer});
  if(aiVoiceStatus)aiVoiceStatus.textContent="जवाब मिल गया। नीचे 🔊 जवाब सुनें दबाएँ।";
 }catch(error){if(pending)pending.textContent="आवाज़ का जवाब नहीं मिला: "+(error.message||"फिर प्रयास करें।");if(aiVoiceStatus)aiVoiceStatus.textContent="आवाज़ भेजने में समस्या हुई।"}
 finally{if(aiMessages)aiMessages.scrollTop=aiMessages.scrollHeight}
}
async function startVoiceRecording(){
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(SpeechRecognition){
  try{
   const recognition=new SpeechRecognition();
   recognition.lang=aiVoiceLanguage;
   recognition.continuous=false;
   recognition.interimResults=false;
   recognition.maxAlternatives=1;
   aiMic.classList.add("listening");aiMic.textContent="■";
   if(aiVoiceStatus)aiVoiceStatus.textContent="सुन रहा हूँ… अब अपना सवाल बोलें।";
   recognition.onresult=event=>{
    const transcript=event.results?.[0]?.[0]?.transcript?.trim()||"";
    aiMic.classList.remove("listening");aiMic.textContent="🎙️";
    if(!transcript){if(aiVoiceStatus)aiVoiceStatus.textContent="आवाज़ समझ नहीं आई। फिर से माइक दबाएँ।";return}
    if(aiInput){aiInput.value=transcript;if(aiVoiceStatus)aiVoiceStatus.textContent="आपका सवाल भेजा जा रहा है…";aiForm?.requestSubmit()}
   };
   recognition.onerror=event=>{
    aiMic.classList.remove("listening");aiMic.textContent="🎙️";
    if(aiVoiceStatus)aiVoiceStatus.textContent=event.error==="not-allowed"?"माइक की अनुमति दें: Chrome → Site settings → Microphone → Allow.":"आवाज़ पहचान नहीं हुई। फिर से प्रयास करें या सवाल टाइप करें।";
   };
   recognition.onend=()=>{aiMic.classList.remove("listening");aiMic.textContent="🎙️"};
   recognition.start();
   return;
  }catch(error){if(aiVoiceStatus)aiVoiceStatus.textContent="Voice recognition शुरू नहीं हुआ; रिकॉर्डिंग विकल्प आज़मा रहे हैं…"}
 }
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
  aiInput?.focus();
  if(aiVoiceStatus)aiVoiceStatus.textContent="इस ब्राउज़र में voice recognition उपलब्ध नहीं है। Chrome में खोलें या कीबोर्ड का 🎙️ दबाएँ।";
  return;
 }
 try{
  aiMicStream=await navigator.mediaDevices.getUserMedia({audio:true});
  const preferred=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":(MediaRecorder.isTypeSupported("audio/mp4")?"audio/mp4":"");
  aiMediaRecorder=new MediaRecorder(aiMicStream,preferred?{mimeType:preferred}:{});
  aiAudioChunks=[];
  aiMediaRecorder.ondataavailable=e=>{if(e.data?.size)aiAudioChunks.push(e.data)};
  aiMediaRecorder.onstop=()=>{
   const blob=new Blob(aiAudioChunks,{type:aiMediaRecorder.mimeType||"audio/webm"});
   aiMicStream?.getTracks().forEach(t=>t.stop());aiMicStream=null;
   aiMic.classList.remove("listening");aiMic.textContent="🎙️";
   if(aiVoiceStatus)aiVoiceStatus.textContent="रिकॉर्डिंग भेजी जा रही है…";
   sendVoiceToAI(blob);
  };
  aiMediaRecorder.start();
  aiMic.classList.add("listening");aiMic.textContent="■";
  if(aiVoiceStatus)aiVoiceStatus.textContent="सुन रहा हूँ… बोलने के बाद माइक फिर दबाएँ। अधिकतम 12 सेकंड।";
  aiRecordingTimer=setTimeout(()=>{if(aiMediaRecorder?.state==="recording")aiMediaRecorder.stop()},12000);
 }catch(error){
  aiMicStream?.getTracks().forEach(t=>t.stop());aiMicStream=null;
  if(aiVoiceStatus)aiVoiceStatus.textContent=error.name==="NotAllowedError"?"माइक की अनुमति दें: Chrome → Site settings → Microphone → Allow.":"माइक शुरू नहीं हुआ। Chrome में वेबसाइट खोलकर दोबारा प्रयास करें।";
 }
}
if(aiMic)aiMic.addEventListener("click",()=>{
 if(aiMediaRecorder?.state==="recording"){clearTimeout(aiRecordingTimer);aiMediaRecorder.stop();return}
 startVoiceRecording();
});
function openFloatingAI(){
 if(!aiWindow)return;
 aiWindow.classList.add("ai-open");
 aiWindow.classList.remove("hidden");
 aiWindow.setAttribute("aria-hidden","false");
 aiInput?.focus();
}
$("aiLauncher")?.addEventListener("click",openFloatingAI);
$("aiMinimize")?.addEventListener("click",()=>{
 aiWindow?.classList.remove("ai-open");
 aiWindow?.classList.add("hidden");
 aiWindow?.setAttribute("aria-hidden","true");
});
$("aiClear")?.addEventListener("click",()=>{
 floatingAIHistory.length=0;
 if(aiMessages)aiMessages.innerHTML='<div class="ai-msg ai-bot"><b>नमस्ते! 🙏</b><br>मैं ऋषिका मिश्रा हूँ। स्कूल और वेबसाइट से जुड़े सवाल पूछें।</div>';
});
document.querySelectorAll("[data-ai-prompt]").forEach(button=>button.addEventListener("click",()=>{
 if(!aiInput||!aiForm)return;
 aiInput.value=button.dataset.aiPrompt||"";
 openFloatingAI();
 aiForm.requestSubmit();
}));
aiForm?.addEventListener("submit",async event=>{
 event.preventDefault();
 const question=aiInput?.value.trim();
 if(!question)return;
 const send=$("aiSend");
 const shoppingIntent=/(खरीद|खरीदना|खरीदनी|मंगाना|मंगवाना|ऑर्डर करना|ऑर्डर चाहिए|कहाँ से खरीद|दाम बताओ|कीमत बताओ|\\bkharid\\w*|\\bmangwa\\w*|\\blena hai\\b|\\bbuy\\b|\\bpurchase\\b|\\bshop\\b|\\border\\b|\\bshopping\\b|where can i buy|(?:dress|shirt|shoes|shoe|saree|mobile|phone|laptop|watch|bag|uniform|joota|joote|kapde|clothes|jeans|kurti|suit)\\s+(?:chahiye|buy|purchase|lena|order))/i.test(question);
 if(shoppingIntent){
  addFloatingAIMessage("user",question);
  aiInput.value="";
  const result=addFloatingAIMessage("assistant","");
  if(result){
   const note=document.createElement("p");
   note.textContent="आपको केवल सरस्वती शिशु मंदिर के अपने स्कूल स्टोर पर भेजा जा रहा है। यहाँ उपलब्ध किताबें, यूनिफॉर्म और स्कूल का सामान देखें। जो सामान स्टोर में उपलब्ध नहीं है, उसके लिए स्कूल कार्यालय से संपर्क करें।";
   result.appendChild(note);
   const openStore=document.createElement("button");
   openStore.className="primary";
   openStore.type="button";
   openStore.textContent="स्कूल स्टोर खोलें";
   openStore.addEventListener("click",()=>openModule("store"));
   result.appendChild(openStore);
  }
  if(aiMessages)aiMessages.scrollTop=aiMessages.scrollHeight;
  openModule("store");
  return;
 }
 addFloatingAIMessage("user",question);
 aiInput.value="";
 aiInput.disabled=true;
 if(send)send.disabled=true;
 const pending=addFloatingAIMessage("assistant",localStorage.getItem("school_ui_language")==="en"?"Preparing your answer…":"जवाब तैयार हो रहा है…");
 floatingAIHistory.push({role:"user",content:question});
 try{
  const activePage=typeof activeSchoolPortalMode==="string"?activeSchoolPortalMode:(document.querySelector(".nav-item.active")?.dataset.page||"home");
  const roleMemory=await getRoleAIMemory(question);
  const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:floatingAIHistory.slice(-6),preferredLanguage:localStorage.getItem("school_ui_language")==="en"?"en":"hi",pageContext:{page:activePage,visiblePageContent:"Saraswati Shishu Mandir school website. Main areas: Management, Teacher + Staff, Parent + Student, Fees, Store, Attendance, Reports and Live Classes.\n"+roleMemory}}),signal:AbortSignal.timeout(35000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"AI सेवा अभी उपलब्ध नहीं है।");
  const answer=fixRishikaName(String(data.answer||"").trim());
  if(!answer)throw new Error("AI से खाली जवाब मिला।");
  if(pending){
   renderAIAnswer(pending,answer);
   appendAISources(pending,data.sources);
   const speakButton=document.createElement("button");
   speakButton.type="button";speakButton.className="ai-speak-button";speakButton.textContent="🔊 जवाब सुनें";
   speakButton.addEventListener("click",()=>speakSaraswatiAnswer(answer));
   pending.appendChild(document.createElement("br"));pending.appendChild(speakButton);
  }
  if(aiVoiceStatus)aiVoiceStatus.textContent="जवाब मिल गया। अब जवाब सुनें।";
  speakSaraswatiAnswer(answer);
  floatingAIHistory.push({role:"assistant",content:answer});
 }catch(error){
  if(pending)pending.textContent=(localStorage.getItem("school_ui_language")==="en"?"No answer yet: ":"अभी जवाब नहीं मिला: ")+(error.message||(localStorage.getItem("school_ui_language")==="en"?"Please try again shortly.":"कृपया थोड़ी देर बाद फिर प्रयास करें।"));
  floatingAIHistory.pop();
 }finally{
  aiInput.disabled=false;
  if(send)send.disabled=false;
  aiInput.focus();
  if(aiMessages)aiMessages.scrollTop=aiMessages.scrollHeight;
 }
});


// Role-based school dashboard: read-only student/parent panels and teacher homework assignment.
function roleDate(value){
 if(!value)return "—";
 const d=new Date(String(value).length===10?value+"T00:00:00":value);
 if(Number.isNaN(d.getTime()))return escapeHtml(value);
 return d.toLocaleDateString(document.documentElement.lang==="en"?"en-IN":"hi-IN");
}
function roleList(title,items,renderItem,emptyText){
 let html='<section class="admin-section"><h3>'+escapeHtml(title)+'</h3><div class="admin-list">';
 if(!items||!items.length)html+='<p class="muted">'+escapeHtml(emptyText||"No records yet.")+'</p>';
 else html+=items.map(renderItem).join("");
 return html+'</div></section>';
}
function roleRecord(title,detail){
 return '<div class="admin-record"><b>'+escapeHtml(title||"—")+'</b><small>'+escapeHtml(detail||"")+'</small></div>';
}
async function enhanceRoleDashboard(session,profile,host,assignments){
 const role=profile.role,family=["student","parent"].includes(role),worker=["teacher","staff"].includes(role);
 const hub=document.createElement("section");hub.className="role-service-hub";
 const tiles=family?[
 ["homework","📚","होमवर्क","काम और फाइलें"],["fees","💳","फीस","बिल और भुगतान"],["progress","📈","बच्चे की प्रगति","रिजल्ट और उपस्थिति"],["store","🛍️","School Store","यूनिफॉर्म और सामान"],["purchases","🧾","खरीदारी","बच्चे ने क्या खरीदा"],["donation","🙏","दान / Donation","विद्यालय सहयोग"],["complaint","📝","शिकायत","Management को भेजें"],["studentdetails","👧","बच्चे का विवरण","कक्षा और रिकॉर्ड"]]:
 role==="teacher"?[["attendance","📍","अटेंडेंस","फोटो और GPS से लगाएँ"],["payroll","💼","पेरोल / सैलरी","अपना वेतन और भुगतान"],["homework","📚","होमवर्क असाइन","कक्षा को काम दें"],["students","🎓","कक्षा के बच्चे","विद्यार्थी विवरण देखें"],["complaint","📝","शिकायत","Management को भेजें"],["donation","🙏","दान / Donation","विद्यालय सहयोग"]]:role==="staff"?[["payroll","💼","पेरोल / सैलरी","अपना वेतन और भुगतान"],["complaint","📝","शिकायत","Management को भेजें"],["donation","🙏","दान / Donation","विद्यालय सहयोग"]]:[];
 if(tiles.length){hub.innerHTML='<div class="role-hub-heading"><span>'+ (family?"🎒":"👩‍🏫")+'</span><div><h3>'+ (family?"Student & Parent Services":role==="teacher"?"Teacher Dashboard":"Staff Dashboard")+'</h3><p>'+ (family?"फीस, पढ़ाई, प्रगति और विद्यालय की जरूरी सेवाएँ":role==="teacher"?"शिक्षक की हाजिरी, पेरोल, होमवर्क और लाइव क्लास":"स्टाफ की हाजिरी, पेरोल और विद्यालय सेवाएँ")+'</p></div></div><div class="student-parent-service-grid">'+tiles.map(t=>'<button type="button" data-role-service="'+t[0]+'"><span>'+t[1]+'</span><b>'+t[2]+'</b><small>'+t[3]+'</small></button>').join("")+'</div>';host.prepend(hub);}
 if(family){
  const relation=role==="parent"?"parent_user_id":"student_user_id";
  const {data:linked}=await client.from("students").select("id,student_name,admission_no,class_id,classes(class_name,section)").eq(relation,session.user.id).eq("is_active",true);
  const ids=(linked||[]).map(s=>s.id);
  if(ids.length){
   const [results,attendance]=await Promise.all([client.from("results").select("marks_obtained,maximum_marks,published_at").in("student_id",ids).not("published_at","is",null),client.from("student_attendance").select("status").in("student_id",ids)]);
   const total=results.data?.reduce((n,x)=>n+Number(x.maximum_marks||0),0)||0,obtained=results.data?.reduce((n,x)=>n+Number(x.marks_obtained||0),0)||0,present=attendance.data?.filter(x=>String(x.status||"").toLowerCase()==="present").length||0;
   const card=document.createElement("section");card.id="roleProgressSummary";card.className="role-progress-summary";card.innerHTML='<h3>📈 बच्चे की प्रगति</h3><div class="role-progress-grid"><div><b>'+(total?Math.round(obtained/total*100)+"%":"—")+'</b><small>प्रकाशित अंकों का औसत</small></div><div><b>'+(attendance.data?.length?Math.round(present/attendance.data.length*100)+"%":"—")+'</b><small>दर्ज उपस्थिति</small></div><div><b>'+(results.data?.length||0)+'</b><small>प्रकाशित विषय / परिणाम</small></div></div><p class="muted">सारांश प्रकाशित परिणाम और दर्ज उपस्थिति से बनता है।</p>';host.append(card);
   const orders=role==="parent"?await client.from("store_orders").select("id,total_amount,payment_status,order_status,created_at,store_order_items(product_name,quantity,line_total)").eq("parent_user_id",session.user.id).order("created_at",{ascending:false}).limit(20):await client.from("store_orders").select("id,total_amount,payment_status,order_status,created_at,store_order_items(product_name,quantity,line_total)").in("student_id",ids).order("created_at",{ascending:false}).limit(20);
   const history=document.createElement("section");history.id="rolePurchaseHistory";history.className="admin-section";history.innerHTML="<h3>🧾 बच्चे की स्कूल स्टोर खरीदारी</h3>";
   const list=document.createElement("div");list.className="admin-list";
   (orders.data||[]).forEach(o=>{const row=document.createElement("article");row.className="admin-record";row.innerHTML='<b>ऑर्डर '+String(o.id).slice(0,8)+' · ₹'+Number(o.total_amount||0).toLocaleString("en-IN")+'</b><small>'+escapeHtml((o.store_order_items||[]).map(x=>x.product_name+" × "+x.quantity).join(", ")||"सामान विवरण उपलब्ध नहीं")+" · "+escapeHtml(o.order_status||"Pending")+" · "+escapeHtml(roleDate(o.created_at))+'</small>';list.append(row)});
   if(!orders.data?.length)list.innerHTML='<p class="muted">अभी खरीदारी रिकॉर्ड उपलब्ध नहीं है।</p>';history.append(list);host.append(history);
  }
  const complaint=document.createElement("section");complaint.id="familyComplaintSection";complaint.className="admin-section";complaint.innerHTML='<h3>📝 शिकायत / अनुरोध दर्ज करें</h3><form id="familyGrievanceForm" class="login"><label>विभाग<select id="familyGrievanceCategory" required><option value="homework">होमवर्क</option><option value="fees">फीस</option><option value="store">स्कूल स्टोर</option><option value="student">विद्यार्थी</option><option value="other">अन्य</option></select></label><label>विषय<input id="familyGrievanceSubject" required maxlength="180"></label><label>विवरण<textarea id="familyGrievanceDescription" required maxlength="3000"></textarea></label><button class="primary" type="submit">Management को शिकायत भेजें</button><p id="familyGrievanceStatus" role="status"></p></form>';host.append(complaint);
  $("familyGrievanceForm")?.addEventListener("submit",async e=>{e.preventDefault();const status=$("familyGrievanceStatus");status.textContent="शिकायत भेजी जा रही है…";const {error}=await client.from("grievances").insert({raised_by:session.user.id,category:$("familyGrievanceCategory").value,subject:$("familyGrievanceSubject").value.trim(),description:$("familyGrievanceDescription").value.trim(),status:"open"});status.textContent=error?"शिकायत नहीं भेजी गई: "+error.message:"शिकायत Management को भेज दी गई।";if(!error)e.target.reset()});
 }
 if(role==="teacher"&&assignments?.length){
  const classIds=[...new Set(assignments.map(a=>a.class_id).filter(Boolean))],st=await client.from("students").select("student_name,admission_no,section,classes(class_name,section)").in("class_id",classIds).eq("is_active",true).order("student_name");
  const sec=document.createElement("section");sec.id="teacherStudentDetails";sec.className="admin-section";sec.innerHTML='<h3>🎓 आपकी कक्षा के विद्यार्थी</h3><p>केवल आपके असाइन किए गए क्लास के विद्यार्थी दिखते हैं। निजी जानकारी Management नियंत्रित करता है।</p>';
  const list=document.createElement("div");list.className="admin-list";(st.data||[]).forEach(x=>{const row=document.createElement("article");row.className="admin-record";row.innerHTML='<b>'+escapeHtml(x.student_name)+'</b><small>Admission: '+escapeHtml(x.admission_no||"—")+' · '+escapeHtml(x.classes?.class_name||"कक्षा निर्धारित नहीं")+' · सेक्शन '+escapeHtml(x.section||x.classes?.section||"—")+'</small>';list.append(row)});if(!st.data?.length)list.innerHTML='<p class="muted">आपकी कक्षा में अभी विद्यार्थी रिकॉर्ड नहीं मिला।</p>';sec.append(list);host.append(sec);
 }
 if(role==="staff"){
  const pay=await client.from("staff_salary").select("salary_month,gross_amount,deductions,paid_amount,status").eq("staff_user_id",session.user.id).order("salary_month",{ascending:false}).limit(24);
  const sec=document.createElement("section");sec.id="staffPayrollSummary";sec.className="admin-section";sec.innerHTML="<h3>💼 आपका वेतन / Payroll</h3>";
  const list=document.createElement("div");list.className="admin-list";(pay.data||[]).forEach(x=>{const row=document.createElement("article");row.className="admin-record";row.innerHTML='<b>'+escapeHtml(String(x.salary_month||"").slice(0,7))+' · ₹'+Number(x.gross_amount||0).toLocaleString("en-IN")+'</b><small>कटौती ₹'+Number(x.deductions||0).toLocaleString("en-IN")+' · भुगतान ₹'+Number(x.paid_amount||0).toLocaleString("en-IN")+' · '+escapeHtml(x.status||"pending")+'</small>';list.append(row)});if(!pay.data?.length)list.innerHTML='<p class="muted">Management ने अभी वेतन रिकॉर्ड नहीं जोड़ा है।</p>';sec.append(list);host.append(sec);
  const gr=document.createElement("section");gr.id="staffComplaintSection";gr.className="admin-section";gr.innerHTML='<h3>📝 शिकायत / अनुरोध</h3><form id="staffGrievanceForm" class="login"><label>विषय<input id="staffGrievanceSubject" required maxlength="180"></label><label>विवरण<textarea id="staffGrievanceDescription" required maxlength="3000"></textarea></label><button class="primary" type="submit">Management को भेजें</button><p id="staffGrievanceStatus" role="status"></p></form>';host.append(gr);
  $("staffGrievanceForm")?.addEventListener("submit",async e=>{e.preventDefault();const status=$("staffGrievanceStatus");status.textContent="शिकायत भेजी जा रही है…";const {error}=await client.from("grievances").insert({raised_by:session.user.id,category:"staff",subject:$("staffGrievanceSubject").value.trim(),description:$("staffGrievanceDescription").value.trim(),status:"open"});status.textContent=error?"शिकायत नहीं भेजी गई: "+error.message:"शिकायत Management को भेज दी गई।";if(!error)e.target.reset()});
 }
 host.querySelectorAll("[data-role-service]").forEach(b=>b.addEventListener("click",()=>{
  const action=b.dataset.roleService,sections=[...host.querySelectorAll("section")],find=terms=>sections.find(s=>terms.some(t=>s.textContent.toLowerCase().includes(t.toLowerCase())));
  if(action==="store"){openStorePage();$("moduleDetail")?.classList.remove("hidden");return}
  if(action==="donation"){showPortal("donation");return}
  let target=null;
  if(action==="homework")target=$("roleHomeworkForm")||find(["होमवर्क","homework"]);
  if(action==="fees")target=find(["फीस की रसीदें","fee invoices"]);
  if(action==="progress")target=$("roleProgressSummary")||find(["प्रकाशित परिणाम","published results"]);
  if(action==="purchases")target=$("rolePurchaseHistory");
  if(action==="studentdetails")target=find(["जुड़े हुए विद्यार्थी","linked student"]);
  if(action==="attendance")target=$("teacherAttendanceForm")||find(["उपस्थिति","attendance"]);
  if(action==="payroll")target=find(["आपका ड्यूटी के हिसाब से बना वेतन","मासिक वेतन विवरण","आपका वेतन","payroll"]);
  if(action==="students")target=$("teacherStudentDetails");
  if(action==="complaint")target=$("familyComplaintSection")||$("teacherGrievanceForm")||$("staffComplaintSection");
  if(target){
   let root=target;while(root.parentElement&&root.parentElement!==host)root=root.parentElement;
   [...host.children].forEach(el=>{if(el===root)el.style.display="";else if(el.id!=="roleModuleLauncher")el.style.display="none"});
   const launcher=host.querySelector("#roleModuleLauncher"),grid=launcher?.querySelector(".role-module-icon-grid"),back=launcher?.querySelector(".role-module-back");
   if(grid)grid.hidden=true;if(launcher?.querySelector("p"))launcher.querySelector("p").hidden=true;if(back)back.hidden=false;
   root.scrollIntoView({behavior:"smooth",block:"start"});
  }
 }));
}

function setupRoleModuleLauncher(host,profile,english){
 const old=host.querySelector("#roleModuleLauncher");if(old)old.remove();
 const hub=host.querySelector(".role-service-hub");if(!hub)return;
 const family=["parent","student"].includes(profile.role);
 if(family){
  const items=[["homework","📚","होमवर्क"],["live","🎥","लाइव क्लासेस"],["donation","🙏","दान / डोनेशन"],["gallery","🖼️","स्कूल गैलरी"],["notices","📢","सूचना"],["grievance","📝","शिकायत"],["books","📖","बुक दान"],["contacts","☎️","स्कूल संपर्क"],["store","🛍️","स्कूल स्टोर"],["fees","💳","फीस जमा / रिफंड रिकॉर्ड"],["manual","📘","यूजर मैनुअल"],["results","📊","रिपोर्ट कार्ड"]];
  const sections=[...host.children].filter(x=>x.tagName==="SECTION"&&x!==hub);sections.forEach(x=>{x.dataset.familyPanel="1";x.style.display="none"});
  hub.innerHTML='<div class="role-hub-heading"><h2>अभिभावक एवं छात्र डैशबोर्ड</h2><p>अपनी जरूरत का विकल्प चुनें।</p></div>';
  const grid=document.createElement("div");grid.className="role-module-icon-grid unified-role-dashboard";grid.id="familyServiceGrid";
  const panel=document.createElement("section");panel.className="admin-section";panel.hidden=true;panel.id="familyServiceDetail";
  const back=document.createElement("button");back.type="button";back.className="outline";back.textContent="↩️ डैशबोर्ड पर वापस";
  const heading=document.createElement("h3"),body=document.createElement("div");panel.append(back,heading,body);hub.append(grid,panel);
  const show=(label,html)=>{heading.textContent=label;body.innerHTML=html;grid.hidden=true;panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"})};
  const findSection=(re)=>sections.find(s=>re.test((s.querySelector("h2,h3,h4")?.textContent||"").toLowerCase()));
  const openSection=(label,re,empty)=>{const s=findSection(re);if(!s){show(label,empty||"<p>यह जानकारी अभी उपलब्ध नहीं है।</p>");return}sections.forEach(x=>x.style.display="none");panel.hidden=true;grid.hidden=true;s.style.display="";const b=document.createElement("button");b.type="button";b.className="outline";b.textContent="↩️ डैशबोर्ड पर वापस";b.addEventListener("click",()=>{b.remove();s.style.display="none";grid.hidden=false;hub.scrollIntoView({behavior:"smooth"})},{once:true});s.prepend(b);s.scrollIntoView({behavior:"smooth",block:"start"})};
  items.forEach(([key,icon,label])=>{const b=document.createElement("button");b.type="button";b.className="feature-shortcut role-icon-only";b.innerHTML='<span aria-hidden="true">'+icon+'</span><b>'+label+'</b>';b.addEventListener("click",async()=>{
   if(key==="homework"){openSection(label,/homework|होमवर्क/);return}
   if(key==="live"){const s=host.querySelector("#liveClassRoleSection");if(s){sections.forEach(x=>x.style.display="none");panel.hidden=true;grid.hidden=true;s.style.display="";const rb=document.createElement("button");rb.type="button";rb.className="outline";rb.textContent="↩️ डैशबोर्ड पर वापस";rb.addEventListener("click",()=>{rb.remove();s.style.display="none";grid.hidden=false;hub.scrollIntoView({behavior:"smooth"})},{once:true});s.prepend(rb);s.scrollIntoView({behavior:"smooth",block:"start"});}else show(label,"<p>अभी कोई लाइव क्लास उपलब्ध नहीं है। शिक्षक द्वारा क्लास शुरू होने पर यहाँ दिखाई देगी।</p>");return}
   if(key==="notices"){openSection(label,/notice|सूचना/);return}
   if(key==="results"){openSection(label,/result|रिजल्ट|परिणाम|प्रगति|progress/,"<p>अभी प्रकाशित रिपोर्ट कार्ड उपलब्ध नहीं है।</p>");return}
   if(key==="fees"){const s=findSection(/fee|फीस/);show(label,'<p>फीस जमा करने के लिए नीचे टैप करें। फीस की रसीदें और रिकॉर्ड आपके खाते में दिखाई देंगे। रिफंड का रिकॉर्ड प्रबंधन द्वारा दर्ज होने पर दिखेगा।</p><p><a class="primary" href="/fee-payment.html">💳 फीस जमा करें</a></p>'+(s?'<div id="familyFeeCopy"></div>':'<p>अभी फीस रिकॉर्ड उपलब्ध नहीं है।</p>'));if(s)document.getElementById("familyFeeCopy").append(s.cloneNode(true));return}
   if(key==="donation"){showPortal("donation");return}
   if(key==="gallery"){showPortal("schoolGallery");return}
   if(key==="store"){await openStorePage();return}
   if(key==="grievance"){show(label,'<p>अपनी समस्या विद्यालय प्रबंधन को भेजें।</p><form id="familyGrievanceForm" class="login"><label>विभाग<select id="familyGrievanceCategory"><option value="academic">पढ़ाई / होमवर्क</option><option value="fee">फीस</option><option value="facility">विद्यालय सुविधा</option><option value="other">अन्य</option></select></label><label>विषय<input id="familyGrievanceSubject" maxlength="180" required></label><label>विवरण<textarea id="familyGrievanceDescription" rows="4" maxlength="3000" required></textarea></label><button class="primary">शिकायत भेजें</button><p id="familyGrievanceStatus" role="status"></p></form>');document.getElementById("familyGrievanceForm").addEventListener("submit",async e=>{e.preventDefault();const {data:{session}}=await client.auth.getSession();const {error}=await client.from("grievances").insert({raised_by:session.user.id,category:document.getElementById("familyGrievanceCategory").value,subject:document.getElementById("familyGrievanceSubject").value.trim(),description:document.getElementById("familyGrievanceDescription").value.trim(),status:"open"});document.getElementById("familyGrievanceStatus").textContent=error?"शिकायत जमा नहीं हुई: "+error.message:"शिकायत प्रबंधन को भेज दी गई।";if(!error)e.target.reset()});return}
   if(key==="books"){show(label,'<p>विद्यालय को किताबें दान करने के लिए विवरण भरें।</p><form id="familyBookForm" class="login"><label>दानदाता का नाम<input id="familyBookDonor" maxlength="160" required></label><label>विद्यार्थी ID (वैकल्पिक)<input id="familyBookStudent" maxlength="80"></label><label>कक्षा<input id="familyBookClass" maxlength="80"></label><label>किताब का नाम<input id="familyBookTitle" maxlength="200" required></label><label>संख्या<input id="familyBookQty" type="number" min="1" max="500" value="1" required></label><label>किताब की स्थिति<textarea id="familyBookCondition" rows="2" maxlength="500"></textarea></label><button class="primary">बुक दान जमा करें</button><p id="familyBookStatus" role="status"></p></form>');document.getElementById("familyBookDonor").value=profile.full_name||"";document.getElementById("familyBookForm").addEventListener("submit",async e=>{e.preventDefault();const {data:{session}}=await client.auth.getSession();const {error}=await client.from("school_book_donations").insert({donor_user_id:session.user.id,donor_name:document.getElementById("familyBookDonor").value.trim(),student_code:document.getElementById("familyBookStudent").value.trim()||null,class_name:document.getElementById("familyBookClass").value.trim()||null,book_title:document.getElementById("familyBookTitle").value.trim(),quantity:Number(document.getElementById("familyBookQty").value),book_condition:document.getElementById("familyBookCondition").value.trim()||null});document.getElementById("familyBookStatus").textContent=error?"बुक दान जमा नहीं हुआ: "+error.message:"बुक दान का विवरण विद्यालय को भेज दिया गया।";if(!error)e.target.reset()});return}
   if(key==="contacts"){show(label,"<p>विद्यालय संपर्क विवरण लोड हो रहे हैं…</p>");const {data,error}=await client.from("school_contacts").select("contact_name,contact_role,phone,email,details").eq("is_active",true).order("contact_name").limit(100);body.innerHTML=error?"<p>संपर्क सूची नहीं खुली।</p>":(data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.contact_name)+'</b><small>'+escapeHtml(x.contact_role||"विद्यालय संपर्क")+'</small><p>'+escapeHtml(x.details||"")+'</p><p>'+(x.phone?'<a href="tel:'+escapeAttr(x.phone)+'">'+escapeHtml(x.phone)+'</a> ':"")+(x.email?'<a href="mailto:'+escapeAttr(x.email)+'">'+escapeHtml(x.email)+'</a>':"")+'</p></article>').join("")||"<p>विद्यालय ने अभी संपर्क विवरण प्रकाशित नहीं किए हैं।</p>";return}
   if(key==="manual"){show(label,"<h4>अभिभावक एवं छात्र यूजर मैनुअल</h4><ol><li>होमवर्क में अपनी कक्षा का कार्य और फाइल देखें।</li><li>लाइव क्लासेस में चालू कक्षा से जुड़ें।</li><li>दान और बुक दान में सही विवरण जमा करें।</li><li>सूचना में विद्यालय के नए नोटिस पढ़ें।</li><li>शिकायत में समस्या भेजें।</li><li>स्कूल संपर्क से विद्यालय से बात करें।</li><li>स्कूल स्टोर से सामान देखें और ऑर्डर करें।</li><li>फीस जमा / रिफंड रिकॉर्ड में भुगतान और पुष्टि देखें।</li></ol><p>अपना Access Code, पासवर्ड या OTP किसी से साझा न करें।</p>");return}
  });grid.append(b)});
  back.addEventListener("click",()=>{panel.hidden=true;grid.hidden=false;sections.forEach(s=>s.style.display="none");hub.scrollIntoView({behavior:"smooth"})});
  sections.forEach(s=>s.style.display="none");hub.style.display="";return;
 }
 if(["teacher","staff"].includes(profile.role)){
  const items=[["attendance","📍","GPS हाजिरी"],["payroll","💼","पेरोल / सैलरी"],["homework","📚","क्लास के हिसाब से होमवर्क"],["live","🎥","लाइव क्लासेस"],["notices","📢","सूचना"],["gallery","🖼️","स्कूल गैलरी"],["contacts","☎️","स्कूल संपर्क"],["complaint","📝","शिकायत"],["donation","🙏","दान"],["manual","📘","यूजर मैनुअल"]];
  const sections=[...host.querySelectorAll("section")].filter(s=>s!==hub);
  hub.innerHTML='<div class="role-hub-heading"><h2>'+(profile.role==="teacher"?"शिक्षक डैशबोर्ड":"स्टाफ डैशबोर्ड")+'</h2><p>'+(profile.role==="teacher"?"शिक्षक के लिए अलग सुरक्षित सेवाएँ।":"स्टाफ के लिए अलग सुरक्षित सेवाएँ।")+'</p></div>';
  const grid=document.createElement("div");grid.className="role-module-icon-grid unified-role-dashboard";
  const panel=document.createElement("section");panel.className="admin-section";panel.hidden=true;
  const back=document.createElement("button");back.type="button";back.className="outline";back.textContent="↩️ डैशबोर्ड पर वापस";
  const heading=document.createElement("h3"),body=document.createElement("div");panel.append(back,heading,body);hub.append(grid,panel);
  const show=(label,html)=>{heading.textContent=label;body.innerHTML=html;grid.hidden=true;panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"})};
  const open=(key,label,re,empty)=>{const s=sections.find(x=>re.test((x.querySelector("h2,h3,h4")?.textContent||"").toLowerCase()));if(!s){show(label,empty||"<p>यह सुविधा अभी उपलब्ध नहीं है।</p>");return}sections.forEach(x=>x.style.display="none");panel.hidden=true;grid.hidden=true;s.style.display="";const b=document.createElement("button");b.type="button";b.className="outline";b.textContent="↩️ डैशबोर्ड पर वापस";b.addEventListener("click",()=>{b.remove();s.style.display="none";grid.hidden=false;hub.scrollIntoView({behavior:"smooth"})},{once:true});s.prepend(b);s.scrollIntoView({behavior:"smooth",block:"start"})};
  items.forEach(([key,ic,label])=>{const b=document.createElement("button");b.type="button";b.className="feature-shortcut role-icon-only";b.innerHTML='<span aria-hidden="true">'+ic+'</span><b>'+label+'</b>';b.addEventListener("click",async()=>{
   if(key==="attendance"){open(key,label,/gps|फोटो और gps|उपस्थिति|attendance/,"<p>GPS और फोटो हाजिरी का फॉर्म इस भूमिका के लिए अभी उपलब्ध नहीं है।");return}
   if(key==="payroll"){open(key,label,/आपकी ड्यूटी का सारांश|आपका ड्यूटी के हिसाब से बना वेतन|मासिक वेतन विवरण|आपका वेतन|payroll|salary/);return}
   if(key==="homework"){open(key,label,/होमवर्क दें|assign homework|आपके दिए हुए होमवर्क/,"<p>होमवर्क असाइन करने की सुविधा शिक्षक के लिए उपलब्ध है। अपनी कक्षा/विषय Management से असाइन करवाएँ।");return}
   if(key==="live"){const s=host.querySelector("#liveClassRoleSection");if(s){open(key,label,/^$/);s.style.display="";panel.hidden=true;grid.hidden=true;const rb=document.createElement("button");rb.type="button";rb.className="outline";rb.textContent="↩️ डैशबोर्ड पर वापस";rb.addEventListener("click",()=>{rb.remove();s.style.display="none";grid.hidden=false;hub.scrollIntoView({behavior:"smooth"})},{once:true});s.prepend(rb);s.scrollIntoView({behavior:"smooth",block:"start"})}else show(label,"<p>अभी लाइव क्लास उपलब्ध नहीं है।</p>");return}
   if(key==="notices"){open(key,label,/school notices|विद्यालय सूचनाएँ|सूचना|notice/);return}
   if(key==="gallery"){showPortal("schoolGallery");return}
   if(key==="contacts"){show(label,"<p>विद्यालय संपर्क विवरण लोड हो रहे हैं…</p>");const {data,error}=await client.from("school_contacts").select("contact_name,contact_role,phone,email,details").eq("is_active",true).order("contact_name").limit(100);body.innerHTML=error?"<p>संपर्क सूची अभी नहीं खुली।</p>":(data||[]).map(x=>'<article class="admin-record"><b>'+escapeHtml(x.contact_name)+'</b><small>'+escapeHtml(x.contact_role||"विद्यालय संपर्क")+'</small><p>'+escapeHtml(x.details||"")+'</p><p>'+(x.phone?'<a href="tel:'+escapeAttr(x.phone)+'">'+escapeHtml(x.phone)+'</a> ':"")+(x.email?'<a href="mailto:'+escapeAttr(x.email)+'">'+escapeHtml(x.email)+'</a>':"")+'</p></article>').join("")||"<p>अभी संपर्क विवरण प्रकाशित नहीं हैं।</p>";return}
   if(key==="complaint"){open(key,label,/शिकायत|complaint|grievance/,"<p>शिकायत फॉर्म अभी उपलब्ध नहीं है।");return}
   if(key==="donation"){showPortal("donation");return}
   if(key==="manual"){show(label,"<ol><li>GPS हाजिरी के लिए कैमरा और लोकेशन की अनुमति दें।</li><li>पेरोल में अपना वेतन और भुगतान देखें।</li><li>शिक्षक अपनी असाइन की गई कक्षा और विषय चुनकर होमवर्क दें।</li><li>लाइव क्लासेस से ऑनलाइन कक्षा शुरू करें या जुड़ें।</li><li>सूचना और स्कूल गैलरी देखें; गैलरी में बदलाव का अधिकार नहीं है।</li><li>स्कूल संपर्क से कार्यालय से बात करें।</li><li>शिकायत प्रबंधन को भेजें और दान विकल्प से सहयोग करें।</li></ol><p>अपना पासवर्ड और OTP किसी से साझा न करें।</p>");return}
  });grid.append(b)});
  back.addEventListener("click",()=>{panel.hidden=true;grid.hidden=false;sections.forEach(s=>s.style.display="none");hub.scrollIntoView({behavior:"smooth"})});
  sections.forEach(s=>s.style.display="none");hub.style.display="";return;
 }
 const sections=[...host.children].filter(el=>el.tagName==="SECTION"&&el!==hub&&(el.id==="liveClassRoleSection"||el.classList.contains("admin-section")||el.classList.contains("role-progress-summary")||el.classList.contains("role-service-hub")));
 const iconFor=(label,section)=>{if(section.id==="liveClassRoleSection")return"🎥";const t=label.toLowerCase();if(/fee|फीस|payment|भुगतान/.test(t))return"💳";if(/attendance|अटेंडेंस|हाजिरी/.test(t))return"📍";if(/homework|होमवर्क|assignment/.test(t))return"📚";if(/report|progress|रिपोर्ट|प्रोग्रेस|परिणाम/.test(t))return"📊";if(/complaint|शिकायत|grievance/.test(t))return"📝";if(/payroll|salary|वेतन|पेरोल/.test(t))return"💼";if(/store|shop|स्टोर|दुकान/.test(t))return"🛍️";if(/donat|दान/.test(t))return"🙏";if(/live|class|क्लास|कक्षा/.test(t))return"🎥";if(/notice|नोटिस|सूचना/.test(t))return"📢";if(/gallery|photo|गैलरी|फोटो/.test(t))return"🖼️";if(/student|विद्यार्थी|बच्चे/.test(t))return"🎓";if(/staff|कर्मचारी|teacher|शिक्षक/.test(t))return"👩‍🏫";if(/task|टास्क|कार्य/.test(t))return"📋";if(/user|यूजर|account|अकाउंट|पहचान|employee/.test(t))return"👤";return"🔹"};
 const grid=document.createElement("div");grid.className="role-module-icon-grid unified-role-dashboard";grid.setAttribute("aria-label",english?"Your role dashboard":"आपका रोल डैशबोर्ड");
 const back=document.createElement("button");back.type="button";back.className="outline role-module-back";back.textContent=english?"↩ Back":"↩️ डैशबोर्ड";back.hidden=true;
 const unique=[],seen=new Set();sections.forEach(section=>{const label=(section.querySelector("h3,h2,h4")?.textContent||"School service").trim().replace(/\s+/g," ").slice(0,72),key=label.toLocaleLowerCase();if(seen.has(key)){section.style.display="none";return}seen.add(key);unique.push({section,label,icon:iconFor(label,section)});section.style.display="none"});
 hub.querySelectorAll("[data-role-service]").forEach(b=>b.remove());hub.querySelector(".student-parent-service-grid")?.remove();const heading=hub.querySelector(".role-hub-heading");if(heading)heading.querySelector("p")?.remove();
 unique.forEach(({section,label,icon})=>{const b=document.createElement("button");b.type="button";b.className="feature-shortcut role-icon-only";b.innerHTML='<span aria-hidden="true">'+icon+'</span><b>'+escapeHtml(label)+'</b>';b.addEventListener("click",()=>{[...host.children].forEach(el=>el.style.display=(el===hub||el===section)?"":"none");grid.hidden=true;back.hidden=false;section.style.display="";section.scrollIntoView({behavior:"smooth",block:"start"})});grid.append(b)});
 const addQuick=(key,icon,label)=>{const b=document.createElement("button");b.type="button";b.className="feature-shortcut role-icon-only";b.innerHTML='<span>'+icon+'</span><b>'+escapeHtml(label)+'</b>';b.addEventListener("click",()=>{[...host.children].forEach(el=>el.style.display="none");hub.style.display="";grid.hidden=true;back.hidden=false;if(key==="store"){openStorePage();$("moduleDetail")?.classList.remove("hidden")}else showPortal("donation")});grid.append(b)};
 if(["parent","student","teacher","staff"].includes(profile.role))addQuick("donation","🙏",english?"School Donation":"दान / Donation");if(["parent","student"].includes(profile.role))addQuick("store","🛍️",english?"School Store":"स्कूल स्टोर");
 hub.append(grid,back);back.addEventListener("click",()=>{[...host.children].forEach(el=>el.style.display=el===hub?"":"none");grid.hidden=false;back.hidden=true;hub.scrollIntoView({behavior:"smooth",block:"start"})});[...host.children].forEach(el=>{if(el!==hub)el.style.display="none"});hub.style.display="";
}

async function renderRoleDashboard(session,profile){
 let roleAssignments=[],roleHomeworkFiles=[];
 const hostId="roleDashboardContent";
 let host=$(hostId);
 if(!host){host=document.createElement("div");host.id=hostId;$("roleDashboardRole").after(host);}
 const english=document.documentElement.lang==="en";
 const roleLabels={teacher:english?"Teacher":"शिक्षक",student:english?"Student":"विद्यार्थी",parent:english?"Parent":"अभिभावक",staff:english?"Staff":"कर्मचारी",accountant:english?"Accountant":"लेखाकार"};
 // A single app-wide Back control is mounted at the bottom edge by ensureAppBackButton().
 $("roleDashboardTitle").textContent=profile.full_name|| (english?"School user":"विद्यालय यूजर");
 $("roleDashboardRole").textContent=(english?"Your role: ":"आपकी भूमिका: ")+(roleLabels[profile.role]||profile.role);
 host.innerHTML='<p class="muted">'+(english?"Loading your school information…":"आपकी स्कूल जानकारी लोड हो रही है…")+'</p>';
 $("roleDashboard").classList.remove("hidden");syncAppBackButton();
 /* Keep the current portal viewport stable after authentication. */
 const noticeRes=await client.from("notices").select("title,body,target_audience,published_at").eq("is_published",true).order("published_at",{ascending:false}).limit(50);
 let content="";
 if(["teacher","staff"].includes(profile.role)){
  const emp=await client.from("school_employee_profiles").select("employee_id,employee_role,details,is_approved").eq("profile_id",session.user.id).maybeSingle();
  if(emp.data)content+='<section class="admin-section"><h3>🪪 Employee ID / कर्मचारी पहचान</h3><div class="admin-record"><b>'+escapeHtml(emp.data.employee_id)+'</b><small>'+escapeHtml(emp.data.employee_role==="teacher"?"Teacher / शिक्षक":"Staff / स्टाफ")+' · '+escapeHtml(emp.data.is_approved?"Management Approved":"Pending Management Approval")+'</small><small>'+escapeHtml(emp.data.details?.designation||"")+' · '+escapeHtml(emp.data.details?.department||"")+' · '+escapeHtml(emp.data.details?.subject||"")+'</small></div></section>';
 }

 if(profile.role!=="accountant"){
 const notices=(noticeRes.data||[]).filter(n=>!n.target_audience||n.target_audience==="all"||(n.target_audience==="teacher"&&["teacher","staff"].includes(profile.role))||n.target_audience===profile.role).slice(0,10);
 content+=roleList(english?"School notices":"विद्यालय सूचनाएँ",notices,n=>roleRecord(n.title,roleDate(n.published_at)+" · "+String(n.body||"").slice(0,180)),english?"No published notices.":"अभी कोई प्रकाशित सूचना नहीं है।"); const taskRes=await client.from("school_tasks").select("id,title,description,due_date,status").eq("assigned_to",session.user.id).order("created_at",{ascending:false}).limit(50);
 if(!taskRes.error){
  content+='<section class="admin-section"><h3>📋 आपके टास्क / कार्य</h3><div class="admin-list">'+((taskRes.data||[]).map(t=>'<article class="admin-record"><b>'+escapeHtml(t.title)+'</b><small>अंतिम तिथि: '+escapeHtml(roleDate(t.due_date))+' · '+escapeHtml(t.status)+'</small>'+(t.description?'<p>'+escapeHtml(t.description)+'</p>':"")+(t.status!=="completed"?'<button type="button" class="outline" data-complete-task="'+t.id+'">पूरा किया</button>':'<small>पूरा हो गया</small>')+'</article>').join("")||'<p>अभी कोई टास्क नहीं मिला।</p>')+'</div></section>';
 }
 }


 if(["teacher","staff"].includes(profile.role)){
  const [employeeRes,assignRes,homeworkRes,attendanceRes,salaryRes]=await Promise.all([
   client.from("school_employee_profiles").select("employee_id,employee_role,is_active,is_approved").eq("profile_id",session.user.id).maybeSingle(),
   client.from("class_subjects").select("class_id,subject_id,classes(class_name,section),subjects(subject_name)").eq("teacher_id",session.user.id),
   client.from("homework").select("title,subject,due_date,class_id,created_at,attachment_path").eq("assigned_by",session.user.id).order("created_at",{ascending:false}).limit(20),
   client.from("teacher_attendance").select("attendance_date,check_in,check_out,verification_status").eq("teacher_id",session.user.id).order("attendance_date",{ascending:false}).limit(1000),
   client.from("staff_salary").select("salary_month,gross_amount,deductions,paid_amount,status,paid_at,working_days").eq("staff_user_id",session.user.id).order("salary_month",{ascending:false}).limit(24)
  ]);
  const assignments=assignRes.data||[];roleAssignments=assignments;roleHomeworkFiles=homeworkRes.data||[];
  content+=roleList(english?"Assigned classes and subjects":"आपकी कक्षाएँ और विषय",assignments,a=>{
   const cl=a.classes?(a.classes.class_name+(a.classes.section?" · "+a.classes.section:"")):"Class";
   return roleRecord(cl,a.subjects?.subject_name||"");
  },english?"No class/subject assignment yet. Ask management to assign your class and subject.":"अभी कक्षा/विषय नहीं मिला है। प्रबंधन से कक्षा और विषय असाइन करवाएँ।");
  content+=roleList(english?"Your assigned homework":"आपके दिए हुए होमवर्क",homeworkRes.data||[],h=>roleRecord(h.title,(h.subject||"")+" · "+(english?"Due: ":"अंतिम तिथि: ")+roleDate(h.due_date)),english?"No homework assigned yet.":"अभी कोई होमवर्क नहीं दिया गया है।");
  const teacherAttendanceRows=attendanceRes.data||[];
   const approvedRows=teacherAttendanceRows.filter(a=>["approved","verified"].includes(String(a.verification_status||"").toLowerCase()));
   const attendanceDays=new Set(teacherAttendanceRows.map(a=>a.attendance_date)).size;
   const thisMonth=new Date().toISOString().slice(0,7);
   const monthDays=new Set(teacherAttendanceRows.filter(a=>String(a.attendance_date||"").startsWith(thisMonth)).map(a=>a.attendance_date)).size;
   const approvedDays=approvedRows.length;
   content+='<section class="admin-section"><h3>आपकी ड्यूटी का सारांश</h3><div class="role-stats"><div class="admin-record"><b>'+attendanceDays+'</b><small>कुल दर्ज ड्यूटी दिन</small></div><div class="admin-record"><b>'+monthDays+'</b><small>इस महीने दर्ज दिन</small></div><div class="admin-record"><b>'+approvedDays+'</b><small>मैनेजमेंट से स्वीकृत दिन</small></div></div></section>';
   content+=roleList("आपकी उपस्थिति",teacherAttendanceRows.slice(0,30),a=>roleRecord(roleDate(a.attendance_date),(a.check_in?new Date(a.check_in).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—")+" · "+(a.check_out?new Date(a.check_out).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"चेक-आउट दर्ज नहीं")+" · "+(a.verification_status||"submitted")),"उपस्थिति रिकॉर्ड नहीं मिला।");
   const payroll=salaryRes.data||[];
   const payrollRows=payroll.map(r=>{const month=String(r.salary_month||"").slice(0,7);const days=new Set(approvedRows.filter(a=>String(a.attendance_date||"").startsWith(month)).map(a=>a.attendance_date)).size;const working=Math.max(1,Number(r.working_days)||26);const earned=Math.min(Number(r.gross_amount)||0,(Number(r.gross_amount)||0)*days/working);const net=Math.max(0,earned-(Number(r.deductions)||0));return {...r,approved_days:days,earned_amount:earned,net_earned:net,balance:Math.max(0,net-(Number(r.paid_amount)||0))}});
   const totalEarned=payrollRows.reduce((n,r)=>n+r.earned_amount,0),totalDeductions=payrollRows.reduce((n,r)=>n+Number(r.deductions||0),0),totalPaid=payrollRows.reduce((n,r)=>n+Number(r.paid_amount||0),0),totalBalance=payrollRows.reduce((n,r)=>n+r.balance,0);
   content+='<section class="admin-section"><h3>आपका ड्यूटी के हिसाब से बना वेतन</h3><div class="role-stats"><div class="admin-record"><b>₹'+totalEarned.toLocaleString("en-IN",{maximumFractionDigits:2})+'</b><small>ड्यूटी से अर्जित वेतन</small></div><div class="admin-record"><b>₹'+totalDeductions.toLocaleString("en-IN",{maximumFractionDigits:2})+'</b><small>कटौती</small></div><div class="admin-record"><b>₹'+totalPaid.toLocaleString("en-IN",{maximumFractionDigits:2})+'</b><small>भुगतान हो चुका</small></div><div class="admin-record"><b>₹'+totalBalance.toLocaleString("en-IN",{maximumFractionDigits:2})+'</b><small>बाकी भुगतान</small></div></div><small>वेतन की गणना: मासिक वेतन ÷ तय कार्य-दिन × स्वीकृत उपस्थिति-दिन।</small></section>';
   content+=roleList("मासिक वेतन विवरण",payrollRows,r=>roleRecord(new Date(r.salary_month+"T00:00:00").toLocaleDateString("en-IN",{month:"long",year:"numeric"}),"स्वीकृत दिन "+r.approved_days+"/"+r.working_days+" · अर्जित ₹"+r.earned_amount.toLocaleString("en-IN",{maximumFractionDigits:2})+" · कटौती ₹"+Number(r.deductions||0).toLocaleString("en-IN")+" · मिला ₹"+Number(r.paid_amount||0).toLocaleString("en-IN")+" · बाकी ₹"+r.balance.toLocaleString("en-IN",{maximumFractionDigits:2})),"अभी मैनेजमेंट ने वेतन रिकॉर्ड नहीं जोड़ा है।");
  content+=await buildTeacherGrantedAccessSection(session,english);
  const teacherGrievanceRes=await client.from("grievances").select("category,subject,description,status,created_at").eq("raised_by",session.user.id).order("created_at",{ascending:false}).limit(30);
  content+=roleList(english?"Your complaints / requests":"आपकी शिकायतें / अनुरोध",teacherGrievanceRes.data||[],g=>roleRecord(g.subject,(g.category||"")+" · "+(g.status||"open")+" · "+roleDate(g.created_at)+" · "+String(g.description||"").slice(0,160)),english?"No complaints submitted by you.":"आपकी ओर से अभी कोई शिकायत नहीं दी गई है।");
  content+='<section class="admin-section"><h3>'+(english?"Submit a complaint / request":"शिकायत / अनुरोध दर्ज करें")+'</h3><form id="teacherGrievanceForm" class="login"><label>'+(english?"Category":"विभाग")+'<select id="teacherGrievanceCategory" required><option value="salary">वेतन</option><option value="attendance">उपस्थिति</option><option value="student">विद्यार्थी</option><option value="infrastructure">विद्यालय सुविधा</option><option value="other">अन्य</option></select></label><label>'+(english?"Subject":"विषय")+'<input id="teacherGrievanceSubject" maxlength="180" required></label><label>'+(english?"Details":"विवरण")+'<textarea id="teacherGrievanceDescription" rows="4" maxlength="3000" required></textarea></label><button class="primary" type="submit">'+(english?"Send to management":"मैनेजमेंट को भेजें")+'</button><p id="teacherGrievanceStatus" role="status"></p></form></section>';
  if(employeeRes.data?.is_active&&employeeRes.data?.is_approved){
   content+='<section class="admin-section teacher-attendance-card"><h3>'+(english?"GPS + selfie attendance":"फोटो और GPS से ऑनलाइन उपस्थिति")+'</h3><p>'+(english?"Server-verified attendance is accepted only inside the school's 50 m radius, with precise GPS and your own uploaded selfie.":"सर्वर आपकी 50 मीटर सीमा, सटीक GPS और आपकी अपनी फोटो की जाँच करके ही उपस्थिति स्वीकार करेगा।")+'</p><form id="teacherAttendanceForm" class="login teacher-attendance-form"><label>'+(english?"Take a live selfie":"अपनी लाइव फोटो खींचें")+'<input id="teacherAttendanceSelfie" type="file" accept="image/jpeg,image/png,image/webp" capture="user" required></label><small>'+(english?"Camera photo required. Precise location permission and internet are required.":"कैमरे से फोटो जरूरी है। Precise Location की अनुमति और इंटरनेट चालू होना चाहिए।")+'</small><button class="primary" type="submit">'+(english?"Mark attendance":"मेरी उपस्थिति लगाएँ")+'</button><p id="teacherAttendanceStatus" role="status" aria-live="polite"></p></form></section>';
  }else{
   content+='<section class="admin-section teacher-attendance-card"><h3>'+(english?"Attendance access pending":"अटेंडेंस एक्सेस लंबित")+'</h3><p class="warning">'+(english?"Management must activate and approve your Teacher/Staff Employee ID before attendance can be marked.":"अटेंडेंस लगाने से पहले Management को आपकी Teacher/Staff Employee ID सक्रिय और अप्रूव करनी होगी।")+'</p></section>';
  }
  if(assignments.length){
   content+='<section class="admin-section"><h3>'+(english?"Assign homework":"होमवर्क दें")+'</h3><form id="roleHomeworkForm" class="login"><label>'+(english?"Class and subject":"कक्षा और विषय")+'<select id="roleHomeworkAssignment" required><option value="">'+(english?"Choose assignment":"चुनें")+'</option>'+assignments.map((a,i)=>'<option value="'+i+'">'+escapeHtml((a.classes?.class_name||"Class")+(a.classes?.section?" - "+a.classes.section:"")+" · "+(a.subjects?.subject_name||"Subject"))+'</option>').join("")+'</select></label><label>'+(english?"Homework title":"होमवर्क का शीर्षक")+'<input id="roleHomeworkTitle" required maxlength="160"></label><label>'+(english?"Instructions":"निर्देश")+'<textarea id="roleHomeworkInstructions" rows="3" maxlength="2000"></textarea></label><label>'+(english?"Due date":"अंतिम तिथि")+'<input id="roleHomeworkDue" type="date"></label><label>'+(english?"Attach homework (PDF/image/document, max 10 MB)":"होमवर्क फाइल जोड़ें (PDF/फोटो/डॉक्यूमेंट, अधिकतम 10 MB)")+'<input id="roleHomeworkFile" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,application/vnd.openxmlformats-officedocument.wordprocessingml.document" capture="environment"></label><button class="primary" type="submit">'+(english?"Assign homework":"होमवर्क सेव करें")+'</button><p id="roleHomeworkStatus" role="status"></p></form></section>';
   
  }
 }else if(profile.role==="accountant"){
  const [feeReqRes,expenseRes,salaryRes]=await Promise.all([
   client.from("fee_payment_requests").select("student_name,class_name,fee_month,amount,status,receipt_no,created_at").order("created_at",{ascending:false}).limit(100),
   client.from("expense_records").select("expense_date,category,description,vendor_name,amount,payment_mode,created_at").order("expense_date",{ascending:false}).limit(100),
   client.from("staff_salary").select("salary_month,gross_amount,deductions,paid_amount,status,working_days").order("salary_month",{ascending:false}).limit(100)
  ]);
  const money=v=>"₹"+Number(v||0).toLocaleString("en-IN",{maximumFractionDigits:2});
  const feeRows=feeReqRes.data||[],expenseRows=expenseRes.data||[],salaryRows=salaryRes.data||[];
  const pendingFees=feeRows.filter(x=>x.status==="pending").reduce((n,x)=>n+Number(x.amount||0),0);
  const confirmedFees=feeRows.filter(x=>x.status==="confirmed").reduce((n,x)=>n+Number(x.amount||0),0);
  const expenses=expenseRows.reduce((n,x)=>n+Number(x.amount||0),0);
  const salaries=salaryRows.reduce((n,x)=>n+Number(x.paid_amount||0),0);
  content+='<section class="admin-section"><h3>💳 फीस एवं लेखा सारांश</h3><div class="role-stats">'+
   '<div class="admin-record"><b>'+money(pendingFees)+'</b><small>लंबित फीस अनुरोध</small></div>'+
   '<div class="admin-record"><b>'+money(confirmedFees)+'</b><small>पुष्ट फीस अनुरोध</small></div>'+
   '<div class="admin-record"><b>'+money(expenses)+'</b><small>दर्ज खर्च</small></div>'+
   '<div class="admin-record"><b>'+money(salaries)+'</b><small>दर्ज वेतन भुगतान</small></div></div></section>';
  const queryErrors=[feeReqRes.error,expenseRes.error,salaryRes.error].filter(Boolean).map(x=>x.message);
  if(queryErrors.length)content+='<p class="error">'+queryErrors.map(escapeHtml).join(" · ")+'</p>';
  content+=roleList("फीस अनुरोध / Fee Requests",feeRows,x=>roleRecord(x.student_name,(x.class_name||"")+" · "+(x.fee_month||"")+" · "+money(x.amount)+" · "+(x.status||"pending")+(x.receipt_no?" · "+x.receipt_no:"")),"अभी कोई फीस अनुरोध नहीं है।");
  content+=roleList("खर्च रिकॉर्ड / Expenses",expenseRows,x=>roleRecord(x.category||"खर्च",(x.expense_date||"")+" · "+(x.description||"")+" · "+money(x.amount)+" · "+(x.payment_mode||"")),"अभी कोई खर्च रिकॉर्ड नहीं है।");
  content+=roleList("वेतन भुगतान / Payroll",salaryRows,x=>roleRecord(x.salary_month||"वेतन अवधि",money(x.paid_amount)+" भुगतान · "+(x.status||"")+(x.working_days?" · "+x.working_days+" कार्य दिवस":"")),"अभी कोई वेतन रिकॉर्ड नहीं है।");
 }else if(profile.role==="student"||profile.role==="parent"){
  const relation=profile.role==="parent"?"parent_user_id":"student_user_id";
  const studentRes=await client.from("students").select("id,student_name,admission_no,class_id,section,classes(class_name,section)").eq(relation,session.user.id).eq("is_active",true).order("student_name");
  const children=studentRes.data||[];
  if(studentRes.error)content+='<p class="error">'+escapeHtml(studentRes.error.message)+'</p>';
  content+=roleList(english?"Linked student(s)":"जुड़े हुए विद्यार्थी",children,s=>{
   const cls=s.classes?(s.classes.class_name+(s.classes.section?" · "+s.classes.section:"")):"Class not assigned";
   return roleRecord(s.student_name,(english?"Admission: ":"प्रवेश संख्या: ")+(s.admission_no||"—")+" · "+cls);
  },profile.role==="parent"?(english?"No child is linked to this parent account yet. Ask management to link the student.":"इस अभिभावक खाते से अभी विद्यार्थी नहीं जुड़ा है। प्रबंधन से विद्यार्थी लिंक करवाएँ।"):(english?"No student record is linked to this login yet. Ask management to link your student account.":"इस लॉगिन से अभी विद्यार्थी रिकॉर्ड नहीं जुड़ा है। प्रबंधन से विद्यार्थी लिंक करवाएँ।"));
  const studentIds=children.map(s=>s.id);
  const classIds=[...new Set(children.map(s=>s.class_id).filter(Boolean))];
  const empty={data:[],error:null};
  const [homeworkRes,timetableRes]=classIds.length?await Promise.all([
   client.from("homework").select("title,subject,instructions,due_date,class_id,attachment_path").in("class_id",classIds).order("due_date",{ascending:true}).limit(25),
   client.from("class_timetable").select("weekday,period_no,starts_at,ends_at,room_label,class_id,subjects(subject_name),classes(class_name,section)").in("class_id",classIds).order("weekday").order("period_no")
  ]):[empty,empty];
  roleHomeworkFiles=homeworkRes.data||[];
  const [feesRes,resultsRes,attendanceRes]=studentIds.length?await Promise.all([
   client.from("fee_invoices").select("invoice_no,fee_month,amount,due_date,status,description,student_id").in("student_id",studentIds).order("fee_month",{ascending:false}).limit(20),
   client.from("results").select("exam_name,subject,marks_obtained,maximum_marks,remarks,student_id,published_at").in("student_id",studentIds).not("published_at","is",null).order("published_at",{ascending:false}).limit(20),
   client.from("student_attendance").select("attendance_date,status,remarks,student_id").in("student_id",studentIds).order("attendance_date",{ascending:false}).limit(20)
  ]):[empty,empty,empty];
  const studentName=id=>{const s=children.find(x=>x.id===id);return s?.student_name||""};
  content+=roleList(english?"Homework":"होमवर्क",homeworkRes.data||[],h=>roleRecord(h.title,(h.subject||"")+" · "+(english?"Due: ":"अंतिम तिथि: ")+roleDate(h.due_date)+(h.instructions?" · "+h.instructions.slice(0,140):"")),english?"No homework for your class.":"आपकी कक्षा के लिए होमवर्क नहीं मिला।");
  content+=roleList(english?"Class timetable":"कक्षा की समय-सारणी",timetableRes.data||[],t=>roleRecord((english?"Period ":"पीरियड ")+t.period_no+" · "+(t.subjects?.subject_name||""),(english?"Day ":"दिन ")+t.weekday+" · "+(t.starts_at||"")+"–"+(t.ends_at||"")+(t.room_label?" · "+t.room_label:"")),english?"No timetable entries.":"समय-सारणी उपलब्ध नहीं है।");
  content+=roleList(english?"Fee invoices":"फीस की रसीदें",feesRes.data||[],f=>roleRecord(f.invoice_no,(english?"Student: ":"विद्यार्थी: ")+studentName(f.student_id)+" · ₹"+f.amount+" · "+(f.status||"pending")+" · "+roleDate(f.fee_month)),english?"No fee invoices.":"फीस का रिकॉर्ड नहीं मिला।");
  content+=roleList(english?"Published results":"प्रकाशित परिणाम",resultsRes.data||[],r=>roleRecord((r.exam_name||"")+" · "+(r.subject||""),(english?"Student: ":"विद्यार्थी: ")+studentName(r.student_id)+" · "+r.marks_obtained+"/"+r.maximum_marks+(r.remarks?" · "+r.remarks:"")),english?"No published results yet.":"अभी कोई प्रकाशित परिणाम नहीं है।");
  content+=roleList(english?"Recent attendance":"हाल की उपस्थिति",attendanceRes.data||[],a=>roleRecord(roleDate(a.attendance_date),(studentName(a.student_id)+" · "+(a.status||"—")+(a.remarks?" · "+a.remarks:""))),english?"No attendance records.":"उपस्थिति रिकॉर्ड नहीं मिला।");
  if(profile.role==="parent")content+='<section class="admin-section"><h3>👨‍👩‍👧 Parent + Student Family Dashboard</h3><p>एक ही Parent Login में जुड़े सभी बच्चों की फीस, होमवर्क, उपस्थिति, परिणाम और गतिविधियाँ देख सकते हैं। विद्यार्थी के अपने Student Code से विद्यार्थी वाले action भी उपलब्ध रहेंगे।</p></section>';if(profile.role==="parent")content+='<section class="admin-section"><h3>'+(english?"School Store":"विद्यालय स्टोर")+'</h3><button id="roleOpenStore" class="primary" type="button">'+(english?"Open store / cart":"स्टोर / कार्ट खोलें")+'</button> <button id="roleOpenDonation" class="outline" type="button">'+(english?"School Donation":"विद्यालय दान")+'</button><p>केवल आपके खाते से जुड़े बच्चे का रिकॉर्ड दिखेगा।</p></section>';
 }else{
  content+='<section class="admin-section"><h3>'+(english?"Your school account":"आपका स्कूल खाता")+'</h3><p>'+(english?"Your account is active. Your role-specific data and available modules will appear here as they are enabled by management.":"आपका खाता सक्रिय है। प्रबंधन द्वारा आपके रोल के लिए उपलब्ध मॉड्यूल यहाँ दिखाई देंगे।")+'</p></section>';
 }
 host.innerHTML=content;
 await addLiveClassRoleUI(session,profile);
 if(!host.dataset.taskActionBound){host.dataset.taskActionBound="1";host.addEventListener("click",async e=>{const b=e.target.closest("[data-complete-task]");if(!b)return;b.disabled=true;const {error}=await client.from("school_tasks").update({status:"completed",completed_at:new Date().toISOString()}).eq("id",b.dataset.completeTask);if(error){b.disabled=false;alert("टास्क अपडेट नहीं हुआ: "+error.message)}else await renderRoleDashboard(session,profile)})}
 await enhanceRoleDashboard(session,profile,host,roleAssignments);
 if(roleHomeworkFiles.some(h=>h.attachment_path)){
  const fileSection=document.createElement("section");fileSection.id="roleHomeworkAttachments";fileSection.className="admin-section";fileSection.innerHTML="<h3>📎 होमवर्क फोटो / PDF / फाइलें</h3><p>टीचर द्वारा अपलोड की गई फोटो या PDF खोलें।</p>";
  const fileList=document.createElement("div");fileList.className="admin-list";
  roleHomeworkFiles.filter(h=>h.attachment_path).forEach(h=>{const row=document.createElement("article");row.className="admin-record";row.innerHTML='<b>'+escapeHtml(h.title||"होमवर्क")+'</b><small>'+escapeHtml(h.subject||"")+' · '+escapeHtml(roleDate(h.due_date))+'</small>';const button=document.createElement("button");button.type="button";button.className="outline";button.textContent="फाइल देखें / डाउनलोड करें";button.dataset.homeworkFile=h.attachment_path;row.append(button);fileList.append(row)});
  fileSection.append(fileList);host.append(fileSection);
  fileSection.querySelectorAll("[data-homework-file]").forEach(button=>button.addEventListener("click",async()=>{button.disabled=true;button.textContent="फाइल खुल रही है…";const {data,error}=await client.storage.from("school-private").createSignedUrl(button.dataset.homeworkFile,300);button.disabled=false;button.textContent="फाइल देखें / डाउनलोड करें";if(error){alert("फाइल नहीं खुली: "+error.message);return}window.open(data.signedUrl,"_blank","noopener")}));
 }
 setupRoleModuleLauncher(host,profile,english);
 if($("roleHomeworkForm")){
  $("roleHomeworkForm").addEventListener("submit",async e=>{
   e.preventDefault();const status=$("roleHomeworkStatus");const selected=roleAssignments[Number($("roleHomeworkAssignment").value)];
   if(!selected){status.textContent=english?"Choose a class and subject.":"कक्षा और विषय चुनें।";return;}
   status.textContent=english?"Saving…":"सेव हो रहा है…";
   const file=$("roleHomeworkFile")?.files?.[0];
   if(file&&(!["application/pdf","image/jpeg","image/png","image/webp","application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(file.type)||file.size>10*1024*1024)){status.textContent=english?"Use PDF, JPG, PNG, WEBP or DOCX up to 10 MB.":"PDF, JPG, PNG, WEBP या DOCX फाइल 10 MB तक चुनें।";return}
   const homeworkId=crypto.randomUUID();let attachmentPath=null;
   if(file){
    const safeName=file.name.replace(/[^A-Za-z0-9._-]/g,"_").slice(-100)||"homework-file";
    attachmentPath="homework/"+session.user.id+"/"+homeworkId+"/"+safeName;
    const upload=await client.storage.from("school-private").upload(attachmentPath,file,{contentType:file.type,upsert:false});
    if(upload.error){status.textContent=(english?"Upload failed: ":"फाइल अपलोड नहीं हुई: ")+upload.error.message;return}
   }
   const saved=await client.from("homework").insert({id:homeworkId,class_id:selected.class_id,subject:selected.subjects?.subject_name,title:$("roleHomeworkTitle").value.trim(),instructions:$("roleHomeworkInstructions").value.trim()||null,due_date:$("roleHomeworkDue").value||null,assigned_by:session.user.id,attachment_path:attachmentPath}).select("id").single();
   if(saved.error&&attachmentPath)await client.storage.from("school-private").remove([attachmentPath]);
   status.textContent=saved.error?((english?"Could not save: ":"सेव नहीं हुआ: ")+saved.error.message):(english?"Homework assigned"+(file?" with file.":"."):"होमवर्क सफलतापूर्वक दिया गया"+(file?" और फाइल जोड़ दी गई।":"।"));
   if(!saved.error){e.target.reset();renderRoleDashboard(session,profile);}
  });
 }
 if($("teacherResultForm"))$("teacherResultForm").addEventListener("submit",async e=>{
  e.preventDefault();const status=$("teacherResultStatus"),marks=Number($("teacherResultMarks").value),max=Number($("teacherResultMax").value),studentId=$("teacherResultStudent").value;
  if(!(max>0&&marks>=0&&marks<=max)){status.textContent="अंक सही भरें: प्राप्त अंक कुल अंक से अधिक नहीं हो सकते।";return}
  status.textContent="रिपोर्ट कार्ड सेव हो रहा है…";
  const {error}=await client.from("results").insert({student_id:studentId,exam_name:$("teacherResultExam").value.trim(),subject:$("teacherResultSubject").value.trim(),marks_obtained:marks,maximum_marks:max,remarks:$("teacherResultRemarks").value.trim()||null,published_at:new Date().toISOString()});
  status.textContent=error?"रिपोर्ट कार्ड सेव नहीं हुआ: "+error.message:"रिपोर्ट कार्ड सेव हो गया और प्रकाशित है।";
  if(!error)renderRoleDashboard(session,profile);
 });
 if($("teacherGrievanceForm"))$("teacherGrievanceForm").addEventListener("submit",async e=>{
  e.preventDefault();const status=$("teacherGrievanceStatus");status.textContent="शिकायत भेजी जा रही है…";
  const payload={raised_by:session.user.id,category:$("teacherGrievanceCategory").value,subject:$("teacherGrievanceSubject").value.trim(),description:$("teacherGrievanceDescription").value.trim(),status:"open"};
  const {error}=await client.from("grievances").insert(payload);
  status.textContent=error?"शिकायत नहीं भेजी गई: "+error.message:"शिकायत मैनेजमेंट को भेज दी गई।";
  if(!error)renderRoleDashboard(session,profile);
 });
 if($("teacherAttendanceForm"))$("teacherAttendanceForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const status=$("teacherAttendanceStatus"),file=$("teacherAttendanceSelfie")?.files?.[0];
  const btn=e.target.querySelector('button[type="submit"]');
  const say=message=>{status.textContent=message};
  if(!navigator.onLine){say(english?"Internet connection is required to submit attendance.":"उपस्थिति भेजने के लिए इंटरनेट चालू करें।");return}
  if(!file){say(english?"Take a selfie first.":"पहले अपनी फोटो खींचें।");return}
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){say(english?"Use a JPG, PNG or WEBP photo up to 5 MB.":"JPG, PNG या WEBP फोटो चुनें, अधिकतम 5 MB।");return}
  if(!navigator.geolocation){say(english?"This device does not provide GPS location.":"इस डिवाइस में GPS लोकेशन उपलब्ध नहीं है।");return}
  btn.disabled=true;say(english?"Checking your location…":"आपकी लोकेशन जाँची जा रही है…");
  let uploadedPath=null;
  try{
   const {data:settings,error:settingsError}=await client.from("school_settings").select("school_latitude,school_longitude,attendance_radius_meters").eq("id",1).single();
   if(settingsError||settings?.school_latitude==null||settings?.school_longitude==null)throw new Error(english?"School location is not configured. Contact management.":"स्कूल की लोकेशन सेट नहीं है। मैनेजमेंट से संपर्क करें।");
   const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,error=>reject(new Error(error.code===1?(english?"Allow location permission in phone settings.":"फोन में Location की अनुमति दें।"):error.code===2?(english?"GPS location is unavailable.":"GPS लोकेशन नहीं मिल रही है।"):(english?"Location timed out. Try again outdoors.":"लोकेशन मिलने में समय लगा। खुले स्थान पर फिर कोशिश करें।"))),{enableHighAccuracy:true,timeout:20000,maximumAge:0}));
   const {latitude,longitude,accuracy}=position.coords;
   if(!Number.isFinite(accuracy)||accuracy>60)throw new Error(english?"GPS accuracy is too low. Turn on precise location and try again.":"GPS सटीक नहीं है। Precise Location चालू करके फिर कोशिश करें।");
   const rad=v=>v*Math.PI/180,earth=6371000;
   const dLat=rad(latitude-Number(settings.school_latitude)),dLon=rad(longitude-Number(settings.school_longitude));
   const q=Math.sin(dLat/2)**2+Math.cos(rad(Number(settings.school_latitude)))*Math.cos(rad(latitude))*Math.sin(dLon/2)**2;
   const distance=2*earth*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));
   const radius=Math.max(10,Number(settings.attendance_radius_meters)||50);
   if(distance>radius)throw new Error((english?"You are outside the school attendance area. Distance: ":"आप विद्यालय की अटेंडेंस सीमा से बाहर हैं। दूरी: ")+Math.round(distance)+" m; "+(english?"allowed":"अनुमति")+" "+radius+" m.");
   say(english?"Location verified. Uploading selfie…":"लोकेशन सही मिली। फोटो अपलोड हो रही है…");
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
   const duplicate=await client.from("teacher_attendance").select("id").eq("teacher_id",session.user.id).eq("attendance_date",date).limit(1).maybeSingle();
   if(duplicate.error)throw duplicate.error;
   if(duplicate.data)throw new Error(english?"Attendance is already submitted for today.":"आज की उपस्थिति पहले ही जमा हो चुकी है।");
   uploadedPath="teacher-attendance/"+session.user.id+"/"+date+"-"+Date.now()+"."+ext;
   const upload=await client.storage.from("school-private").upload(uploadedPath,file,{contentType:file.type,upsert:false});
   if(upload.error)throw upload.error;
   const saved=await client.from("teacher_attendance").insert({teacher_id:session.user.id,attendance_date:date,check_in:now.toISOString(),latitude,longitude,selfie_path:uploadedPath,verification_status:"submitted",distance_meters:Math.round(distance*100)/100,location_accuracy_meters:Math.round(accuracy*100)/100});
   if(saved.error)throw saved.error;
   say(english?"Attendance submitted with selfie and GPS. Waiting for management review.":"फोटो और GPS के साथ उपस्थिति जमा हो गई। मैनेजमेंट की जाँच के लिए भेज दी गई है।");
   $("teacherAttendanceForm").reset();
   renderRoleDashboard(session,profile);
  }catch(error){
   if(uploadedPath)await client.storage.from("school-private").remove([uploadedPath]).catch(()=>{});
   say((english?"Could not mark attendance: ":"उपस्थिति नहीं लगी: ")+(error.message||"Please try again."));
  }finally{btn.disabled=false}
 });
 if($("roleOpenStore"))$("roleOpenStore").addEventListener("click",async()=>{await openStorePage();$("moduleDetail").classList.remove("hidden")});
 if($("roleOpenDonation"))$("roleOpenDonation").addEventListener("click",()=>{const donation=$("donationPage");if(donation){donation.classList.remove("hidden");donation.scrollIntoView({behavior:"smooth",block:"start"})}});
 const refresh=document.createElement("button");refresh.type="button";refresh.className="outline";refresh.textContent=english?"Refresh dashboard":"डैशबोर्ड रीफ्रेश करें";refresh.addEventListener("click",()=>renderRoleDashboard(session,profile));host.prepend(refresh);
}

let managementAccessProfiles=[];
let managementAccessStudents=[];
function normalizeAccessPhone(value){const digits=String(value||"").replace(/\\D/g,"");return digits.length>=10?digits.slice(-10):digits}
function accessPermissionLabel(code,english=false){const labels={student_attendance:english?"Student attendance":"विद्यार्थी उपस्थिति",homework_submissions:english?"Homework submissions":"होमवर्क / जमा की गई कॉपी",books_copies:english?"Books / notebooks record":"किताब / कॉपी का रिकॉर्ड",results:english?"Exams / results":"परीक्षा / परिणाम"};return labels[code]||code}
async function loadManagementAccessAdmin(){
 const list=$("managementAccessGrantList"),studentSelect=$("accessStudentSelect");
 if(!client||!list)return;
 list.textContent="एक्सेस रिकॉर्ड लोड हो रहे हैं…";
 const [profilesRes,studentsRes,grantsRes]=await Promise.all([
  client.from("profiles").select("id,full_name,phone,role,is_active").eq("is_active",true),
  client.from("students").select("id,student_name,admission_no,is_active").eq("is_active",true).order("student_name"),
  client.from("management_access_grants").select("id,recipient_user_id,student_id,student_name_snapshot,admission_no_snapshot,permission_code,purpose,access_location,starts_at,expires_at,is_active,revoked_at,created_at").order("created_at",{ascending:false}).limit(100)
 ]);
 if(profilesRes.error||studentsRes.error||grantsRes.error){list.textContent="अनुमति रिकॉर्ड लोड नहीं हुए: "+(grantsRes.error?.message||profilesRes.error?.message||studentsRes.error?.message);return}
 managementAccessProfiles=profilesRes.data||[];managementAccessStudents=studentsRes.data||[];const startInput=$("accessStartsAt"),endInput=$("accessExpiresAt");if(startInput&&!startInput.value)startInput.value=toLocalDateTimeInput(new Date());if(endInput&&!endInput.value)endInput.value=toLocalDateTimeInput(new Date(Date.now()+24*60*60*1000));
 if(studentSelect)studentSelect.innerHTML='<option value="">विद्यार्थी चुनें</option>'+managementAccessStudents.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.student_name)+' — '+escapeHtml(s.admission_no||"Admission No. नहीं")+'</option>').join("");
 const profileMap=new Map(managementAccessProfiles.map(p=>[p.id,p]));
 const studentMap=new Map(managementAccessStudents.map(s=>[s.id,s]));
 const grants=grantsRes.data||[];
 list.innerHTML=grants.map(g=>{
  const p=profileMap.get(g.recipient_user_id),s=studentMap.get(g.student_id);
  const active=g.is_active&&!g.revoked_at&&new Date(g.starts_at)<=new Date()&&new Date(g.expires_at)>new Date();
  return '<div class="admin-record"><b>'+escapeHtml(p?.full_name||"शिक्षक अकाउंट")+' · '+escapeHtml(normalizeAccessPhone(p?.phone)||"फोन उपलब्ध नहीं")+'</b><small>विद्यार्थी: '+escapeHtml(g.student_name_snapshot||s?.student_name||"")+' ('+escapeHtml(g.admission_no_snapshot||s?.admission_no||"")+')<br>विभाग: '+escapeHtml(accessPermissionLabel(g.permission_code))+'<br>कारण: '+escapeHtml(g.purpose)+'<br>कहाँ: '+escapeHtml(g.access_location)+'<br>समय: '+escapeHtml(new Date(g.starts_at).toLocaleString("en-IN"))+' से '+escapeHtml(new Date(g.expires_at).toLocaleString("en-IN"))+'<br>स्थिति: '+(active?"सक्रिय":"बंद / समय समाप्त")+'</small>'+(g.is_active&&!g.revoked_at?'<div class="record-actions"><button type="button" class="outline" data-revoke-access="'+escapeAttr(g.id)+'">एक्सेस बंद करें</button></div>':'')+'</div>';
 }).join("")||"अभी कोई एक्सेस अनुमति जारी नहीं की गई है।";
}
function findAccessTeacherByPhone(phone){const normalized=normalizeAccessPhone(phone);if(normalized.length!==10)return null;return managementAccessProfiles.find(p=>p.role==="teacher"&&p.is_active&&normalizeAccessPhone(p.phone)===normalized)||null}
$("accessRecipientPhone")?.addEventListener("input",()=>{
 const status=$("accessRecipientLookupStatus"),phone=$("accessRecipientPhone").value;
 const teacher=findAccessTeacherByPhone(phone);
 status.textContent=teacher?("शिक्षक मिला: "+teacher.full_name+" — एक्सेस देने के लिए यही अकाउंट चुना जाएगा।"):(normalizeAccessPhone(phone).length===10?"इस मोबाइल नंबर से सक्रिय Teacher अकाउंट नहीं मिला। पहले User Approval में शिक्षक अकाउंट बनाएं।":"मोबाइल नंबर डालकर शिक्षक अकाउंट खोजें।");
});
$("managementAccessForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const status=$("managementAccessStatus");status.textContent="अनुमति सेव हो रही है…";
 const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="पहले Management लॉगिन करें।";return}
 const teacher=findAccessTeacherByPhone($("accessRecipientPhone").value);
 if(!teacher){status.textContent="इस नंबर से सक्रिय Teacher अकाउंट नहीं मिला।";return}
 const student=managementAccessStudents.find(s=>s.id===$("accessStudentSelect").value);
 if(!student){status.textContent="विद्यार्थी चुनें।";return}
 const startValue=$("accessStartsAt").value,endValue=$("accessExpiresAt").value;
 const start=new Date(startValue),end=new Date(endValue);
 if(!startValue||!endValue||!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start){status.textContent="एक्सेस का सही प्रारंभ और समाप्ति समय चुनें।";return}
 const payload={recipient_user_id:teacher.id,student_id:student.id,student_name_snapshot:student.student_name,admission_no_snapshot:student.admission_no||null,permission_code:$("accessPermissionCode").value,purpose:$("accessPurpose").value.trim(),access_location:$("accessLocation").value.trim(),starts_at:start.toISOString(),expires_at:end.toISOString(),is_active:true,created_by:session.user.id};
 const {error}=await client.from("management_access_grants").insert(payload);
 if(error){status.textContent="अनुमति सेव नहीं हुई: "+error.message;return}
 status.textContent="अनुमति सफलतापूर्वक जारी हो गई। शिक्षक को केवल चुने गए विद्यार्थी और विभाग का एक्सेस मिलेगा।";
 e.target.reset();const now=new Date(),later=new Date(now.getTime()+24*60*60*1000);$("accessStartsAt").value=toLocalDateTimeInput(now);$("accessExpiresAt").value=toLocalDateTimeInput(later);loadManagementAccessAdmin();
});
function toLocalDateTimeInput(date){const pad=n=>String(n).padStart(2,"0");return date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate())+"T"+pad(date.getHours())+":"+pad(date.getMinutes())}
$("managementAccessGrantList")?.addEventListener("click",async e=>{
 const id=e.target?.dataset?.revokeAccess;if(!id)return;
 if(!confirm("क्या इस शिक्षक का एक्सेस तुरंत बंद करना है?"))return;
 const {error}=await client.from("management_access_grants").update({is_active:false,revoked_at:new Date().toISOString()}).eq("id",id);
 $("managementAccessStatus").textContent=error?"एक्सेस बंद नहीं हुआ: "+error.message:"एक्सेस बंद कर दिया गया।";
 loadManagementAccessAdmin();
});
async function buildTeacherGrantedAccessSection(session,english){
 const now=new Date().toISOString();
 const {data,error}=await client.from("management_access_grants").select("id,student_id,student_name_snapshot,admission_no_snapshot,permission_code,purpose,access_location,starts_at,expires_at").eq("recipient_user_id",session.user.id).eq("is_active",true).is("revoked_at",null).lte("starts_at",now).gt("expires_at",now).order("expires_at",{ascending:true});
 if(error)return '<section class="admin-section"><h3>मैनेजमेंट की विशेष अनुमति</h3><p>अनुमति सूची लोड नहीं हुई।</p></section>';
 const grants=data||[];
 if(!grants.length)return '<section class="admin-section"><h3>मैनेजमेंट की विशेष अनुमति</h3><p>अभी किसी विद्यार्थी का अतिरिक्त एक्सेस जारी नहीं है।</p></section>';
 const studentLabel=new Map(grants.map(g=>[g.student_id,g.student_name_snapshot||"विद्यार्थी"]));
 let out='<section class="admin-section"><h3>मैनेजमेंट द्वारा दी गई विशेष अनुमति</h3><p>आप केवल नीचे दिखाए गए विद्यार्थी और विभाग का रिकॉर्ड देख सकते हैं। अनुमति समय समाप्त होने या मैनेजमेंट द्वारा बंद करने पर पहुँच रुक जाएगी।</p>';
 out+=grants.map(g=>'<div class="admin-record"><b>'+escapeHtml(g.student_name_snapshot||"विद्यार्थी")+' · '+escapeHtml(g.admission_no_snapshot||"")+'</b><small>'+escapeHtml(accessPermissionLabel(g.permission_code,english))+'<br>'+escapeHtml(g.purpose)+'<br>'+escapeHtml(g.access_location)+'<br>'+ (english?"Until: ":"समाप्ति: ")+escapeHtml(new Date(g.expires_at).toLocaleString("en-IN"))+'</small></div>').join("");
 const ids=[...new Set(grants.map(g=>g.student_id))];
 const codes=new Set(grants.map(g=>g.permission_code));
 if(codes.has("student_attendance")){
  const r=await client.from("student_attendance").select("student_id,attendance_date,status,remarks").in("student_id",ids).order("attendance_date",{ascending:false}).limit(100);
  if(!r.error)out+='<h4>विद्यार्थी उपस्थिति</h4>'+(r.data||[]).map(x=>'<div class="admin-record"><b>'+escapeHtml(studentLabel.get(x.student_id)||"विद्यार्थी")+' · '+escapeHtml(x.attendance_date||"")+'</b><small>'+escapeHtml(x.status||"")+' '+escapeHtml(x.remarks||"")+'</small></div>').join("")||'<p>इस अनुमति के लिए उपस्थिति रिकॉर्ड नहीं मिला।</p>';
 }
 if(codes.has("homework_submissions")||codes.has("books_copies")){
  const r=await client.from("homework_submissions").select("student_id,remarks,marks,submitted_at,attachment_path").in("student_id",ids).order("submitted_at",{ascending:false}).limit(100);
  if(!r.error)out+='<h4>होमवर्क / कॉपी</h4>'+(r.data||[]).map(x=>'<div class="admin-record"><b>'+escapeHtml(studentLabel.get(x.student_id)||"विद्यार्थी")+' · '+escapeHtml(x.submitted_at?new Date(x.submitted_at).toLocaleString("en-IN"):"")+'</b><small>'+escapeHtml(x.remarks||"जमा किया गया कार्य")+(x.marks!==null?" · अंक: "+escapeHtml(String(x.marks)):"")+(x.attachment_path?" · फाइल संलग्न":"")+'</small></div>').join("")||'<p>अभी कॉपी/होमवर्क जमा नहीं है।</p>';
 }
 if(codes.has("results")){
  const resultStudents=grants.filter(g=>g.permission_code==="results");
  const r=await client.from("results").select("student_id,exam_name,subject,marks_obtained,maximum_marks,remarks,published_at").in("student_id",ids).order("created_at",{ascending:false}).limit(100);
  if(!r.error)out+='<h4>परीक्षा / रिपोर्ट कार्ड</h4>'+(r.data||[]).map(x=>'<div class="admin-record"><b>'+escapeHtml(studentLabel.get(x.student_id)||"विद्यार्थी")+' · '+escapeHtml(x.exam_name||"")+'</b><small>'+escapeHtml(x.subject||"")+' · '+escapeHtml(String(x.marks_obtained))+'/'+escapeHtml(String(x.maximum_marks))+' '+escapeHtml(x.remarks||"")+'</small></div>').join("")||'<p>परिणाम रिकॉर्ड नहीं मिला।</p>';
  if(resultStudents.length)out+='<form id="teacherResultForm" class="login"><h4>रिपोर्ट कार्ड में अंक दर्ज करें</h4><label>विद्यार्थी<select id="teacherResultStudent" required>'+resultStudents.map(g=>'<option value="'+escapeAttr(g.student_id)+'">'+escapeHtml(g.student_name_snapshot||"विद्यार्थी")+' — '+escapeHtml(g.admission_no_snapshot||"")+'</option>').join("")+'</select></label><label>परीक्षा<input id="teacherResultExam" maxlength="120" required></label><label>विषय<input id="teacherResultSubject" maxlength="120" required></label><div class="form-row"><label>प्राप्त अंक<input id="teacherResultMarks" type="number" min="0" step="0.01" required></label><label>कुल अंक<input id="teacherResultMax" type="number" min="1" step="0.01" required></label></div><label>टिप्पणी<textarea id="teacherResultRemarks" maxlength="1000"></textarea></label><button class="primary" type="submit">रिपोर्ट कार्ड सेव करें</button><p id="teacherResultStatus" role="status"></p></form>';
 }
 out+='</section>';return out;
}

if(client)loadSchoolGalleryPublic();
/* Three role portals: always provide labelled tabs, arrows and touch swipe. */
let activeSchoolPortalMode="management";
const schoolPortalModeByIndex=["management","teacherstaff","family"];
(function initSchoolPortalSlider(){
 const track=document.getElementById("portalSlideTrack"),dots=document.getElementById("portalSlideDots");
 if(!track||!dots)return;
 const slides=[...track.querySelectorAll(".portal-slide")],tabButtons=[...dots.querySelectorAll("[data-portal-index]")];
 const prev=document.getElementById("portalPrev"),next=document.getElementById("portalNext");
 if(slides.length!==3||tabButtons.length!==3)return;
 let active=0,touchStartX=null,touchStartY=null;
 function update(){
  activeSchoolPortalMode=schoolPortalModeByIndex[active];
  slides.forEach((slide,i)=>{slide.hidden=false;slide.setAttribute("aria-hidden",i===active?"false":"true");slide.inert=i!==active;});
  tabButtons.forEach((b,i)=>{if(i===active){b.setAttribute("aria-selected","true");b.setAttribute("aria-current","true");}else{b.setAttribute("aria-selected","false");b.removeAttribute("aria-current");}});
  if(prev)prev.disabled=active===0;if(next)next.disabled=active===slides.length-1;
 }
 function goTo(index){
  if(document.body.classList.contains("authenticated-workspace"))return;
  active=Math.max(0,Math.min(slides.length-1,index));update();
  track.scrollTo({left:active*track.clientWidth,behavior:"smooth"});
 }
 tabButtons.forEach((b,i)=>b.addEventListener("click",()=>goTo(i)));
 prev?.addEventListener("click",()=>goTo(active-1));next?.addEventListener("click",()=>goTo(active+1));
 
 track.addEventListener("scroll",()=>{
  if(document.body.classList.contains("authenticated-workspace"))return;
  const nextIndex=Math.max(0,Math.min(2,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))));
  if(nextIndex!==active){active=nextIndex;activeSchoolPortalMode=schoolPortalModeByIndex[active];update();}
 },{passive:true});
 track.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();goTo(active-1);}if(e.key==="ArrowRight"){e.preventDefault();goTo(active+1);}});
 const requested=new URLSearchParams(location.search).get("portal");
 const requestedIndex={management:0,teacherstaff:1,family:2,parent:2,student:2}[requested];
 if(Number.isInteger(requestedIndex))active=requestedIndex;
 track.scrollLeft=active*track.clientWidth;
 update();
})();
async function loadPublicNoticeBoard(){
 const section=document.getElementById("notices");if(!section||!client)return;
 let board=document.getElementById("publicNoticeBoard");if(!board){board=document.createElement("div");board.id="publicNoticeBoard";board.className="public-notice-board";section.append(board)}
 board.innerHTML='<h3>📢 सार्वजनिक विद्यालय नोटिस</h3><p>यहाँ प्रकाशित नोटिस देखने के लिए पासवर्ड की जरूरत नहीं है।</p><div class="public-notice-list">सूचनाएँ लोड हो रही हैं…</div>';
 const portal=new URLSearchParams(location.search).get("portal")||"all";
 const {data,error}=await client.from("notices").select("title,body,target_audience,published_at").eq("is_published",true).order("published_at",{ascending:false}).limit(100);
 const list=board.querySelector(".public-notice-list");if(error){list.textContent="नोटिस अभी लोड नहीं हो सके।";return}
 const match=n=>{const a=n.target_audience||"all";if(a==="all")return true;if(portal==="teacherstaff")return a==="teacher";if(portal==="family")return a==="parent"||a==="student";if(portal==="management")return true;return true};
 const items=(data||[]).filter(match);
 list.innerHTML=items.length?items.map(n=>'<article class="public-notice-card"><strong>'+escapeHtml(n.title)+'</strong><small>'+escapeHtml(({all:"सभी",teacher:"Teacher / Staff",parent:"अभिभावक",student:"विद्यार्थी"}[n.target_audience]||"सभी"))+' · '+(n.published_at?new Date(n.published_at).toLocaleDateString("hi-IN"):"")+'</small><p>'+escapeHtml(n.body||"")+'</p></article>').join(""):'<p>इस पेज के लिए अभी कोई प्रकाशित नोटिस नहीं है।</p>';
}
/* Mobile-first school app: show every feature before login; role pages remain protected. */
(function initFeatureSwipeApp(){
 const track=document.getElementById("portalSlideTrack");if(!track)return;
 document.body.classList.add("portal-app-mode");
 ensureAppBackButton();syncAppBackButton();
 loadPublicNoticeBoard();
 const slides=[...track.querySelectorAll(".portal-slide")];
 // Exact dashboard counts: Management 16, Teacher + Staff 10, Parent + Student 12.
 // Login tiles are included in these totals; all tiles remain visible.
 const buckets=[
  ["users","access","students","fees","salary","store","donation","ads","notices","classes","live","books","expenses","contacts","manual"],
  ["attendance","salary","homework","live","notices","contacts","grievance","donation","manual"],
  ["homework","live","donation","notices","grievance","books","contacts","store","fees","manual","results"]
 ];
 const titles=["मैनेजमेंट","शिक्षक + स्टाफ","अभिभावक + छात्र"];
  const iconMap={live:"🎥",overview:"🏫",users:"🔐",access:"🔑",classes:"📘",tasks:"📋",ads:"📣",fees:"💳",paymentinfo:"🏦",expenses:"🧾",salary:"💼",students:"🎒",books:"📖",contacts:"☎️",manual:"📘",parents:"👨‍👩‍👧",homework:"📚",attendance:"📍",results:"📊",grievance:"💬",store:"🛍️",notices:"📢",teacher:"👩‍🏫",timetable:"🗓️",staffattendance:"🕘"};
 const byId=new Map(moduleData.map(m=>[m.id,m]));
 const donationFeature={id:"donation",title:"विद्यालय सहयोग / Donation",en:"School Donation"};
 const liveClassFeature={id:"live",title:"लाइव क्लास / Live Classes",en:"Live Classes"};
 slides.forEach((slide,index)=>{
  slide.innerHTML="";slide.setAttribute("aria-label",titles[index]);
  slide.classList.remove("feature-accordion","feature-accordion-closed");
  const head=document.createElement("div");head.className="portal-slide-heading";head.innerHTML="<h3>"+titles[index]+"</h3>";slide.append(head);
  const searchForm=document.createElement("form");searchForm.className="portal-feature-search-form";searchForm.setAttribute("role","search");
  const searchInput=document.createElement("input");searchInput.type="search";searchInput.className="portal-feature-search";searchInput.placeholder="इस पेज का फीचर खोजें…";searchInput.setAttribute("aria-label",titles[index]+" फीचर खोजें");searchInput.autocomplete="off";
  const searchStatus=document.createElement("span");searchStatus.className="portal-search-status";searchStatus.setAttribute("aria-live","polite");searchForm.append(searchInput,searchStatus);
  const grid=document.createElement("div");grid.className="feature-shortcut-grid";grid.hidden=false;
  buckets[index].forEach(id=>{
   const m=id==="donation"?donationFeature:(id==="live"?liveClassFeature:byId.get(id));if(!m)return;
   const b=document.createElement("button");b.type="button";b.className="feature-shortcut";if(id==="donation")b.dataset.publicDonation="1";else b.dataset.module=id;
   b.setAttribute("aria-label",m.title+" — खोलें");b.dataset.searchText=(m.title+" "+(m.en||"")+" "+id).toLocaleLowerCase();b.innerHTML='<span>'+(iconMap[id]||"📱")+'</span><b>'+m.title+'</b>';grid.append(b);
  });
  const galleryTile=document.createElement("button");galleryTile.type="button";galleryTile.className="feature-shortcut";galleryTile.dataset.publicGallery="1";galleryTile.setAttribute("aria-label","स्कूल गैलरी खोलें");galleryTile.innerHTML='<span>🖼️</span><b>स्कूल गैलरी</b>';galleryTile.dataset.searchText="school gallery फोटो गैलरी".toLocaleLowerCase();grid.append(galleryTile);
  searchInput.addEventListener("input",()=>{const q=searchInput.value.trim().toLocaleLowerCase();let count=0;[...grid.children].forEach(tile=>{const match=!q||(tile.dataset.searchText||tile.textContent.toLocaleLowerCase()).includes(q);tile.hidden=!match;if(match)count++});searchStatus.textContent=q?(count?count+" फीचर मिले":"कोई फीचर नहीं मिला"):"";});
  searchForm.addEventListener("submit",e=>{e.preventDefault();const q=searchInput.value.trim();if(!q)return;const match=[...grid.children].find(tile=>(tile.dataset.searchText||tile.textContent.toLocaleLowerCase()).includes(q.toLocaleLowerCase()));if(match){match.click();return}searchStatus.textContent="इस पेज पर यह फीचर नहीं मिला।";});
  const roleOptions=index===0?[["management","🛡️","Management Login"]]:index===1?[["teacher","👩‍🏫","Teacher Login"],["staff","🏫","Staff Login"]]:[["family","👨‍👩‍👧","Parent + Student Login"]];
  const loginActions=document.createElement("div");loginActions.className="portal-login-actions";
  roleOptions.forEach(([role,icon,label])=>{const b=document.createElement("button");b.type="button";b.className="portal-role-login";b.dataset.roleLogin=role;b.innerHTML='<span aria-hidden="true">'+icon+'</span><b>'+label+'</b>';loginActions.append(b)});
  const shareAction=document.createElement("button");shareAction.type="button";shareAction.className="portal-share-page";shareAction.dataset.sharePortal=["management","teacherstaff","family"][index];shareAction.innerHTML='<span aria-hidden="true">↗</span><b>इसी पेज को शेयर करें</b>';
  slide.append(searchForm,grid,loginActions,shareAction);
 });
 const requestedPortal=new URLSearchParams(location.search).get("portal");
 const portalIndex={management:0,teacherstaff:1,family:2,parent:2,student:2}[requestedPortal];
 const initialPortalIndex=portalIndex??0;
 // A portal query selects the starting page only. All three role pages remain swipe-accessible.
 document.body.classList.remove("single-role-portal");
 track.scrollLeft=initialPortalIndex*track.clientWidth;
 track.addEventListener("click",e=>{
  const shareButton=e.target.closest("[data-share-portal]");
  if(shareButton){shareSchoolApp(shareButton.dataset.sharePortal);return}
  const roleButton=e.target.closest("[data-role-login]");
  if(roleButton){const role=roleButton.dataset.roleLogin;if(role==="management")openAdmin();else openRoleLogin(role);return}
  const donation=e.target.closest("[data-public-donation]");if(donation){const index=slides.indexOf(donation.closest(".portal-slide"));if(index===0)openAdmin("donation");else showPortal("donation");return}
  const gallery=e.target.closest("[data-public-gallery]");if(gallery){const index=slides.indexOf(gallery.closest(".portal-slide"));if(index===0)openAdmin("gallery");else showPortal("schoolGallery");return}
  const card=e.target.closest("[data-module]");if(card&&track.contains(card)){if(card.dataset.module==="live"){const index=slides.indexOf(card.closest(".portal-slide"));if(index===0)openAdmin("live");else if(index===1)openRoleLogin("teacher","live");else openRoleLogin("parent","live");return}openModule(card.dataset.module)}
 });
 const gallery=document.getElementById("schoolGalleryPublic");if(gallery&&!gallery.querySelector(".gallery-back-app")){const back=document.createElement("button");back.type="button";back.className="outline gallery-back-app";back.textContent="← ऐप के फीचर पर वापस";back.addEventListener("click",()=>showPortal("home"));gallery.prepend(back)}
})();
async function shareSchoolApp(portal="management"){
 const base=new URL(location.href);base.hash="";base.search="";const url=base.toString()+"?portal="+encodeURIComponent(portal);const labels={management:"Management",family:"Parent & Student",teacherstaff:"Teacher & Staff"};const title="सरस्वती शिशु मंदिर — "+labels[portal];
 try{if(navigator.share)await navigator.share({title,text:labels[portal]+" का पेज खोलें। नोटिस बिना लॉगिन देखा जा सकता है।",url});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);alert(labels[portal]+" पेज का लिंक कॉपी हो गया।")}else prompt("इस पेज का लिंक कॉपी करें:",url)}catch(e){if(e.name!=="AbortError")alert("शेयर नहीं हो पाया। लिंक: "+url)}
}
function showInstallHelp(){const english=document.documentElement.lang==="en";alert(english?"To install: open browser menu (⋮) and choose 'Install app' or 'Add to Home screen'.":"इंस्टॉल करने के लिए ब्राउज़र का मेन्यू (⋮) खोलें और 'Install app' या 'Add to Home screen' चुनें।")}

/* Parent fee payment requests: public fee entry -> management verification -> numbered receipt */
(function initParentFeeRequestManagement(){
 const section=$("parentFeeRequestsSection"),host=$("parentFeeRequestAdminList");
 if(!section||!host||!client)return;
 const filter=$("parentFeeRequestFilter");
 const esc=escapeHtml;
 const statusLabel=s=>({pending:"Pending — पुष्टि बाकी",confirmed:"Paid / Confirmed",rejected:"Rejected"}[s]||s);
 async function authorised(){
  const {data:{session}}=await client.auth.getSession();if(!session)return false;
  const {data,error}=await client.from("profiles").select("role,is_active").eq("id",session.user.id).maybeSingle();
  return !error&&data?.is_active&&["owner","principal","management","accountant"].includes(data.role);
 }
 async function load(){
  if(!await authorised()){host.textContent="Management लॉगिन करने पर अभिभावक के फीस अनुरोध यहाँ दिखेंगे।";return}
  host.textContent="रिकॉर्ड लोड हो रहे हैं…";
  let q=client.from("fee_payment_requests").select("*").order("created_at",{ascending:false}).limit(250);
  if(filter?.value&&filter.value!=="all")q=q.eq("status",filter.value);
  const {data,error}=await q;
  if(error){host.textContent="फीस अनुरोध नहीं खुले: "+error.message;return}
  host.innerHTML=(data||[]).map(r=>{
   const actions=r.status==="pending"?'<button type="button" class="primary" data-fee-request-confirm="'+r.id+'">पेमेंट कन्फर्म करें</button> <button type="button" class="outline" data-fee-request-reject="'+r.id+'">Reject</button>':"";
   const share=r.status==="confirmed"&&r.receipt_no?'<button type="button" class="outline" data-fee-request-share="'+r.id+'">रसीद WhatsApp पर शेयर करें</button>':"";
   const receipt=r.status==="confirmed"&&r.receipt_no?'<button type="button" class="outline" data-fee-request-print="'+r.id+'">रसीद प्रिंट</button>':"";
   return '<article class="admin-record"><b>'+esc(r.student_name)+' · '+esc(r.class_name)+(r.section?' / '+esc(r.section):'')+'</b><small>मोबाइल: '+esc(r.parent_phone)+' | Admission: '+esc(r.admission_no||"—")+' | फीस: '+esc(r.fee_month)+' | ₹'+Number(r.amount).toFixed(2)+'</small><small>UTR / Transaction: '+esc(r.transaction_reference||"अभी दर्ज नहीं")+' | '+esc(statusLabel(r.status))+' | '+new Date(r.created_at).toLocaleString("hi-IN")+'</small>'+(r.receipt_no?'<small><b>रसीद नंबर: '+esc(r.receipt_no)+'</b> · पुष्टि: '+(r.confirmed_at?new Date(r.confirmed_at).toLocaleString("hi-IN"):"")+'</small>':"")+(r.management_note?'<small>Management: '+esc(r.management_note)+'</small>':"")+'<div class="record-actions">'+actions+receipt+share+'</div></article>';
  }).join("")||"इस स्थिति में कोई फीस अनुरोध नहीं है।";
 }
 $("refreshParentFeeRequests")?.addEventListener("click",load);
 filter?.addEventListener("change",load);
 host.addEventListener("click",async e=>{
  const confirmId=e.target.dataset.feeRequestConfirm,rejectId=e.target.dataset.feeRequestReject,printId=e.target.dataset.feeRequestPrint,shareId=e.target.dataset.feeRequestShare;
  if(confirmId||rejectId){
   if(!await authorised()){alert("Management लॉगिन आवश्यक है।");return}
   const status=rejectId?"rejected":"confirmed";
   if(!confirm(rejectId?"इस फीस अनुरोध को Reject करना है?":"क्या Transaction/UTR जाँचकर फीस Confirm कर दी है? Confirm करने पर रसीद जारी होगी।"))return;
   const {data:{session}}=await client.auth.getSession();
   const {error}=await client.from("fee_payment_requests").update({status,confirmed_by:session.user.id}).eq("id",confirmId||rejectId).eq("status","pending");
   if(error){alert("स्थिति अपडेट नहीं हुई: "+error.message);return}
   await load();return;
  }
  if(printId||shareId){
   const id=printId||shareId;
   const {data:r,error}=await client.from("fee_payment_requests").select("*").eq("id",id).single();
   if(error||!r||r.status!=="confirmed"){alert("Confirmed receipt उपलब्ध नहीं है।");return}
   const url=location.origin+"/fee-payment.html?track="+encodeURIComponent(r.tracking_token);
   if(shareId){
    const msg="सरस्वती शिशु मंदिर, रसूलपुर मऊ\nफीस रसीद: "+r.receipt_no+"\nविद्यार्थी: "+r.student_name+"\nकक्षा: "+r.class_name+"\nराशि: ₹"+Number(r.amount).toFixed(2)+"\nस्थिति: Paid / Confirmed\nरसीद देखें: "+url;
    const phone=(r.parent_phone||"").replace(/\\D/g,"");
    window.open("https://wa.me/"+phone+"?text="+encodeURIComponent(msg),"_blank","noopener");return;
   }
   const w=window.open("","_blank");if(!w){alert("रसीद प्रिंट करने के लिए Pop-up अनुमति दें।");return}
   w.document.write("<!doctype html><html><head><meta charset='utf-8'><title>Fee Receipt</title><style>body{font:16px Arial;padding:28px;color:#222}h1,h2{text-align:center}table{width:100%;border-collapse:collapse;margin:20px 0}td{border:1px solid #aaa;padding:10px}.muted{color:#555}</style></head><body><h1>सरस्वती शिशु मंदिर</h1><p style='text-align:center'>रसूलपुर, मऊ, उत्तर प्रदेश</p><h2>फीस रसीद / Fee Receipt</h2><p><b>रसीद नंबर:</b> "+esc(r.receipt_no)+"</p><table><tr><td>विद्यार्थी</td><td>"+esc(r.student_name)+"</td></tr><tr><td>कक्षा / सेक्शन</td><td>"+esc(r.class_name+" "+(r.section||""))+"</td></tr><tr><td>Admission No.</td><td>"+esc(r.admission_no||"—")+"</td></tr><tr><td>मोबाइल</td><td>"+esc(r.parent_phone)+"</td></tr><tr><td>फीस अवधि</td><td>"+esc(r.fee_month)+"</td></tr><tr><td>राशि</td><td>₹"+Number(r.amount).toFixed(2)+"</td></tr><tr><td>Transaction / UTR</td><td>"+esc(r.transaction_reference||"—")+"</td></tr><tr><td>स्थिति</td><td>Paid / Confirmed</td></tr><tr><td>पुष्टि दिनांक</td><td>"+esc(r.confirmed_at?new Date(r.confirmed_at).toLocaleString("hi-IN"):"")+"</td></tr></table><p class='muted'>यह रसीद विद्यालय Management द्वारा पेमेंट कन्फर्म होने के बाद जारी की गई है।</p><button onclick='window.print()'>Print / Save PDF</button></body></html>");
   w.document.close();
  }
 });
 client.auth.onAuthStateChange(()=>{setTimeout(load,0)});
 load();
})();
