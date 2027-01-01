// Sınıf Pusulası · kendi adresli sürüm köprüsü
// claude.ai'deki claude.use('db'|'user'|'downloads') arayüzünü Firebase ile sağlar.
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, sendEmailVerification
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager,
  doc, getDoc, setDoc, deleteDoc, collection, getDocs, waitForPendingWrites, writeBatch, getDocFromServer, runTransaction
} from 'firebase/firestore';
import { PKEY, PCACHE, portalId, portalSession, portalLogin, renderPortal, popOpen, I } from './portal_view.js';
import * as ZN from './zincir.js';
window.SPZN = ZN;

const CFG = window.SP_FIREBASE && window.SP_FIREBASE.apiKey ? window.SP_FIREBASE : null;
// Site yöneticisi (üyelik onaylarını veren hesap) — firestore.rules içindeki adresle aynı olmalı
const ADMIN = String(window.SP_ADMIN || '').trim().toLocaleLowerCase('en-US');
const ADMINS = ADMIN.split(/[,;\s]+/).filter(Boolean);
const isAdmin = u => !!(u && ADMINS.length && ADMINS.includes(String(u.email || '').toLocaleLowerCase('en-US')));
const SKIP = 'sp-local-only';
const ACCT = 'sp-acct';
const APPKEYS = ['ogrenci-takip-v1', 'ogrenci-takip-foto', 'sp-moo', 'sp-sim', 'sp-tour-seen', 'sp-base', 'sp-supimg', 'sp-supvid', 'sp-ok', SKIP];
function wipeLocal() { window.SP_WIPED = Date.now(); try { APPKEYS.concat(['sp-lst', 'sp-dirty']).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  /* yerel kopyanın IndexedDB'deki eşi de silinir (başka hesap aynı cihazda açılırsa eski veri görünmesin) */
  try { const q = indexedDB.open('sp-sync', 1); q.onupgradeneeded = () => { q.result.createObjectStore('kv'); }; q.onsuccess = () => { try { const tx = q.result.transaction('kv', 'readwrite'); tx.objectStore('kv').delete('state'); tx.objectStore('kv').delete('base'); } catch (e) {} }; } catch (e) {} }
// Hesapla giriş yapılmamış (misafir/tanıtım) kullanımda her açılış sıfırdan başlar
if (CFG) { try { if (!localStorage.getItem(ACCT)) wipeLocal(); } catch (e) {} }
const PS = CFG ? portalSession() : null; // veli/öğrenci oturumu
let auth = null, fs = null, curUser = null, authReady, resolveReady;
authReady = new Promise(r => (resolveReady = r));

let FSDEAD = false;
const fsDead = e => { const m = String((e && (e.message || e)) || ''); if (!/INTERNAL ASSERTION FAILED/.test(m)) return false; if (FSDEAD) return true; FSDEAD = true; window.SP_FSDEAD = 1;
  try { localStorage.setItem('sp-fsmem', String(Date.now())); } catch (x) {}
  try { const d = document.createElement('div'); d.id = 'spFsD'; d.className = 'noico'; d.setAttribute('role', 'alert'); d.style.cssText = 'display:flex!important;position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:2147483200;background:#1E1D1A;color:#fff;border-radius:18px;padding:10px 10px 10px 16px;font:600 14px system-ui,sans-serif;gap:12px;align-items:center;width:max-content;max-width:92vw';
    d.innerHTML = '<span>Bulut bağlantısı takıldı. Kayıtlarınız bu cihazda duruyor; sayfayı yenileyin.</span><button type="button" style="border:0;border-radius:99px;background:#FFE08A;color:#1E1D1A;font:800 14px system-ui,sans-serif;padding:10px 16px;cursor:pointer">Yenile</button>'; d.querySelector('button').onclick = () => location.reload();
    (document.body.classList.contains('spport') && document.getElementById('spP') || document.body).appendChild(d); } catch (x) {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !document.querySelector('#md:not([hidden])')) location.reload(); });
  return true; };
window.addEventListener('unhandledrejection', ev => fsDead(ev.reason)); window.addEventListener('error', ev => fsDead(ev.error || ev.message));
const dg = async fn => { try { return await fn(); } catch (e) { fsDead(e); throw e; } };
if (CFG) {
  try {
    const app = initializeApp(CFG);
    auth = getAuth(app);
    try { auth.languageCode = 'tr'; } catch (e) {}
    /* iPad/iPhone Safari'de Firestore'un yerel veritabanı (IndexedDB) bazen çöker ve sayfa yenilenene kadar hiçbir kayıt gitmez.
       Bu cihazda bir kez olduysa 30 gün bellek içi önbellekle çalışılır (veriler zaten uygulamanın kendi yerel kaydında). */
    /* Firestore yalnız bellek içi önbellekle çalışır (kalıcı yerel veritabanı YOK). Kalıcı önbellekte iki ciddi sorun vardı:
       1) İnternet yokken yapılan yazma cihazda kuyruğa giriyor, günler sonra uygulama açılınca buluttaki daha yeni verinin (başka cihazın
          kaydı, yeni öğrenci sayfası, öğrencinin işaretleri) üstüne eski hâliyle yazılıyordu.
       2) Sunucuya ulaşılamayınca okuma önbellekten "bulut verisi" diye dönüyor, eşitleme bayat veriyle yapılıyordu.
       Veriler zaten uygulamanın kendi yerel kaydında (localStorage + IndexedDB) durur; çevrimdışı çalışma bundan etkilenmez. */
    fs = initializeFirestore(app, {});
    /* eski kalıcı önbellek (ve içindeki bekleyen eski yazmalar) silinir: bir daha gönderilmez, cihazda yer açılır */
    setTimeout(() => { try { if (indexedDB.databases) indexedDB.databases().then(L => L.forEach(d => { if (d && d.name && /^firestore\//.test(d.name)) indexedDB.deleteDatabase(d.name); })).catch(() => {}); } catch (e) {} }, 15000);
    onAuthStateChanged(auth, u => {
      curUser = u;
      try {
        const prev = localStorage.getItem(ACCT);
        if (u && prev && prev !== u.uid) { wipeLocal(); localStorage.setItem(ACCT, u.uid); location.reload(); return; }
        if (u) localStorage.setItem(ACCT, u.uid);
        else if (prev) { localStorage.removeItem(ACCT); wipeLocal(); location.reload(); return; }
      } catch (e) {}
      if (!u || PS) { resolveReady(u); refreshPanel(); return; }
      gate(u).then(ok => { if (ok) { closeGate(); resolveReady(u); refreshPanel(); if (isAdmin(u)) adminCount(); } });
    });
  } catch (e) {
    console.warn('Firebase başlatılamadı', e);
    resolveReady(null);
  }
} else resolveReady(null);

// ---- e-posta doğrulama ve yönetici onayı ----
const OKK = 'sp-ok';
let LEG = false;
async function gate(u) {
  const ok = await gate0(u); if (!ok) return false;
  return planGate(u);
}
async function gate0(u) {
  if (isAdmin(u)) { try { localStorage.setItem(OKK, u.uid); } catch (e) {} return true; }
  // Onay sisteminden önce verisi olan öğretmenler (eski üyeler) doğrudan devam eder
  try {
    const m = await getDoc(doc(fs, 'data/users/' + u.uid, 'main'));
    if (m.exists()) {
      let rj = false;
      try { const a = await getDoc(doc(fs, 'accounts', u.uid)); rj = a.exists() && a.data().status === 'rejected'; } catch (x) {}
      if (!rj) { LEG = true; try { localStorage.setItem(OKK, u.uid); } catch (e) {} return true; }
      showGate('rej', u); return false;
    }
  } catch (e) {}
  if (!u.emailVerified) { showGate('verify', u); return false; }
  let st = null;
  try {
    const r = doc(fs, 'accounts', u.uid), s = await getDoc(r);
    if (s.exists()) { st = s.data().status; if (!s.data().ver) setDoc(r, { ver: true }, { merge: true }).catch(() => {}); }
    else { await setDoc(r, { email: u.email || '', at: Date.now(), status: 'pending', ver: true }); st = 'pending'; }
  } catch (e) {
    try { if (localStorage.getItem(OKK) === u.uid) return true; } catch (x) {}
    showGate('err', u); return false;
  }
  if (st === 'approved') { try { localStorage.setItem(OKK, u.uid); } catch (e) {} return true; }
  try { localStorage.removeItem(OKK); } catch (e) {}
  showGate(st === 'rejected' ? 'rej' : 'pend', u); return false;
}
const GCSS = `#spG{position:fixed;inset:0;z-index:9990;background:linear-gradient(160deg,#BFE0FA,#FFF7D9);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Nunito,system-ui,sans-serif;color:#25406B;overflow:auto;color-scheme:light}
#spG .spgb{background:#fff;border:3px solid #25406B;border-radius:26px;box-shadow:0 6px 0 #25406B;padding:26px 22px;width:100%;max-width:400px;text-align:center}
#spG .spgi{font-size:52px;line-height:1}#spG h2{margin:10px 0 6px;font-size:22px;font-weight:900}#spG p{margin:0 0 12px;color:#5E7598;font-weight:600;font-size:14.5px;line-height:1.5}#spG p b{color:#25406B}
#spG button{display:block;width:100%;font:inherit;font-weight:900;font-size:16px;border-radius:14px;padding:12px;cursor:pointer;margin-top:8px}
#spG .gy{background:#FFE08A;color:#25406B;border:2px solid #25406B;box-shadow:0 3px 0 #25406B}#spG .gg{background:#fff;color:#25406B;border:2px solid #D5E5F8}#spG .gl{background:none;border:0;color:#4F6A95;font-size:14px;text-decoration:underline;width:auto;margin:10px auto 0}
#spG .gm{min-height:20px;font-size:13.5px;font-weight:800;color:#2E8B6A;margin-top:8px}#spG .gm.e{color:#C4503F}
#spG{background:radial-gradient(1100px 500px at 50% -240px,rgba(255,214,90,.34),transparent 70%),#F5F2EC!important;font-family:BBUI,-apple-system,system-ui,sans-serif!important;color:#1E1D1A!important}
#spG .spgb{border:1px solid rgba(48,38,16,.09)!important;box-shadow:0 30px 70px -30px rgba(70,52,16,.45)!important;border-radius:26px!important}
#spG h2{font-weight:700!important}#spG p{color:#7D786E!important;font-weight:500!important}#spG p b{color:#1E1D1A!important}
#spG .gy{background:linear-gradient(135deg,#FFDE6A,#F5A524)!important;color:#1E1D1A!important;border:0!important;box-shadow:0 12px 24px -12px rgba(200,130,10,.85)!important;font-weight:700!important}
#spG .gg{border:1px solid rgba(48,38,16,.12)!important;color:#1E1D1A!important;font-weight:600!important}#spG .gl{color:#B07000!important}`;
function closeGate() { const g = document.getElementById('spG'); if (g) g.remove(); }
function showGate(kind, u) {
  if (!document.getElementById('spGcss')) { const s = document.createElement('style'); s.id = 'spGcss'; s.textContent = GCSS + PCSS; document.head.appendChild(s); }
  let g = document.getElementById('spG'); if (!g) { g = document.createElement('div'); g.id = 'spG'; document.body.appendChild(g); }
  const em = String(u.email || '').replace(/[<>&"]/g, '');
  const T = {
    verify: ['📧', 'E-postanı doğrula', `<b>${em}</b> adresine bir doğrulama bağlantısı gönderdik. E-postadaki bağlantıya dokun, sonra buraya dönüp “Doğruladım” de. Gelen kutunda yoksa <b>Spam / Gereksiz</b> klasörüne bak.`, '<button class="gy" data-g="chk">✓ Doğruladım, devam et</button><button class="gg" data-g="resend">📨 Bağlantıyı tekrar gönder</button>'],
    pend: ['⏳', 'Onay bekleniyor', `Hesabın (<b>${em}</b>) oluşturuldu ve e-postan doğrulandı. Site yöneticisi üyeliğini onayladığında Sınıf Pusulası’nı kullanmaya başlayabilirsin.`, '<button class="gy" data-g="re">⟳ Tekrar kontrol et</button>'],
    rej: ['🚫', 'Üyelik onaylanmadı', `<b>${em}</b> hesabı için üyelik onaylanmadı. Bir yanlışlık olduğunu düşünüyorsan site yöneticisiyle iletişime geç.`, ''],
    err: ['📴', 'Bağlanılamadı', 'Üyelik durumun kontrol edilemedi. İnternet bağlantını kontrol edip tekrar dene.', '<button class="gy" data-g="re">⟳ Tekrar dene</button>'],
    pay: ['🧭', PLAN && PLAN.was === 'paid' ? 'Üyelik süren doldu' : 'Deneme süren doldu', 'Sınıf Pusulası’nın bütün özelliklerini kullanmaya devam etmek için üyeliğini başlat. Sınıfların ve kayıtların silinmedi, hesabında bekliyor.' + '</p>' + payHtml(u, PLAN) + '<p style="display:none">', '<button class="gy" data-g="re">⟳ Ödedim, kontrol et</button>'],
    plan: ['🧭', 'Üyeliğim', '<span class="spst">' + planLine(PLAN) + '</span><br>' + (PLAN && (PLAN.k === 'f' || PLAN.k === 'admin') ? 'Sınıf Pusulası’nın bütün özellikleri hesabında açık.' : 'Bütün özellikler açık. Süreyi uzatmak için aşağıdan ödeme yapabilirsin; yeni süre kalan sürenin üstüne eklenir.' + '</p>' + payHtml(u, PLAN) + '<p style="display:none">'), '<button class="gg" data-g="cl">Kapat</button>']
  }[kind];
  g.innerHTML = `<div class="spgb" role="dialog" aria-modal="true"><div class="spgi">${T[0]}</div><h2>${T[1]}</h2><p>${T[2]}</p>${T[3]}<div class="gm" id="spGm"></div>${kind === 'plan' ? '' : '<button class="gl" data-g="out">Çıkış yap</button>'}</div>`;
  if (kind === 'plan') g.addEventListener('click', ev => { if (ev.target === g) closeGate(); });
  g.onclick = async ev => {
    const b = ev.target.closest('[data-g]'); if (!b) return; const a = b.dataset.g; if (a === 'cl') { closeGate(); return; } const msg = (t, e) => { const m = document.getElementById('spGm'); if (m) { m.textContent = t; m.className = 'gm' + (e ? ' e' : ''); } };
    if (a === 'out') { try { await signOut(auth); } catch (x) {} wipeLocal(); try { localStorage.removeItem(ACCT); localStorage.removeItem(OKK); } catch (x) {} location.reload(); return; }
    if (a === 'resend') { if (b.dataset.t && Date.now() - +b.dataset.t < 60000) return msg('Bir dakika bekleyip tekrar deneyebilirsin.', true); b.dataset.t = Date.now(); try { await sendEmailVerification(auth.currentUser); msg('Bağlantı yeniden gönderildi ✓'); } catch (x) { msg(x && x.code === 'auth/too-many-requests' ? 'Çok fazla deneme oldu. Biraz sonra tekrar dene.' : 'Gönderilemedi. Biraz sonra tekrar dene.', true); } return; }
    if (a === 'chk' || a === 're') {
      b.disabled = true; msg('Kontrol ediliyor…');
      try { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); } catch (x) {}
      const cu = auth.currentUser; b.disabled = false;
      if (a === 'chk' && cu && !cu.emailVerified) return msg('E-posta henüz doğrulanmamış görünüyor. Bağlantıya dokundun mu?', true);
      const ok = await gate(cu); if (ok) { closeGate(); resolveReady(cu); refreshPanel(); } else if (a === 're' && PLAN && PLAN.k === 'off') msg('Ödeme henüz görünmüyor. Birkaç dakika sonra tekrar dene.', true);
    }
  };
}

// ---- üyelik planı (Shopier ile satış) ----
// 20 Aralık 2026 kararı: aylık 199 TL / yıllık 1199 TL, bütün özellikler açık; yeni öğretmene onaydan itibaren 14 gün deneme.
// Bu tarihten önce açılmış (ve eski, verisi olan) hesaplar kurucu üye: ücretsiz devam. Yönetici her zaman serbest.
// Satın alma yalnız sitede; Android uygulamasında (Google Play kuralı) satın alma bağlantısı gösterilmez.
const LAUNCH = Date.UTC(2026, 11, 20, 21, 0), TRIAL = 14 * 864e5, PLK = 'sp-plan';
const NATIVE = (() => { try { return !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true)) || location.origin === 'https://localhost' || location.protocol === 'capacitor:'; } catch (e) { return false; } })();
let PLAN = null, SHOP = null;
function planOf(a, leg) {
  a = a || {}; const now = Date.now();
  if (a.plan === 'f' || leg || (a.at && a.at < LAUNCH)) return { k: 'f' };
  if (+a.until > now) return { k: 'paid', p: a.plan, until: +a.until };
  const te = (+a.by || +a.at || now) + TRIAL;
  if (te > now) return { k: 'trial', until: te };
  return { k: 'off', was: +a.until ? 'paid' : 'trial' };
}
const daysLeft = t => Math.max(0, Math.ceil((t - Date.now()) / 864e5));
const fmtD = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
function planLine(P) {
  if (!P) return '';
  if (P.k === 'admin') return 'Yönetici';
  if (P.k === 'f') return '⭐ Kurucu üye · ücretsiz';
  if (P.k === 'trial') return '🎁 Deneme · ' + daysLeft(P.until) + ' gün kaldı';
  if (P.k === 'paid') return (P.p === 'y' ? 'Yıllık' : 'Aylık') + ' üyelik · ' + fmtD(P.until) + ' tarihine kadar';
  return 'Üyelik süresi doldu';
}
async function shopCfg() { if (SHOP) return SHOP; try { const s = await getDoc(doc(fs, 'pubcfg', 'shop')); SHOP = s.exists() ? s.data() : {}; } catch (e) { SHOP = {}; } return SHOP; }
async function planGate(u) {
  if (isAdmin(u)) { PLAN = { k: 'admin' }; return true; }
  let a = null, got = false;
  try { const s = await getDocFromServer(doc(fs, 'accounts', u.uid)); a = s.exists() ? s.data() : null; got = true; } catch (e) {
    try { const s = await getDoc(doc(fs, 'accounts', u.uid)); a = s.exists() ? s.data() : null; got = true; } catch (x) {}
  }
  if (!got) { try { const c = JSON.parse(localStorage.getItem(PLK) || 'null'); if (c && c.u === u.uid) { PLAN = c.p; return c.p.k !== 'off' || !(c.p.until > 0); } } catch (e) {} PLAN = null; return true; }
  PLAN = planOf(a, LEG);
  try { localStorage.setItem(PLK, JSON.stringify({ u: u.uid, p: PLAN })); } catch (e) {}
  if (PLAN.k === 'off') { await shopCfg(); showGate('pay', u); return false; }
  // son 3 gün: günde bir kez hatırlat
  if ((PLAN.k === 'trial' || PLAN.k === 'paid') && daysLeft(PLAN.until) <= 3 && !NATIVE) {
    const dk = 'sp-plan-hat', td = new Date().toDateString();
    try { if (localStorage.getItem(dk) !== td) { localStorage.setItem(dk, td); setTimeout(() => planOpen(), 2500); } } catch (e) {}
  }
  return true;
}
function payHtml(u, P) {
  const S = SHOP || {}, pm = S.pm || 199, py = S.py || 1199, em = String(u.email || '').replace(/[<>&"]/g, '');
  const eff = Math.round(py / 12);
  if (NATIVE) return `<p>Üyelik ayrıntıları için site yöneticisiyle iletişime geçebilirsin. Verilerin silinmedi, hesabında güvende.</p>`;
  const card = (k, t, pr, sub, url) => url ? `<a class="sppc${k === 'y' ? ' best' : ''}" href="${String(url).replace(/"/g, '')}" target="_blank" rel="noopener">${k === 'y' ? '<i>En avantajlı</i>' : ''}<b>${t}</b><strong>${pr} TL</strong><small>${sub}</small><span>Shopier ile öde ›</span></a>` : '';
  const cards = card('m', 'Aylık', pm, 'her ay yenilersin', S.m) + card('y', 'Yıllık', py, 'aylık ~' + eff + ' TL', S.y);
  return `<div class="sppcs">${cards || '<p class="spnl">Satın alma bağlantıları henüz hazır değil. Site yöneticisine yazabilirsin.</p>'}</div>
    <p class="spnt">Ödemede <b>${em}</b> adresini kullan (farklı bir adres kullanırsan sipariş notuna bu adresi yaz). Üyeliğin ödemeden birkaç dakika sonra kendiliğinden açılır.</p>`;
}
const PCSS = `#spG .sppcs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 10px}
#spG .sppc{position:relative;display:flex;flex-direction:column;gap:2px;text-decoration:none;color:#1E1D1A;border:1px solid rgba(48,38,16,.12);border-radius:18px;padding:14px 10px 12px;background:#fff}
#spG .sppc.best{border:2px solid #F5A524;background:linear-gradient(180deg,#FFF8E1,#fff)}
#spG .sppc i{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-style:normal;font-size:11px;font-weight:700;background:#F5A524;color:#fff;border-radius:99px;padding:2px 9px;white-space:nowrap}
#spG .sppc b{font-size:14px;font-weight:700}#spG .sppc strong{font-size:24px;font-weight:800;line-height:1.2}#spG .sppc small{font-size:12px;color:#7D786E}
#spG .sppc span{margin-top:8px;font-size:13px;font-weight:700;color:#B07000}
#spG .spnt{font-size:13px!important}#spG .spnl{background:#FFF4D6;border-radius:12px;padding:10px}
#spG .spst{display:inline-block;background:#F2EEE6;border-radius:99px;padding:4px 12px;font-size:13px;font-weight:700;margin-bottom:10px}`;
function planOpen() {
  const u = curUser; if (!u || !PLAN) return;
  shopCfg().then(() => showGate('plan', u));
}
// ---- yönetici: üyelik onayları ----
let PENDN = 0;
async function adminCount() { try { const qs = await getDocs(collection(fs, 'accounts')); PENDN = qs.docs.filter(d => (d.data().status || 'pending') === 'pending').length; acctBtn(); } catch (e) {} }
const ACSS = `#spA{position:fixed;inset:0;z-index:9600;background:rgba(5,20,50,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Nunito,system-ui,sans-serif;color:#25406B}
#spA .spab2{background:#fff;border:3px solid #25406B;border-radius:24px;box-shadow:0 6px 0 #25406B;padding:18px;width:100%;max-width:560px;max-height:calc(100vh - 32px);display:flex;flex-direction:column}
#spA h3{margin:0 0 4px;font-size:20px;font-weight:900}#spA .sub{margin:0 0 10px;color:#5E7598;font-weight:600;font-size:13.5px}
#spA .tabs{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}#spA .tabs button{font:inherit;font-weight:900;font-size:13.5px;border-radius:99px;padding:6px 12px;border:2px solid #D5E5F8;background:#fff;color:#25406B;cursor:pointer}#spA .tabs button.on{background:#FFE08A;border-color:#25406B}
#spA .lst{overflow:auto;flex:1;min-height:80px;border-top:1.5px solid #EAF2FC}
#spA .rw{display:flex;align-items:center;gap:10px;padding:10px 2px;border-bottom:1.5px solid #EAF2FC}#spA .rw .t{flex:1;min-width:0}#spA .rw b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#spA .rw small{display:block;font-size:12px;font-weight:700;color:#5E7598}
#spA .rw button{font:inherit;font-weight:900;font-size:13px;border-radius:12px;padding:7px 10px;cursor:pointer;border:2px solid #D5E5F8;background:#fff;color:#25406B;white-space:nowrap}#spA .rw .ok{background:#2E8B6A;border-color:#2E8B6A;color:#fff}#spA .rw .no{color:#C4503F;border-color:#F0C9C2}
#spA .pl{display:inline-block;font-size:11px;font-weight:900;border-radius:99px;padding:1px 8px;margin-left:4px}#spA .pl.p{background:#FCEBCF;color:#B9741F}#spA .pl.a{background:#DDF3E9;color:#2E8B6A}#spA .pl.r{background:#F9DED9;color:#C4503F}
#spA .emp{padding:24px 6px;text-align:center;color:#5E7598;font-weight:700}#spA .cl{margin-top:12px;font:inherit;font-weight:900;font-size:15px;border-radius:14px;padding:11px;border:2px solid #D5E5F8;background:#fff;color:#25406B;cursor:pointer}
.spab .spdot{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:99px;background:#C4503F;color:#fff;font-size:11px;line-height:18px;padding:0 4px;border:2px solid #fff}.spab{position:relative}`;
async function adminOpen(tab) {
  if (!document.getElementById('spAcss')) { const s = document.createElement('style'); s.id = 'spAcss'; s.textContent = ACSS; document.head.appendChild(s); }
  let o = document.getElementById('spA'); if (!o) { o = document.createElement('div'); o.id = 'spA'; document.body.appendChild(o); }
  tab = tab || 'pending';
  if (tab === 'orders' || tab === 'shop') return adminShop(o, tab);
  o.innerHTML = '<div class="spab2"><h3>🛡️ Üyelik onayları</h3><p class="sub">Yükleniyor…</p></div>';
  let L = [];
  try { const qs = await getDocs(collection(fs, 'accounts')); L = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); }
  catch (e) { o.innerHTML = '<div class="spab2"><h3>🛡️ Üyelik onayları</h3><p class="sub">Liste alınamadı. Firestore kurallarının güncel olduğundan emin olun.</p><button class="cl" data-ad="x">Kapat</button></div>'; o.onclick = ev => { if (ev.target === o || ev.target.closest('[data-ad="x"]')) o.remove(); }; return; }
  L.forEach(a => { a.status = a.status || 'pending'; });
  PENDN = L.filter(a => a.status === 'pending').length; acctBtn();
  const cnt = k => L.filter(a => a.status === k).length, F = L.filter(a => a.status === tab).sort((a, b) => (b.at || 0) - (a.at || 0));
  const lab = { pending: ['p', 'Bekliyor'], approved: ['a', 'Onaylı'], rejected: ['r', 'Reddedildi'] };
  const esc = x => String(x == null ? '' : x).replace(/[<>&"]/g, '');
  o.innerHTML = `<div class="spab2"><h3>🛡️ Üyelik onayları</h3><p class="sub">Yeni öğretmen hesapları e-postalarını doğruladıktan sonra burada görünür. Onaylamadığınız hesaplar uygulamayı kullanamaz.</p>
    <div class="tabs">${['pending', 'approved', 'rejected'].map(k => `<button class="${k === tab ? 'on' : ''}" data-ad="t" data-k="${k}">${lab[k][1]} (${cnt(k)})</button>`).join('')}<button data-ad="t" data-k="orders">💳 Siparişler</button><button data-ad="t" data-k="shop">⚙️ Satış</button></div>
    <div class="lst">${F.length ? F.map(a => `<div class="rw"><div class="t"><b>${esc(a.email || a.id)}</b><small>${a.at ? new Date(a.at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}${a.ver ? ' · e-posta doğrulandı ✓' : ''}<span class="pl ${lab[a.status][0]}">${lab[a.status][1]}</span>${a.status === 'approved' ? '<br>' + planLine(planOf(a, false)) : ''}</small></div>${a.status === 'approved' ? `<button data-ad="pl" data-id="${a.id}" title="Üyelik süresi">💳</button>` : ''}${a.status !== 'approved' ? `<button class="ok" data-ad="s" data-id="${a.id}" data-v="approved">✓ Onayla</button>` : ''}${a.status === 'pending' ? `<button class="no" data-ad="s" data-id="${a.id}" data-v="rejected">Reddet</button>` : ''}${a.status === 'approved' ? `<button class="no" data-ad="s" data-id="${a.id}" data-v="pending">Onayı kaldır</button>` : ''}</div>`).join('') : `<div class="emp">${tab === 'pending' ? '🎉 Bekleyen üyelik yok.' : 'Bu listede hesap yok.'}</div>`}</div>
    <button class="cl" data-ad="x">Kapat</button></div>`;
  o.onclick = async ev => {
    if (ev.target === o) { o.remove(); return; }
    const b = ev.target.closest('[data-ad]'); if (!b) return;
    if (b.dataset.ad === 'x') { o.remove(); return; }
    if (b.dataset.ad === 't') { adminOpen(b.dataset.k); return; }
    if (b.dataset.ad === 'pl') {
      const a = L.find(x => x.id === b.dataset.id); if (!a) return;
      const v = prompt((a.email || a.id) + '\n' + planLine(planOf(a, false)) + '\n\nKaç ay eklensin? (12 = 1 yıl)\nK = kurucu üye (ücretsiz) · 0 = süreyi sıfırla', '1'); if (v == null) return;
      const t = String(v).trim().toUpperCase(); let upd;
      if (t === 'K') upd = { plan: 'f' };
      else if (t === '0') upd = { plan: '', until: 0 };
      else { const n = parseInt(t, 10); if (!(n > 0 && n <= 36)) return; upd = { plan: n >= 12 ? 'y' : 'm', until: Math.max(Date.now(), +a.until || 0) + (n >= 12 ? Math.round(n / 12) * 365 : n * 31) * 864e5 }; }
      try { await setDoc(doc(fs, 'accounts', a.id), upd, { merge: true }); } catch (e) { alert('Kaydedilemedi. Firestore kurallarını kontrol edin.'); return; }
      adminOpen(tab); return;
    }
    if (b.dataset.ad === 's') { b.disabled = true; try { await setDoc(doc(fs, 'accounts', b.dataset.id), { status: b.dataset.v, by: Date.now() }, { merge: true }); } catch (e) { b.disabled = false; alert('Kaydedilemedi. Firestore kurallarını kontrol edin.'); return; } adminOpen(tab); }
  };
}


// ---- yönetici: Shopier siparişleri ve satış ayarları ----
const OSB_URL = 'https://europe-west1-sinif-pusulasi.cloudfunctions.net/shopier-osb';
async function adminShop(o, tab) {
  const esc = x => String(x == null ? '' : x).replace(/[<>&"]/g, '');
  const head = `<h3>🛡️ Üyelik onayları</h3><div class="tabs"><button data-ad="t" data-k="pending">‹ Hesaplar</button><button class="${tab === 'orders' ? 'on' : ''}" data-ad="t" data-k="orders">💳 Siparişler</button><button class="${tab === 'shop' ? 'on' : ''}" data-ad="t" data-k="shop">⚙️ Satış</button></div>`;
  o.innerHTML = '<div class="spab2">' + head + '<p class="sub">Yükleniyor…</p></div>';
  const close = ev => { if (ev.target === o || (ev.target.closest && ev.target.closest('[data-ad="x"]'))) { o.remove(); return true; } const t = ev.target.closest && ev.target.closest('[data-ad="t"]'); if (t) { adminOpen(t.dataset.k); return true; } return false; };
  if (tab === 'shop') {
    SHOP = null; const S = await shopCfg();
    o.innerHTML = `<div class="spab2">${head}<div class="lst" style="padding-top:8px">
      <p class="sub">Shopier'de iki dijital ürün açın (Aylık ve Yıllık) ve ürün bağlantılarını buraya yapıştırın. Öğretmenler süresi dolunca bu kartları görür. Fiyat yalnız gösterim içindir; üyelik süresi ödenen tutara göre açılır (150 TL ve üstü 1 ay, 900 TL ve üstü 1 yıl).</p>
      <label class="sub">Aylık ürün bağlantısı<input id="spSm" value="${esc(S.m)}" placeholder="https://www.shopier.com/…" style="display:block;width:100%;font:inherit;padding:8px;border:2px solid #D5E5F8;border-radius:10px"></label>
      <label class="sub">Aylık fiyat (TL)<input id="spSpm" type="number" value="${esc(S.pm || 199)}" style="display:block;width:100%;font:inherit;padding:8px;border:2px solid #D5E5F8;border-radius:10px"></label>
      <label class="sub">Yıllık ürün bağlantısı<input id="spSy" value="${esc(S.y)}" placeholder="https://www.shopier.com/…" style="display:block;width:100%;font:inherit;padding:8px;border:2px solid #D5E5F8;border-radius:10px"></label>
      <label class="sub">Yıllık fiyat (TL)<input id="spSpy" type="number" value="${esc(S.py || 1199)}" style="display:block;width:100%;font:inherit;padding:8px;border:2px solid #D5E5F8;border-radius:10px"></label>
      <p class="sub" style="margin-top:14px"><b>Otomatik Sipariş Bildirimi (OSB)</b><br>Shopier › Hesabım › Otomatik Sipariş Bildirimi sayfasındaki kullanıcı adı ve anahtarı girin. Oradaki bildirim adresi alanına şunu yazın:<br><code style="user-select:all;word-break:break-all">${OSB_URL}</code><br>Anahtar kaydedildikten sonra kimse (siz dahil) okuyamaz; değiştirmek için yenisini yazın.</p>
      <label class="sub">OSB kullanıcı adı<input id="spSu" autocomplete="off" placeholder="değiştirmek için yazın" style="display:block;width:100%;font:inherit;padding:8px;border:2px solid #D5E5F8;border-radius:10px"></label>
      <label class="sub">OSB anahtarı<input id="spSk" type="password" autocomplete="new-password" placeholder="değiştirmek için yazın" style="display:block;width:100%;font:inherit;padding:8px;border:2px solid #D5E5F8;border-radius:10px"></label>
      <p class="sub" id="spSmsg"></p></div>
      <button class="cl" data-ad="sv" style="background:#FFE08A;border-color:#25406B">Kaydet</button><button class="cl" data-ad="x">Kapat</button></div>`;
    o.onclick = async ev => {
      if (close(ev)) return; const b = ev.target.closest('[data-ad="sv"]'); if (!b) return;
      const v = id => (document.getElementById(id).value || '').trim(), m = document.getElementById('spSmsg');
      const ok = x => !x || /^https:\/\/(www\.)?shopier\.com\//i.test(x);
      if (!ok(v('spSm')) || !ok(v('spSy'))) { m.textContent = 'Bağlantılar https://www.shopier.com/ ile başlamalı.'; return; }
      if (!!v('spSu') !== !!v('spSk')) { m.textContent = 'OSB kullanıcı adı ve anahtarını birlikte girin.'; return; }
      b.disabled = true;
      try {
        await setDoc(doc(fs, 'pubcfg', 'shop'), { m: v('spSm'), y: v('spSy'), pm: +v('spSpm') || 199, py: +v('spSpy') || 1199, at: Date.now() });
        if (v('spSu')) await setDoc(doc(fs, 'secret', 'shopier'), { u: v('spSu'), k: v('spSk'), at: Date.now() });
        SHOP = null; m.textContent = 'Kaydedildi ✓'; document.getElementById('spSu').value = ''; document.getElementById('spSk').value = '';
      } catch (e) { m.textContent = 'Kaydedilemedi. Firestore kurallarının güncel olduğundan emin olun.'; }
      b.disabled = false;
    };
    return;
  }
  let O = [], A = [];
  try { const qs = await getDocs(collection(fs, 'orders')); O = qs.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (b.at || 0) - (a.at || 0)); const qa = await getDocs(collection(fs, 'accounts')); A = qa.docs.map(d => Object.assign({ id: d.id }, d.data())); }
  catch (e) { o.innerHTML = '<div class="spab2">' + head + '<p class="sub">Siparişler alınamadı. Firestore kurallarının güncel olduğundan emin olun.</p><button class="cl" data-ad="x">Kapat</button></div>'; o.onclick = close; return; }
  const ST = { tamam: ['a', 'Üyelik açıldı'], eslesmedi: ['p', 'Hesap bulunamadı'], tutar: ['r', 'Tutar üyelik için düşük'] };
  const bad = O.filter(x => x.st !== 'tamam').length;
  o.innerHTML = `<div class="spab2">${head}<p class="sub">${O.length} sipariş${bad ? ' · <b>' + bad + ' tanesi hesaba bağlanmayı bekliyor</b>' : ''}</p><div class="lst">${O.length ? O.map(x => { const s = ST[x.st] || ST.eslesmedi, ac = x.uid && A.find(a => a.id === x.uid);
    return `<div class="rw"><div class="t"><b>${esc(x.name || x.email)} · ${esc(x.price)} ${esc(x.cur === '0' || !x.cur ? 'TL' : x.cur)}</b><small>${x.at ? new Date(x.at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''} · ${esc(x.email)}${x.note ? ' · not: “' + esc(x.note) + '”' : ''}${x.test ? ' · TEST' : ''}<span class="pl ${s[0]}">${s[1]}</span>${ac ? '<br>→ ' + esc(ac.email) + (x.until ? ' · ' + fmtD(x.until) + ' tarihine kadar' : '') : ''}</small></div>${x.st !== 'tamam' ? `<button class="ok" data-ad="as" data-id="${esc(x.id)}">Hesaba ata</button>` : ''}</div>`; }).join('') : '<div class="emp">Henüz sipariş yok.</div>'}</div><button class="cl" data-ad="x">Kapat</button></div>`;
  o.onclick = async ev => {
    if (close(ev)) return; const b = ev.target.closest('[data-ad="as"]'); if (!b) return;
    const x = O.find(r => r.id === b.dataset.id); if (!x) return;
    const em = prompt('Bu ödeme hangi öğretmen hesabına işlensin? (hesap e-postası)', x.email || ''); if (!em) return;
    const ac = A.find(a => String(a.email || '').toLowerCase() === em.trim().toLowerCase()); if (!ac) { alert('Bu e-postayla kayıtlı hesap bulunamadı.'); return; }
    const n = parseInt(prompt('Kaç ay eklensin? (12 = 1 yıl)', x.plan === 'y' ? '12' : '1'), 10); if (!(n > 0 && n <= 36)) return;
    const until = Math.max(Date.now(), +ac.until || 0) + (n >= 12 ? Math.round(n / 12) * 365 : n * 31) * 864e5;
    try { await setDoc(doc(fs, 'accounts', ac.id), { plan: n >= 12 ? 'y' : 'm', until, lo: x.id }, { merge: true }); await setDoc(doc(fs, 'orders', x.id), { st: 'tamam', uid: ac.id, until }, { merge: true }); }
    catch (e) { alert('Kaydedilemedi. Firestore kurallarını kontrol edin.'); return; }
    adminShop(o, 'orders');
  };
}

// ---- db adaptörü (claude.ai db arayüzünün kullanılan kısmı) ----
function wrapSnap(s) { return { id: s.id, exists: s.exists(), data: () => s.data() }; }
const PCACHE_V = {}, LEGDEL = {};
/* Ana veri için "oku → karşılaştır → yaz" kilidi: LASTV = bu cihazın en son OKUDUĞU sürüm. Yazarken pv olarak gönderilir; güvenlik kuralı
   buluttaki sürüm (v) hâlâ bu değilse yazmayı reddeder. Böylece en son veriyi okumamış hiçbir cihaz ana verinin üstüne yazamaz. */
const LASTV = {};
/* İnternet yokken Firestore yazması hiç sonuçlanmaz (ne başarı ne hata); bekleyen iş sonsuza dek kilitlenmesin diye süre sınırı */
const tmo = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => { const e = new Error('zaman-asimi'); e.code = 'zaman-asimi'; rj(e); }, ms))]);
/* Belgenin kimliği: en son okuduğumuz sürüm hâlâ buluttaki sürüm mü? (parçalı belgede sürüm adı, küçük belgede metnin kendisi) */
const docSig = d => !d ? 'yok' : d.parts ? 'p|' + (d.v || '') + '|' + (d.at || '') + '|' + d.parts : 'd|' + (d.data || '');
const dbAdapter = {
  collection(path) {
    const c = collection(fs, path);
    return {
      doc(id) {
        const r = doc(fs, path, id);
        // Firestore belge sınırı 1 MB: büyük "data" metni parçalara bölünür
        const PART = 400000;
        let seen = null; // son okunan / yazılan sürüm (strict yazımda karşılaştırılır)
        return {
          // Parçalar sürüm adlı (id__<v>_<i>) ve TEK atomik yazımla (writeBatch) yazılır: farklı yazımların
          // parçaları asla karışmaz. Eski uygulamalar için eski adlı parçalar (id__<i>) da aynı yazımda güncellenir.
          get: () => dg(async () => {
            // Önce sunucudan oku; olmazsa (çevrimdışı vb.) önbellekten dene
            const gd = async x => { try { return await getDocFromServer(x); } catch (e) { window.SPLastDbErr = (e && (e.code || e.message)) || String(e); throw e; } }; /* yalnız sunucu: bayat önbellek 'bulut verisi' sayılmaz */
            let last = 'parca-okunamadi';
            for (let tr = 0; tr < 3; tr++) {
              try {
                const s = wrapSnap(await gd(r)), d = s.exists ? s.data() : null, sg = docSig(d);
                LASTV[path + '/' + id] = (d && d.v) || '';
                if (!d || !d.parts) { seen = sg; return s; }
                /* aynı sürüm (v) az önce okundu/yazıldıysa parçalar yeniden indirilmez: her kayıtta ~1,5 MB okuma yerine tek küçük belge */
                const ck = path + '/' + id; if (d.v && PCACHE_V[ck] && PCACHE_V[ck].v === d.v) { seen = sg; const t0 = PCACHE_V[ck].txt; return { id: s.id, exists: true, data: () => ({ data: t0 }) }; }
                let txt = '', miss = false;
                /* parçalar aynı anda indirilir (sırayla değil): açılış ve eşitleme hızlanır */
                const PS2 = await Promise.all(Array.from({ length: d.parts }, (_, i) => gd(doc(fs, path, id + '__' + (d.v ? d.v + '_' : '') + i))));
                for (const p of PS2) { if (!p.exists()) { miss = true; break; } txt += p.data().t || ''; }
                if (!miss) { try { JSON.parse(txt); seen = sg; if (d.v) PCACHE_V[ck] = { v: d.v, txt }; return { id: s.id, exists: true, data: () => ({ data: txt }) }; } catch (e) { last = 'parca-json'; } } else last = 'parca-eksik';
              } catch (e) { fsDead(e); last = (e && (e.code || e.message)) || String(e); }
              await new Promise(z => setTimeout(z, 700 * (tr + 1)));
            }
            const er = new Error(last); er.code = last; throw er;
          }),
          /* q.strict: yalnız son okuduğumuz sürümün üstüne yazar. Arada başka cihaz (ya da BireBir sitesi) kaydettiyse 'cakisma' hatası verir;
             uygulama yeniden okuyup birleştirir. Önceden iki cihaz aynı saniyede kaydedince ilkinin değişikliği siliniyordu. */
          set: (o, q) => dg(async () => {
            const strict = !!(q && q.strict && seen !== null), want = seen;
            const put = async (L, ms) => {
              if (strict) await tmo(runTransaction(fs, async tx => {
                const c = await tx.get(r);
                if (docSig(c.exists() ? c.data() : null) !== want) { const e = new Error('cakisma'); e.code = 'cakisma'; throw e; }
                L.forEach(x => tx.set(x[0], x[1]));
              }), ms);
              else { const b = writeBatch(fs); L.forEach(x => b.set(x[0], x[1])); await tmo(b.commit(), ms); }
            };
            if (o && typeof o.data === 'string' && o.data.length > PART) {
              let old = null; try { const c = await getDoc(r); old = c.exists() ? c.data() : null; } catch (e) {}
              const n = Math.ceil(o.data.length / PART), v = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), L = [];
              for (let i = 0; i < n; i++) { const t = o.data.slice(i * PART, (i + 1) * PART); L.push([doc(fs, path, id + '__' + v + '_' + i), { t }]); if (id === 'main') L.push([doc(fs, path, id + '__' + i), { t }]); }
              /* ANA VERİ için eski adlı parçalar (main__<i>) YENİDEN yazılıyor: 26 Aralık'ta sürümsüz çok eski bir uygulama (APK / eski kopya) bu parçaları bulamayınca
                 bulutu boş sanıp 5 gün önceki verisini bütün olarak üstüne yazdı. Güvenlik kuralı (fv) devreye girene kadar kaldırılmamalı. */
              const h = { parts: n, v, fv: 2, at: Date.now() }; if (id === 'main') h.pv = LASTV[path + '/' + id] || ''; L.push([r, h]);
              await put(L, 240000); seen = docSig(h); PCACHE_V[path + '/' + id] = { v, txt: o.data }; LASTV[path + '/' + id] = v;
              if (old && old.v && old.v !== v) setTimeout(() => { for (let i = 0; i < (old.parts || 0); i++) deleteDoc(doc(fs, path, id + '__' + old.v + '_' + i)).catch(() => {}); }, 90000);
              return;
            }
            if (id === 'main') {
              const v1 = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), o2 = Object.assign({ fv: 2, v: v1, pv: LASTV[path + '/' + id] || '' }, o);
              await put([[r, o2]], 60000); seen = docSig(o2); LASTV[path + '/' + id] = v1; return;
            }
            return tmo(setDoc(r, o && typeof o === 'object' && 'data' in o ? Object.assign({ fv: 2 }, o) : o), 60000);
          }),
          delete: () => dg(() => deleteDoc(r))
        };
      },
      get: async () => {
        const qs = await getDocs(c);
        return { docs: qs.docs.map(d => ({ id: d.id, data: () => d.data() })) };
      }
    };
  }
};

let loginWait = null;
const userAdapter = {
  async id() {
    const u = await authReady;
    if (u) return u.uid;
    if (PS) return null;
    try { if (localStorage.getItem(SKIP)) return null; } catch (e) {}
    return new Promise(res => { loginWait = res; showLogin(); });
  }
};

// ---- indirme ----
const dl = {
  async save({ filename, data }) {
    const blob = data instanceof Blob ? data : new Blob([data]);
    try {
      const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') { const x = new Error('declined'); x.code = 'declined'; throw x; } }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
};

window.claude = {
  use: async name => {
    if (name === 'db') return CFG && fs && !PS ? dbAdapter : null;
    if (name === 'user') return CFG && auth && !PS ? userAdapter : null;
    if (name === 'downloads') return dl;
    return null; // sample vb. bu sürümde yok; uygulama kendi yedek yoluna geçer
  }
};

// ---- giriş ekranı ----
const ERR = {
  'auth/invalid-email': 'E-posta adresi geçersiz.',
  'auth/missing-password': 'Şifre yazın.',
  'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
  'auth/email-already-in-use': 'Bu e-postayla zaten bir hesap var. “Giriş yap”ı deneyin.',
  'auth/invalid-credential': 'E-posta ya da şifre yanlış.',
  'auth/wrong-password': 'E-posta ya da şifre yanlış.',
  'auth/user-not-found': 'Bu e-postayla bir hesap yok. “Hesap oluştur”u deneyin.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Biraz sonra tekrar deneyin.',
  'auth/network-request-failed': 'İnternet bağlantısı yok gibi görünüyor.'
};
const css = `
#spL{position:fixed;inset:0;z-index:9999;overflow:auto;color-scheme:light;font-family:Nunito,system-ui,-apple-system,"Segoe UI",sans-serif;color:#25406B;letter-spacing:-.005em;-webkit-font-smoothing:antialiased;
 background:radial-gradient(1100px 700px at -10% -15%,#BFE0FA 0%,transparent 60%),radial-gradient(900px 640px at 115% 0%,#FFE9A8 0%,transparent 58%),radial-gradient(900px 700px at 50% 125%,#D6E8FF 0%,transparent 60%),linear-gradient(180deg,#F3F8FF,#FFFBEC)}
#spL *{box-sizing:border-box}
#spL .spbg{position:fixed;inset:0;pointer-events:none;overflow:hidden}
#spL .spbg i{position:absolute;border-radius:50%;filter:blur(40px);opacity:.55;animation:spFl 18s ease-in-out infinite}
#spL .spbg i:nth-child(1){width:420px;height:420px;left:-120px;top:10%;background:#9CCBF2}
#spL .spbg i:nth-child(2){width:360px;height:360px;right:-90px;top:-60px;background:#FFD866;animation-delay:-6s}
#spL .spbg i:nth-child(3){width:300px;height:300px;right:12%;bottom:-120px;background:#C7B5F5;opacity:.35;animation-delay:-11s}
#spL .spbg svg{position:absolute;right:-140px;bottom:-140px;width:560px;height:560px;opacity:.07;color:#1E3A66;animation:spRot 120s linear infinite}
@keyframes spFl{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(30px,-24px) scale(1.08)}}
@keyframes spRot{to{transform:rotate(360deg)}}
#spL .spwrap{position:relative;min-height:100%;display:flex;align-items:center;justify-content:center;gap:clamp(30px,6vw,90px);padding:calc(24px + env(safe-area-inset-top,0px)) 20px calc(24px + env(safe-area-inset-bottom,0px))}
#spL .sphero{display:none;max-width:460px;animation:spUp .7s cubic-bezier(.2,.9,.3,1) both}
#spL .sphero .splogo{width:76px;height:76px}
#spL .sphero h1{margin:18px 0 0;font-size:clamp(38px,4.2vw,52px);font-weight:900;letter-spacing:-.035em;line-height:1.02}
#spL .sphero h1 span{position:relative;display:inline-block;background:linear-gradient(90deg,#1E3A66,#3D7CC9 60%,#5AA9F0);-webkit-background-clip:text;background-clip:text;color:transparent}#spL .sphero h1 span::after{content:"";position:absolute;left:2px;right:-6px;bottom:-2px;height:10px;border-radius:99px;background:linear-gradient(90deg,#FFE08A,#F5C640);z-index:-1;opacity:.85;transform:rotate(-1.5deg)}
#spL .spsl{font-family:Kalam,cursive;font-weight:700;font-size:24px;color:#4F6A95;margin:8px 0 22px;transform:rotate(-1.5deg);transform-origin:left}
#spL .spft{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#spL .spart{display:block;width:100%;max-width:400px;height:auto;margin:-6px 0 16px;filter:drop-shadow(0 18px 24px rgba(70,52,16,.14));animation:spUp .8s .15s cubic-bezier(.2,.9,.3,1) both}#spL .spartm{display:none}@media(max-height:760px) and (min-width:900px){#spL .spart{max-width:300px;margin-bottom:10px}}@media(max-width:599px){#spL .spartm{display:block;width:min(68vw,250px);height:auto;margin:0 auto -14px;position:relative;z-index:1;filter:drop-shadow(0 12px 16px rgba(70,52,16,.16))}#spL .spwrap{flex-direction:column}}@media(max-width:599px) and (max-height:700px){#spL .spartm{width:170px}}@media(min-width:600px) and (max-width:899px){#spL .spart{margin:0 auto 14px;max-width:330px}}
#spL .spft div{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.9);border-radius:16px;padding:10px 12px;font-weight:800;font-size:14px;box-shadow:0 8px 22px -14px rgba(37,64,107,.35);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
#spL .spft b{width:34px;height:34px;flex:none;border-radius:11px;display:grid;place-items:center;color:#fff;background:var(--c)}
#spL .spft svg{width:18px;height:18px}
#spL .splogo{position:relative;display:inline-grid;place-items:center;border-radius:24px;animation:spBob 5s ease-in-out infinite}
#spL .splogo img{width:100%;height:100%;border-radius:inherit;box-shadow:0 14px 30px -10px rgba(70,52,16,.55),0 0 0 4px rgba(255,255,255,.85)}
#spL .splogo::after{content:"";position:absolute;inset:-14px;border-radius:32px;background:radial-gradient(circle,rgba(255,216,102,.55),transparent 70%);z-index:-1}
@keyframes spBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes spUp{from{opacity:0;transform:translateY(16px)}}
#spL .spbx{position:relative;width:100%;max-width:420px;border-radius:30px;padding:28px 24px 22px;background:linear-gradient(180deg,rgba(255,255,255,.88),rgba(255,255,255,.78));border:1px solid rgba(255,255,255,.95);box-shadow:0 30px 70px -28px rgba(70,52,16,.45),0 2px 6px rgba(37,64,107,.06),inset 0 1px 0 #fff;-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);animation:spUp .6s .05s cubic-bezier(.2,.9,.3,1) both}
#spL .sphd{display:flex;align-items:center;gap:12px;margin-bottom:18px}
#spL .sphd .splogo{width:52px;height:52px;border-radius:16px;animation:none}#spL .sphd .splogo::after{inset:-8px;border-radius:22px}
#spL .sphd h2{margin:0;font-size:21px;font-weight:900;letter-spacing:-.02em;line-height:1.1}#spL .sphd small{display:block;font-size:13px;font-weight:700;color:#62789B;margin-top:2px}
#spL .sptabs{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:rgba(213,229,248,.55);border-radius:16px;padding:4px;margin:0 0 16px}
#spL .sptabs .spind{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/4);border-radius:12px;background:linear-gradient(180deg,#FFF6CF,#FFE08A);box-shadow:0 4px 12px rgba(233,176,74,.4),inset 0 1px 0 rgba(255,255,255,.9);transform:translateX(calc(var(--i,0)*100%));transition:transform .35s cubic-bezier(.3,1.3,.5,1)}
#spL .sptabs button{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:3px;border:0;background:none;padding:8px 2px 7px;border-radius:12px;font:inherit;font-weight:800;font-size:12.5px;color:#62789B;cursor:pointer;white-space:nowrap;min-width:0;transition:color .25s}
#spL .sptabs button svg{width:19px;height:19px}#spL .sptabs button.on{color:#25406B}
#spL form[hidden]{display:none}
#spL p{margin:0 0 14px;color:#62789B;font-weight:700;font-size:13.5px;line-height:1.45}
#spL .spf{position:relative;margin:0 0 10px}
#spL .spf>svg{position:absolute;left:15px;top:50%;width:19px;height:19px;transform:translateY(-50%);color:#7D90AE;pointer-events:none;transition:color .2s}
#spL input{width:100%;font:inherit;font-size:16.5px;font-weight:700;color:#25406B!important;-webkit-text-fill-color:#25406B!important;caret-color:#3D7CC9;border:1.5px solid #CFDDF0!important;border-radius:16px!important;padding:14px 46px 14px 46px;margin:0;background:rgba(255,255,255,.95)!important;box-shadow:inset 0 1px 2px rgba(37,64,107,.06)!important;outline:none;opacity:1;transition:border-color .2s,box-shadow .2s}
#spL input::placeholder{color:#8EA0BC!important;-webkit-text-fill-color:#8EA0BC!important;opacity:1;font-weight:700}
#spL input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #fff inset!important;-webkit-text-fill-color:#25406B!important}
#spL input:focus{border-color:#3D7CC9!important;box-shadow:0 0 0 4px rgba(255,224,138,.75)!important}
#spL .spf:focus-within>svg{color:#3D7CC9}
#spL .speye{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:38px;height:38px;border:0;border-radius:12px;background:none;color:#7D90AE;display:grid;place-items:center;cursor:pointer}#spL .speye svg{width:19px;height:19px}#spL .speye.on{color:#3D7CC9;background:rgba(213,229,248,.6)}
#spL .spy,#spL .spg{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;font:inherit;font-weight:900;font-size:16px;border-radius:16px;padding:14px;cursor:pointer;margin-top:4px;transition:transform .12s,box-shadow .2s,filter .2s}
#spL .spy{border:0;color:#25406B;background:linear-gradient(180deg,#FFF1B8,#FFD866 55%,#F5C640);box-shadow:0 12px 24px -10px rgba(224,168,0,.7),inset 0 1px 0 rgba(255,255,255,.9)}#spL .spy svg{width:18px;height:18px;transition:transform .2s}#spL .spy:hover svg{transform:translateX(3px)}
#spL .spy:active,#spL .spg:active{transform:scale(.98)}#spL .spy:disabled,#spL .spg:disabled{filter:grayscale(.4);opacity:.7}
#spL .spg{background:rgba(255,255,255,.75);color:#25406B;border:1.5px solid #CFDDF0}#spL .spg:hover{background:#fff}
#spL .sprow{display:flex;justify-content:flex-end;margin:-2px 0 2px}
#spL .spln{border:0;background:none;color:#3D7CC9;font:inherit;font-size:13.5px;font-weight:800;padding:6px 2px;cursor:pointer}#spL .spln:hover{text-decoration:underline}
#spL .spor{display:flex;align-items:center;gap:10px;margin:16px 0 12px;color:#8EA0BC;font-size:12px;font-weight:800}#spL .spor::before,#spL .spor::after{content:"";flex:1;height:1px;background:rgba(160,190,225,.6)}
#spL .spdemo{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px dashed #E7C35A;background:linear-gradient(135deg,rgba(255,246,207,.85),rgba(255,255,255,.7));border-radius:16px;padding:11px 12px;font:inherit;color:#25406B;cursor:pointer;transition:transform .15s,box-shadow .2s}#spL .spdemo:hover{box-shadow:0 10px 22px -12px rgba(224,168,0,.6)}
#spL .spdemo b{width:36px;height:36px;flex:none;border-radius:12px;display:grid;place-items:center;background:#FFE08A;color:#8A5A00}#spL .spdemo b svg{width:19px;height:19px}
#spL .spdemo span{flex:1;min-width:0;font-weight:900;font-size:14.5px}#spL .spdemo small{display:block;font-weight:700;font-size:12.5px;color:#62789B}#spL .spdemo em{font-style:normal;font-weight:900;color:#8A5A00;font-size:18px}
#spL .sper{min-height:20px;color:#C4503F;font-weight:800;font-size:13.5px;margin:2px 0 6px;text-align:center}
#spL .spok{color:#1E8E5A}
#spL .spfoot{text-align:center;margin:16px 0 0;font-size:12px;font-weight:700;color:#8EA0BC}
@media(min-width:900px){#spL .sphero{display:block}#spL .sphd .splogo{display:none}#spL .sphd{margin-bottom:16px}}
@media(max-width:899px){#spL .spwrap{flex-direction:column;align-items:center}}@media(max-width:599px){#spL .spbx{margin:auto 0}}@media(min-width:600px) and (max-width:899px){#spL .spwrap{gap:28px}#spL .sphero{display:block;text-align:center;max-width:540px}#spL .sphero h1{font-size:46px}#spL .sphero h1 br{display:none}#spL .spsl{transform:none;margin-bottom:18px}#spL .spft{text-align:left}#spL .sphd .splogo{display:none}}
@media(max-width:420px){#spL .spbx{padding:22px 16px 18px;border-radius:26px}#spL .sptabs button{font-size:11.5px}}
@media(prefers-reduced-motion:reduce){#spL .spbg i,#spL .spbg svg,#spL .splogo,#spL .spbx,#spL .sphero{animation:none}}
@font-face{font-family:BBUI;src:url(fonts/pjs-400.woff2) format("woff2");font-weight:100 499;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-400-ext.woff2) format("woff2");font-weight:100 499;font-display:swap;unicode-range:U+0100-024F}
@font-face{font-family:BBUI;src:url(fonts/pjs-500.woff2) format("woff2");font-weight:500 599;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-500-ext.woff2) format("woff2");font-weight:500 599;font-display:swap;unicode-range:U+0100-024F}
@font-face{font-family:BBUI;src:url(fonts/pjs-600.woff2) format("woff2");font-weight:600 799;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-600-ext.woff2) format("woff2");font-weight:600 799;font-display:swap;unicode-range:U+0100-024F}
@font-face{font-family:BBUI;src:url(fonts/pjs-700.woff2) format("woff2");font-weight:800 1000;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-700-ext.woff2) format("woff2");font-weight:800 1000;font-display:swap;unicode-range:U+0100-024F}

/* ===== Tasarım dili v3 (5 Aralık 2026): krem zemin, beyaz cam kart, ince yazı, altın vurgu ===== */
#spL,#spG{font-family:BBUI,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,system-ui,sans-serif!important;color:#1E1D1A!important;letter-spacing:-.008em}
#spL{background:radial-gradient(1200px 520px at 50% -260px,rgba(255,214,90,.34),transparent 70%),radial-gradient(900px 640px at 110% 110%,rgba(222,206,172,.5),transparent 70%),radial-gradient(700px 520px at -10% 30%,rgba(255,236,190,.55),transparent 70%),#F5F2EC!important}
#spL button,#spL input,#spG button{font-family:inherit!important}
#spL .spbg i:nth-child(1){background:#FFE3A0!important}#spL .spbg i:nth-child(2){background:#FFD86A!important}#spL .spbg i:nth-child(3){background:#E8D9BC!important}
#spL .spbg svg{color:#8A6A20!important;opacity:.06!important}
#spL .sphero h1{font-weight:700!important;color:#1E1D1A}
#spL .sphero h1 span{background:linear-gradient(90deg,#1E1D1A,#5C4500)!important;-webkit-background-clip:text!important;background-clip:text!important}
#spL .sphero h1 span::after{background:linear-gradient(90deg,#FFDE6A,#F5A524)!important;opacity:.85}
#spL .spsl{color:#7D786E!important}
#spL .spft div{background:rgba(255,255,255,.78)!important;border:1px solid rgba(48,38,16,.08)!important;box-shadow:0 10px 26px -18px rgba(70,52,16,.4)!important;font-weight:600!important;color:#1E1D1A}
#spL .spbx{background:rgba(255,255,255,.86)!important;-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);border:1px solid rgba(48,38,16,.09)!important;box-shadow:0 1px 1px rgba(48,38,16,.03),0 30px 70px -30px rgba(70,52,16,.45)!important}
#spL .sphd h2{font-weight:700!important;color:#1E1D1A}#spL .sphd small,#spL p,#spL .spdemo small{color:#7D786E!important;font-weight:500!important}
#spL .sptabs{background:#F2EDE3!important;border:1px solid rgba(48,38,16,.06)}
#spL .sptabs button{color:#8B8577!important;font-weight:600!important}#spL .sptabs button.on{color:#1E1D1A!important}
#spL .sptabs .spind{background:linear-gradient(135deg,#FFDE6A,#F5A524)!important;box-shadow:0 8px 18px -10px rgba(200,130,10,.85)!important}
#spL input{background:#F8F5EF!important;border:1px solid rgba(48,38,16,.10)!important;color:#1E1D1A!important;-webkit-text-fill-color:#1E1D1A!important;font-weight:500!important;caret-color:#F5A524!important}
#spL input::placeholder{color:#A39C8E!important;-webkit-text-fill-color:#A39C8E!important;font-weight:500!important}
#spL input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #F8F5EF inset!important;-webkit-text-fill-color:#1E1D1A!important}
#spL input:focus{background:#fff!important;border-color:#F5A524!important;box-shadow:0 0 0 4px rgba(245,165,36,.18)!important}
#spL .spf>svg,#spL .speye{color:#A39C8E!important}#spL .spf:focus-within>svg,#spL .speye.on{color:#C47F00!important}#spL .speye.on{background:#FBF1D6!important}
#spL .spy{background:linear-gradient(135deg,#FFDE6A,#F5A524)!important;color:#1E1D1A!important;font-weight:700!important;box-shadow:0 14px 28px -12px rgba(200,130,10,.85)!important}
#spL .spg{background:#fff!important;color:#1E1D1A!important;border:1px solid rgba(48,38,16,.12)!important;font-weight:600!important}
#spL .spln{color:#B07000!important;font-weight:600!important}
#spL .spor{color:#A39C8E!important;font-weight:600!important}#spL .spor::before,#spL .spor::after{background:rgba(48,38,16,.12)!important}
#spL .spdemo{background:linear-gradient(135deg,#FFF9E6,#FFF1C9)!important;border:1px dashed rgba(220,160,40,.55)!important;color:#1E1D1A!important}#spL .spdemo span{font-weight:700!important}
#spL .spdemo b{background:linear-gradient(135deg,#FFDE6A,#F5A524)!important;color:#1E1D1A!important}#spL .spdemo em{color:#B07000!important}
#spL .spfoot{color:#A39C8E!important;font-weight:500!important}
#spL .splogo img{box-shadow:0 14px 30px -10px rgba(70,52,16,.45),0 0 0 4px rgba(255,255,255,.9)!important}
/* Telefon: giriş ekranı kaydırmasız (6 Aralık 2026) */
@media(max-width:599px){
#spL{padding:calc(8px + env(safe-area-inset-top,0px)) 12px calc(8px + env(safe-area-inset-bottom,0px))!important}
#spL .spwrap{min-height:100%;justify-content:center;gap:0!important}
#spL .spartm{width:auto!important;height:clamp(110px,calc(100dvh - 590px),210px)!important;max-width:86vw;margin:0 auto -8px!important}
#spL .spbx{margin:0!important;padding:16px 14px 12px!important;border-radius:24px!important}
#spL .sphd{margin-bottom:10px!important;gap:10px!important}#spL .sphd .splogo,#spL .sphd>img,#spL .sphd>span:first-child{transform:scale(.82);transform-origin:left center}
#spL .sphd h2{font-size:19px!important}#spL .sphd small{font-size:12.5px!important}
#spL .sptabs{margin-bottom:10px!important}#spL .sptabs button{padding-top:6px!important;padding-bottom:6px!important}
#spL #spTF>p{display:none!important}#spL #spPT{font-size:12.5px!important;margin:0 0 8px!important}
#spL .spf{margin-bottom:8px!important}#spL .spf input{height:46px!important;min-height:0!important}
#spL .sprow{margin:-2px 0 4px!important}
#spL .spy{height:48px!important;min-height:0!important;margin-top:4px!important}
#spL .spg{height:42px!important;min-height:0!important;margin-top:8px!important}
#spL .spor{margin:8px 0!important}
#spL .spdemo{padding:8px 12px!important}#spL .spdemo small{display:none!important}
#spL .spfoot{display:none!important}
}
@media(max-width:599px) and (max-height:700px){#spL .spartm{display:none!important}#spL .spbx{margin:auto 0!important}}
@media(max-width:599px) and (max-height:620px){#spL .sphd{display:none!important}}
@media(max-width:599px){html:has(#spL),body:has(#spL){overflow:hidden!important;height:100%!important;overscroll-behavior:none}#spL{overscroll-behavior:contain}#spL .sper:empty{display:none!important}}
`;
function showLogin() {
  if (document.getElementById('spL')) return;
  if (!document.getElementById('spLcss')) { const s = document.createElement('style'); s.id = 'spLcss'; s.textContent = css; document.head.appendChild(s); }
  const ic = (document.querySelector('link[rel="apple-touch-icon"]') || {}).href || '';
  const d = document.createElement('div'); d.id = 'spL';
  const lg = ic ? `<span class="splogo"><img src="${ic}" alt=""></span>` : '';
  const rose = '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width=".6"><circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="6"/><path d="M50 2v96M2 50h96M16 16l68 68M84 16 16 84"/><path d="M50 8 56 44 50 50 44 44zM50 92 44 56 50 50 56 56zM8 50 44 44 50 50 44 56zM92 50 56 56 50 50 56 44z" fill="currentColor" fill-opacity=".35"/></svg>';
  const eye = id => `<button type="button" class="speye" data-eye="${id}" aria-label="Şifreyi göster">${I('eye')}</button>`;
  d.innerHTML = `<div class="spbg"><i></i><i></i><i></i>${rose}</div><div class="spwrap">
    <div class="sphero">${lg}<h1>Sınıf <br><span>Pusulası</span></h1><div class="spsl">Sınıf Yönetimine Dair Her Şey…</div><img class="spart" src="img/wel-giris.webp?v=2" alt="" width="900" height="668">
      <div class="spft"><div><b style="--c:linear-gradient(135deg,#34C38F,#2E8B6A)">${I('clip')}</b>Ödev ve kitap takibi</div><div><b style="--c:linear-gradient(135deg,#FFA65C,#E07A2E)">${I('trophy')}</b>Sınıf ligi ve rozetler</div><div><b style="--c:linear-gradient(135deg,#5AA9F0,#3D7CC9)">${I('chart')}</b>Deneme ve not analizi</div><div><b style="--c:linear-gradient(135deg,#A27BF0,#7B5CC9)">${I('users')}</b>Veli ve öğrenci girişi</div></div></div>
    <img class="spartm" src="img/wel-giris.webp?v=2" alt="" width="900" height="668"><div class="spbx">
    <div class="sphd">${lg}<div><h2 id="spRT">Hoş geldiniz</h2><small id="spRS">Öğretmen hesabınızla giriş yapın</small></div></div>
    <div class="sptabs" role="tablist"><i class="spind"></i><button type="button" data-tab="t" class="on">${I('user')}Öğretmen</button><button type="button" data-tab="v">${I('heart')}Veli</button><button type="button" data-tab="o">${I('school')}Öğrenci</button><button type="button" data-tab="k">${I('target')}Kulüp/DYK</button></div>
    <form id="spPF" hidden autocomplete="on">
    <p id="spPT">Öğretmeninizin verdiği kullanıcı adı ve şifreyle girin.</p>
    <div class="spf">${I('user')}<input id="spU" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Kullanıcı adı" required></div>
    <div class="spf">${I('lock')}<input id="spW" type="password" autocomplete="current-password" autocapitalize="off" placeholder="Şifre" required>${eye('spW')}</div>
    <div class="sper" id="spPEr"></div>
    <button type="submit" class="spy" id="spPIn">Giriş yap <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </form>
    <form id="spTF" autocomplete="on">
    <p>Verileriniz bütün cihazlarınızda aynı olsun diye hesabınızla girin.</p>
    <div class="spf">${I('mail')}<input id="spE" type="email" inputmode="email" autocomplete="username" placeholder="E-posta" required></div>
    <div class="spf">${I('lock')}<input id="spP" type="password" autocomplete="current-password" placeholder="Şifre (en az 6 karakter)" required>${eye('spP')}</div>
    <div class="sprow"><button type="button" class="spln" id="spFg">Şifremi unuttum</button></div>
    <div class="sper" id="spEr"></div>
    <button type="submit" class="spy" id="spIn">Giriş yap <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    <button type="button" class="spg" id="spUp">Yeni hesap oluştur</button>
    <div class="spor">ya da</div>
    <button type="button" class="spdemo" id="spSk"><b>${I('sparkle')}</b><span>Giriş yapmadan dene<small>Hazır tanıtım sınıfıyla 3 dakikada keşfedin</small></span><em>›</em></button>
    </form>
    <div class="spfoot">sinifpusulasi.com.tr</div>
  </div></div>`;
  document.body.appendChild(d);
  const $ = id => document.getElementById(id), er = (m, ok) => { $('spEr').textContent = m; $('spEr').className = 'sper' + (ok ? ' spok' : ''); };
  const busy = b => { ['spIn', 'spUp'].forEach(i => ($(i).disabled = b)); };
  const go = async fn => {
    const e = $('spE').value.trim(), p = $('spP').value;
    if (!e) return er('E-posta adresinizi yazın.');
    busy(true); er('');
    try { await fn(auth, e, p); try { localStorage.removeItem(SKIP); } catch (x) {} done(); }
    catch (x) { er(ERR[x.code] || 'Olmadı: ' + (x.code || x.message)); }
    busy(false);
  };
  $('spTF').addEventListener('submit', ev => { ev.preventDefault(); go(signInWithEmailAndPassword); });
  let prole = 'v';
  d.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    d.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    const t = b.dataset.tab; $('spTF').hidden = t !== 't'; $('spPF').hidden = t === 't';
    if (t !== 't') { prole = t; $('spPT').textContent = t === 'v' ? 'Öğretmenin verdiği veli kullanıcı adı ve şifresiyle girin. Birebir koçluk velileri telefon numarası ve şifreyle girebilir.' : t === 'k' ? 'Kulüp ya da DYK kursu için verilen öğrenci veya veli kullanıcı adı ve şifresiyle girin.' : 'Öğretmeninin verdiği öğrenci kullanıcı adı ve şifresiyle gir. Birebir koçluk öğrencileri de buradan girer.'; setTimeout(() => $('spU').focus(), 30); }
  });
  const RT = { t: ['Hoş geldiniz', 'Öğretmen hesabınızla giriş yapın'], v: ['Veli girişi', 'Çocuğunuzun ödev, not ve gelişimi'], o: ['Öğrenci girişi', 'Rozetlerin, ligin ve kitaplığın'], k: ['Kulüp / DYK girişi', 'Kulüp ve kurs öğrencisi ya da velisi'] };
  d.querySelectorAll('[data-tab]').forEach((b, i) => b.addEventListener('click', () => { d.querySelector('.sptabs').style.setProperty('--i', i); const r = RT[b.dataset.tab]; $('spRT').textContent = r[0]; $('spRS').textContent = r[1]; }));
  d.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = $(b.dataset.eye), sh = i.type === 'password'; i.type = sh ? 'text' : 'password'; b.classList.toggle('on', sh); b.setAttribute('aria-label', sh ? 'Şifreyi gizle' : 'Şifreyi göster'); i.focus(); });
  $('spPF').addEventListener('submit', async ev => {
    ev.preventDefault(); const u = $('spU').value.trim(), p = $('spW').value.trim(), pe = m => { $('spPEr').textContent = m; };
    if (!u || !p) return pe('Kullanıcı adı ve şifreyi yazın.');
    $('spPIn').disabled = true; pe('');
    try {
      let x;
      try { x = await portalLogin(fs, u, p, prole); }
      catch (e1) { const dg = u.replace(/\D/g, ''); if (e1.code === 'nf' && dg.length >= 10 && /^[\d\s()+-]+$/.test(u)) x = await portalLogin(fs, dg.slice(-10), p, prole); else throw e1; }
      if (x && x._bb) { let par = 0; try { par = JSON.parse(x.d || '{}').par ? 1 : 0; } catch (e2) {} location.href = 'https://www.birebironline.com.tr/birebir.html'; return; }
      location.reload();
    }
    catch (x) { pe(x.code === 'nf' ? 'Kullanıcı adı ya da şifre yanlış.' : x.code === 'notk' ? 'Bu bilgiler sınıf girişi için. Üstten “Veli” ya da “Öğrenci”yi seçin.' : x.code === 'isk' ? 'Bu bilgiler Kulüp/DYK girişi için. Üstten “Kulüp/DYK”yı seçin.' : x.code === 'role' ? (x.role === 'v' ? 'Bu bilgiler veli girişi için. Üstten “Veli”yi seçin.' : 'Bu bilgiler öğrenci girişi için. Üstten “Öğrenci”yi seçin.') : 'Bağlanılamadı. İnternet bağlantınızı kontrol edin.'); }
    $('spPIn').disabled = false;
  });
  $('spUp').onclick = () => go(async (a, e, p) => { const c = await createUserWithEmailAndPassword(a, e, p); if (!isAdmin(c.user)) { try { await sendEmailVerification(c.user); } catch (x) {} try { await setDoc(doc(fs, 'accounts', c.user.uid), { email: c.user.email || e, at: Date.now(), status: 'pending', ver: false }); } catch (x) {} } return c; });
  $('spFg').onclick = async () => {
    const e = $('spE').value.trim(); if (!e) return er('Önce e-posta adresinizi yazın.');
    try { await sendPasswordResetEmail(auth, e); er('Şifre yenileme bağlantısı e-postanıza gönderildi.', true); }
    catch (x) { er(ERR[x.code] || 'Gönderilemedi.'); }
  };
  $('spSk').onclick = () => { try { localStorage.setItem(SKIP, '1'); } catch (x) {} d.remove(); if (loginWait) { loginWait(null); loginWait = null; } };
  function done() {
    // misafirken girilenler hesaba taşınmasın: temizle, hesabı işaretle, baştan yükle
    wipeLocal();
    try { localStorage.setItem(ACCT, auth.currentUser.uid); } catch (x) {}
    location.reload();
  }
}

// ---- Ayarlar › Yedek içindeki hesap kutusu ----
function panel() {
  if (!CFG) return '';
  const u = curUser;
  return `<div class="card" id="spAcct" style="margin:10px 0;padding:12px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
    <span style="font-size:22px">👤</span>
    <span style="flex:1;min-width:150px">${u ? `<b>${(u.email || '').replace(/[<>&"]/g, '')}</b><br><small class="mut">Bütün cihazlarınızla eşitleniyor</small>` : `<b>Giriş yapılmadı</b><br><small class="mut">Veriler sadece bu cihazda</small>`}</span>
    <button class="btn s ${u ? 'g' : 'y'}" data-sp="${u ? 'out' : 'in'}">${u ? 'Çıkış yap' : 'Giriş yap'}</button>
  </div>`;
}
function refreshPanel() { const p = document.getElementById('spAcct'); if (p) p.outerHTML = panel(); acctBtn(); }
document.addEventListener('click', async ev => {
  const b = ev.target.closest && ev.target.closest('[data-sp]'); if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  if (b.dataset.sp === 'in') { try { localStorage.removeItem(SKIP); } catch (x) {} showLogin(); }
  if (b.dataset.sp === 'out') askOut();
}, true);

// ---- hesap menüsü (başlıktaki yuvarlak düğme) ----
const MCSS = `
.spab{flex:none;width:40px;height:40px;border-radius:50%;border:2px solid #25406B;background:#FFE08A;color:#25406B;display:grid;place-items:center;font:900 17px/1 Nunito,system-ui,sans-serif;cursor:pointer;margin-left:auto;align-self:center;box-shadow:0 2px 0 #25406B;padding:0}
.spab.g{background:#fff}.spab svg{width:20px;height:20px}
.hd .spab+.fsb{margin-left:8px!important}
@media(max-width:599px){.spab{width:36px;height:36px;font-size:15px}}
#spM{position:fixed;inset:0;z-index:9500}
#spM .spm-mn{position:fixed;width:min(300px,calc(100vw - 20px));background:#fff;color:#25406B;border:2.5px solid #25406B;border-radius:20px;box-shadow:0 5px 0 #25406B,0 18px 40px rgba(20,40,80,.25);overflow:hidden;font-family:Nunito,system-ui,sans-serif;animation:spMi .16s ease-out}
@keyframes spMi{from{opacity:0;transform:translateY(-6px) scale(.98)}}
#spM .spm-mh{display:flex;gap:10px;align-items:center;padding:14px;background:linear-gradient(160deg,#DCEBFB,#FFF7D9)}
#spM .spm-mh .spm-a{width:42px;height:42px;border-radius:50%;background:#FFE08A;border:2px solid #25406B;display:grid;place-items:center;font-weight:900;font-size:18px;flex:none}
#spM .spm-mh b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#spM .spm-mh small{display:block;font-size:12px;font-weight:800;color:#2E8B6A}#spM .spm-mh small.off{color:#B9741F}
#spM .spm-mh>div{min-width:0}
#spM button.spm-it{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;font:inherit;font-weight:800;font-size:15px;color:#25406B;padding:12px 16px;text-align:left;cursor:pointer}
#spM button.spm-it:hover,#spM button.spm-it:focus-visible{background:#F2F8FF;outline:none}
#spM button.spm-it span{width:22px;text-align:center;font-size:18px}
#spM .spm-sep{height:1.5px;background:#EAF2FC;margin:2px 0}
#spM button.spm-it.out{color:#C4503F}
#spO{position:fixed;inset:0;z-index:9600;background:rgba(5,20,50,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Nunito,system-ui,sans-serif}
#spO .sp-obx{background:#fff;color:#25406B;border:3px solid #25406B;border-radius:24px;box-shadow:0 6px 0 #25406B;padding:22px 20px 18px;width:100%;max-width:360px;text-align:center}
#spO .sp-oic{font-size:40px;line-height:1}#spO h3{margin:8px 0 6px;font-size:20px;font-weight:900}#spO p{margin:0 0 16px;font-size:14px;font-weight:600;color:#5E7598;line-height:1.5}
#spO .sp-oac{display:flex;gap:8px}#spO .sp-obx button{flex:1;font:inherit;font-weight:900;font-size:15px;border-radius:14px;padding:12px;cursor:pointer}
#spO .sp-oy{background:#C4503F;color:#fff;border:2px solid #8E2F22;box-shadow:0 3px 0 #8E2F22}#spO .sp-og{background:#fff;color:#25406B;border:2px solid #D5E5F8}
`;
function mcss() { if (!document.getElementById('spMcss')) { const s = document.createElement('style'); s.id = 'spMcss'; s.textContent = MCSS; document.head.appendChild(s); } }
const ini1 = u => ((u && (u.email || '')) || '?').trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';
function acctBtn() {
  if (!CFG || PS) return; mcss();
  const hd = document.querySelector('.hd .in'); if (!hd) return;
  let b = document.getElementById('spAB');
  if (!b) { b = document.createElement('button'); b.id = 'spAB'; b.type = 'button'; b.addEventListener('click', ev => { ev.stopPropagation(); openMenu(b); }); const fs = document.getElementById('fsb'); fs ? hd.insertBefore(b, fs) : hd.appendChild(b); }
  const u = curUser;
  b.className = 'spab noico' + (u ? '' : ' g');
  b.setAttribute('aria-label', u ? 'Hesap menüsü: ' + (u.email || '') : 'Hesap menüsü');
  b.title = u ? (u.email || 'Hesap') : 'Giriş yapılmadı';
  b.innerHTML = (u ? ini1(u) : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>') + (isAdmin(u) && PENDN ? '<span class="spdot">' + PENDN + '</span>' : '');
  if (isAdmin(u) && !document.getElementById('spAcss')) { const s = document.createElement('style'); s.id = 'spAcss'; s.textContent = ACSS; document.head.appendChild(s); }
  if (window.SPBrand) window.SPBrand();
}
function closeMenu() { const m = document.getElementById('spM'); if (m) m.remove(); document.removeEventListener('keydown', escMenu); }
function escMenu(e) { if (e.key === 'Escape') closeMenu(); }
function fire(sel, attrs) { const x = document.createElement('button'); x.hidden = true; Object.keys(attrs).forEach(k => x.setAttribute(k, attrs[k])); document.body.appendChild(x); x.click(); x.remove(); }
function openMenu(btn) {
  if (document.getElementById('spM')) return closeMenu();
  mcss(); const u = curUser, m = document.createElement('div'); m.id = 'spM';
  const it = (ic, lab, act, cls) => `<button class="spm-it ${cls || ''}" data-m="${act}"><span>${ic}</span>${lab}</button>`;
  m.innerHTML = `<div class="spm-mn" role="menu">
    <div class="spm-mh"><div class="spm-a">${u ? ini1(u) : '👤'}</div><div><b>${u ? (u.email || '').replace(/[<>&"]/g, '') : 'Giriş yapılmadı'}</b><small class="${u ? '' : 'off'}">${u ? (navigator.onLine ? '☁️ Bütün cihazlarınızla eşitleniyor' : '📴 Çevrimdışı · bağlantı gelince eşitlenir') : 'Veriler kalıcı değil · tanıtım modu'}</small></div></div>
    ${u ? (isAdmin(u) ? it('🛡️', 'Üyelik onayları' + (PENDN ? ' (' + PENDN + ')' : ''), 'adm') : '') + (PLAN && PLAN.k !== 'admin' ? it('💳', 'Üyeliğim' + (PLAN.k === 'trial' ? ' · ' + daysLeft(PLAN.until) + ' gün' : ''), 'plan') : '') + it('🔄', 'Şimdi eşitle', 'sync') + it('⚙️', 'Ayarlar', 'set') + it('👪', 'Veli ve öğrenci girişi', 'pt') + it('💾', 'Yedek al / yükle', 'bak') + it('🎬', 'Tanıtım turu', 'tour') + '<div class="spm-sep"></div>' + it('🚪', 'Çıkış yap', 'out', 'out')
      : it('🔑', 'Giriş yap / Hesap oluştur', 'in') + it('🎬', 'Tanıtım turu', 'tour') + '<div class="spm-sep"></div>' + it('↺', 'Tanıtımdan çık', 'reset', 'out')}
  </div>`;
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), mn = m.querySelector('.spm-mn');
  mn.style.top = (r.bottom + 8) + 'px'; mn.style.left = Math.max(10, Math.min(innerWidth - mn.offsetWidth - 10, r.right - mn.offsetWidth)) + 'px';
  m.addEventListener('click', ev => {
    const b = ev.target.closest('[data-m]'); if (!b) { closeMenu(); return; }
    const a = b.dataset.m; closeMenu();
    if (a === 'sync') { if (window.SPSyncNow) window.SPSyncNow(); }
    else if (a === 'set') { const t = document.querySelector('[data-a="tab"][data-t="settings"]'); if (t) t.click(); }
    else if (a === 'pt') fire('', { 'data-a': 'ptOpen' });
    else if (a === 'bak') { const t = document.querySelector('[data-a="tab"][data-t="settings"]'); if (t) t.click(); setTimeout(() => fire('', { 'data-a': 'setOpen', 'data-k': 'bak' }), 250); }
    else if (a === 'tour') fire('', { 'data-tr': 'start' });
    else if (a === 'adm') adminOpen();
    else if (a === 'plan') planOpen();
    else if (a === 'out') askOut();
    else if (a === 'in') { try { localStorage.removeItem(SKIP); } catch (x) {} showLogin(); }
    else if (a === 'reset') { wipeLocal(); location.reload(); }
  });
  document.addEventListener('keydown', escMenu);
  const f = m.querySelector('[data-m]'); if (f) f.focus();
}
function askOut() {
  mcss(); if (document.getElementById('spO')) return;
  const o = document.createElement('div'); o.id = 'spO';
  o.innerHTML = `<div class="sp-obx" role="alertdialog" aria-modal="true" aria-labelledby="spOt"><div class="sp-oic">🚪</div><h3 id="spOt">Çıkış yapılsın mı?</h3><p>Sınıflarınız ve kayıtlarınız hesabınızda güvende kalır. Bu cihazdaki kopya silinir; tekrar giriş yaptığınızda her şey geri gelir.</p><div class="sp-oac"><button class="sp-og" data-o="no">Vazgeç</button><button class="sp-oy" data-o="yes">Çıkış yap</button></div></div>`;
  document.body.appendChild(o);
  const close = () => o.remove();
  o.addEventListener('click', async ev => {
    if (ev.target === o) return close();
    const b = ev.target.closest('[data-o]'); if (!b) return;
    if (b.dataset.o === 'no') return close();
    b.disabled = true; b.textContent = 'Kaydediliyor…';
    // son değişiklikler buluta gitsin (en çok 5 sn bekle)
    await new Promise(r => setTimeout(r, 900));
    try { await Promise.race([waitForPendingWrites(fs), new Promise(r => setTimeout(r, 5000))]); } catch (x) {}
    try { await signOut(auth); } catch (x) {}
    wipeLocal(); try { localStorage.removeItem(ACCT); } catch (x) {}
    location.reload();
  });
  o.querySelector('[data-o="no"]').focus();
}
if (CFG && !PS) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', acctBtn); else acctBtn(); }

window.SPCloud = { panel, showLogin, portal: !!(CFG && fs), portalId, renderPortal, popOpen, askOut, idToken: async () => { try { return auth && auth.currentUser ? await auth.currentUser.getIdToken() : null; } catch (e) { return null; } }, openMenu: () => { const b = document.getElementById("spAB"); if (b) openMenu(b); } };

// ---- veli / öğrenci sayfası ----
if (PS) {
  const out = () => { try { localStorage.removeItem(PKEY); localStorage.removeItem(PCACHE); localStorage.removeItem('sp-portal-lib'); localStorage.removeItem('sp-pgood'); } catch (e) {} location.reload(); };
  const saveAv = async spec => { await setDoc(doc(fs, 'avreq', PS.id), { av: spec, at: Date.now() }); };
  const lib = { load: async () => { const s = await getDoc(doc(fs, 'bkreq', PS.id)); if (!s.exists()) return null; try { const v = JSON.parse(s.data().j || '[]'); return Array.isArray(v) ? v : null; } catch (e) { return null; } }, save: async L => { await setDoc(doc(fs, 'bkreq', PS.id), { j: JSON.stringify(L), at: Date.now() }); } };
  /* talep (rq) tek belgede durur: talebi henüz yüklememiş bir cihazın kaydı onu silmesin diye kayıttan önce sunucudaki talep korunur */
  let PRQ0 = null, PRQL = false;
  const planIO = { load: async () => { const s = await getDoc(doc(fs, 'planreq', PS.id)); PRQL = true; if (!s.exists()) return null; try { const v = JSON.parse(s.data().j || '{}'); v.at = s.data().at || 0; if (v.rq && v.rq.at) PRQ0 = v.rq; return v; } catch (e) { return null; } }, save: async v => { if (!PRQL) { try { await planIO.load(); } catch (e) {} } if (PRQ0 && (!v.rq || !(v.rq.at >= PRQ0.at))) v = Object.assign({}, v, { rq: PRQ0 }); else if (v.rq && v.rq.at) PRQ0 = v.rq; await tmo(setDoc(doc(fs, 'planreq', PS.id), { j: JSON.stringify(v).slice(0, 39000), at: Date.now() }), 30000); } };
  const znIO = { load: async () => { const s = await tmo(getDoc(doc(fs, 'znreq', PS.id)), 20000); if (!s.exists()) return null; return JSON.parse(s.data().j || '{}'); }, save: async v => { await tmo(setDoc(doc(fs, 'znreq', PS.id), { j: JSON.stringify(v), at: Date.now() }), 30000); } };
  /* Öğretmenin ESKİ sürümlü bir cihazı (ör. güncellenmemiş Android uygulaması) sayfayı eski biçimde yeniden yazarsa program talebi (cpq)
     ve Pusula Kütüphanesi (pk) alanları eksik gelir, sekme/kart kaybolur. Daha yeni sürümle yazılmış son hâl bu cihazda saklanır;
     daha eski sürümle yazılmış belge gelince eksik alanlar oradan tamamlanır (program için aynı korumayı cpKeep yapar). */
  const good = x => { const D = JSON.parse(x.d), av = +x.av || 0, key = 'sp-pgood'; let G = null; try { G = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {} if (G && G.id !== PS.id) G = null;
    try { if (!G || av >= G.av) localStorage.setItem(key, JSON.stringify({ id: PS.id, av, at: Date.now(), cpq: D.cpq || null, pk: D.pk || null, zn: D.zn || null, ak: D.ak || null }));
      else if (Date.now() - G.at < 21 * 864e5) { if (!D.cpq && G.cpq) D.cpq = G.cpq; if (!D.pk && G.pk) D.pk = G.pk; if (!D.zn && G.zn) D.zn = G.zn; if (!D.ak && G.ak) D.ak = G.ak; console.warn('[portal] eski sürümle yazılmış sayfa; eksik alanlar korundu'); } } catch (e) {}
    return D; };
  /* açılış ekranı: içerik (görseller) bir kez iner, cihazda 'sp-pop' önbelleğinde kalır; yalnız bu sayfanın öğretmenine ait belge gösterilir */
  let OWN = ''; const popReq = (id, at) => new Request('sp-pop/' + id + '-' + at);
  window.SPPopIO = { get: async (id, at) => { if (!/^[a-f0-9]{32}$/.test(id)) return null; let ca = null; try { ca = await caches.open('sp-pop'); const h = await ca.match(popReq(id, at)); if (h) return await h.json(); } catch (e) {}
      /* büyük belge: iPad'in yerel veritabanını zorlamasın diye doğrudan ağdan okunur */
      const rs = await fetch('https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents/portal/' + id + '?key=' + CFG.apiKey, { cache: 'no-store' }); if (rs.status === 404) return null; if (!rs.ok) throw new Error('http ' + rs.status);
      const fd = (await rs.json()).fields || {}, x = { role: (fd.role || {}).stringValue, owner: (fd.owner || {}).stringValue, d: (fd.d || {}).stringValue }; if (x.role !== 'im' || !OWN || x.owner !== OWN) return null; const c = JSON.parse(x.d || '{}');
      try { if (ca) { const ks = await ca.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - 7))) await ca.delete(k); for (const k of ks) if (k.url.indexOf(id) >= 0) await ca.delete(k); await ca.put(popReq(id, at), new Response(x.d, { headers: { 'content-type': 'application/json' } })); } } catch (e) {} return c; },
    list: async () => { const s = await getDoc(doc(fs, 'portal', PS.id)); if (!s.exists()) return null; const D = JSON.parse(s.data().d || '{}'); return Array.isArray(D.pu) ? D.pu : []; } };
  const show = x => { try { OWN = x.owner || ''; const ro = x.role || PS.role, k = ro + '|' + x.at + '|' + (x.d || '').length; if (show.k === k && document.getElementById('spP')) return; show.k = k; window.SPPushCtx = { pid: PS.id, role: ro, owner: x.owner || '' }; window.SPPlanIO = ro === 'o' ? planIO : null; window.SPZnIO = ro === 'o' ? znIO : null; renderPortal(good(x), ro, x.at, out, refresh, ro === 'o' ? saveAv : null, ro === 'o' ? lib : null); } catch (e) { console.warn(e); } };
  const refresh = async () => {
    try {
      const s = await getDoc(doc(fs, 'portal', PS.id));
      if (!s.exists()) { try { localStorage.removeItem(PKEY); localStorage.removeItem(PCACHE); } catch (e) {} alertGone(); return; }
      const x = s.data(); try { localStorage.setItem(PCACHE, JSON.stringify(x)); } catch (e) {} rfN = 0; show(x);
    } catch (e) { fsDead(e); console.warn('portal', e); /* ağ takıldıysa sayfa eski hâliyle kalmasın: 8, 20, 45 sn sonra yeniden dene */ if (rfN < 3) { clearTimeout(rfT); rfT = setTimeout(refresh, [8000, 20000, 45000][rfN++]); } }
  };
  let rfN = 0, rfT = 0;
  const alertGone = () => { const el = document.getElementById('spP'); if (el) el.remove(); document.body.classList.remove('spport'); showLogin(); setTimeout(() => { const pe = document.getElementById('spPEr'), b = document.querySelector('#spL [data-tab="' + (PS.role || 'v') + '"]'); if (b) b.click(); if (pe) pe.textContent = 'Giriş bilgileriniz değişmiş. Öğretmeninizden yenisini isteyin.'; }, 50); };
  const start = () => { setTimeout(() => { try { if (window.SPPush) SPPush.refresh({ pid: PS.id, role: PS.role || 'v' }); } catch (e) {} }, 4000); try { const c = JSON.parse(localStorage.getItem(PCACHE) || 'null'); if (c) show(c); } catch (e) {} refresh(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  let pAct = Date.now(); ['pointerdown', 'keydown', 'touchstart', 'input'].forEach(k => document.addEventListener(k, () => { pAct = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => { const a = document.activeElement; if (document.visibilityState !== 'visible' || Date.now() - pAct < 45000 || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || document.querySelector('#ppCm,.lbo,#gpB') || document.fullscreenElement) return; refresh(); }, 150000);
}

// ---- çevrimdışı çalışma (service worker) ----
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadCtrl = !!navigator.serviceWorker.controller;
  let reloaded = false;
  // güncelleme gelince sayfa kullanılırken yenilenmesin: sekme arka plana geçince yenile
  // uygulamaya yeni dönüldüyse (15 sn içinde, yazı alanı açık değilse) hemen yenile: iPad ana ekran uygulaması kapanmadan aylarca bellekte kalabiliyor
  let visAt = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') visAt = Date.now(); });
  const idle = () => { const a = document.activeElement; return !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !document.querySelector('#md:not([hidden]),.lbo,#ppCm'); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadCtrl || reloaded) return; reloaded = true;
    if (document.visibilityState === 'hidden' || (Date.now() - visAt < 15000 && idle())) location.reload();
    else { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') location.reload(); }); stale(); } });
  /* Sürekli açık ve görünür kalan sekme (ör. sınıftaki akıllı tahta) arka plana hiç geçmediği için eski kodla kalıyordu ve veli/öğrenci
     sayfalarını eski biçimde yeniden yazıyordu. Yeni sürüm gelince: bu sekme sayfa yayınlamayı bırakır (SP_STALE), küçük bir "Yenile"
     şeridi çıkar ve 2 dakika dokunulmazsa (tam ekran / pencere / yazı alanı açık değilken) kendiliğinden yenilenir. */
  let lastAct = Date.now(); ['pointerdown', 'keydown', 'touchstart'].forEach(k => document.addEventListener(k, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  const stale = () => { if (window.SP_STALE) return; window.SP_STALE = 1;
    try { const d = document.createElement('div'); d.id = 'spNewV'; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:99990;background:#1E1D1A;color:#fff;border-radius:99px;padding:8px 8px 8px 16px;font:700 13.5px system-ui,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:92vw'; d.innerHTML = '<span>✨ Yeni sürüm hazır</span><button type="button" style="border:0;border-radius:99px;background:#FFE08A;color:#1E1D1A;font:800 13px system-ui,sans-serif;padding:7px 14px;cursor:pointer">Yenile</button>'; d.querySelector('button').onclick = () => location.reload(); document.body.appendChild(d); } catch (e) {}
    setInterval(() => { if (Date.now() - lastAct > 120000 && idle() && !document.fullscreenElement && !document.querySelector('#gpB')) location.reload(); }, 20000); };
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); }, 600000); /* açık kalan sekme de 10 dakikada bir yeni sürüme bakar */
  }).catch(e => console.warn('sw', e)));
}
