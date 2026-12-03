// Geçici tanı: yalnız sayısal/zaman bilgisi yazar (isim, içerik yok)
import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const cols = await db.collection('data').doc('users').listCollections();
for (const c of cols) {
  const m = await c.doc('main').get(); if (!m.exists) continue;
  let d = m.data(), txt = d.data || '';
  if (d.parts) { txt = ''; for (let i = 0; i < d.parts; i++) { const p = await c.doc('main__' + i).get(); txt += (p.exists && p.data().t) || ''; } }
  let S = null; try { S = JSON.parse(txt); } catch (e) { console.log(c.id.slice(0, 4), 'parse hatası', txt.length); continue; }
  const L = S.lists || [], sy = S._sync || null;
  const maxDate = L.map(l => l.date || '').sort().pop(), maxCr = Math.max(0, ...L.map(l => +l.cr || 0));
  console.log(c.id.slice(0, 4), 'boyut', txt.length, 'parca', d.parts || 0, 'upd', m.updateTime.toDate().toISOString(), 'sync', sy ? new Date(sy.at).toISOString() + ' dev ' + String(sy.dev).slice(0, 4) : 'YOK(eski istemci)', 'sinif', (S.classes || []).length, 'liste', L.length, 'sonTarih', maxDate, 'sonCr', maxCr ? new Date(maxCr).toISOString() : '-');
  const byDay = {}; L.forEach(l => { const k = (l.date || '').slice(0, 10); byDay[k] = (byDay[k] || 0) + 1; });
  console.log('   son günler', Object.keys(byDay).sort().slice(-6).map(k => k + ':' + byDay[k]).join(' '));
}
