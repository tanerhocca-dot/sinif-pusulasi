// Tek seferlik duyuru: 11 Aralık 2026 09:30 (TSİ) tüm öğrenci cihazlarına Oyun Ligi + Kütüphane bildirimi.
// Veliler bildirimi uygulama içinde (ilk girişte) görür; onlara anlık bildirim gitmez. Yalnız sayı yazdırır.
import admin from 'firebase-admin';
import webpush from 'web-push';
const TARGET = Date.parse('2026-12-11T06:30:00Z'); // 09:30 TSİ
if (Date.now() > Date.parse('2026-12-11T12:00:00Z') || Date.now() < Date.parse('2026-12-11T00:00:00Z')) { console.log('tarih dışı, gönderilmedi'); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const wait = TARGET - Date.now(); if (wait > 0) { console.log('bekleniyor (dk):', Math.round(wait / 60000)); await new Promise(r => setTimeout(r, wait)); }
const lock = db.collection('pushst').doc('duyuru_1211');
if ((await lock.get()).exists) { console.log('zaten gönderilmiş'); process.exit(0); }
await lock.set({ at: Date.now() });
const v = (await db.collection('pushst').doc('_vapid').get()).data();
webpush.setVapidDetails('mailto:sinifppusulasi@gmail.com', v.pub, v.priv);
let U = [], tok; do { const r = await admin.auth().listUsers(1000, tok); U = U.concat(r.users); tok = r.pageToken; } while (tok);
const me = U.filter(u => /^tanerhocca/i.test(u.email || ''));
if (me.length !== 1) { console.log('öğretmen hesabı bulunamadı:', me.length); process.exit(1); }
const OW = me[0].uid;
const T = {
  o: { title: '🧠 Oyun Ligi başladı!', body: 'Oyunlar sekmesinde bu haftanın oyunu Hafıza Kartları. 3 hakkın var, en iyiler Perşembe sabahı ana sayfada! 📚 Kütüphanede yeni Odak modu: ekranda yalnız süren ve saat kalır. 25 dakika ve üstü çalışana +1 lig puanı! 🌟', url: './', icon: 'icons/icon-192.png' },
  b: { title: '🧠 Oyun Ligi başladı!', body: "Oyun sekmesinde bu haftanın oyunu Hafıza Kartları. 3 hakkın var, en iyiler Perşembe sabahı ana sayfada! 📚 BireBir Kütüphanesi'nde yeni Odak modu: ekranda yalnız süren ve saat kalır. 🌟", url: 'birebir.html', icon: 'icons/birebir-192.png' }
};
const subs = await db.collection('push').get(), PD = new Map(), c = { o: 0, b: 0, veliAtlandi: 0, hata: 0, silinen: 0 }, done = new Set();
for (const d of subs.docs) {
  const s = d.data(); if (!s.pid || !(s.role === 'o' || s.role === 'b' || s.role === 'v')) continue;
  if (!PD.has(s.pid)) { const p = await db.collection('portal').doc(s.pid).get(); PD.set(s.pid, p.exists ? p.data() : null); }
  const p = PD.get(s.pid); if (!p || p.owner !== OW) continue;
  let par = false; if (s.role === 'b') { try { par = !!JSON.parse(p.d || '{}').par; } catch (e) {} }
  if (s.role === 'v' || par) { c.veliAtlandi++; continue; }
  if (done.has(s.s)) continue; done.add(s.s);
  const t = T[s.role];
  try { await webpush.sendNotification(JSON.parse(s.s), JSON.stringify({ title: t.title, body: t.body, url: t.url, icon: t.icon, tag: 'sp-duyuru-1210' }), { TTL: 12 * 3600, urgency: 'high' }); c[s.role]++; }
  catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { await d.ref.delete().catch(() => {}); c.silinen++; } else c.hata++; }
}
console.log('gönderildi → Pusula öğrenci', c.o, '| BireBir öğrenci', c.b, '| veli (uygulama içinde görecek)', c.veliAtlandi, '| geçersiz abonelik', c.silinen, '| hata', c.hata);
