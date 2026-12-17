/* nav.js
   Asosiy ekran qobig'i, tablar, pastki menyu, kategoriyalar va "E'lon berish". */

async function showApp() {
  if (typeof poll !== 'undefined') clearInterval(poll);
  st.view = 'app';
  $('#app').innerHTML = `
    <header>
      <div class="brand"><span class="dot" aria-hidden="true"></span><span>CHIROQCHI BOR</span></div>
    </header>
    <div class="bar">
      <div class="srch">
        <input id="q" type="search" placeholder="Qidirish..." aria-label="Qidirish">
        <button class="btn alt" id="ft" type="button">Filtr</button>
      </div>
      <nav role="tablist" aria-label="Bo'limlar">
        <button type="button" role="tab" data-t="tovar">E'lonlar</button>
        <button type="button" role="tab" data-t="ish">Ishlar</button>
        <button type="button" role="tab" data-t="prov">Ustalar</button>
      </nav>
    </div>
    <main id="list" aria-live="polite"></main>
    <section id="page" class="detail-page" hidden aria-live="polite"></section>
    <div class="bn" role="navigation" aria-label="Asosiy menyu">
      <button type="button" data-s="home"><svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>Asosiy</button>
      <button type="button" data-s="cats"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Kategoriyalar</button>
      <button type="button" class="plus" data-s="post"><span><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>E'lon berish</button>
      <button type="button" data-s="cab"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>Kabinet</button>
    </div>
  `;

  document.querySelectorAll('.bn button').forEach(b => {
    b.onclick = () => (b.dataset.s === 'post' ? openPost() : go(b.dataset.s));
  });
  $('#list').addEventListener('click', e => {
    if (e.target.closest('#clr')) { st.lcat = ''; load(); }
  });
  $('#ft').onclick = openFilter;

  let t;
  $('#q').oninput = e => {
    clearTimeout(t);
    t = setTimeout(() => { st.q = e.target.value.trim(); load(); }, 300);
  };

  document.querySelectorAll('nav button').forEach(b => {
    b.onclick = () => {
      st.tab = b.dataset.t;
      st.lcat = '';
      st.pcat = '';
      resetTabFilters();
      tabs();
      load();
    };
  });

  window.addEventListener('popstate', () => {
    if (isPageOpen()) closePage(false);
  });

  tabs();
  const [c, a] = await Promise.all([
    sb.from('categories').select('id,section,name').order('sort_order'),
    sb.from('areas').select('id,name').order('sort_order')
  ]);
  st.cats = c.data || [];
  st.areas = a.data || [];

  const { data: rl } = await sb.from('profiles').select('role').eq('id', st.uid).maybeSingle();
  st.isAdmin = rl?.role === 'admin';

  go('home');
  if (typeof openFromLink === 'function') openFromLink();
}

const tabs = () => {
  document.querySelectorAll('nav button').forEach(b => {
    b.setAttribute('aria-selected', String(b.dataset.t === st.tab));
  });
};

const catName = id => nm(st.cats.find(c => c.id === id)?.name);
const areaName = id => nm(st.areas.find(a => a.id === id)?.name);

/* ---------- To'liq ekranli sahifa va Back tugmasi ---------- */
const isPageOpen = () => {
  const p = $('#page');
  return Boolean(p && !p.hidden);
};

function openPage(html, onMount) {
  const p = $('#page');
  if (!p) return;
  p.innerHTML = html;
  p.hidden = false;
  document.body.classList.add('page-open');
  window.scrollTo(0, 0);
  history.pushState({ cmDetail: true }, '');
  if (onMount) onMount(p);
}

function closePage(fromPop = true) {
  const p = $('#page');
  if (!p || p.hidden) return;
  p.hidden = true;
  p.innerHTML = '';
  document.body.classList.remove('page-open');
  if (fromPop && history.state && history.state.cmDetail) history.back();
}

/* ---------- Navigatsiya ---------- */
const chipHtml = () => (
  st.lcat
    ? `<button type="button" class="chip" id="clr" aria-label="Filtrni olib tashlash">${esc(catName(st.lcat))} \u00d7</button>`
    : ''
);

function go(sc) {
  if (isPageOpen()) closePage(false);
  st.screen = sc;
  document.querySelectorAll('.bn button[data-s]').forEach(b => b.removeAttribute('aria-current'));
  const cur = document.querySelector(`.bn button[data-s="${sc}"]`);
  if (cur) cur.setAttribute('aria-current', 'page');
  const bar = $('.bar');
  if (bar) bar.hidden = sc !== 'home';
  tabs();
  if (sc === 'home') load();
  else if (sc === 'cats') renderCats();
  else loadMine();
  window.scrollTo(0, 0);
}

const refresh = () => (st.screen === 'home' ? load() : st.screen === 'cats' ? renderCats() : loadMine());

function renderCats() {
  const L = $('#list');
  L.innerHTML = [['tovar', "E'lonlar"], ['ish', 'Ishlar'], ['xizmat', 'Ustalar']].map(([sec, t]) =>
    `<h2 class="gh">${t}</h2><div class="tiles">${
      st.cats.filter(c => c.section === sec)
        .map(c => `<button type="button" class="tile" data-s="${sec}" data-c="${c.id}">${esc(nm(c.name))}</button>`)
        .join('')
    }</div>`
  ).join('');

  L.onclick = e => {
    const b = e.target.closest('.tile');
    if (!b) return;
    if (b.dataset.s === 'xizmat') { st.tab = 'prov'; st.pcat = b.dataset.c; st.lcat = ''; }
    else { st.tab = b.dataset.s; st.lcat = b.dataset.c; st.pcat = ''; }
    st.q = '';
    const qi = $('#q');
    if (qi) qi.value = '';
    go('home');
  };
}

async function openPost() {
  const d = $('#dlg');
  const { data: mp } = await sb.from('provider_profiles')
    .select('user_id,display_name,phone,category_id,bio,price_from,price_to,experience_years,area_ids,images,is_verified')
    .eq('user_id', st.uid).maybeSingle();
  st.myProv = mp || null;
  d.innerHTML = `
    <h2>Nima joylamoqchisiz?</h2>
    <p class="meta"><span>Bo'limni tanlang va tezda joylashtiring</span></p>
    <div class="acts" style="flex-direction:column">
      <button type="button" class="btn" data-k="tovar">Tovar e'loni</button>
      <button type="button" class="btn" data-k="ish">Ish e'loni (vakansiya)</button>
      <button type="button" class="btn alt" data-k="usta">${st.myProv ? 'Usta profilimni tahrirlash' : "Usta sifatida qo'shilish"}</button>
      <button type="button" class="btn alt" data-k="x">Bekor qilish</button>
    </div>
  `;
  d.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      const k = b.dataset.k;
      d.close();
      if (k === 'tovar' || k === 'ish') openAdd(k);
      else if (k === 'usta') openProv(st.myProv);
    };
  });
  d.showModal();
}
