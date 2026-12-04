// Geçici tanı: yalnız sayı/zaman yazar (isim, içerik, adres yok)
import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), now = Date.now(), iso = t => t ? new Date(+t).toISOString().slice(5, 19) : '-';
const S = await db.collection('push').get(); const by = {};
S.docs.forEach(d => { const x = d.data(); const k = x.role + (x.q ? '/sessiz' : ''); by[k] = (by[k] || 0) + 1; });
console.log('ABONE', JSON.stringify(by), 'toplam', S.size);
S.docs.map(d => d.data()).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 8).forEach(x => console.log('ABONE-SON', x.role, iso(x.at), 'pid', String(x.pid || '').slice(0, 6), 'off', x.off || '', 'tur', /apple/.test(x.s || '') ? 'apple' : /fcm|google/.test(x.s || '') ? 'google' : /mozilla/.test(x.s || '') ? 'mozilla' : '?'));
const P = await db.collection('portal').orderBy('at', 'desc').limit(5).get();
P.docs.forEach(d => console.log('PORTAL-SON', d.id.slice(0, 6), d.data().role, iso(d.data().at)));
const T = await db.collection('pushst').get();
T.docs.map(d => [d.id, d.data().at]).sort((a, b) => (b[1] || 0) - (a[1] || 0)).slice(0, 6).forEach(([id, at]) => console.log('PUSHST-SON', id.slice(0, 8), iso(at)));
const m = (await db.collection('pushst').doc('_meta').get()).data() || {}; console.log('CRON-SON', iso(m.t), 'şimdi', iso(now));
