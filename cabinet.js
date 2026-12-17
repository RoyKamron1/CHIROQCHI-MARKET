/* cabinet.js
   Kabinet: profil, mening e'lonlarim, til tanlash, chiqish. */
/* ---------- Mening e'lonlarim ---------- */
const DAY=864e5;
async function loadMine(){
  const L=$('#list');
  let [r1,r2,r3]=await Promise.all([
    sb.from('listings').select('id,section,condition,title,description,price,phone,images,status,expires_at,category_id,area_id,created_at')
      .eq('owner_id',st.uid).order('created_at',{ascending:false}),
    sb.from('provider_profiles').select('user_id,display_name,phone,category_id,bio,price_from,price_to,experience_years,area_ids,images,is_verified')
      .eq('user_id',st.uid).maybeSingle(),
    sb.from('profiles').select('full_name,phone').eq('id',st.uid).maybeSingle()]);
  if(colMissing(r1.error))r1=await sb.from('listings').select('id,title,description,price,phone,images,status,expires_at,category_id,area_id,created_at')
    .eq('owner_id',st.uid).order('created_at',{ascending:false});
  if(r1.error){L.innerHTML="<p class='empty'>E'lonlaringizni yuklab bo'lmadi. Sahifani yangilang."+esc(techInfo(r1.error))+"</p>";return}
  st.mine=r1.data||[];st.myProv=r2.data||null;
  const me=r3.data||{},nmv=me.full_name||'Foydalanuvchi';
  const hdr=`<section class="me"><div class="thumb av">${u(initial(nmv))}</div><div><h2>${u(nmv)}</h2><div class="meta"><span>${u(me.phone||'')}</span></div></div></section>`;
  const lb=(l,t)=>`<button class="tile" data-a="lang" data-l="${l}" aria-pressed="${LANG===l}">${t}</button>`;
  const foot=`${st.isAdmin?`<h2 class="gh">Admin</h2><div class="macts"><button class="btn alt" data-a="reports">Shikoyatlar</button></div>`:''}<h2 class="gh">Til</h2><div class="tiles" translate="no">${lb('uz_latn',"O'zbekcha")}${lb('uz_cyrl','Ўзбекча')}</div>
    <div class="macts" style="margin-top:28px"><button class="btn alt" data-a="out">Chiqish</button></div>
    <p class="meta" translate="no" style="margin-top:20px"><span>Versiya ${APP_VERSION}</span></p>`;
  const mp=st.myProv,pcard=mp?`<article class="mine"><h3><span class="tag ${mp.is_verified?'ok':''}">${mp.is_verified?'Tasdiqlangan usta':'Usta profili'}</span>${u(mp.display_name)}</h3>
    <div class="meta"><span>${esc(catName(mp.category_id))}</span><span>${range(mp)}</span></div>
    <div class="macts"><button class="btn alt" data-a="pedit">Tahrirlash</button></div></article>`:'';
  if(!st.mine.length){L.innerHTML=hdr+pcard+`<p class="empty">${mp?"Tovar yoki ish e'loningiz yo'q.":"Sizda hali e'lon yo'q. «E'lon berish» tugmasini bosing."}</p>`+foot;bindMine(L);return}
  const live=x=>x.status==='active'&&new Date(x.expires_at)>Date.now();
  const lab=x=>x.status==='sold'?'Sotildi':x.status==='blocked'?'Bloklangan':x.status==='hidden'?'Yashirilgan':live(x)?'Faol':'Muddati tugagan';
  const left=x=>Math.max(1,Math.ceil((new Date(x.expires_at)-Date.now())/DAY));
  L.innerHTML=hdr+pcard+`<h2 class="gh">Mening e'lonlarim</h2>`+st.mine.map((x,i)=>`<article class="mine"><h3><span class="tag ${live(x)?'ok':''}">${lab(x)}</span>${u(x.title)}</h3>
    <div class="meta"><span>${money(x.price)}</span><span>${live(x)?left(x)+' kun qoldi':ago(x.created_at)}</span></div>
    <div class="macts">${live(x)?`<button class="btn alt" data-a="sold" data-i="${i}">Sotildi</button><button class="btn alt" data-a="ext" data-i="${i}">Muddatni uzaytirish</button>`
      :(x.status==='hidden'||x.status==='blocked')?'':`<button class="btn" data-a="ext" data-i="${i}">Qayta faollashtirish</button>`}
    ${x.status==='blocked'?'':`<button class="btn alt" data-a="edit" data-i="${i}">Tahrirlash</button>`}<button class="btn alt" data-a="del" data-i="${i}">O'chirish</button></div></article>`).join('')+foot;
  bindMine(L);
}
function bindMine(L){
  L.onclick=async e=>{
    const b=e.target.closest('button[data-a]');if(!b)return;
    if(b.dataset.a==='reports'){openReports();return}
    if(b.dataset.a==='lang'){setLang(b.dataset.l);loadMine();return}
    if(b.dataset.a==='out'){sb.auth.signOut();return}
    if(b.dataset.a==='pedit'){openProv(st.myProv);return}
    const x=st.mine[b.dataset.i],a=b.dataset.a;b.disabled=true;
    if(a==='edit'){openEdit(x);return}
    if(a==='del'){
      if(!confirm("E'lon butunlay o'chirilsinmi?")){b.disabled=false;return}
      const paths=(x.images||[]).map(u=>decodeURIComponent(u.split('/listing-images/')[1]||'')).filter(Boolean);
      if(paths.length)await sb.storage.from('listing-images').remove(paths);
      const {error}=await sb.from('listings').delete().eq('id',x.id);
      if(error){alert("O'chirib bo'lmadi. Qayta urinib ko'ring.");b.disabled=false;return}
      return loadMine();
    }
    const patch=a==='sold'?{status:'sold'}:{status:'active',expires_at:new Date(Date.now()+30*DAY).toISOString()};
    const {error}=await sb.from('listings').update(patch).eq('id',x.id);
    if(error){alert("Saqlab bo'lmadi. Qayta urinib ko'ring.");b.disabled=false;return}
    loadMine();
  };
}
function openEdit(x){
  const d=$('#dlg');
  d.innerHTML=`<h2>E'lonni tahrirlash</h2>
  <label for="t">Sarlavha</label><input id="t" maxlength="100" value="${esc(x.title)}">
  <label for="d">Tavsif</label><textarea id="d" rows="4" maxlength="2000">${esc(x.description||'')}</textarea>
  <label for="p">Narx yoki maosh (so'm)</label><input id="p" inputmode="numeric" value="${x.price??''}">
  ${x.section==='tovar'?`<label for="cn">Holati</label><select id="cn"><option value="">Ko'rsatilmasin</option><option value="new" ${x.condition==='new'?'selected':''}>Yangi</option><option value="used" ${x.condition==='used'?'selected':''}>Ishlatilgan</option></select>`:''}
  <label for="ph">Telefon</label><input id="ph" inputmode="tel" value="${esc(x.phone)}">
  <p class="err" id="e" role="alert"></p>
  <div class="acts"><button class="btn alt" id="x">Bekor qilish</button><button class="btn" id="ok">Saqlash</button></div>`;
  $('#x').onclick=()=>{d.close();loadMine()};
  $('#ok').onclick=async()=>{
    const e=$('#e'),title=$('#t').value.trim(),ph=$('#ph').value.replace(/[\s()-]/g,''),pr=$('#p').value.replace(/\D/g,''),desc=$('#d').value.trim();
    if(title.length<3){e.textContent='Sarlavhani yozing (kamida 3 belgi).';return}
    if(!/^\+998\d{9}$/.test(ph)){e.textContent="Telefon +998901234567 ko'rinishida bo'lsin.";return}
    $('#ok').disabled=true;
    const patch={title,description:desc||null,price:pr?Number(pr):null,phone:ph,search_text:lat(title+' '+desc),...(x.section==='tovar'?{condition:$('#cn').value||null}:{})};
    let {error}=await sb.from('listings').update(patch).eq('id',x.id);
    if(colMissing(error)){delete patch.condition;({error}=await sb.from('listings').update(patch).eq('id',x.id))}
    if(error){e.textContent="Saqlab bo'lmadi. Qayta urinib ko'ring.";$('#ok').disabled=false;return}
    d.close();loadMine();
  };
  d.showModal();
}
