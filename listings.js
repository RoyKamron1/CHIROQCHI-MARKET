/* listings.js
   Tovar va ish e'lonlari: ro'yxat, ko'rish, qo'shish, rasm kichraytirish. */
const condSpan=x=>x.condition?`<span>${x.condition==='new'?'Yangi':'Ishlatilgan'}</span>`:'';
async function load(){
  const L=$('#list');L.innerHTML='<p class="empty">Yuklanmoqda…</p>';
  if(st.tab==='prov')return loadProvs();
  if(st.tab==='mine')return loadMine();
  const mk=wc=>{
  let q=sb.from('listings').select('id,owner_id,title,description,price,phone,images,'+(wc?'condition,':'')+'created_at,top_until,category_id,area_id')
    .eq('status','active').eq('section',st.tab).gt('expires_at',new Date().toISOString());
  if(st.q)q=q.ilike('search_text','%'+lat(st.q).replace(/[%_,()]/g,' ')+'%');
  if(st.lcat)q=q.eq('category_id',st.lcat);
  if(st.farea)q=q.eq('area_id',st.farea);
  if(st.fmin!=null)q=q.gte('price',st.fmin);
  if(st.fmax!=null)q=q.lte('price',st.fmax);
  if(wc&&st.tab==='tovar'&&st.fcond)q=q.eq('condition',st.fcond);
  if(st.sort==='cheap')q=q.order('price',{ascending:true,nullsFirst:false});
  else if(st.sort==='exp')q=q.order('price',{ascending:false,nullsFirst:false});
  return q.order('created_at',{ascending:false}).limit(60);
  };
  let {data,error}=await mk(true);
  if(colMissing(error))({data,error}=await mk(false));
  if(error){L.innerHTML="<p class='empty'>E'lonlarni yuklab bo'lmadi. Sahifani yangilang."+esc(techInfo(error))+"</p>";return}
  const now=Date.now(),top=x=>x.top_until&&new Date(x.top_until)>now?1:0;
  st.list=(data||[]).sort((a,b)=>top(b)-top(a));
  if(!st.list.length){L.innerHTML=chipHtml()+`<p class="empty">${st.q?'Hech narsa topilmadi.':"Hali e'lon yo'q. Birinchi bo'lib e'lon qo'shing."}</p>`;return}
  L.innerHTML=chipHtml()+st.list.map((x,i)=>`<button class="row" data-i="${i}">${x.images?.[0]?`<img class="thumb" src="${esc(x.images[0])}" alt="" loading="lazy">`:'<div class="thumb ph" aria-hidden="true"></div>'}<div><h3>${top(x)?'<span class="top">TOP</span>':''}${u(x.title)}</h3>
    <div class="meta"><span>${esc(catName(x.category_id))}</span><span>${esc(areaName(x.area_id))}</span>${condSpan(x)}<span>${ago(x.created_at)}</span></div></div>
    <b class="price">${money(x.price)}</b></button>`).join('');
  L.querySelectorAll('.row').forEach(r=>r.onclick=()=>openDetail(st.list[r.dataset.i]));
}

/* ---------- E'lon sahifasi ---------- */
function openDetail(x){
  const d=$('#dlg'),p=esc(x.phone);
  d.innerHTML=`<h2>${u(x.title)}</h2><div class="meta"><span>${esc(catName(x.category_id))}</span><span>${esc(areaName(x.area_id))}</span>${condSpan(x)}<span>${ago(x.created_at)}</span></div>
  ${x.images?.length?`<div class="gal">${x.images.map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</div>`:''}<p><b class="price">${money(x.price)}</b></p><p style="white-space:pre-wrap">${u(x.description||'')}</p>
  <div class="acts"><a class="btn" href="tel:${p}">Qo'ng'iroq qilish</a><a class="btn alt" href="https://t.me/${p}" target="_blank" rel="noopener">Telegram</a></div>
  ${modHtml('listing',x)}
  <div class="acts"><button class="btn alt" id="sh">Ulashish</button><button class="btn alt" id="cl">Yopish</button></div>`;
  $('#cl').onclick=()=>d.close();$('#sh').onclick=()=>shareItem('listing',x);bindMod(d,'listing',x);d.showModal();
}

/* ---------- Rasm: kichraytirish ---------- */
function shrink(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(),'image/jpeg',.8)};
  im.onerror=no;im.src=u})}

/* ---------- E'lon qo'shish ---------- */
async function openAdd(sec){
  const d=$('#dlg');
  const {data:me}=await sb.from('profiles').select('phone').eq('id',st.uid).maybeSingle();
  const opt=a=>a.map(o=>`<option value="${o.id}">${esc(nm(o.name))}</option>`).join('');
  d.innerHTML=`<h2>Yangi e'lon</h2>
  <label for="s">Bo'lim</label><select id="s"><option value="tovar">Tovarlar</option><option value="ish">Ishlar</option></select>
  <label for="c">Kategoriya</label><select id="c"></select>
  <label for="a">Mahalla</label><select id="a">${opt(st.areas)}</select>
  <label for="t">Sarlavha</label><input id="t" maxlength="100" placeholder="Masalan: Samsung A54, yangi">
  <label for="d">Tavsif</label><textarea id="d" rows="4" maxlength="2000"></textarea>
  <label for="p">Narx yoki maosh (so'm)</label><input id="p" inputmode="numeric" placeholder="Bo'sh: kelishiladi, 0: bepul">
  <div id="cnw"><label for="cn">Holati</label><select id="cn"><option value="">Ko'rsatilmasin</option><option value="new">Yangi</option><option value="used">Ishlatilgan</option></select></div>
  <label for="ph">Telefon</label><input id="ph" inputmode="tel" value="${esc(me?.phone||'+998')}">
  <label>Rasmlar (5 tagacha)</label>
  <div class="acts" style="margin-top:0"><button type="button" class="btn alt" id="cam">Kamera</button><button type="button" class="btn alt" id="pick">Galereya</button></div>
  <input id="im" type="file" accept="image/*" capture="environment" hidden><input id="ig" type="file" accept="image/*" multiple hidden><div class="prev" id="pv"></div>
  <p class="err" id="e" role="alert"></p>
  <div class="acts"><button class="btn alt" id="x">Bekor qilish</button><button class="btn" id="ok">E'lonni joylash</button></div>`;
  const fill=()=>{$('#c').innerHTML=opt(st.cats.filter(c=>c.section===$('#s').value));$('#cnw').hidden=$('#s').value!=='tovar'};
  if(sec)$('#s').value=sec;
  fill();$('#s').onchange=fill;$('#x').onclick=()=>d.close();
  let files=[];
  const pv=()=>{$('#pv').innerHTML='';files.forEach((f,i)=>{const w=document.createElement('div'),im=new Image(),b=document.createElement('button');
    im.src=URL.createObjectURL(f);im.alt='';b.textContent='\u00d7';b.setAttribute('aria-label',"Rasmni olib tashlash");
    b.onclick=()=>{files.splice(i,1);pv()};w.append(im,b);$('#pv').append(w)})};
  const add=e=>{files=files.concat([...e.target.files]).slice(0,5);e.target.value='';pv()};
  $('#im').onchange=add;$('#ig').onchange=add;
  $('#cam').onclick=()=>$('#im').click();$('#pick').onclick=()=>$('#ig').click();
  $('#ok').onclick=async()=>{
    const e=$('#e'),title=$('#t').value.trim(),ph=$('#ph').value.replace(/[\s()-]/g,''),pr=$('#p').value.replace(/\D/g,'');
    if(title.length<3){e.textContent='Sarlavhani yozing (kamida 3 belgi).';return}
    if(!/^\+998\d{9}$/.test(ph)){e.textContent="Telefon +998901234567 ko'rinishida bo'lsin.";return}
    $('#ok').disabled=true;e.textContent='';$('#ok').textContent='Yuklanmoqda…';
    const urls=[];
    for(const f of files){
      try{
        const b=await shrink(f),path=`${st.uid}/${crypto.randomUUID()}.jpg`;
        const {error:ue}=await sb.storage.from('listing-images').upload(path,b,{contentType:'image/jpeg'});
        if(ue)throw ue;
        urls.push(sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
      }catch(x){e.textContent="Rasmni yuklab bo'lmadi. Boshqa rasm tanlang yoki qayta urinib ko'ring.";$('#ok').disabled=false;$('#ok').textContent="E'lonni joylash";return}
    }
    const desc=$('#d').value.trim();
    const row={owner_id:st.uid,images:urls,condition:$('#s').value==='tovar'?($('#cn').value||null):null,section:$('#s').value,category_id:$('#c').value||null,area_id:$('#a').value||null,
      title,description:desc||null,price:pr?Number(pr):null,phone:ph,search_text:lat(title+' '+desc)};
    let {error}=await sb.from('listings').insert(row);
    if(colMissing(error)){delete row.condition;({error}=await sb.from('listings').insert(row))}
    if(error){e.textContent="Joylab bo'lmadi. Qayta urinib ko'ring."+techInfo(error);$('#ok').disabled=false;$('#ok').textContent="E'lonni joylash";return}
    d.close();st.tab=$('#s').value;st.lcat='';st.q='';const qi=$('#q');if(qi)qi.value='';go('home');
  };
  d.showModal();
}
