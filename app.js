/* app.js
   Sessiya kuzatuvi, Service Worker va xatolarni ekranda ko'rsatish. */

function showFatalErr(err) {
  const msg = err && (err.stack || err.message) ? (err.stack || err.message) : String(err || 'Noma’lum xato');
  const box = document.getElementById('app') || document.body;
  box.innerHTML = `<pre style="margin:16px;padding:14px;background:#fff3f2;color:#963D36;border:1px solid #e5b5b0;border-radius:10px;white-space:pre-wrap;font-size:13px;line-height:1.45;">XATO:\n${msg}</pre>`;
}

try {
  if (typeof sb === 'undefined' || !sb || !sb.auth) {
    throw new Error('Supabase (sb) ishga tushmadi. config.js va Supabase script ulanishini tekshiring.');
  }
  if (typeof st === 'undefined' || !st) {
    throw new Error('Holat obyelti (st) topilmadi. core.js yuklanganini tekshiring.');
  }

  sb.auth.onAuthStateChange((ev, s) => {
    try {
      st.uid = s?.user?.id || null;
      if (s && st.view !== 'app') {
        if (typeof showApp !== 'function') throw new Error('showApp() funksiyasi topilmadi (nav.js).');
        showApp();
      } else if (!s && st.view !== 'login') {
        if (typeof showLogin !== 'function') throw new Error('showLogin() funksiyasi topilmadi (auth.js).');
        showLogin();
      }
    } catch (e) {
      showFatalErr(e);
    }
  });
} catch (e) {
  showFatalErr(e);
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

const benignErr = m => /ResizeObserver|Script error|AbortError/i.test(String(m || ''));

window.addEventListener('error', e => {
  if (benignErr(e.message)) return;
  const err = e.error || e.message;
  if (typeof toast === 'function') {
    toast("Xatolik yuz berdi. Sahifani yangilab, qayta urinib ko'ring." + (typeof techInfo === 'function' ? techInfo(err) : ''));
  }
  const appEl = document.getElementById('app');
  if (!appEl || !appEl.innerHTML.trim()) {
    showFatalErr(err);
  }
});

window.addEventListener('unhandledrejection', e => {
  const reason = e.reason && (e.reason.message || e.reason);
  if (benignErr(reason)) return;
  if (typeof toast === 'function') {
    toast("Xatolik yuz berdi. Sahifani yangilab, qayta urinib ko'ring." + (typeof techInfo === 'function' ? techInfo(e.reason) : ''));
  }
  const appEl = document.getElementById('app');
  if (!appEl || !appEl.innerHTML.trim()) {
    showFatalErr(e.reason);
  }
});
