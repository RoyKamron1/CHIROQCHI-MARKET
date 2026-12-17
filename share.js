/* share.js
   E'lon va usta profilini ulashish, hamda ulashilgan havola orqali ochish. */
function shareUrl(kind,x){
  const u=new URL(location.href);u.search='';u.hash='';
  u.searchParams.set(kind==='listing'?'l':'p',kind==='listing'?x.id:x.user_id);
  return u.toString();
}

async function shareItem(kind,x){
  const url=shareUrl(kind,x);
  const title=kind==='listing'?x.title:x.display_name;
  const text=kind==='listing'
    ?title+(x.price?' \u2013 '+fmt(x.price)+" so'm":'')
    :title+', '+catName(x.category_id);
  if(navigator.share){
    try{await navigator.share({title:'Chiroqchi Market',text,url});return}
    catch(e){if(e&&e.name==='AbortError')return}
  }
  window.open('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text),'_blank','noopener');
}

/* Ilova ?l=<e'lon id> yoki ?p=<usta id> bilan ochilsa, o'sha sahifani ko'rsatadi */
async function openFromLink(){
  const p=new URLSearchParams(location.search),l=p.get('l'),pr=p.get('p');
  if(!l&&!pr)return;
  history.replaceState(null,'',location.pathname);
  if(l){
    const {data}=await sb.from('listings').select('*').eq('id',l).maybeSingle();
    if(data)openDetail(data);
  }else{
    const {data}=await sb.from('provider_profiles').select('*').eq('user_id',pr).maybeSingle();
    if(data)openProvDetail(data);
  }
}
