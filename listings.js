/* listings.js
   E'lonlar: ro'yxat, to'liq ekranli ko'rish, galereya, qo'shish va rasm kichraytirish. */

const safeTxt = s => (typeof u === 'function' ? u(s) : esc(s));
const safeLat = s => (typeof lat === 'function' ? lat(s) : String(s || '').toLowerCase());
const condSpan = x => (x.condition ? `<span>${x.condition === 'new' ? 'Yangi' : 'Ishlatilgan'}</span>` : '');
const cleanTel = p => String(p || '').replace(/[^\d+]/g, '');

async function load() {
  const L = $('#list');
  L.innerHTML = '<p class="empty">Yuklanmoqda…</p>';
  if (st.tab === 'prov') return loadProvs();
  if (st.tab === 'mine') return loadMine();

  const mk = wc => {
    let q = sb.from('listings')
      .select('id,owner_id,title,description,price,phone,images,' + (wc ? 'condition,' : '') + 'created_at,top_until,category_id,area_id')
      .eq('status', 'active')
      .eq('section', st.tab)
      .gt('expires_at', new Date().toISOString());

    if (st.q) q = q.ilike('search_text', '%' + safeLat(st.q).replace(/[%_,()]/g, ' ') + '%');
    if (st.lcat) q = q.eq('category_id', st.lcat);
    if (st.farea) q = q.eq('area_id', st.farea);
    if (st.fmin != null) q = q.gte('price', st.fmin);
    if (st.fmax != null) q = q.lte('price', st.fmax);
    if (wc && st.tab === 'tovar' && st.fcond) q = q.eq('condition', st.fcond);
    if (st.sort === 'cheap') q = q.order('price', { ascending: true, nullsFirst: false });
    else if (st.sort === 'exp') q = q.order('price', { ascending: false, nullsFirst: false });
    return q.order('created_at', { ascending: false }).limit(60);
  };

  let { data, error } = await mk(true);
  if (colMissing(error)) ({ data, error } = await mk(false));
  if (error) {
    L.innerHTML = `<p class='empty'>E'lonlarni yuklab bo'lmadi. Sahifani yangilang.${esc(techInfo(error))}</p>`;
    return;
  }

  const now = Date.now();
  const top = x => (x.top_until && new Date(x.top_until) > now ? 1 : 0);
  st.list = (data || []).sort((a, b) => top(b) - top(a));

  if (!st.list.length) {
    L.innerHTML = chipHtml() + `<p class="empty">${st.q ? 'Hech narsa topilmadi.' : "Hali e'lon yo'q. Birinchi bo'lib e'lon qo'shing."}</p>`;
    return;
  }

  L.innerHTML = chipHtml() + st.list.map((x, i) => `
    <button type="button" class="row" data-i="${i}">
      ${x.images?.[0] ? `<img class="thumb" src="${esc(x.images[0])}" alt="" loading="lazy">` : '<div class="thumb ph" aria-hidden="true"></div>'}
      <div>
        <h3>${top(x) ? '<span class="top">TOP</span>' : ''}${safeTxt(x.title)}</h3>
        <div class="meta">
          <span>${esc(catName(x.category_id))}</span>
          <span>${esc(areaName(x.area_id))}</span>
          ${condSpan(x)}
          <span>${ago(x.created_at)}</span>
        </div>
        <div class="card-foot">
          <b class="price">${money(x.price)}</b>
        </div>
      </div>
    </button>
  `).join('');

  L.querySelectorAll('.row').forEach(r => {
    r.onclick = () => openDetail(st.list[r.dataset.i]);
  });
}

/* ---------- Rasm galereyasi va katta ko'rish ---------- */
function galHtml(imgs) {
  if (!imgs?.length) return '';
  return `
    <div class="hero-gal">
      <div class="hero-track" id="gt">
        ${imgs.map((src, idx) => `<img src="${esc(src)}" alt="Rasm ${idx + 1}" loading="${idx === 0 ? 'eager' : 'lazy'}" data-idx="${idx}">`).join('')}
      </div>
      <span class="gal-badge" id="gb">1 / ${imgs.length}</span>
    </div>
    ${imgs.length > 1 ? `
      <div class="thumbs-strip" id="ts">
        ${imgs.map((src, idx) => `<button type="button" class="t-item ${idx === 0 ? 'act' : ''}" data-idx="${idx}" aria-label="Rasm ${idx + 1}"><img src="${esc(src)}" alt=""></button>`).join('')}
      </div>
    ` : ''}
  `;
}

function bindGal(root, imgs) {
  if (!imgs?.length) return;
  const track = root.querySelector('#gt');
  const badge = root.querySelector('#gb');
  const strip = root.querySelector('#ts');
  let cur = 0;

  const setIdx = i => {
    cur = Math.max(0, Math.min(imgs.length - 1, i));
    if (badge) badge.textContent = `${cur + 1} / ${imgs.length}`;
    if (strip) strip.querySelectorAll('.t-item').forEach((b, k) => b.classList.toggle('act', k === cur));
  };

  if (track) {
    track.addEventListener('scroll', () => {
      const w = track.clientWidth || 1;
      setIdx(Math.round(track.scrollLeft / w));
    }, { passive: true });
    track.querySelectorAll('img').forEach(img => {
      img.onclick = () => openLightbox(imgs, Number(img.dataset.idx) || cur);
    });
  }

  if (strip) {
    strip.querySelectorAll('.t-item').forEach(b => {
      b.onclick = () => {
        const idx = Number(b.dataset.idx) || 0;
        if (track) track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
        setIdx(idx);
      };
    });
  }
}

function openLightbox(imgs, startIdx = 0) {
  const d = $('#dlg');
  let idx = startIdx;
  const render = () => {
    d.innerHTML = `
      <div class="lb-top">
        <span>${idx + 1} / ${imgs.length}</span>
        <button type="button" class="btn alt" id="lbx">Yopish</button>
      </div>
      <div class="lb-stage">
        <img src="${esc(imgs[idx])}" alt="Rasm ${idx + 1}">
      </div>
      ${imgs.length > 1 ? `
        <div class="acts">
          <button type="button" class="btn alt" id="prev">\u2190 Oldingi</button>
          <button type="button" class="btn alt" id="next">Keyingi \u2192</button>
        </div>
      ` : ''}
    `;
    d.querySelector('#lbx').onclick = () => d.close();
    if (d.querySelector('#prev')) {
      d.querySelector('#prev').onclick = () => { idx = (idx - 1 + imgs.length) % imgs.length; render(); };
      d.querySelector('#next').onclick = () => { idx = (idx + 1) % imgs.length; render(); };
    }
  };
  render();
  if (!d.open) d.showModal();
}

/* ---------- E'lon to'liq ekranli sahifasi ---------- */
function openDetail(x) {
  const tel = cleanTel(x.phone);
  openPage(`
    <div class="dp-top">
      <button type="button" class="btn alt icon-btn" id="bk" aria-label="Orqaga">\u2190</button>
      <span class="dp-title">E'lon tafsiloti</span>
      <button type="button" class="btn alt icon-btn" id="sh" aria-label="Ulashish">Ulashish</button>
    </div>
    <div class="dp-body">
      ${galHtml(x.images)}
      <div class="dp-card">
        <div class="meta">
          <span>${esc(catName(x.category_id))}</span>
          <span>${esc(areaName(x.area_id))}</span>
          ${condSpan(x)}
          <span>${ago(x.created_at)}</span>
        </div>
        <h1 class="dp-h1">${safeTxt(x.title)}</h1>
        <div class="dp-price">${money(x.price)}</div>
      </div>
      <div class="dp-card">
        <h2 class="dp-sec">Batafsil ma'lumot</h2>
        <p class="dp-desc">${safeTxt(x.description || "Tavsif ko'rsatilmagan.")}</p>
        <div class="meta" style="margin-top:10px">
          <span>Manzil: ${esc(areaName(x.area_id))}</span>
        </div>
      </div>
      ${typeof modHtml === 'function' ? modHtml('listing', x) : ''}
    </div>
    <div class="dp-bar">
      ${tel ? `<a class="btn" href="tel:${esc(tel)}">Qo'ng'iroq qilish</a>` : ''}
      ${tel ? `<a class="btn alt" href="https://t.me/${esc(tel.replace(/^\+/, ''))}" target="_blank" rel="noopener">Telegram</a>` : ''}
    </div>
  `, p => {
    p.querySelector('#bk').onclick = () => closePage(true);
    p.querySelector('#sh').onclick = () => shareItem('listing', x);
    bindGal(p, x.images);
    if (typeof bindMod === 'function') bindMod(p, 'listing', x);
  });
}

/* ---------- Rasm: kichraytirish ---------- */
function shrink(f) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1280 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(b => (b ? ok(b) : no()), 'image/jpeg', 0.8);
    };
    im.onerror = no;
    im.src = u;
  });
}

/* ---------- E'lon qo'shish ---------- */
async function openAdd(sec) {
  const d = $('#dlg');
  const { data: me } = await sb.from('profiles').select('phone').eq('id', st.uid).maybeSingle();
  const opt = a => a.map(o => `<option value="${o.id}">${esc(nm(o.name))}</option>`).join('');
  d.innerHTML = `
    <h2>Yangi e'lon</h2>
    <label for="s">Bo'lim</label><select id="s"><option value="tovar">Tovarlar</option><option value="ish">Ishlar</option></select>
    <label for="c">Kategoriya</label><select id="c"></select>
    <label for="a">Mahalla</label><select id="a">${opt(st.areas)}</select>
    <label for="t">Sarlavha</label><input id="t" maxlength="100" placeholder="Masalan: Samsung A54, yangi">
    <label for="d">Tavsif</label><textarea id="d" rows="4" maxlength="2000"></textarea>
    <label for="p">Narx yoki maosh (so'm)</label><input id="p" inputmode="numeric" placeholder="Bo'sh: kelishiladi, 0: bepul">
    <div id="cnw"><label for="cn">Holati</label><select id="cn"><option value="">Ko'rsatilmasin</option><option value="new">Yangi</option><option value="used">Ishlatilgan</option></select></div>
    <label for="ph">Telefon</label><input id="ph" inputmode="tel" value="${esc(me?.phone || '+998')}">
    <label>Rasmlar (5 tagacha)</label>
    <div class="acts" style="margin-top:0">
      <button type="button" class="btn alt" id="cam">Kamera</button>
      <button type="button" class="btn alt" id="pick">Galereya</button>
    </div>
    <input id="im" type="file" accept="image/*" capture="environment" hidden>
    <input id="ig" type="file" accept="image/*" multiple hidden>
    <div class="prev" id="pv"></div>
    <p class="err" id="e" role="alert"></p>
    <div class="acts">
      <button type="button" class="btn alt" id="x">Bekor qilish</button>
      <button type="button" class="btn" id="ok">E'lonni joylash</button>
    </div>
  `;

  const fill = () => {
    $('#c').innerHTML = opt(st.cats.filter(c => c.section === $('#s').value));
    $('#cnw').hidden = $('#s').value !== 'tovar';
  };
  if (sec) $('#s').value = sec;
  fill();
  $('#s').onchange = fill;
  $('#x').onclick = () => d.close();

  let files = [];
  const pv = () => {
    $('#pv').innerHTML = '';
    files.forEach((f, i) => {
      const w = document.createElement('div'), im = new Image(), b = document.createElement('button');
      im.src = URL.createObjectURL(f); im.alt = '';
      b.type = 'button'; b.textContent = '\u00d7'; b.setAttribute('aria-label', 'Rasmni olib tashlash');
      b.onclick = () => { files.splice(i, 1); pv(); };
      w.append(im, b); $('#pv').append(w);
    });
  };
  const add = e => { files = files.concat([...e.target.files]).slice(0, 5); e.target.value = ''; pv(); };
  $('#im').onchange = add;
  $('#ig').onchange = add;
  $('#cam').onclick = () => $('#im').click();
  $('#pick').onclick = () => $('#ig').click();

  $('#ok').onclick = async () => {
    const e = $('#e'), title = $('#t').value.trim(), ph = $('#ph').value.replace(/[\s()-]/g, ''), pr = $('#p').value.replace(/\D/g, '');
    if (title.length < 3) { e.textContent = 'Sarlavhani yozing (kamida 3 belgi).'; return; }
    if (!/^\+998\d{9}$/.test(ph)) { e.textContent = "Telefon +998901234567 ko'rinishida bo'lsin."; return; }
    $('#ok').disabled = true; e.textContent = ''; $('#ok').textContent = 'Yuklanmoqda…';

    const urls = [];
    for (const f of files) {
      try {
        const b = await shrink(f), path = `${st.uid}/${crypto.randomUUID()}.jpg`;
        const { error: ue } = await sb.storage.from('listing-images').upload(path, b, { contentType: 'image/jpeg' });
        if (ue) throw ue;
        urls.push(sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
      } catch (x) {
        e.textContent = "Rasmni yuklab bo'lmadi. Boshqa rasm tanlang yoki qayta urinib ko'ring.";
        $('#ok').disabled = false; $('#ok').textContent = "E'lonni joylash";
        return;
      }
    }

    const desc = $('#d').value.trim();
    const row = {
      owner_id: st.uid,
      images: urls,
      condition: $('#s').value === 'tovar' ? ($('#cn').value || null) : null,
      section: $('#s').value,
      category_id: $('#c').value || null,
      area_id: $('#a').value || null,
      title,
      description: desc || null,
      price: pr === '' ? null : Number(pr),
      phone: ph,
      search_text: safeLat(title + ' ' + desc)
    };

    let { error } = await sb.from('listings').insert(row);
    if (colMissing(error)) { delete row.condition; ({ error } = await sb.from('listings').insert(row)); }
    if (error) {
      e.textContent = "Joylab bo'lmadi. Qayta urinib ko'ring." + techInfo(error);
      $('#ok').disabled = false; $('#ok').textContent = "E'lonni joylash";
      return;
    }

    d.close();
    st.tab = $('#s').value; st.lcat = ''; st.q = '';
    const qi = $('#q'); if (qi) qi.value = '';
    go('home');
  };
  d.showModal();
}
