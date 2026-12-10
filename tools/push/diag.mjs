// Geçici tanı: öğrenci kitaplıkları (yalnız sayı/zaman)
import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), iso = t => t ? new Date(+t + 3 * 3600e3).toISOString().slice(0, 16) : '-';
const c = (await db.collection('data').doc('users').listCollections()).find(x => x.id.startsWith(process.env.UIDP));
const rd = async id => { const d = (await c.doc(id).get()).data(); if (!d) return null; if (d.data) return JSON.parse(d.data); let s = ''; for (let i = 0; i < (d.parts || 0); i++) s += ((await c.doc(id + '__' + (d.v ? d.v + '_' : '') + i).get()).data() || {}).t || ''; return JSON.parse(s); };
const S = await rd('main'); const P = S.portal || {}, SB = S.sbk || {};
const sids = Object.keys(P); let i = 0, sum = { o: 0, bk: 0, bkVar: 0, eksik: 0 };
console.log('ana kayıt', iso(S._sync && S._sync.at), 'portal öğrenci', sids.length, 'sbk', Object.keys(SB).length);
const stuCls = {}; (S.classes || []).forEach((k, ci) => (k.students || []).forEach(s => stuCls[s.id] = ci));
for (const sid of sids) {
  const e = P[sid]; i++; if (!e || !e.o || !e.o.id) continue; sum.o++;
  const pd = await db.collection('portal').doc(e.o.id).get();
  const b = await db.collection('bkreq').doc(e.o.id).get();
  let n = 0, at = 0; if (b.exists) { sum.bk++; try { n = JSON.parse(b.data().j || '[]').length; } catch (x) { n = -1; } at = b.data().at; }
  const tn = SB[sid] ? (SB[sid].b || []).length : 0, tat = SB[sid] ? SB[sid].at : 0;
  if (b.exists && n > 0) sum.bkVar++;
  if (b.exists && (n !== tn || at !== tat)) { sum.eksik++; console.log('FARK #' + i, 'sınıf', stuCls[sid], 'portal', pd.exists ? pd.data().role : 'YOK', 'öğrenci kitap', n, iso(at), '| öğretmende', tn, iso(tat)); }
  else if (!pd.exists) console.log('PORTAL YOK #' + i, 'sınıf', stuCls[sid]);
}
console.log('özet', JSON.stringify(sum));
