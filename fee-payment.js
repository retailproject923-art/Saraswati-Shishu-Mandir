const SUPABASE_URL="https://gnyhushvxqquvxepkinw.supabase.co";
const SUPABASE_KEY="sb_publishable_lrP4onruHeKnZwgkeBjUPg_Yk3ik6-7";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false}});
const $=id=>document.getElementById(id);
let trackingToken=new URLSearchParams(location.search).get("track")||null;
function setTrackingLink(){const link=$("trackingLink");if(link&&trackingToken){link.href=location.origin+location.pathname+"?track="+encodeURIComponent(trackingToken);link.textContent="फीस स्थिति / रसीद खोलें";}}
let feeAccount=null,requestData=null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function monthValue(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
$("feeMonth").value=monthValue();
async function loadFeeAccount(){
 const host=$("feeAccountDetails");
 const {data,error}=await db.from("school_payment_accounts").select("account_holder,bank_name,account_number,ifsc_code,upi_id,qr_image_url,payment_instructions").eq("account_purpose","fee").eq("is_active",true).order("updated_at",{ascending:false}).limit(1).maybeSingle();
 if(error||!data){host.textContent="स्कूल का फीस अकाउंट अभी उपलब्ध नहीं है। कृपया विद्यालय कार्यालय से संपर्क करें।";return}
 feeAccount=data;
 host.innerHTML='<article class="account"><b>'+esc(data.bank_name)+'</b><p>खाताधारक: '+esc(data.account_holder)+'</p><p>Account: '+esc(data.account_number)+'</p><p>IFSC: '+esc(data.ifsc_code||"—")+'</p><p>UPI ID: '+esc(data.upi_id||"—")+'</p>'+(data.qr_image_url?'<img class="qr" src="'+esc(data.qr_image_url)+'" alt="स्कूल फीस QR">':"")+'<p>'+esc(data.payment_instructions||"पेमेंट के बाद UTR दर्ज करें।")+'</p></article>';
 if(data.upi_id&&requestData){const link=$("launchUPI");link.href="upi://pay?pa="+encodeURIComponent(data.upi_id)+"&pn="+encodeURIComponent(data.account_holder)+"&am="+encodeURIComponent(Number(requestData.amount).toFixed(2))+"&cu=INR&tn="+encodeURIComponent("School Fee "+requestData.tracking_token.slice(0,8));link.classList.remove("hidden")}
}
function showRequest(r){
 requestData=r;$("entrySection").classList.add("hidden");$("paymentSection").classList.remove("hidden");$("requestId").textContent=r.tracking_token.slice(0,8).toUpperCase();
 loadFeeAccount();$("trackingSection").classList.remove("hidden");refreshStatus();
}
$("feeRequestForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=$("payAndSave"),status=$("entryStatus");btn.disabled=true;status.textContent="फीस रिकॉर्ड सेव हो रहा है…";
 const phone=$("parentPhone").value.replace(/\D/g,"");
 if(phone.length<10||phone.length>15){status.textContent="सही मोबाइल नंबर भरें।";btn.disabled=false;return}
 const amount=Number($("feeAmount").value);if(!Number.isFinite(amount)||amount<=0){status.textContent="सही फीस राशि भरें।";btn.disabled=false;return}
 const payload={student_name:$("studentName").value.trim(),class_name:$("className").value.trim(),section:$("sectionName").value.trim()||null,parent_phone:phone,admission_no:$("admissionNo").value.trim()||null,fee_month:$("feeMonth").value,amount,payment_mode:"UPI",status:"pending"};
 const {data,error}=await db.from("fee_payment_requests").insert(payload).select("tracking_token,student_name,class_name,section,parent_phone,fee_month,amount,status,created_at").single();
 if(error){status.textContent="रिकॉर्ड सेव नहीं हुआ: "+error.message;btn.disabled=false;return}
 trackingToken=data.tracking_token;history.replaceState(null,"",location.pathname+"?track="+encodeURIComponent(trackingToken));setTrackingLink();showRequest(data);status.textContent="आपका फीस अनुरोध Management रिकॉर्ड में सेव हो गया।";btn.disabled=false;
});
$("referenceForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const ref=$("transactionReference").value.trim(),file=$("paymentProof")?.files?.[0],status=$("referenceStatus");
 if(!trackingToken||!ref){status.textContent="UTR / Transaction ID भरें।";return}
 if(!file){status.textContent="पेमेंट का स्क्रीनशॉट या रसीद अपलोड करें।";return}
 const allowed={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"};
 if(!allowed[file.type]||file.size>5*1024*1024){status.textContent="JPG, PNG, WEBP या PDF फाइल चुनें (5 MB तक)।";return}
 const button=e.submitter; if(button)button.disabled=true;
 status.textContent="पेमेंट प्रमाण अपलोड हो रहा है…";
 const path="fee/"+trackingToken+"/"+Date.now()+"-"+crypto.randomUUID()+"."+allowed[file.type];
 const upload=await db.storage.from("payment-proofs").upload(path,file,{contentType:file.type,upsert:false});
 if(upload.error){status.textContent="पेमेंट प्रमाण अपलोड नहीं हुआ: "+upload.error.message;if(button)button.disabled=false;return}
 const proof=await db.rpc("submit_fee_payment_proof",{p_tracking_token:trackingToken,p_path:path});
 if(proof.error||proof.data!==true){
  await db.storage.from("payment-proofs").remove([path]);
  status.textContent="पेमेंट प्रमाण रिकॉर्ड से नहीं जुड़ा। दोबारा प्रयास करें।";
  if(button)button.disabled=false;return;
 }
 const {data,error}=await db.rpc("submit_fee_payment_reference",{p_tracking_token:trackingToken,p_reference:ref});
 if(error||data!==true){status.textContent="प्रमाण अपलोड हुआ, लेकिन UTR सेव नहीं हुआ। UTR दोबारा जाँचकर भेजें।";if(button)button.disabled=false;return}
 status.textContent="पेमेंट प्रमाण और UTR सेव हो गए। Management बैंक में जाँचकर पुष्टि करेगा; पुष्टि से पहले रसीद जारी नहीं होगी।";
 $("paymentProof").value="";refreshStatus();if(button)button.disabled=false;
});
async function refreshStatus(){
 if(!trackingToken)return;
 $("trackingSection").classList.remove("hidden");$("trackingMessage").textContent="स्थिति जाँची जा रही है…";
 const {data,error}=await db.rpc("get_fee_payment_status",{p_tracking_token:trackingToken});
 if(error||!data){$("trackingMessage").textContent="रिकॉर्ड नहीं मिला। लिंक/Request ID जाँचें।";return}
 requestData={...requestData,...data,tracking_token:trackingToken};
 const labels={pending:"Pending — Management की पुष्टि बाकी",confirmed:"Paid / Confirmed",rejected:"Rejected"};
 $("trackingMessage").textContent=(labels[data.status]||data.status)+" · ₹"+Number(data.amount).toFixed(2);
 const view=$("receiptView");view.innerHTML="";
 if(data.status==="confirmed"&&data.receipt_no){
  view.innerHTML='<div class="receipt" id="printReceipt"><h3>सरस्वती शिशु मंदिर<br>फीस रसीद / Fee Receipt</h3><p><b>रसीद नंबर:</b> '+esc(data.receipt_no)+'</p><dl><dt>विद्यार्थी</dt><dd>'+esc(data.student_name)+'</dd><dt>कक्षा</dt><dd>'+esc(data.class_name)+'</dd><dt>फीस अवधि</dt><dd>'+esc(data.fee_month)+'</dd><dt>राशि</dt><dd>₹'+Number(data.amount).toFixed(2)+'</dd><dt>Transaction / UTR</dt><dd>'+esc(data.transaction_reference||"—")+'</dd><dt>पुष्टि दिनांक</dt><dd>'+esc(data.confirmed_at?new Date(data.confirmed_at).toLocaleString("hi-IN"):"")+'</dd><dt>स्थिति</dt><dd>Paid / Confirmed</dd></dl></div><button class="btn no-print" id="printReceiptBtn" type="button">रसीद प्रिंट / Save PDF</button>';
  $("referenceForm").classList.add("hidden");$("launchUPI").classList.add("hidden");
  $("printReceiptBtn").addEventListener("click",()=>window.print());
 }else if(data.status==="pending"){
  $("referenceForm").classList.remove("hidden");
  if(data.transaction_reference)$("transactionReference").value=data.transaction_reference;
  $("receiptView").textContent="पेमेंट पुष्टि के बाद रसीद इसी पेज पर दिखाई देगी।";
 }else{$("referenceForm").classList.add("hidden");view.textContent="कृपया विद्यालय Management से संपर्क करें।"}
}
$("checkStatus").addEventListener("click",refreshStatus);$("refreshStatus").addEventListener("click",refreshStatus);
if(trackingToken){setTrackingLink();$("entrySection").classList.add("hidden");$("paymentSection").classList.remove("hidden");$("requestId").textContent=trackingToken.slice(0,8).toUpperCase();$("trackingSection").classList.remove("hidden");loadFeeAccount();refreshStatus()}else loadFeeAccount();

$("copyTrackingLink")?.addEventListener("click",async()=>{const link=$("trackingLink")?.href;if(!link||link==="#")return;try{await navigator.clipboard.writeText(link);$("referenceStatus").textContent="पेमेंट स्थिति का लिंक कॉपी हो गया।"}catch{$("referenceStatus").textContent="लिंक कॉपी नहीं हुआ; ऊपर दिए लिंक को खोलें।"}});

// Keep the parent's fee status and receipt in sync after Management confirms payment.
if(trackingToken){window.setInterval(()=>{if(!document.hidden)refreshStatus()},15000)}
