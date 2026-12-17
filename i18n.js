/* i18n.js
   Tillar: lotin/kirill o'girish va qidiruv uchun normallashtirish. */
let LANG = (() => {
  try { return localStorage.getItem('lang') || 'uz_latn'; }
  catch (e) { return 'uz_latn'; }
})();

const U1 = { "o'": 'ў', "g'": 'ғ', sh: 'ш', ch: 'ч', ng: 'нг', yo: 'ё', yu: 'ю', ya: 'я', ye: 'е' };
const U2 = { a: 'а', b: 'б', d: 'д', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з' };

function cyr(s) {
  s = String(s || '').replace(/[\u02bb\u02bc\u2018\u2019`\u00b4]/g, "'");
  let out = '', i = 0;
  const isL = c => /[a-z]/i.test(c || '');
  const put = (r, n) => {
    const c = s[i], up = c !== c.toLowerCase();
    if (up) r = (n > 1 && s[i + 1] !== s[i + 1].toLowerCase()) || n === 1 ? r.toUpperCase() : r[0].toUpperCase() + r.slice(1);
    out += r;
    i += n;
  };
  while (i < s.length) {
    const c = s[i], lc = c.toLowerCase(), t3 = s.substr(i, 3).toLowerCase(), t2 = s.substr(i, 2).toLowerCase();
    if (t3 === "ng'") { const up = c !== lc; out += up ? 'НҒ' : 'нғ'; i += 3; }
    else if (U1[t2] && !(t2 === 'yo' && s[i + 2] === "'")) { put(U1[t2], 2); }
    else if (lc === 'e') { put(isL(s[i - 1]) ? 'е' : 'э', 1); }
    else if (U2[lc]) { put(U2[lc], 1); }
    else if (c === "'" && isL(s[i - 1]) && isL(s[i + 1])) { out += 'ъ'; i++; }
    else { out += c; i++; }
  }
  return out;
}

const C2L = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', 'ъ': "'", 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': "o'", 'қ': 'q', 'ғ': "g'", 'ҳ': 'h' };
const lat = s => String(s || '').toLowerCase().replace(/[\u02bb\u02bc\u2018\u2019`\u00b4]/g, "'").replace(/[а-яёўқғҳ]/g, c => C2L[c] ?? c);
const X = s => (LANG === 'uz_cyrl' ? cyr(s) : s);
const SRC = new WeakMap(), ATS = new WeakMap(), SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']), AT = ['placeholder', 'aria-label', 'title'];

function tr(n) {
  if (!n) return;
  if (n.nodeType === 3) {
    const p = n.parentElement;
    if (!p || SKIP.has(p.tagName) || p.closest('[translate=no]')) return;
    if (!SRC.has(n)) SRC.set(n, n.nodeValue);
    const v = X(SRC.get(n));
    if (n.nodeValue !== v) n.nodeValue = v;
  } else if (n.nodeType === 1) {
    if (SKIP.has(n.tagName) || n.getAttribute('translate') === 'no') return;
    let o = ATS.get(n);
    for (const a of AT) {
      if (n.hasAttribute(a)) {
        o = o || {};
        if (!(a in o)) o[a] = n.getAttribute(a);
        const v = X(o[a]);
        if (n.getAttribute(a) !== v) n.setAttribute(a, v);
      }
    }
    if (o) ATS.set(n, o);
    n.childNodes.forEach(tr);
  }
}

const mo = new MutationObserver(ms => {
  if (LANG === 'uz_latn') return;
  for (const m of ms) {
    m.addedNodes.forEach(tr);
    if (m.type === 'characterData') tr(m.target);
  }
  mo.takeRecords();
});

function startI18nObserver() {
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    if (LANG !== 'uz_latn') applyLang();
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
      if (LANG !== 'uz_latn') applyLang();
    }, { once: true });
  }
}

function applyLang() {
  if (!document.body) return;
  document.documentElement.lang = LANG === 'uz_cyrl' ? 'uz-Cyrl' : 'uz';
  tr(document.body);
  mo.takeRecords();
}

function setLang(l) {
  LANG = l;
  try { localStorage.setItem('lang', l); } catch (e) {}
  applyLang();
  if (typeof sb !== 'undefined' && st.uid) {
    sb.from('profiles').update({ language: l }).eq('id', st.uid).then(() => {});
  }
}

const u = s => `<span translate="no">${esc(s)}</span>`;
startI18nObserver();
