/* auth.js
   Telegram orqali kirish. */
/* ---------- Kirish ---------- */
let poll=null;
function showLogin(){
  clearInterval(poll);st.view='login';
  $('#app').innerHTML=`<main class="login"><div class="dot"></div><h1>Chiroqchi Market</h1>
  <p>Tovarlar, ishlar va ustalar: Chiroqchi tumani bo'yicha.</p>
  <button class="btn" id="go">Telegram orqali kirish</button><div class="hint" id="msg"></div></main>`;
  $('#go').onclick=startLogin;
}
async function startLogin(){
  const b=$('#go'),m=$('#msg');b.disabled=true;m.textContent='Havola tayyorlanmoqda…';
  try{
    const {token,link}=await post('auth-start');if(!token)throw 0;
    m.innerHTML=`<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Telegramni ochish</a><p>Botda «Raqamni ulashish» tugmasini bosing, keyin shu yerga qayting.</p>`;
    let n=0;
    poll=setInterval(async()=>{
      if(++n>300){showLogin();return}
      try{
        const c=await post('auth-check',{token});
        if(c.status==='approved'){
          clearInterval(poll);
          const {error}=await sb.auth.verifyOtp({token_hash:c.token_hash,type:'magiclink'});
          if(error){m.textContent="Kirishda xatolik. Qayta urinib ko'ring.";b.disabled=false}
        }else if(c.status==='expired'||c.status==='error'){
          clearInterval(poll);m.textContent="Havola eskirdi. Qayta urinib ko'ring.";b.disabled=false;
        }
      }catch(e){}
    },2000);
  }catch(e){m.textContent="Ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.";b.disabled=false}
}
