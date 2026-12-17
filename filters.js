/* filters.js
   Mahalla, narx, holat filtrlari va saralash ("Filtr" tugmasi). */
Object.assign(st,{farea:'',fmin:null,fmax:null,fcond:'',sort:'new'});

const numOrNull=v=>{const d=String(v||'').replace(/\D/g,'');return d?Number(d):null};

function updFilterBtn(){
  const n=(st.farea?1:0)+(st.fmin!=null?1:0)+(st.fmax!=null?1:0)+(st.fcond?1:0)+(st.sort!=='new'?1:0);
  const b=$('#ft');if(b)b.textContent=n?'Filtr ('+n+')':'Filtr';
}

/* Bo'lim almashganda narx, holat va saralash tozalanadi (mahalla saqlanadi) */
function resetTabFilters(){st.fmin=null;st.fmax=null;st.fcond='';st.sort='new';updFilterBtn()}

function openFilter(){
  const d=$('#dlg'),prov=st.tab==='prov';
  const areas=st.areas.map(a=>`<option value="${a.id}" ${a.id===st.farea?'selected':''}>${esc(nm(a.name))}</option>`).join('');
  const sel=(v,t)=>`<option value="${v}" ${st.sort===v?'selected':''}>${t}</option>`;
  d.innerHTML=`<h2>Filtr</h2>
  <label for="fa">Mahalla</label><select id="fa"><option value="">Barcha mahallalar</option>${areas}</select>
  ${prov?'':`<label>${st.tab==='ish'?'Maosh':'Narx'}, so'm</label>
  <div class="acts" style="margin-top:0"><input id="fmin" inputmode="numeric" placeholder="Dan" value="${st.fmin??''}"><input id="fmax" inputmode="numeric" placeholder="Gacha" value="${st.fmax??''}"></div>
  ${st.tab==='tovar'?`<label for="fc">Holati</label><select id="fc"><option value="">Hammasi</option><option value="new" ${st.fcond==='new'?'selected':''}>Yangi</option><option value="used" ${st.fcond==='used'?'selected':''}>Ishlatilgan</option></select>`:''}
  <label for="fs">Saralash</label><select id="fs">${sel('new','Eng yangilari')}${sel('cheap','Arzonroq')}${sel('exp','Qimmatroq')}</select>`}
  <p class="err" id="e" role="alert"></p>
  <div class="acts"><button class="btn alt" id="fclr">Tozalash</button><button class="btn" id="fok">Ko'rsatish</button></div>`;
  $('#fclr').onclick=()=>{st.farea='';resetTabFilters();d.close();load()};
  $('#fok').onclick=()=>{
    const a=$('#fa').value;
    if(!prov){
      const mn=numOrNull($('#fmin').value),mx=numOrNull($('#fmax').value);
      if(mn!=null&&mx!=null&&mn>mx){$('#e').textContent="«Dan» qiymati «Gacha» qiymatidan katta bo'lmasin.";return}
      st.fmin=mn;st.fmax=mx;st.fcond=$('#fc')?$('#fc').value:'';st.sort=$('#fs').value;
    }
    st.farea=a;updFilterBtn();d.close();load();
  };
  d.showModal();
}
