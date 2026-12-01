/* Keep the Management dashboard clean: only its top icon row is visible until an icon is selected. */
(function managementTopDashboardOnly(){
 const panel=document.getElementById("adminPanel");
 if(!panel)return;
 const install=()=>{
  const bar=document.getElementById("managementQuickActions");
  const tools=panel.querySelector(".management-tools");
  const head=panel.querySelector(".section-head");
  if(!bar||!tools||bar.dataset.topOnlyFix==="1")return;
  bar.dataset.topOnlyFix="1";
  const showTop=()=>{
   [...panel.children].forEach(el=>{el.style.display=(el===head||el===bar)?"":"none"});
   [...tools.children].forEach(el=>el.style.display="none");
   bar.querySelectorAll("[data-quick-admin]").forEach(b=>b.hidden=false);
   const back=document.getElementById("managementFocusBack");if(back)back.hidden=true;
   panel.scrollIntoView({block:"start",behavior:"smooth"});
  };
  const showSelected=(targetId)=>{
   const target=document.getElementById(targetId);if(!target)return;
   let card=target.closest(".admin-tool-card");
   if(!card||!tools.contains(card)){
    card=target.closest("section");
    if(!card||!tools.contains(card))card=target;
   }
   [...panel.children].forEach(el=>{el.style.display=(el===head||el===bar||el===tools)?"":"none"});
   [...tools.children].forEach(el=>{el.style.display=(el===card||el.contains(card))?"":"none"});
   if(card.parentElement!==tools){
    let child=card;while(child.parentElement&&child.parentElement!==tools)child=child.parentElement;
    [...tools.children].forEach(el=>{el.style.display=el===child?"":"none"});
   }
   bar.querySelectorAll("[data-quick-admin]").forEach(b=>b.hidden=true);
   const back=document.getElementById("managementFocusBack");if(back)back.hidden=false;
   card.scrollIntoView({block:"start",behavior:"smooth"});
  };
  bar.addEventListener("click",e=>{
   const back=e.target.closest("#managementFocusBack");
   if(back){setTimeout(showTop,0);return}
   const button=e.target.closest("[data-quick-admin]");
   if(!button)return;
   const id=button.dataset.quickAdmin;
   if(id==="store")return;
   setTimeout(()=>showSelected(id),0);
  });
  showTop();
 };
 const observer=new MutationObserver(install);
 observer.observe(panel,{childList:true,subtree:true});
 install();
})();
