// Geçici tanı: yalnız sayısal/zaman bilgisi yazar (isim, içerik yok)
import admin from 'firebase-admin';
import fs from 'node:fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const cfg = fs.readFileSync('../../config.js', 'utf8'); const am = (cfg.match(/SP_ADMIN\s*=\s*['"]([^'"]+)/) || [])[1] || '';
const ADM = am.toLowerCase().split(/[,;\s]+/).filter(Boolean);
const P = await db.collection('portal').get(); const own = {};
P.docs.forEach(d => { const x = d.data(); const o = x.owner || '?'; own[o] = own[o] || { n: 0, at: 0, sz: 0 }; own[o].n++; own[o].at = Math.max(own[o].at, +x.at || 0); own[o].sz += (x.d || '').length; });
const cols = await db.collection('data').doc('users').listCollections();
for (const c of cols) {
  const acc = await db.collection('accounts').doc(c.id).get(); let adm = false;
  try { const u = await admin.auth().getUser(c.id); adm = ADM.includes(String(u.email || '').toLowerCase()); } catch (e) {}
  const all = await c.get(); const ids = all.docs.map(d => d.id + ':' + JSON.stringify(d.data()).length);
  const m = await c.doc('main').get(); let keys = '';
  if (m.exists) { try { const S = JSON.parse(m.data().data || '{}'); keys = Object.keys(S).map(k => k + '=' + JSON.stringify(S[k]).length).join(' '); } catch (e) { keys = 'parca/parse'; } }
  const o = own[c.id] || { n: 0 };
  console.log('U', c.id.slice(0, 4), 'admin', adm, 'hesap', acc.exists ? acc.data().status : '-', '| belgeler', ids.join(' '), '| portal', o.n, o.at ? new Date(o.at).toISOString() : '', o.sz || 0);
  console.log('K', c.id.slice(0, 4), keys);
}
