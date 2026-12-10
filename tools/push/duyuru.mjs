// Tek seferlik duyuru bildirimi (10 Aralık 2026: Oyun Ligi + Kütüphane). Yalnız sayı yazdırır.
import admin from 'firebase-admin';
import webpush from 'web-push';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const v = (await db.collection('pushst').doc('_vapid').get()).data();
webpush.setVapidDetails('mailto:sinifppusulasi@gmail.com', v.pub, v.priv);
let U = [], tok; do { const r = await admin.auth().listUsers(1000, tok); U = U.concat(r.users); tok = r.pageToken; } while (tok);
const me = U.filter(u => /^tanerhocca/i.test(u.email || ''));
if (me.length !== 1) { console.log('öğretmen hesabı bulunamadı:', me.length); process.exit(1); }
const OW = me[0].uid;
const T = {
  o: { title: '🧠 Oyun Ligi başladı!', body: 'Oyunlar sekmesinde bu haftanın oyunu Hafıza Kartları. 3 hakkın var, en iyiler Perşembe sabahı ana sayfada! 📚 Kütüphanede yeni Odak modu: ekranda yalnız süren ve saat kalır. 25 dakika ve üstü çalışana +1 lig puanı! 🌟', url: './', icon: 'icons/icon-192.png' },
  v: { title: "Sınıf Pusulası'nda yenilikler", body: "Çocuğunuz artık Oyunlar sekmesinde haftalık zekâ oyunu liginde yarışabilir (haftada 3 hak). Pusula Kütüphanesi'ne dikkat dağıtmayan Odak modu eklendi. Kütüphanede 25 dakika ve üzeri çalışan öğrenci +1 lig puanı kazanır. Siz de oyunlarda antrenman yapabilirsiniz.", url: './', icon: 'icons/icon-192.png' },
  b: { title: '🧠 Oyun Ligi başladı!', body: "Oyun sekmesinde bu haftanın oyunu Hafıza Kartları. 3 hakkın var, en iyiler Perşembe sabahı ana sayfada! 📚 BireBir Kütüphanesi'nde yeni Odak modu: ekranda yalnız süren ve saat kalır. 🌟", url: 'birebir.html', icon: 'icons/birebir-192.png' }
};
const subs = await db.collection('push').get(), PD = new Map(), c = { o: 0, v: 0, b: 0, sessiz: 0, baska: 0, hata: 0, silinen: 0 }, done = new Set();
for (const d of subs.docs) {
  const s = d.data(); if (!T[s.role] || !s.pid) continue;
  if (!PD.has(s.pid)) { const p = await db.collection('portal').doc(s.pid).get(); PD.set(s.pid, p.exists ? p.data() : null); }
  const p = PD.get(s.pid); if (!p || p.owner !== OW) { c.baska++; continue; }
  if (s.q) { c.sessiz++; continue; }
  const key = s.s; if (done.has(key)) continue; done.add(key);
  const t = T[s.role];
  try { await webpush.sendNotification(JSON.parse(s.s), JSON.stringify({ title: t.title, body: t.body, url: t.url, icon: t.icon, tag: 'sp-duyuru-1210' }), { TTL: 12 * 3600, urgency: 'normal' }); c[s.role]++; }
  catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { await d.ref.delete().catch(() => {}); c.silinen++; } else c.hata++; }
}
console.log('gönderildi → öğrenci', c.o, '| veli', c.v, '| BireBir', c.b, '| sessiz saat seçili (atlandı)', c.sessiz, '| geçersiz abonelik', c.silinen, '| hata', c.hata, '| başka öğretmen', c.baska);
