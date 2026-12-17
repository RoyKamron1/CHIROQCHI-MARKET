/* providers.js
   Ustalar (xizmat ko'rsatuvchilar): ro'yxat, profil, qo'shish/tahrirlash. */
/* ---------- Ustalar ---------- */
const initial=n=>(String(n||'?').trim()[0]||'?').toUpperCase();
const fmt=n=>Number(n).toLocaleString('ru-RU');
const range=x=>x.price_from&&x.price_to?fmt(x.price_from)+' \u2013 '+fmt(x.price_to)+" so'm":x.price_from?fmt(x.price_from)+" so'm dan":'Narx kelishiladi';
const imgPath=u=>decodeURIComponent(u.split('/listing-images/')[1]||'');
const PICK=`<label>Rasmlar (5 tagacha)</label><div class="acts" style="margin-top:0"><button type="button" class="btn alt" id="cam">Kamera</button><button type="button" class="btn alt" id="pick">Galereya</button></div><input id="im" type="file" accept="image/*" capture="environment" hidden><input id="ig" type="file" accept="image/*" multiple hidden><div class="prev" id="pv"></div>`;

function bindPick(d,start){
  let items=(start||[]).map(url=>({url}));
  const pv=()=>{const box=d.querySelector('#pv');box.innerHTML='';
    items.forEach((it,i)=>{const w=document.createElement('div'),im=new Image(),b=document.createElement('button');
      im.src=it.url||URL.createObjectURL(it.f);im.alt='';b.type='button';b.textContent='\u00d7';b.setAttribute('aria-label','Rasmni olib tashlash');
      b.onclick=()=>{items.splice(i,1);pv()};w.append(im,b);box.append(w)})};
  const add=e=>{items=items.concat([...e.target.files].map(f=>({f}))).slice(0,5);e.target.value='';pv()};
  d.querySelector('#im').onchange=add;d.querySelector('#ig').onchange=add;
  d.querySelector('#cam').onclick=()=>d.querySelector('#im').click();
  d.querySelector('#pick').onclick=()=>d.querySelector('#ig').click();
  pv();return {get items(){return items}};
}
async function uploadItems(items){
  const out=[];
  for(const it of items){
    if(it.url){out.push(it.url);continue}
    const b=await shrink(it.f),path=`${st.uid}/${crypto.randomUUID()}.jpg`;
    const {error}=await sb.storage.from('listing-images').upload(path,b,{contentType:'image/jpeg'});
    if(error)throw error;
    out.push(sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
  }
  return out;
}

async function loadProvs(){
  const L=$('#list');
  const {data,error}=await sb.from('provider_profiles').select('user_id,display_name,phone,category_id,bio,price_from,price_to,experience_years,area_ids,images,is_verified,created_at')
    .order('created_at',{ascending:false}).limit(100);
  if(error){L.innerHTML="<p class='empty'>Ustalarni yuklab bo'lmadi. Sahifani yangilang.</p>";return}
  st.allProvs=data||[];st.myProv=st.allProvs.find(x=>x.user_id===st.uid)||null;tabs();renderProvs();
}
function renderProvs(){
  const L=$('#list'),q=lat(st.q);
  st.provs=st.allProvs.filter(x=>(!st.pcat||x.category_id===st.pcat)&&(!st.farea||(x.area_ids||[]).includes(st.farea)||(x.area_ids||[]).length>=st.areas.length-1)&&(!q||lat(x.display_name+' '+(x.bio||'')+' '+catName(x.category_id)).includes(q)))
    .sort((a,b)=>b.is_verified-a.is_verified);
  const opts=st.cats.filter(c=>c.section==='xizmat').map(c=>`<option value="${c.id}" ${c.id===st.pcat?'selected':''}>${esc(nm(c.name))}</option>`).join('');
  L.innerHTML=`<select id="pc" aria-label="Kasb bo'yicha" style="margin:8px 0"><option value="">Barcha kasblar</option>${opts}</select>`+
    (st.provs.length?st.provs.map((x,i)=>`<button class="row" data-i="${i}">${x.images?.[0]?`<img class="thumb" src="${esc(x.images[0])}" alt="" loading="lazy">`:`<div class="thumb av">${u(initial(x.display_name))}</div>`}
      <div><h3>${u(x.display_name)}${x.is_verified?' <span class="tag ok">Tasdiqlangan</span>':''}</h3>
      <div class="meta"><span>${esc(catName(x.category_id))}</span>${x.experience_years?`<span>${x.experience_years} yil tajriba</span>`:''}</div>
      <div class="meta"><span>${range(x)}</span></div></div></button>`).join('')
    :`<p class="empty">${st.q||st.pcat?'Hech narsa topilmadi.':"Hali ustalar yo'q. Birinchi bo'lib qo'shiling."}</p>`);
  $('#pc').onchange=e=>{st.pcat=e.target.value;renderProvs()};
  L.querySelectorAll('.row').forEach(r=>r.onclick=()=>openProvDetail(st.provs[r.dataset.i]));
}
const areasText=ids=>{
  const n=(ids||[]).length;if(!n)return '';
  if(n>=st.areas.length-1)return 'Butun tuman';
  const a=ids.map(areaName).filter(Boolean);
  return a.length>6?a.slice(0,6).join(', ')+' va yana '+(a.length-6)+' ta':a.join(', ');
};
function openProvDetail(x){
  const d=$('#dlg'),p=esc(x.phone),at=areasText(x.area_ids);
  d.innerHTML=`<h2>${u(x.display_name)}${x.is_verified?' <span class="tag ok">Tasdiqlangan</span>':''}</h2>
  <div class="meta"><span>${esc(catName(x.category_id))}</span>${x.experience_years?`<span>${x.experience_years} yil tajriba</span>`:''}</div>
  ${x.images?.length?`<div class="gal">${x.images.map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</div>`:''}
  <p><b class="price">${range(x)}</b></p>
  ${at?`<p class="meta"><span>Boradigan joylar: ${esc(at)}</span></p>`:''}
  <p style="white-space:pre-wrap">${u(x.bio||'')}</p>
  <div class="acts"><a class="btn" href="tel:${p}">Qo'ng'iroq qilish</a><a class="btn alt" href="https://t.me/${p}" target="_blank" rel="noopener">Telegram</a></div>
  ${modHtml('provider',x)}
  <div class="acts"><button class="btn alt" id="sh">Ulashish</button><button class="btn alt" id="cl">Yopish</button></div>`;
  $('#cl').onclick=()=>d.close();$('#sh').onclick=()=>shareItem('provider',x);bindMod(d,'provider',x);d.showModal();
}
async function openProv(x){
  const d=$('#dlg'),xc=st.cats.filter(c=>c.section==='xizmat');
  if(!xc.length){d.innerHTML=`<h2>Tez orada</h2><p>Kasblar ro'yxati hali qo'shilmagan.</p><div class="acts"><button class="btn alt" id="cl">Yopish</button></div>`;$('#cl').onclick=()=>d.close();d.showModal();return}
  const {data:me}=await sb.from('profiles').select('phone,full_name').eq('id',st.uid).maybeSingle();
  const sel=x?.area_ids||[];
  d.innerHTML=`<h2>${x?'Usta profili':"Usta sifatida qo'shilish"}</h2>
  <label for="n">Ism va familiya</label><input id="n" maxlength="60" value="${esc(x?.display_name||me?.full_name||'')}">
  <label for="c">Kasb</label><select id="c">${xc.map(c=>`<option value="${c.id}" ${c.id===x?.category_id?'selected':''}>${esc(nm(c.name))}</option>`).join('')}</select>
  <label for="b">O'zingiz haqingizda: qanday ish qilasiz</label><textarea id="b" rows="4" maxlength="1000">${esc(x?.bio||'')}</textarea>
  <label for="pf">Narx, so'mdan</label><input id="pf" inputmode="numeric" value="${x?.price_from??''}">
  <label for="pt">Narx, so'mgacha</label><input id="pt" inputmode="numeric" value="${x?.price_to??''}">
  <label for="ex">Tajriba (yil)</label><input id="ex" inputmode="numeric" value="${x?.experience_years??''}">
  <label>Qaysi joylarga borasiz</label>
  <div class="acts" style="margin-top:0"><button type="button" class="btn alt" id="aall">Butun tuman</button><button type="button" class="btn alt" id="anone">Tozalash</button></div>
  <input id="as" type="search" placeholder="Mahalla qidirish" aria-label="Mahalla qidirish" style="margin-top:8px">
  <div id="ar" class="areabox">${st.areas.map(a=>`<label data-n="${esc(lat(nm(a.name)))}" style="font-weight:400;display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" style="width:auto" value="${a.id}" ${sel.includes(a.id)?'checked':''}>${esc(nm(a.name))}</label>`).join('')}</div>
  <label for="ph">Telefon</label><input id="ph" inputmode="tel" value="${esc(x?.phone||me?.phone||'+998')}">
  ${PICK}
  <p class="err" id="e" role="alert"></p>
  <div class="acts"><button type="button" class="btn alt" id="x">Bekor qilish</button><button type="button" class="btn" id="ok">Saqlash</button></div>
  ${x?`<div class="acts"><button type="button" class="btn alt" id="del">Profilni o'chirish</button></div>`:''}`;
  const q=s=>d.querySelector(s),pk=bindPick(d,x?.images);
  q('#aall').onclick=()=>d.querySelectorAll('#ar input').forEach(i=>i.checked=true);
  q('#anone').onclick=()=>d.querySelectorAll('#ar input').forEach(i=>i.checked=false);
  q('#as').oninput=e=>{const v=lat(e.target.value);d.querySelectorAll('#ar label').forEach(l=>l.style.display=(!v||l.dataset.n.includes(v))?'flex':'none')};
  q('#x').onclick=()=>d.close();
  q('#ok').onclick=async()=>{
    const e=q('#e'),name=q('#n').value.trim(),phone=q('#ph').value.replace(/[\s()-]/g,'');
    const num=id=>{const v=q(id).value.replace(/\D/g,'');return v?Number(v):null};
    const pf=num('#pf'),pt=num('#pt');
    if(name.length<3){e.textContent='Ism va familiyangizni yozing.';return}
    if(!/^\+998\d{9}$/.test(phone)){e.textContent="Telefon +998901234567 ko'rinishida bo'lsin.";return}
    if(pf&&pt&&pf>pt){e.textContent="«Dan» narxi «gacha» narxidan katta bo'lmasin.";return}
    const btn=q('#ok');btn.disabled=true;btn.textContent='Yuklanmoqda…';e.textContent='';
    try{
      const urls=await uploadItems(pk.items);
      const row={display_name:name,phone,category_id:q('#c').value||null,bio:q('#b').value.trim()||null,price_from:pf,price_to:pt,experience_years:num('#ex'),
        area_ids:[...d.querySelectorAll('#ar input:checked')].map(i=>i.value),images:urls};
      const {error}=x?await sb.from('provider_profiles').update(row).eq('user_id',st.uid):await sb.from('provider_profiles').insert({...row,user_id:st.uid});
      if(error)throw error;
      const gone=(x?.images||[]).filter(u=>!urls.includes(u)).map(imgPath).filter(Boolean);
      if(gone.length)await sb.storage.from('listing-images').remove(gone);
      d.close();refresh();
    }catch(err){e.textContent="Saqlab bo'lmadi. Qayta urinib ko'ring.";btn.disabled=false;btn.textContent='Saqlash'}
  };
  if(x)q('#del').onclick=async()=>{
    if(!confirm("Usta profili butunlay o'chirilsinmi?"))return;
    const paths=(x.images||[]).map(imgPath).filter(Boolean);
    if(paths.length)await sb.storage.from('listing-images').remove(paths);
    await sb.from('provider_profiles').delete().eq('user_id',st.uid);d.close();refresh();
  };
  d.showModal();
}
