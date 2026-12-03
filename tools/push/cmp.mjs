import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), PRE = process.env.UIDP;
const c = (await db.collection('data').doc('users').listCollections()).find(x => x.id.startsWith(PRE));
async function rd(id) { const m = (await c.doc(id).get()).data(); if (m.data) return JSON.parse(m.data); let t = ''; for (let i = 0; i < m.parts; i++) t += (await c.doc(id + '__' + i).get()).data().t; return JSON.parse(t); }
const A = await rd('kurtar_eski'), B = await rd('main');
const ks = new Set([...Object.keys(A), ...Object.keys(B)]);
for (const k of ks) { const a = JSON.stringify(A[k] || null).length, b = JSON.stringify(B[k] || null).length; if (a !== b) console.log('FARK', k, a, b, Array.isArray(A[k]) ? 'dizi ' + A[k].length + '/' + (B[k] || []).length : ''); }
const sub = (o, p) => { if (!o || typeof o !== 'object' || Array.isArray(o)) return; };
if (A.bb && B.bb) for (const k of new Set([...Object.keys(A.bb), ...Object.keys(B.bb)])) { const a = JSON.stringify(A.bb[k] || null).length, b = JSON.stringify(B.bb[k] || null).length; if (a !== b) console.log('FARK bb.' + k, a, b, Array.isArray(A.bb[k]) ? A.bb[k].length + '/' + (B.bb[k] || []).length : ''); }
console.log('bitti');
