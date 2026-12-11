// Sınıf Pusulası · bildirim saat penceresi
// Bildirimler yalnız Türkiye saatiyle 15:30–20:00 arasında cihazlara gider.
// Bu saatlerin dışında oluşan anlık bildirimler pushq/{abonelik} belgesinde bekletilir ve
// pencere açılınca (15:30'dan itibaren ilk zamanlayıcı çalışmasında) tek bildirimde toplu gönderilir.
// functions/pencere.mjs ile tools/push/pencere.mjs aynıdır.
export const PENCERE = [15 * 60 + 30, 20 * 60];
const TZ = 3 * 3600e3;
export const dakika = (t = Date.now()) => { const L = new Date(t + TZ); return L.getUTCHours() * 60 + L.getUTCMinutes(); };
export const acik = (t = Date.now()) => { const m = dakika(t); return m >= PENCERE[0] && m < PENCERE[1]; };

// pencere dışında: gönderilecek bildirimi aboneliğin kuyruğuna ekle (en çok 30)
export async function kuyruga(db, sub, p) {
  const ref = db.collection('pushq').doc(sub._id);
  await db.runTransaction(async tx => {
    const x = await tx.get(ref); let L = [];
    try { L = x.exists ? JSON.parse(x.data().j || '[]') : []; } catch (e) {}
    L.push({ title: p.title, body: p.body, url: p.url, icon: p.icon, tag: p.tag });
    tx.set(ref, { j: JSON.stringify(L.slice(-30)), at: Date.now() });
  });
}

// pencere açıkken: bekleyenleri gönder (her kuyruk işlem içinde alınıp silinir → iki gönderici aynı anda çalışsa da bir kez gider)
export async function kuyruguBosalt(db, webpush) {
  if (!acik()) return { q: 0 };
  const Q = await db.collection('pushq').get(); let n = 0, gone = 0;
  for (const d of Q.docs) {
    const L = await db.runTransaction(async tx => {
      const x = await tx.get(d.ref); if (!x.exists) return [];
      tx.delete(d.ref); try { return JSON.parse(x.data().j || '[]'); } catch (e) { return []; }
    });
    if (!L.length) continue;
    const sd = await db.collection('push').doc(d.id).get(); if (!sd.exists) continue;
    const son = L[L.length - 1];
    const p = L.length === 1 ? son : {
      title: '🔔 ' + L.length + ' yeni bildirim',
      body: L.slice(-4).map(x => (x.title + (x.body ? ' — ' + String(x.body).split('\n')[0] : '')).slice(0, 90)).join('\n') + (L.length > 4 ? '\n+' + (L.length - 4) + ' daha' : ''),
      url: son.url, icon: son.icon, tag: 'sp-q-' + d.id.slice(0, 8)
    };
    try { await webpush.sendNotification(JSON.parse(sd.data().s), JSON.stringify(p), { TTL: 4 * 3600, urgency: 'high' }); n++; }
    catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { await sd.ref.delete().catch(() => {}); gone++; } else console.warn('kuyruk gönderilemedi', e && e.statusCode); }
  }
  return { q: n, gone };
}
