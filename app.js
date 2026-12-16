/* app.js
   Ishga tushirish: sessiya kuzatuvi va xizmat ishchisi (service worker). */
/* ---------- Sessiya ---------- */
sb.auth.onAuthStateChange((ev,s)=>{
  st.uid=s?.user?.id||null;
  if(s&&st.view!=='app')showApp();
  else if(!s&&st.view!=='login')showLogin();
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
