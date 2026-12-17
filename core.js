/* core.js
   Umumiy yordamchi funksiyalar va ilova holati (st). */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st={tab:'tovar',q:'',cats:[],areas:[],list:[],view:'',uid:null};
const nm=o=>(o&&(o.uz_latn||Object.values(o)[0]))||'';
const money=n=>n==null?'Kelishiladi':Number(n)===0?'Bepul':Number(n).toLocaleString('ru-RU')+" so'm";
function ago(d){const m=Math.floor((Date.now()-new Date(d))/6e4);if(m<60)return Math.max(m,1)+' daqiqa oldin';const h=Math.floor(m/60);return h<24?h+' soat oldin':Math.floor(h/24)+' kun oldin'}

const post=(fn,body)=>fetch(URL_+'/functions/v1/'+fn,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})}).then(r=>r.json());

/* ---------- Chidamlilik: baza va kod mos kelmasa ilova o'chib qolmasin ---------- */
const colMissing=e=>!!e&&(e.code==='42703'||/column .* does not exist|could not find the .* column/i.test(e.message||''));
const techInfo=e=>st.isAdmin&&e?' ['+String(e.message||e).slice(0,160)+']':'';
function toast(msg){
  let t=document.getElementById('toast');
  if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','alert');document.body.append(t)}
  t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>{t.hidden=true},7000);
}
