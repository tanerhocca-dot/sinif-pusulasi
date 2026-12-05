// Geçici tanı: yalnız sayı/zaman yazar (isim, içerik yok)
import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore(), iso = t => t ? new Date(+t).toISOString().slice(0, 19) : '-';
const cnt = S => S ? ({ sinif: (S.classes || []).length, ogr: (S.classes || []).reduce((a, k) => a + (k.students || []).length, 0), kayit: (S.lists || []).length, sinav: (S.exams || []).length, kitap: (S.books || []).length, bbOgr: ((S.bb && S.bb.st) || []).length, sync: S._sync ? iso(S._sync.at) + ' ' + String(S._sync.dev || '').slice(0, 10) : '-' }) : null;
const cols = await db.collection('data').doc('users').listCollections();
for (const c of cols) {
  const docs = await c.get(); const ids = docs.docs.map(d => d.id).sort();
  console.log('HESAP', c.id.slice(0, 4), 'belge', ids.length, JSON.stringify(ids.map(i => i.replace(/__\d+$/, '__n')).filter((v, i, a) => a.indexOf(v) === i)));
  const get = id => docs.docs.find(d => d.id === id);
  const m = get('main'); if (m) { const md = m.data(); let S = null;
    try { if (md.parts) { let s = ''; for (let i = 0; i < md.parts; i++) s += (get('main__' + i) || { data: () => ({ t: '' }) }).data().t || ''; S = JSON.parse(s); } else if (md.data) S = JSON.parse(md.data); } catch (e) { console.log('  main parse hata'); }
    console.log('  main', md.parts ? 'parca=' + md.parts : 'tek', 'at', iso(md.at), JSON.stringify(cnt(S)));
    let k = 0, s = ''; while (get('main__' + k)) { s += get('main__' + k).data().t || ''; k++; }
    if (k && !md.parts) { try { console.log('  main__ artik', k, JSON.stringify(cnt(JSON.parse(s)))); } catch (e) { console.log('  main__ artik', k, 'parse yok'); } } }
  const rd = id => { const d = get(id).data(); if (d.data) return JSON.parse(d.data); let k = 0, s = ''; while (get(id + '__' + k)) { s += get(id + '__' + k).data().t || ''; k++; } return s ? JSON.parse(s) : null; };
  for (const id of ids.filter(i => /^(bak\d|dev|ph\d)$/.test(i))) { const d = get(id).data(); console.log('  ALAN', id, JSON.stringify(Object.keys(d).map(k => k + ':' + (typeof d[k] === 'string' ? d[k].length : typeof d[k] === 'number' ? (d[k] > 1e12 ? iso(d[k]) : d[k]) : typeof d[k])))); }
  for (const id of ids.filter(i => /^bak\d$/.test(i))) { try { console.log('  ', id, JSON.stringify(cnt(rd(id)))); } catch (e) { console.log('  ', id, 'parse hata', e.message.slice(0, 40)); } }
  for (const id of ids.filter(i => /__\d+$/.test(i))) console.log('  PARCA', id, (get(id).data().t || '').length);
  for (const pre of ['kurtar_eski']) { let k = 0, s = ''; while (get(pre + '__' + k)) { s += get(pre + '__' + k).data().t || ''; k++; } if (k) { try { console.log('  ', pre, k, JSON.stringify(cnt(JSON.parse(s)))); } catch (e) { console.log('  ', pre, 'parse hata'); } } }
}
