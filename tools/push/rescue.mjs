// Tek seferlik kurtarma: ana belgenin üstüne küçük (boş) bir kayıt yazıldığında eski büyük kayıt
// main__0..n parçalarında kalır. Bu betik parçaları birleştirir, güncel kayıtla birleştirip geri yazar.
// Yalnız sayı yazdırır; içerik yazdırmaz. DRY=1 iken hiçbir şey yazmaz.
import admin from 'firebase-admin';
import { merge3, m3n } from './m3.mjs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), DRY = process.env.DRY === '1', PRE = process.env.UIDP;
const cols = await db.collection('data').doc('users').listCollections();
const c = cols.find(x => x.id.startsWith(PRE)); if (!c) { console.log('hesap yok'); process.exit(1); }
const noSync = o => { const r = {}; Object.keys(o || {}).forEach(k => { if (k !== '_sync') r[k] = o[k]; }); return r; };
const cnt = S => ({ sinif: (S.classes || []).length, ogr: (S.classes || []).reduce((a, k) => a + (k.students || []).length, 0), kayit: (S.lists || []).length, sinav: (S.exams || []).length, bbOgr: ((S.bb && S.bb.st) || []).length, sync: S._sync ? new Date(S._sync.at).toISOString() : '-' });
const parts = []; for (let i = 0; i < 20; i++) { const p = await c.doc('main__' + i).get(); if (!p.exists) break; parts.push(p.data().t || ''); }
const old = JSON.parse(parts.join('')); console.log('eski (parçalar)', parts.length, JSON.stringify(cnt(old)));
const m = await c.doc('main').get(), md = m.data(); let cur = {};
if (md.data) cur = JSON.parse(md.data); console.log('güncel ana', md.parts ? 'parcali' : 'tek', JSON.stringify(cnt(cur)));
const M = merge3(undefined, noSync(old), noSync(cur)); const now = Date.now();
M._sync = { at: now, dev: 'kurtar', w: 'kurtar.' + now.toString(36) };
console.log('birleşik', JSON.stringify(cnt(M)));
if (DRY) { console.log('DRY: yazılmadı'); process.exit(0); }
const js = JSON.stringify(M), PART = 400000, n = Math.ceil(js.length / PART);
// önce kurtarılan eski veriyi ayrı bir yedeğe koy
for (let i = 0; i < parts.length; i++) await c.doc('kurtar_eski__' + i).set({ t: parts[i] });
await c.doc('kurtar_eski').set({ parts: parts.length, at: now });
for (let i = 0; i < n; i++) await c.doc('main__' + i).set({ t: js.slice(i * PART, (i + 1) * PART) });
await c.doc('main').set({ parts: n, at: now });
console.log('yazıldı', n, 'parça', js.length);
