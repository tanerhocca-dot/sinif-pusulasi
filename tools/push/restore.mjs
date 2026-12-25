// Tek seferlik geri yükleme: en yeni günlük yedek (bakN) + güncel ana kayıt birleştirilir, parçalar TEK atomik yazımla yazılır.
// Yalnız sayı yazdırır. DRY=1 iken yazmaz.
import admin from 'firebase-admin';
import { merge3 } from './m3.mjs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), DRY = process.env.DRY === '1', PRE = process.env.UIDP, iso = t => t ? new Date(+t).toISOString().slice(0, 19) : '-';
const cols = await db.collection('data').doc('users').listCollections();
const c = cols.find(x => x.id.startsWith(PRE)); if (!c) { console.log('hesap yok'); process.exit(1); }
const cnt = S => ({ sinif: (S.classes || []).length, ogr: (S.classes || []).reduce((a, k) => a + (k.students || []).length, 0), kayit: (S.lists || []).length, sinav: (S.exams || []).length, bbOgr: ((S.bb && S.bb.st) || []).length, sync: S._sync ? iso(S._sync.at) : '-' });
const noSync = o => { const r = {}; Object.keys(o || {}).forEach(k => { if (k !== '_sync') r[k] = o[k]; }); return r; };
const rd = async id => { const d = (await c.doc(id).get()).data(); if (!d) return null; if (d.data) return JSON.parse(d.data); let s = ''; for (let i = 0; i < (d.parts || 0); i++) s += ((await c.doc(id + '__' + (d.v ? d.v + '_' : '') + i).get()).data() || {}).t || ''; return JSON.parse(s); }; /* sürüm adlı parçalar (v) okunur; uygulama artık eski adlı parçaları yazmıyor */
let best = null, bid = '';
for (let i = 0; i < 7; i++) { try { const x = await rd('bak' + i); if (x && (!best || (x._sync?.at || 0) > (best._sync?.at || 0))) { best = x; bid = 'bak' + i; } } catch (e) {} }
console.log('yedek', bid, JSON.stringify(cnt(best)));
let cur = {}; try { cur = await rd('main') || {}; } catch (e) { console.log('ana okunamadı'); }
console.log('güncel', JSON.stringify(cnt(cur)));
const M = process.env.ONLY === '1' ? noSync(best) : merge3(undefined, noSync(best), noSync(cur)); const now = Date.now();
M._sync = { at: now, dev: 'geri', w: 'geri.' + now.toString(36) };
console.log('birleşik', JSON.stringify(cnt(M)));
if (DRY) { console.log('DRY: yazılmadı'); process.exit(0); }
const js = JSON.stringify(M), PART = 400000, n = Math.ceil(js.length / PART), b = db.batch();
for (let i = 0; i < n; i++) b.set(c.doc('main__' + i), { t: js.slice(i * PART, (i + 1) * PART) });
b.set(c.doc('main'), { parts: n, at: now });
await b.commit();
console.log('yazıldı', n, 'parça', js.length);
