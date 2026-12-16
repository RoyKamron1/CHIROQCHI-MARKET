/* moderation.js
   Shikoyat qilish va admin vositalari (bloklash, tasdiqlash, shikoyatlar ro'yxati). */
const REASONS={fraud:"Firibgarlik yoki soxta e'lon",forbidden:'Taqiqlangan narsa',wrong:"Noto'g'ri ma'lumot",duplicate:"Takroriy e'lon",other:'Boshqa sabab'};

function modHtml(kind,x){
  const own=(kind==='listing'?x.owner_id:x.user_id)===st.uid;
  let h='';
  if(!own)h+=`<button class="btn alt" data-m="report">Shikoyat qilish</button>`;
  if(st.isAdmin){
    h+=kind==='listing'
      ?`<button class="btn alt" data-m="block">Admin: bloklash</button>`
      :`<button class="btn alt" data-m="verify">${x.is_verified?'Admin: tasdiqni olib tashlash':'Admin: tasdiqlash'}</button><button class="btn alt" data-m="deleteprov">Admin: profilni o'chirish</button>`;
  }
  return h?`<div class="macts">${h}</div>`:'';
}

function bindMod(d,kind,x){
  d.querySelectorAll('[data-m]').forEach(b=>b.onclick=async()=>{
    const m=b.dataset.m;
    if(m==='report')return openReport(kind,x);
    if(!confirm('Tasdiqlaysizmi?'))return;
    b.disabled=true;
    const r=m==='block'?await sb.rpc('admin_set_listing_status',{lid:x.id,new_status:'blocked'})
      :m==='verify'?await sb.rpc('admin_set_verified',{pid:x.user_id,v:!x.is_verified})
      :await sb.rpc('admin_delete_provider',{pid:x.user_id});
    if(r.error){alert("Bajarib bo'lmadi: "+r.error.message);b.disabled=false;return}
    d.close();refresh();
  });
}

function openReport(kind,x){
  const d=$('#dlg'),title=kind==='listing'?x.title:x.display_name;
  d.close();
  d.innerHTML=`<h2>Shikoyat qilish</h2><p class="meta"><span>${u(title)}</span></p>
  <label for="rs">Sabab</label><select id="rs">${Object.entries(REASONS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label for="rn">Izoh (ixtiyoriy)</label><textarea id="rn" rows="3" maxlength="500"></textarea>
  <p class="err" id="e" role="alert"></p>
  <div class="acts"><button class="btn alt" id="x">Bekor qilish</button><button class="btn" id="ok">Yuborish</button></div>`;
  $('#x').onclick=()=>d.close();
  $('#ok').onclick=async()=>{
    $('#ok').disabled=true;
    const row={reporter_id:st.uid,reason:$('#rs').value,note:$('#rn').value.trim()||null,target_title:title};
    row[kind==='listing'?'listing_id':'provider_id']=kind==='listing'?x.id:x.user_id;
    const {error}=await sb.from('reports').insert(row);
    if(error){$('#e').textContent=error.code==='23505'?'Siz bu haqda allaqachon shikoyat yuborgansiz.':"Yuborib bo'lmadi. Qayta urinib ko'ring.";$('#ok').disabled=false;return}
    d.innerHTML=`<h2>Rahmat</h2><p>Shikoyatingiz qabul qilindi. Tekshirib chiqamiz.</p><div class="acts"><button class="btn" id="cl">Yopish</button></div>`;
    $('#cl').onclick=()=>d.close();
  };
  d.showModal();
}

/* ---------- Admin: shikoyatlar ro'yxati ---------- */
async function openReports(){
  const d=$('#dlg');
  const {data,error}=await sb.from('reports').select('id,listing_id,provider_id,reason,note,target_title,created_at')
    .eq('status','open').order('created_at',{ascending:false}).limit(50);
  if(error){alert("Shikoyatlarni yuklab bo'lmadi.");return}
  const rows=data||[];
  d.innerHTML=`<h2>Shikoyatlar (${rows.length})</h2>`+(rows.length?rows.map((r,i)=>`<article class="mine">
    <h3>${r.listing_id?"E'lon":'Usta'}: ${u(r.target_title||'')}</h3>
    <div class="meta"><span>${REASONS[r.reason]||r.reason}</span><span>${ago(r.created_at)}</span></div>${r.note?`<p>${u(r.note)}</p>`:''}
    <div class="macts"><button class="btn alt" data-i="${i}" data-r="view">Ko'rish</button><button class="btn alt" data-i="${i}" data-r="act">${r.listing_id?'Bloklash':"Profilni o'chirish"}</button><button class="btn alt" data-i="${i}" data-r="dismiss">Rad etish</button></div></article>`).join('')
    :`<p class="empty">Yangi shikoyat yo'q.</p>`)+`<div class="acts"><button class="btn alt" id="cl">Yopish</button></div>`;
  $('#cl').onclick=()=>d.close();
  d.querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{
    const r=rows[b.dataset.i],a=b.dataset.r;b.disabled=true;
    if(a==='view'){
      if(r.listing_id){const {data:l}=await sb.from('listings').select('*').eq('id',r.listing_id).maybeSingle();d.close();if(l)openDetail(l)}
      else{const {data:p}=await sb.from('provider_profiles').select('*').eq('user_id',r.provider_id).maybeSingle();d.close();if(p)openProvDetail(p)}
      return;
    }
    let res;
    if(a==='act')res=r.listing_id?await sb.rpc('admin_set_listing_status',{lid:r.listing_id,new_status:'blocked'}):await sb.rpc('admin_delete_provider',{pid:r.provider_id});
    else res=await sb.rpc('admin_resolve_report',{rid:r.id});
    if(res.error){alert("Bajarib bo'lmadi: "+res.error.message);b.disabled=false;return}
    openReports();
  });
  if(!d.open)d.showModal();
}
