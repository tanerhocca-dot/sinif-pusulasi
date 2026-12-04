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
import { h, first, classItems, bbItems, reqItems, libItems, squash } from './lib.mjs';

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
const RUN = { portal: onPortal, bbreq: onBb, bkreq: onBk };

// 1) firebase deploy ile (firebase-functions)
export const bildirimSayfa = onDocumentWritten('portal/{id}', async e => { const x = after(e); if (x) await onPortal(e.params.id, x); });
export const bildirimBirebir = onDocumentWritten('bbreq/{id}', async e => { const x = after(e); if (x) await onBb(e.params.id, x); });
export const bildirimKitap = onDocumentWritten('bkreq/{id}', async e => { const x = after(e); if (x) await onBk(e.params.id, x); });

// 2) gcloud functions deploy ile (giriş bağlantısı gerektirmez): olay verisini çözmeden,
// yalnız konu satırından (documents/portal/ID) belgeyi bulup güncel hâlini okur
ff.cloudEvent('bildirim', async ce => {
  const m = /documents\/(portal|bbreq|bkreq)\/([^/]+)$/.exec(String(ce.subject || '')); if (!m) return;
  const snap = await db.collection(m[1]).doc(m[2]).get(); if (!snap.exists) return;
  await RUN[m[1]](m[2], snap.data());
});

// 3) zamanlı hatırlatmalar: Cloud Scheduler 5 dakikada bir sp-zaman konusuna ileti yollar
ff.cloudEvent('zamanli', async () => { await vapid(); const z = await zamanli(db); if (z.slots.length) console.log('zamanlı', JSON.stringify(z)); });
