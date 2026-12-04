// Geçici tanı: yalnız sayı/zaman yazar (isim, içerik, adres yok)
import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), now = Date.now(), iso = t => t ? new Date(+t).toISOString().slice(5, 19) : '-';
const S = await db.collection('push').get(); const by = {};
S.docs.forEach(d => { const x = d.data(); const k = x.role + (x.q ? '/sessiz' : ''); by[k] = (by[k] || 0) + 1; });
console.log('ABONE', JSON.stringify(by), 'toplam', S.size);
S.docs.map(d => d.data()).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 8).forEach(x => console.log('ABONE-SON', x.role, 'pid-esles', !!x.pid, iso(x.at), 'pid', String(x.pid || '').slice(0, 6), 'off', x.off || '', 'tur', /apple/.test(x.s || '') ? 'apple' : /fcm|google/.test(x.s || '') ? 'google' : /mozilla/.test(x.s || '') ? 'mozilla' : '?'));
const P = await db.collection('portal').orderBy('at', 'desc').limit(5).get();
P.docs.forEach(d => console.log('PORTAL-SON', d.id.slice(0, 6), d.data().role, iso(d.data().at)));
const T = await db.collection('pushst').get();
T.docs.map(d => [d.id, d.data().at]).sort((a, b) => (b[1] || 0) - (a[1] || 0)).slice(0, 6).forEach(([id, at]) => console.log('PUSHST-SON', id.slice(0, 8), iso(at)));
const m = (await db.collection('pushst').doc('_meta').get()).data() || {}; console.log('CRON-SON', iso(m.t), 'şimdi', iso(now));

const subs = S.docs.map(d => d.data()).filter(x => x.role === 'o' || x.role === 'v');
for (const x of subs) { const p = await db.collection('portal').doc(x.pid).get(); const st = await db.collection('pushst').doc('p_' + x.pid).get();
  let n = '-'; if (p.exists) { try { const D = JSON.parse(p.data().d || '{}'); n = 'np=' + JSON.stringify(D.np || []) + ' lg=' + (((D.lg || {}).h || []).length); } catch (e) {} }
  console.log('ABONE-PORTAL', x.role, String(x.pid).slice(0, 6), 'portal', p.exists ? iso(p.data().at) + ' rol ' + p.data().role : 'YOK', 'pushst', st.exists ? iso(st.data().at) : 'YOK', n); }
try {
  const tok = (await admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)).getAccessToken()).access_token;
  const r = await fetch('https://logging.googleapis.com/v2/entries:list', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ resourceNames: ['projects/sinif-pusulasi'], filter: 'resource.type="cloud_run_revision" AND timestamp>="' + new Date(now - 3600e3).toISOString() + '"', orderBy: 'timestamp desc', pageSize: 60 }) });
  const j = await r.json(); if (!r.ok) console.log('LOG-HATA', r.status, JSON.stringify(j).slice(0, 200));
  (j.entries || []).forEach(e => console.log('LOG', e.timestamp.slice(11, 19), e.resource.labels.service_name, e.severity, String(e.textPayload || (e.jsonPayload && JSON.stringify(e.jsonPayload)) || (e.httpRequest && e.httpRequest.status) || '').replace(/[0-9a-f]{20,}/g, '…').slice(0, 220)));
} catch (e) { console.log('LOG-HATA', e.message); }
