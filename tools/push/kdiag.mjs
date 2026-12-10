// Geçici tanı: Pusula Kütüphanesi işlevi ve kuralları canlı mı (yalnız sayı/zaman)
import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), now = Date.now(), ago = t => t ? Math.round((now - t) / 1000) + ' sn önce' : '-';
const rs = await admin.securityRules().getFirestoreRuleset();
const src = rs.source.map(f => f.content).join('\n');
console.log('kurallar yayın:', rs.createTime, '| g/ kuralı:', src.includes('match /g/{d}'), '| s/ kuralı:', src.includes('match /s/{d}'));
const day = new Date(now + 3 * 3600e3).toISOString().slice(0, 10);
const rooms = await db.collection('kroom').get(); let k = 0;
for (const r of rooms.docs) {
  if (r.data().pub === undefined) continue; k++;
  const s = await r.ref.collection('s').doc('now').get();
  let n = '-'; try { n = JSON.parse(s.data().j).n; } catch (e) {}
  const g = await r.ref.collection('g').doc(day).get(), m = g.exists ? (g.data().m || {}) : {};
  const v = Object.values(m).map(Number);
  let op = null; try { op = JSON.parse(r.data().j || '{}').op || null; } catch (e) {}
  console.log('oda', k, 'açılış modu', op ? op.m : 'on (varsayılan)', '| özet kapalı işareti', s.exists ? !!JSON.parse(s.data().j || '{}').cl : '-');
  const koc = await r.ref.collection('u').doc('koc').get();
  console.log('oda', k, '| özet', s.exists ? ago(s.data().at) : 'YOK', 'kişi', n, '| bugün sayaç', g.exists ? v.length + ' kişi, 25+ dk: ' + v.filter(x => x >= 25).length + ', en çok ' + Math.max(0, ...v) + ' dk' : 'YOK', '| öğretmen salonda', koc.exists ? ago(koc.data().at) : 'hayır');
}
console.log('kütüphane odası', k);
