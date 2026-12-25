// Sınıf Pusulası · anlık bildirimler (Firebase Cloud Functions)
// Öğretmen sayfası (portal), BireBir öğrenci girişi (bbreq) ya da kitaplık (bkreq) belgesi
// yazıldığı anda çalışır; yeni kayıtları bulur ve abone cihazlara Web Push yollar.
// GitHub Actions'taki tools/push/run.mjs yedek olarak durur; ikisi aynı pushst özetlerini
// kullandığı için aynı kayıt iki kez bildirilmez. lib.mjs, tools/push/lib.mjs ile aynıdır.
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';
import admin from 'firebase-admin';
import webpush from 'web-push';
import * as ff from '@google-cloud/functions-framework';
import { zamanli } from './sched.mjs';
import { acik, kuyruga, kuyruguBosalt } from './pencere.mjs';
import { h, first, classItems, bbItems, reqItems, libItems, squash } from './lib.mjs';
import { shopierOsb } from './shopier.mjs';

setGlobalOptions({ region: process.env.REGION || 'europe-west1', maxInstances: 5, memory: '256MiB', timeoutSeconds: 60 });
admin.initializeApp();
const db = admin.firestore();

let VAP = null;
async function vapid() {
  if (VAP) return;
  const vref = db.collection('pushst').doc('_vapid'); let v = (await vref.get()).data();
  if (!v || !v.priv) { const k = webpush.generateVAPIDKeys(); v = { pub: k.publicKey, priv: k.privateKey }; await vref.set(v); }
  const pc = await db.collection('pubcfg').doc('vapid').get();
  if (!pc.exists || pc.data().k !== v.pub) await db.collection('pubcfg').doc('vapid').set({ k: v.pub });
  webpush.setVapidDetails('mailto:sinifppusulasi@gmail.com', v.pub, v.priv); VAP = v;
}

// önceki anahtarlarla karşılaştır (işlem içinde: art arda iki yazım aynı kaydı iki kez bildirmez)
async function diff(sid, items) {
  const ref = db.collection('pushst').doc(sid);
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const prev = snap.exists ? JSON.parse(snap.data().k || '{}') : null, next = {}, out = [];
    for (const mod of Object.keys(items)) {
      const L = items[mod], hs = L.map(x => h(x.k)), seen = new Set((prev && prev[mod]) || []);
      if (prev) L.forEach((x, i) => { if (!seen.has(hs[i])) out.push(Object.assign({ mod }, x)); });
      next[mod] = [...new Set([...(prev && prev[mod] || []), ...hs])].slice(-600);
    }
    tx.set(ref, { k: JSON.stringify(next), at: Date.now() });
    return prev ? out : [];
  });
}
async function subsFor(field, val) {
  const q = await db.collection('push').where(field, '==', val).get();
  return q.docs.map(d => Object.assign({ _id: d.id }, d.data()));
}
const quiet = () => { const hr = (new Date().getUTCHours() + 3) % 24; return hr >= 22 || hr < 7; };
async function deliver(list, ev, o) {
  const R = [];
  for (const s of list) {
    const off = String(s.off || '').split(',').filter(Boolean), E = ev.filter(e => !off.includes(e.mod));
    if (!E.length) { R.push(s.role + ':kapali'); continue; }
    if (s.q && quiet()) { R.push(s.role + ':sessiz'); continue; }
    const one = E.length === 1, p = {
      title: one ? E[0].title : (o.who ? o.who + ' · ' : '') + E.length + ' yeni bildirim',
      body: one ? (o.who && s.role === 'v' ? o.who + ' · ' : '') + E[0].body : E.slice(0, 4).map(e => { const t = o.who && e.title.endsWith(' ' + o.who) ? e.title.slice(0, -o.who.length - 1) : e.title; return (t + (e.body ? (/[A-Za-zÇĞİÖŞÜçğıöşü0-9]/.test(t) ? ' — ' : ' ') + e.body : '')).slice(0, 90); }).join('\n') + (E.length > 4 ? '\n+' + (E.length - 4) + ' daha' : ''),
      url: o.url, icon: o.icon, tag: o.tag
    };
    if (!acik()) { await kuyruga(db, s, p); R.push(s.role + ':kuyruk'); continue; } // 15:30–20:00 dışı: bekletilir
    try { const r = await webpush.sendNotification(JSON.parse(s.s), JSON.stringify(p), { TTL: 6 * 3600, urgency: 'high' }); R.push(s.role + ':' + (r && r.statusCode)); }
    catch (e) { R.push(s.role + ':hata' + (e && e.statusCode) + ' ' + String((e && (e.body || e.message)) || '').slice(0, 120)); if (e && (e.statusCode === 404 || e.statusCode === 410)) await db.collection('push').doc(s._id).delete().catch(() => {}); else console.warn('gönderilemedi', e && e.statusCode); }
  }
  return R;
}
// tanı için son işlem özeti (isim/içerik yok)
async function note(o) { try { await db.collection('pushst').doc('_son').set(Object.assign({ at: Date.now() }, o)); } catch (e) {} }
async function portalOf(id) { const s = await db.collection('portal').doc(id).get(); return s.exists ? s.data() : null; }
async function toTeacher(id, items, pref, nm) {
  const p = await portalOf(id); if (!p || !p.owner) return;
  const ev = await diff(pref + id, items); if (!ev.length) return;
  const subs = (await subsFor('owner', p.owner)).filter(s => s.role === 't');
  if (subs.length) await deliver(subs, squash(ev), { who: nm, url: './', icon: pref === 'b_' ? 'icons/birebir-192.png' : 'icons/icon-192.png', tag: 'sp-t-' + id.slice(0, 8) });
}
const after = e => (e.data && e.data.after && e.data.after.exists) ? e.data.after.data() : null;

async function onPortal(id, x) {
  if (x.role === 'im') return; // açılış ekranı görselleri: bildirim kalemi yok
  let D; try { D = JSON.parse(x.d || '{}'); } catch (er) { return; }
  await vapid();
  const IT = x.role === 'b' ? bbItems(D) : classItems(D);
  let ev = await diff('p_' + id, IT);
  const np = Array.isArray(D.np) ? D.np : []; ev = ev.filter(k => !np.includes(k.mod));
  const subs = (await subsFor('pid', id)).filter(s => s.role === x.role);
  if (subs.length) await note({ id: id.slice(0, 6), rol: x.role, kalem: Object.keys(IT).map(k => k + IT[k].length).join(' '), yeni: ev.map(e => e.mod).join(','), abone: subs.length });
  if (!ev.length) return;
  if (subs.length) await note({ id: id.slice(0, 6), rol: x.role, yeni: ev.map(e => e.mod).join(','), abone: subs.length, sonuc: (await deliver(subs, squash(ev), { who: x.role === 'v' ? first(D.name) : '', url: x.role === 'b' ? 'birebir.html' : './', icon: x.role === 'b' ? 'icons/birebir-192.png' : 'icons/icon-192.png', tag: 'sp-' + id.slice(0, 8) })).join(' | ') });
}
async function onBb(id, x) {
  const p = await portalOf(id); let j = {}, D = {}; try { j = JSON.parse(x.j || '{}'); D = JSON.parse((p && p.d) || '{}'); } catch (er) {}
  await vapid(); await toTeacher(id, reqItems(j, first(D.name) || 'Öğrenci'), 'b_', first(D.name));
}
async function onBk(id, x) {
  const p = await portalOf(id); let L = [], D = {}; try { L = JSON.parse(x.j || '[]'); D = JSON.parse((p && p.d) || '{}'); } catch (er) {}
  await vapid(); await toTeacher(id, libItems(L, first(D.name) || 'Öğrenci'), 'k_', first(D.name));
}
// sınıf öğrencisi çalışma programında değişiklik önerdi (planreq/{id}.j.ed) → öğretmene bildirim
async function onPlan(id, x) {
  let j = {}; try { j = JSON.parse(x.j || '{}'); } catch (er) { return; }
  const ed = j.ed && j.ed.at ? j.ed : null, rq = j.rq && j.rq.at ? j.rq : null; if (!ed && !rq) return; // yalnız işaretleme: bildirim yok
  const p = await portalOf(id); let D = {}; try { D = JSON.parse((p && p.d) || '{}'); } catch (er) {}
  const nm = first(D.name) || 'Öğrenci', L = [];
  if (ed) { const n = Object.keys(ed.s || {}).length + (ed.a || []).length; L.push({ k: 'ed|' + ed.at, title: '✎ ' + nm + ' programında değişiklik önerdi', body: n + ' değişiklik' + (ed.n ? ' · “' + String(ed.n).slice(0, 100) + '”' : '') + ' · onaylamak için ✨ Program sekmesine bakın' }); }
  if (rq) L.push({ k: 'rq|' + rq.at, title: '📥 ' + nm + ' çalışma programı talep etti', body: 'Günde ' + (+rq.wd || 0) + ' dk · ' + (+rq.blk || 0) + ' dk bloklar' + (rq.n ? ' · “' + String(rq.n).slice(0, 80) + '”' : '') + ' · Sınıflar › ✨ Program' });
  await vapid(); await toTeacher(id, { oplan: L }, 'pl_', nm);
}
const RUN = { portal: onPortal, bbreq: onBb, bkreq: onBk, planreq: onPlan };

// 1) firebase deploy ile (firebase-functions)
export const bildirimSayfa = onDocumentWritten('portal/{id}', async e => { const x = after(e); if (x) await onPortal(e.params.id, x); });
export const bildirimBirebir = onDocumentWritten('bbreq/{id}', async e => { const x = after(e); if (x) await onBb(e.params.id, x); });
export const bildirimKitap = onDocumentWritten('bkreq/{id}', async e => { const x = after(e); if (x) await onBk(e.params.id, x); });
export const bildirimPlan = onDocumentWritten('planreq/{id}', async e => { const x = after(e); if (x) await onPlan(e.params.id, x); });

// 2) gcloud functions deploy ile (giriş bağlantısı gerektirmez): olay verisini çözmeden,
// yalnız konu satırından (documents/portal/ID) belgeyi bulup güncel hâlini okur
ff.cloudEvent('bildirim', async ce => {
  const m = /documents\/(portal|bbreq|bkreq|planreq)\/([^/]+)$/.exec(String(ce.subject || '')); if (!m) return;
  const snap = await db.collection(m[1]).doc(m[2]).get(); if (!snap.exists) return;
  await RUN[m[1]](m[2], snap.data());
});

// 3) zamanlı hatırlatmalar: Cloud Scheduler 15:00–19:55 arası 5 dakikada bir sp-zaman konusuna ileti yollar
// 15:30–20:00 penceresinde 5 dakikada bir: önce bekleyen (pencere dışında oluşan) bildirimler, sonra zamanlı hatırlatmalar
ff.cloudEvent('zamanli', async () => { await vapid(); const q = await kuyruguBosalt(db, webpush); if (q.q) console.log('kuyruk', JSON.stringify(q)); const z = await zamanli(db); if (z.slots.length) console.log('zamanlı', JSON.stringify(z)); });

// 4) Pusula Kütüphanesi özeti: Cloud Scheduler dakikada bir sp-kutup konusuna ileti yollar.
// Kalabalık salonlarda (okulun tamamı) her cihaz bütün katılımcıları okumasın diye tek bir özet belgesi yazılır:
// kroom/{oda}/s/now = { n: toplam, w: çalışan, mo: molada, tt: bugünkü toplam dk, p: döndürülerek gösterilecek en çok 60 kişi, rx: son tepkiler }
const pick = (j, li, at) => ({ li, at, n: String(j.n || '').slice(0, 24), av: j.av || null, ds: j.ds || '', kn: String(j.kn || '').slice(0, 40), st: +j.st || 0, du: +j.du || 40, mo: j.mo ? 1 : 0, ms: +j.ms || 0, mb: +j.mb || 0, dr: j.dr || '', tt: +j.tt || 0, tv: /^t[0-5]$/.test(j.tv || '') ? j.tv : '' });
function pkOpenSt(op,now){now=now||Date.now();var L=new Date(now+3*3600e3),dw=(L.getUTCDay()+6)%7+1,mn=L.getUTCHours()*60+L.getUTCMinutes(),hm=function(s){var p=String(s||'').split(':');return (+p[0]||0)*60+(+p[1]||0)},f=function(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},DN=['','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
  if(!op||!op.m||op.m==='on')return {o:1,t:''};if(op.m==='off')return {o:0,t:'Öğretmen salonu kapattı'};
  /* op.s: birbirinden bağımsız zamanlayıcılar [{d:[günler],w:[[baş,bit]]}]; eski kayıtta yalnız op.d + op.w */
  var SS=op.s&&op.s.length?op.s:[{d:op.d,w:op.w}],G=function(dd){var a=[];SS.forEach(function(s){if((s.d||[]).indexOf(dd)>=0)(s.w||[]).forEach(function(x){var b=hm(x[0]),e=hm(x[1]);if(e>b)a.push([b,e])})});a.sort(function(x,y){return x[0]-y[0]});var r=[];a.forEach(function(x){var l=r[r.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else r.push(x)});return r},T=G(dw);
  for(var i=0;i<T.length;i++)if(mn>=T[i][0]&&mn<T[i][1])return {o:1,t:'Kapanış '+f(T[i][1])};
  for(var k=0;k<8;k++){var dd=(dw-1+k)%7+1,st=G(dd).map(function(x){return x[0]}).filter(function(s){return k>0||s>mn})[0];if(st!=null)return {o:0,t:'Açılış: '+(k===0?'bugün':k===1?'yarın':DN[dd])+' '+f(st)}}
  return {o:0,t:'Açılış saati belirlenmedi'}}
// Öğrenci başına günlük süre özeti: kroom/{oda}/h/{giriş kimliği} = { d: { 'yyyy-mm-dd': { m: dakika, s: { ders: dakika } } }, at }
// Kimlik gizlidir (yalnız öğrencinin ve velisinin kendi sayfası bilir); eşleme x/map belgesinde durur (yalnız öğretmen yazar/okur).
// Maliyet için 10 dakikada bir ve yalnız son 11 dakikada salonda olanlar yazılır.
async function ozetYaz(R, now) {
  const IST = new Date(now + 3 * 3600e3), mn = IST.getUTCHours() * 60 + IST.getUTCMinutes(); if (mn % 10 !== 0 && mn !== 1439) return;
  try {
    const dk = IST.toISOString().slice(0, 10), g = (await R.collection('g').doc(dk).get()).data(); if (!g || !g.m || !g.v) return;
    const son = Object.keys(g.m).filter(li => li !== 'koc' && li.charAt(0) !== 'g' && mn - (+String(g.v[li] || '').split('-').pop() || -999) <= 11); if (!son.length) return;
    const x = (await R.collection('x').doc('map').get()).data(); let M = {}; try { M = JSON.parse(x && x.j || '{}'); } catch (e) {}
    const W = []; son.forEach(li => (M[li] || []).forEach(pid => { if (/^[a-f0-9]{16,128}$/.test(pid)) W.push([pid, { d: { [dk]: { m: +g.m[li] || 0, s: (g.s || {})[li] || {} } }, at: now }]); }));
    for (let i = 0; i < W.length; i += 400) { const b = db.batch(); W.slice(i, i + 400).forEach(w => b.set(R.collection('h').doc(w[0]), w[1], { merge: true })); await b.commit(); }
  } catch (e) { console.warn('özet', e && e.message); }
}
// "Hâlâ burada mısın?" kaydı: g/{gün}.hb[li] = "soruldu,yanıt,durma,son durma dakikası" (öğrenci sayfası varlık kaydıyla bildirir)
async function hbYaz(R, docs, now) {
  const H = {}; docs.forEach(d => { try { const h = String(JSON.parse(d.data().j || '{}').hb || ''); if (d.id !== 'koc' && /^\d{1,3},\d{1,3},\d{1,3},\d{0,4}$/.test(h)) H[d.id] = h; } catch (e) {} });
  if (!Object.keys(H).length) return;
  try {
    const gref = R.collection('g').doc(new Date(now + 3 * 3600e3).toISOString().slice(0, 10)), h0 = ((await gref.get()).data() || {}).hb || {};
    Object.keys(H).forEach(li => { if (h0[li] === H[li]) delete H[li]; });
    if (Object.keys(H).length) await gref.set({ hb: H }, { merge: true });
  } catch (e) { console.warn('hb', e && e.message); }
}
async function kutupOzet() {
  const now = Date.now(), rooms = await db.collection('kroom').get(), out = [];
  for (const r of rooms.docs) {
    if (r.data().pub === undefined) continue; // yalnız Pusula Kütüphanesi odaları (BireBir odası küçük, gerek yok)
    const R = r.ref;
    let op = null; try { op = JSON.parse(r.data().j || '{}').op || null; } catch (e) {}
    if (!pkOpenSt(op, now).o) { // salon kapalı (elle ya da zamanlayıcı): içeridekiler çıkarılır, sayaç işlemez
      const all = await R.collection('u').limit(450).get(); await hbYaz(R, all.docs, now);
      if (!all.empty) { const b = db.batch(); all.docs.forEach(d => b.delete(d.ref)); await b.commit(); }
      const s0 = await R.collection('s').doc('now').get();
      if (!s0.exists || JSON.parse(s0.data().j || '{}').n || (JSON.parse(s0.data().j || '{}').p || []).length) await R.collection('s').doc('now').set({ j: JSON.stringify({ n: 0, w: 0, mo: 0, tt: 0, p: [], rx: [], at: now, cl: 1 }), at: now });
      await ozetYaz(R, now); out.push(r.id.slice(0, 4) + ':kapalı'); continue;
    }
    // son 6 dk: 150 sn'den yeni olanlar salonda; daha eskiler yalnız "yanıt gelmedi, durdu" kaydı için okunur
    const us6 = await R.collection('u').where('at', '>', now - 360000).get(); await hbYaz(R, us6.docs, now);
    const usD = us6.docs.filter(d => +d.data().at > now - 150000), us = { docs: usD, empty: !usD.length };
    const old = await R.collection('u').where('at', '<', now - 15 * 60000).limit(400).get(); // kopmuş eski kayıtlar
    if (!old.empty) { const b = db.batch(); old.docs.forEach(d => b.delete(d.ref)); await b.commit(); }
    const sref = R.collection('s').doc('now');
    if (us.empty) { await ozetYaz(R, now); const s = await sref.get(); if (s.exists && JSON.parse(s.data().j || '{}').n) await sref.set({ j: JSON.stringify({ n: 0, w: 0, mo: 0, tt: 0, p: [], rx: [], at: now }), at: now }); continue; }
    const P0 = us.docs.map(d => { let j = {}; try { j = JSON.parse(d.data().j || '{}'); } catch (e) {} return pick(j, d.id, +d.data().at || 0); });
    const TT = P0.find(p => p.li === 'koc'), P = P0.filter(p => p.li !== 'koc');
    // 25+ dk lig puanı için günlük dakika sayacı (İstanbul günü); misafir (g…) ve molada olanlar sayılmaz
    const cnt = P.filter(p => !p.mo && p.li.charAt(0) !== 'g' && now - p.at < 150000);
    // günlük kayıt: dakika sayacı (25+ dk puanı) + giriş/çıkış aralıkları v[li] = "giriş-çıkış,…" (İstanbul günü, gün içi dakika)
    const IST = new Date(now + 3 * 3600e3), dk = IST.toISOString().slice(0, 10), mn = IST.getUTCHours() * 60 + IST.getUTCMinutes();
    const gref = R.collection('g').doc(dk), upd = {};
    if (cnt.length) { const m = {}, s = {}; cnt.forEach(p => { m[p.li] = admin.firestore.FieldValue.increment(1); s[p.li] = { [/^[a-z]{2,4}$/.test(p.ds) ? p.ds : 'dig']: admin.firestore.FieldValue.increment(1) }; }); upd.m = m; upd.s = s; upd.ec = 1;
      // lig puanı 22.00'ye kadar sayılır: e[li] = 22.00'den önceki çalışma dakikası (m ve veli özeti bütün süreyi tutar); ec = bu sayaç çalışıyor
      if (mn < 1320) { const e = {}; cnt.forEach(p => { e[p.li] = admin.firestore.FieldValue.increment(1); }); upd.e = e; } }
    try {
      const gd = (await gref.get()).data() || {}, V0 = gd.v || {}, V = {}, NM = {};
      P.filter(p => now - p.at < 150000).forEach(p => {
        const a = String(V0[p.li] || '').split(',').filter(Boolean), l = a.length ? a[a.length - 1].split('-').map(Number) : null;
        if (l && l.length === 2 && mn >= l[1] && mn - l[1] <= 3) { if (l[1] === mn) return; a[a.length - 1] = l[0] + '-' + mn; }
        else { if (a.length >= 20) a.shift(); a.push(mn + '-' + mn); }
        V[p.li] = a.join(',');
        if (p.li.charAt(0) === 'g' && p.n && (gd.nm || {})[p.li] !== p.n) NM[p.li] = p.n;
      });
      if (Object.keys(V).length) upd.v = V;
      if (Object.keys(NM).length) upd.nm = NM;
    } catch (e) { console.warn('kayıt', e && e.message); }
    if (Object.keys(upd).length) await gref.set(upd, { merge: true });
    await ozetYaz(R, now);
    // 3 günden eski giriş/çıkış kayıtları silinir (dakika sayacı kalır); saatte bir
    if (IST.getUTCMinutes() === 7) { const od = new Date(now + 3 * 3600e3 - 4 * 864e5).toISOString().slice(0, 10); await R.collection('g').doc(od).update({ v: admin.firestore.FieldValue.delete(), nm: admin.firestore.FieldValue.delete(), hb: admin.firestore.FieldValue.delete() }).catch(() => {}); }
    const W = P.filter(p => !p.mo), M = P.filter(p => p.mo);
    const sh = a => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
    const sample = (TT ? [TT] : []).concat(sh(W.slice()).slice(0, 52), sh(M.slice()).slice(0, 8));
    const rx = await R.collection('rx').where('at', '>', now - 180000).get();
    const rxl = rx.docs.map(d => { const p = d.id.split('_'); return { f: p[0], to: p[1], k: d.data().k, at: +d.data().at || 0 }; }).filter(x => x.to).sort((a, b) => b.at - a.at).slice(0, 40);
    const rold = await R.collection('rx').where('at', '<', now - 6 * 3600e3).limit(400).get();
    if (!rold.empty) { const b = db.batch(); rold.docs.forEach(d => b.delete(d.ref)); await b.commit(); }
    await sref.set({ j: JSON.stringify({ n: P.length, w: W.length, mo: M.length, tt: Math.round(P.reduce((a, p) => a + p.tt, 0)), p: sample, rx: rxl, at: now }), at: now });
    out.push(r.id.slice(0, 4) + ':' + P.length);
  }
  if (out.length) console.log('kütüphane', out.join(' '));
}
ff.cloudEvent('kutupOzet', async () => { await kutupOzet(); });

// 5) Shopier Otomatik Sipariş Bildirimi: ödeme yapan öğretmenin üyelik süresini uzatır (functions/shopier.mjs)
ff.http('shopierOsb', async (req, res) => { try { await shopierOsb(req, res, admin, db); } catch (e) { console.error('shopier', e); res.status(500).send('error'); } });
