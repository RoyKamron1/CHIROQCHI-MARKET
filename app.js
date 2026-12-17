/* app.js
   Ishga tushirish: sessiya kuzatuvi va xizmat ishchisi (service worker). */
/* ---------- Sessiya ---------- */
sb.auth.onAuthStateChange((ev,s)=>{
  st.uid=s?.user?.id||null;
  if(s&&st.view!=='app')showApp();
  else if(!s&&st.view!=='login')showLogin();
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

/* Kutilmagan xatolar: oq ekran o'rniga tushunarli xabar */
const failMsg=e=>"Xatolik yuz berdi. Sahifani yangilab, qayta urinib ko'ring."+techInfo(e);
const benign=m=>/ResizeObserver|Script error|AbortError/i.test(String(m||''));
window.addEventListener('error',e=>{if(!benign(e.message))toast(failMsg(e.error||e.message))});
window.addEventListener('unhandledrejection',e=>{if(!benign(e.reason&&(e.reason.message||e.reason)))toast(failMsg(e.reason))});
