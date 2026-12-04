// Sınıf Pusulası · zamanlı bildirimler (BireBir)
// Türkiye saatiyle (UTC+3):
//   08:30 öğrenciye bugünkü görevleri · 17:30 kalan görevler / program saati · 20:00 kitap okuma
//   21:00 koça günün özeti (görevi kalan öğrenciler + 2 gündür uygulamayı açmayanlar)
// Hem GitHub zamanlayıcısı (run.mjs) hem Cloud Scheduler işlevi (functions/) çağırır;
// pushst/z_<gün> belgesindeki işlem kilidi sayesinde her bildirim günde bir kez gider.
import webpush from 'web-push';

const TZ = 3 * 3600e3;
const ymd = t => new Date(t + TZ).toISOString().slice(0, 10);
const addD = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const first = n => String(n || '').trim().split(/\s+/)[0] || '';
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const DS = { tr: 'Türkçe', mat: 'Matematik', fen: 'Fen', ink: 'İnkılap', din: 'Din', ing: 'İngilizce' };
const TP = { soru: 'soru', konu: 'konu çalışma', tekrar: 'tekrar', video: 'video', deneme: 'deneme', kitap: 'kitap okuma' };

// hedef saat, erken başlama payı (GitHub zamanlayıcısı için) ve geç kalma sınırı dakika olarak
export const SLOTS = [
  { id: 'zsabah', at: 8 * 60 + 30 },
  { id: 'zprogram', at: 17 * 60 + 30 },
  { id: 'zkitap', at: 20 * 60 },
  { id: 'zozet', at: 21 * 60 }
];
const EARLY = 12, LATE = 80;

function todays(D, day) {
  const o = [];
  for (const w of Object.keys(D.wk || {})) for (const t of D.wk[w] || []) if (t && t.id && addD(w, +t.g || 0) === day) o.push(t);
  return o.sort((a, b) => (a.o || 0) - (b.o || 0));
}
function doneSet(D, j) {
  const s = new Set();
  (D.log || []).forEach(l => { if (l && l.t && !l.x) s.add(l.t); });
  (j.e || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(e => { if (e && e.t) { if (e.x) s.delete(e.t); else s.add(e.t); } });
  return s;
}
const tline = t => (DS[t.ds] || '') + (t.kn ? (DS[t.ds] ? ': ' : '') + cut(t.kn, 34) : '') + (t.q ? ' (' + t.q + ' soru)' : t.dk ? ' (' + t.dk + ' dk)' : '');
const list = (T, n) => T.slice(0, n).map(tline).join('\n') + (T.length > n ? '\n+' + (T.length - n) + ' görev daha' : '');
function readToday(D, j, day) {
  const m = {}; [...(D.rl || []), ...(j.rl || [])].forEach(r => { if (r && r.id) m[r.id] = r; });
  return Object.values(m).some(r => !r.x && r.d === day && (+r.p || 0) > 0);
}
function curBook(D, j) {
  const m = {}; [...(D.bk || []), ...(j.bk || [])].forEach(b => { if (b && b.id) m[b.id] = Object.assign({}, m[b.id], b); });
  return Object.values(m).filter(b => !b.x && b.st === 'r').sort((a, b) => (b.at || 0) - (a.at || 0))[0] || null;
}

function studentMsg(slot, s, day) {
  const nm = first(s.D.name), T = todays(s.D, day), done = doneSet(s.D, s.j), left = T.filter(t => !done.has(t.id));
  if (slot === 'zsabah') {
    if (!T.length) return null;
    return { title: '☀️ Günaydın ' + nm + '! Bugün ' + T.length + ' görevin var', body: list(T, 3) };
  }
  if (slot === 'zprogram') {
    if (!left.length) return null;
    return { title: '⏰ Program saatin geldi', body: (left.length === T.length ? 'Bugünkü ' + T.length + ' görevin seni bekliyor:\n' : left.length + ' görevin kaldı:\n') + list(left, 3) };
  }
  if (slot === 'zkitap') {
    if (readToday(s.D, s.j, day)) return null;
    const b = curBook(s.D, s.j);
    return { title: '📖 Kitap okuma zamanı', body: b ? 'Bugün «' + cut(b.t, 40) + '» kitabından birkaç sayfa okumayı unutma. Okuduğun sayfaları Kitaplığına yaz.' : 'Bugün kitap okumayı unutma! 20 dakika bile yeter. Okuduklarını Kitaplığına yaz.' };
  }
  return null;
}
function lastSeen(s) { return Math.max(+s.j.ls || 0, s.reqAt || 0); }

async function loadStudents(db) {
  const P = await db.collection('portal').where('role', '==', 'b').get();
  const R = await Promise.all(P.docs.map(d => db.collection('bbreq').doc(d.id).get()));
  return P.docs.map((d, i) => {
    let D = {}, j = {}; const x = d.data(), r = R[i];
    try { D = JSON.parse(x.d || '{}'); } catch (e) {}
    try { j = r.exists ? JSON.parse(r.data().j || '{}') : {}; } catch (e) {}
    return { id: d.id, owner: x.owner || '', D, j, reqAt: r.exists ? +r.data().at || 0 : 0 };
  }).filter(s => s.D && s.D.bb);
}

export async function zamanli(db, o = {}) {
  const now = o.now || Date.now(), loc = new Date(now + TZ), mins = loc.getUTCHours() * 60 + loc.getUTCMinutes(), day = ymd(now);
  const due = SLOTS.filter(s => o.force ? o.force.split(',').includes(s.id) : (mins >= s.at - EARLY && mins < s.at + LATE));
  if (!due.length) return { day, slots: [] };
  let claimed = due;
  if (!o.dry) {
    const ref = db.collection('pushst').doc('z_' + day);
    claimed = await db.runTransaction(async tx => {
      const s = await tx.get(ref), d = (s.exists && s.data().done) || {};
      const c = due.filter(x => !d[x.id] || o.force); if (!c.length) return [];
      c.forEach(x => { d[x.id] = now; }); tx.set(ref, { done: d, at: now }); return c;
    });
  }
  if (!claimed.length) return { day, slots: [] };
  const S = await loadStudents(db), SUBS = new Map(), out = { day, slots: claimed.map(x => x.id), sent: 0, skip: 0, gone: 0 };
  const subs = async (f, v) => { const k = f + ':' + v; if (!SUBS.has(k)) { const q = await db.collection('push').where(f, '==', v).get(); SUBS.set(k, q.docs.map(d => Object.assign({ _id: d.id }, d.data()))); } return SUBS.get(k); };
  const send = async (list, mod, p) => {
    for (const s of list) {
      if (String(s.off || '').split(',').includes(mod)) { out.skip++; continue; }
      if (o.dry) { console.log('DRY', s.role, mod, JSON.stringify(p)); continue; }
      try { await webpush.sendNotification(JSON.parse(s.s), JSON.stringify(p), { TTL: 3 * 3600, urgency: 'high' }); out.sent++; }
      catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { await db.collection('push').doc(s._id).delete().catch(() => {}); out.gone++; } else console.warn('gönderilemedi', e && e.statusCode); }
    }
  };
  for (const sl of claimed) {
    if (sl.id === 'zozet') continue;
    for (const s of S) {
      const np = Array.isArray(s.D.np) ? s.D.np : []; if (np.includes(sl.id)) continue;
      const m = studentMsg(sl.id, s, day); if (!m) continue;
      const L = (await subs('pid', s.id)).filter(x => x.role === 'b'); if (!L.length) continue;
      await send(L, sl.id, { title: m.title, body: m.body, url: 'birebir.html', icon: 'icons/birebir-192.png', tag: 'sp-' + sl.id + '-' + s.id.slice(0, 6) });
    }
  }
  if (claimed.some(x => x.id === 'zozet')) {
    const by = {}; S.forEach(s => { if (s.owner) (by[s.owner] = by[s.owner] || []).push(s); });
    for (const ow of Object.keys(by)) {
      const L = (await subs('owner', ow)).filter(x => x.role === 't'); if (!L.length) continue;
      const left = [], ok = [], idle = [];
      for (const s of by[ow]) {
        const nm = first(s.D.name) || 'Öğrenci', T = todays(s.D, day), dn = doneSet(s.D, s.j), n = T.filter(t => !dn.has(t.id)).length;
        if (T.length) (n ? left : ok).push(n ? nm + ' ' + n + '/' + T.length : nm);
        const ls = lastSeen(s); if (ls && now - ls >= 48 * 3600e3) idle.push(nm + ' (' + Math.floor((now - ls) / 864e5) + ' gün)');
      }
      for (const sub of L) {
        const off = String(sub.off || '').split(','), a = !off.includes('zozet') && (left.length || ok.length), b = !off.includes('zpasif') && idle.length;
        if (!a && !b) continue;
        const lines = [];
        if (a) { if (left.length) lines.push('⏳ Görevi kalan: ' + left.join(', ')); if (ok.length) lines.push('✅ Tamamlayan: ' + (left.length ? ok.length + ' öğrenci' : 'hepsi 🎉')); }
        if (b) lines.push('😴 2+ gündür girmedi: ' + idle.join(', '));
        const title = a ? (left.length ? '🌙 Günün özeti · ' + left.length + ' öğrencinin görevi kaldı' : '🌙 Günün özeti · herkes tamamladı 🎉') : '😴 ' + idle.length + ' öğrenci 2 gündür girmedi';
        await send([sub], a ? 'zozet' : 'zpasif', { title, body: lines.join('\n'), url: './', icon: 'icons/birebir-192.png', tag: 'sp-zozet' });
      }
    }
  }
  return out;
}
export { todays, doneSet, studentMsg, ymd };
