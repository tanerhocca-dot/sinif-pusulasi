// Sınıf Pusulası · zamanlı bildirimler (BireBir)
// Bütün bildirimler Türkiye saatiyle 15:30–20:00 penceresinde gider (pencere.mjs):
//   15:30 öğrenciye bugünkü görevleri · 17:30 kalan görevler / program saati · 19:30 kitap okuma
//   19:45 koça günün özeti (görevi kalan öğrenciler + 2 gündür uygulamayı açmayanlar)
// Sınıf öğrencileri (öğretmen uygulamasındaki ✨ Program): hafta içi 17:30, hafta sonu 15:30 bugünkü program görevleri
// Hem GitHub zamanlayıcısı (run.mjs) hem Cloud Scheduler işlevi (functions/) çağırır;
// pushst/z_<gün> belgesindeki işlem kilidi sayesinde her bildirim günde bir kez gider.
import webpush from 'web-push';
import { acik, PENCERE } from './pencere.mjs';

const TZ = 3 * 3600e3;
const ymd = t => new Date(t + TZ).toISOString().slice(0, 10);
const addD = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const first = n => String(n || '').trim().split(/\s+/)[0] || '';
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const DS = { tr: 'Türkçe', mat: 'Matematik', fen: 'Fen', ink: 'İnkılap', din: 'Din', ing: 'İngilizce' };
const TP = { soru: 'soru', konu: 'konu çalışma', tekrar: 'tekrar', video: 'video', deneme: 'deneme', kitap: 'kitap okuma' };

// hedef saat, erken başlama payı (GitHub zamanlayıcısı için) ve geç kalma sınırı dakika olarak
export const SLOTS = [
  { id: 'zsabah', at: 15 * 60 + 30 },
  { id: 'zprogram', at: 17 * 60 + 30 },
  { id: 'zkitap', at: 19 * 60 + 30 },
  { id: 'zozet', at: 19 * 60 + 45 },
  { id: 'cphat', at: loc => (loc.getUTCDay() % 6 === 0 ? 15 * 60 + 30 : 17 * 60 + 30) },
  { id: 'cpozet', at: loc => (loc.getUTCDay() === 5 ? 19 * 60 : -999) } // cuma 19:00 veliye haftalık program özeti
];
const slotAt = (s, loc) => (typeof s.at === 'function' ? s.at(loc) : s.at);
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
    return { title: '📋 ' + (nm ? nm + ', b' : 'B') + 'ugün ' + T.length + ' görevin var', body: list(T, 3) };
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
// ---- sınıf öğrencilerinin haftalık çalışma programı (portal.d.cp; öğrenci işaretlemeleri planreq/{id}) ----
const cpMon = d => { const x = new Date(String(d || '') + 'T12:00:00Z'); if (isNaN(x)) return null; const w = x.getUTCDay(); x.setUTCDate(x.getUTCDate() + (w === 6 ? 2 : w === 0 ? 1 : 1 - w)); return x.toISOString().slice(0, 10); };
function cpDayIdx(cp, day) { const m = cpMon(cp.date); if (!m) return -1; for (let i = 0; i < 7; i++) if (addD(m, i) === day) return i; return -1; }
const cpDone = m => !!(m && (m.ok || ['d', 'y', 'b', 's'].some(z => m[z] !== undefined && m[z] !== '')));
function cpTodayState(s, day) {
  const cp = s.D.cp, gi = cpDayIdx(cp, day); if (gi < 0) return null;
  const T = ((cp.gunler || [])[gi] || {}).gorevler || []; if (!T.length) return null;
  const M = s.j && s.j.id === (cp.id || cp.date) ? s.j.m || {} : {};
  return { T, left: T.map((t, ti) => ({ t, k: gi + '-' + ti })).filter(x => !cpDone(M[x.k])).map(x => x.t) };
}
const cpLine = t => cut(t.ders, 16) + ' · ' + (+t.sure || 0) + ' dk: ' + cut(t.is, 38);
function cpMsg(s, day) {
  const st = cpTodayState(s, day); if (!st || !st.left.length) return null;
  const nm = first(s.D.name), L = st.left;
  return { title: '📅 ' + (nm ? nm + ', ' : '') + (L.length === st.T.length ? 'bugün ' + L.length + ' program görevin var' : L.length + ' program görevin kaldı'), body: L.slice(0, 3).map(cpLine).join('\n') + (L.length > 3 ? '\n+' + (L.length - 3) + ' görev daha' : '') };
}
async function loadClassPlans(db) {
  const P = await db.collection('portal').where('role', '==', 'o').get(), L = [];
  for (const d of P.docs) { let D = {}; try { D = JSON.parse(d.data().d || '{}'); } catch (e) {} if (D && D.cp && Array.isArray(D.cp.gunler)) L.push({ id: d.id, owner: d.data().owner || '', D, j: {} }); }
  const R = await Promise.all(L.map(s => db.collection('planreq').doc(s.id).get().catch(() => null)));
  R.forEach((r, i) => { if (r && r.exists) { try { L[i].j = JSON.parse(r.data().j || '{}'); } catch (e) {} } });
  return L;
}
// ---- veliye haftalık program özeti: veli ve öğrenci sayfaları aynı öğrenci anahtarını (D.sk) taşır ----
function cpWeekStat(cp, j) {
  const M = j && j.id === (cp.id || cp.date) ? j.m || {} : (cp.m || {}), o = { t: 0, n: 0, D: 0, Y: 0, B: 0, ds: {} };
  (cp.gunler || []).forEach((g, gi) => (g.gorevler || []).forEach((t, ti) => { const m = M[gi + '-' + ti]; o.t++; if (cpDone(m)) o.n++;
    if (m && (m.d != null || m.y != null || m.b != null)) { const q = (+m.d || 0) + (+m.y || 0) + (+m.b || 0); o.D += +m.d || 0; o.Y += +m.y || 0; o.B += +m.b || 0; const k = String(t.ders || 'Diğer'); o.ds[k] = (o.ds[k] || 0) + q; } }));
  return o;
}
function veliMsg(D, j, day) {
  const cp = D.cp; if (!cp || !Array.isArray(cp.gunler) || cpMon(cp.date) !== cpMon(day)) return null;
  const s = cpWeekStat(cp, j); if (!s.t) return null;
  const nm = first(D.name) || 'Öğrenciniz', pc = Math.round(s.n / s.t * 100), q = s.D + s.Y + s.B, ba = q ? Math.round(s.D / q * 100) : null;
  const top = Object.keys(s.ds).sort((a, b) => s.ds[b] - s.ds[a])[0], need = Math.max(0, Math.ceil(s.t * .85) - s.n);
  const L = [s.n + ' / ' + s.t + ' görev tamamlandı (%' + pc + ')' + (q ? ' · ' + q + ' soru' + (ba != null ? ', %' + ba + ' doğru' : '') : '')];
  if (top && s.ds[top]) L.push('En çok çalışılan: ' + top + ' (' + s.ds[top] + ' soru)');
  L.push(!s.n ? 'Bu hafta programda henüz işaretleme yok; hafta sonu birlikte bakabilirsiniz.' : need ? 'Haftalık %85 hedefine ' + need + ' görev kaldı (hafta sonu yetişebilir).' : '🏆 %85 hedefini geçti: +5 lig puanı!');
  return { title: '📊 ' + nm + ' · haftalık program özeti', body: L.join('\n') };
}
async function loadVeliOzet(db) {
  const P = await db.collection('portal').where('role', 'in', ['o', 'v']).get(), G = {};
  for (const d of P.docs) { const x = d.data(); let D = {}; try { D = JSON.parse(x.d || '{}'); } catch (e) {} if (!D || !D.sk || !D.cp) continue; const k = (x.owner || '') + '|' + D.sk, g = G[k] = G[k] || { o: null, v: [] }; if (x.role === 'o') g.o = d.id; else g.v.push({ id: d.id, D }); }
  const L = Object.values(G).filter(g => g.v.length);
  const R = await Promise.all(L.map(g => g.o ? db.collection('planreq').doc(g.o).get().catch(() => null) : null));
  return L.map((g, i) => { let j = null; const r = R[i]; if (r && r.exists) { try { j = JSON.parse(r.data().j || '{}'); } catch (e) {} } return Object.assign(g, { j }); });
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
  if (!o.force && !acik(now)) return { day, slots: [] }; // 15:30–20:00 dışında zamanlı bildirim yok
  const due = SLOTS.filter(s => o.force ? o.force.split(',').includes(s.id) : (mins >= Math.max(slotAt(s, loc) - EARLY, PENCERE[0]) && mins < Math.min(slotAt(s, loc) + LATE, PENCERE[1])));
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
  const S = await loadStudents(db), C = claimed.some(x => x.id === 'cphat' || x.id === 'zozet') ? await loadClassPlans(db) : [], SUBS = new Map(), out = { day, slots: claimed.map(x => x.id), sent: 0, skip: 0, gone: 0 };
  const subs = async (f, v) => { const k = f + ':' + v; if (!SUBS.has(k)) { const q = await db.collection('push').where(f, '==', v).get(); SUBS.set(k, q.docs.map(d => Object.assign({ _id: d.id }, d.data()))); } return SUBS.get(k); };
  const send = async (list, mod, p) => {
    for (const s of list) {
      if (String(s.off || '').split(',').includes(mod)) { out.skip++; continue; }
      if (o.dry) { console.log('DRY', s.role, mod, JSON.stringify(p)); continue; }
      try { await webpush.sendNotification(JSON.parse(s.s), JSON.stringify(p), { TTL: 3 * 3600, urgency: 'high' }); out.sent++; }
      catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { await db.collection('push').doc(s._id).delete().catch(() => {}); out.gone++; } else console.warn('gönderilemedi', e && e.statusCode); }
    }
  };
  if (claimed.some(x => x.id === 'cpozet')) {
    for (const g of await loadVeliOzet(db)) for (const v of g.v) {
      const np = Array.isArray(v.D.np) ? v.D.np : []; if (np.includes('cpozet')) continue;
      const m = veliMsg(v.D, g.j, day); if (!m) continue;
      const L = (await subs('pid', v.id)).filter(x => x.role === 'v'); if (!L.length) continue;
      await send(L, 'cpozet', { title: m.title, body: m.body, url: './', icon: 'icons/icon-192.png', tag: 'sp-cpozet-' + v.id.slice(0, 6) });
    }
  }
  if (claimed.some(x => x.id === 'cphat')) {
    for (const s of C) {
      const np = Array.isArray(s.D.np) ? s.D.np : []; if (np.includes('cphat')) continue;
      const m = cpMsg(s, day); if (!m) continue;
      const L = (await subs('pid', s.id)).filter(x => x.role === 'o'); if (!L.length) continue;
      await send(L, 'cphat', { title: m.title, body: m.body, url: './', icon: 'icons/icon-192.png', tag: 'sp-cphat-' + s.id.slice(0, 6) });
    }
  }
  for (const sl of claimed) {
    if (sl.id === 'zozet' || sl.id === 'cphat' || sl.id === 'cpozet') continue;
    for (const s of S) {
      const np = Array.isArray(s.D.np) ? s.D.np : []; if (np.includes(sl.id)) continue;
      const m = studentMsg(sl.id, s, day); if (!m) continue;
      const L = (await subs('pid', s.id)).filter(x => x.role === 'b'); if (!L.length) continue;
      await send(L, sl.id, { title: m.title, body: m.body, url: 'birebir.html', icon: 'icons/birebir-192.png', tag: 'sp-' + sl.id + '-' + s.id.slice(0, 6) });
    }
  }
  if (claimed.some(x => x.id === 'zozet')) {
    const by = {}, cby = {}; S.forEach(s => { if (s.owner) (by[s.owner] = by[s.owner] || []).push(s); });
    C.forEach(s => { const st = s.owner && cpTodayState(s, day); if (st) { const o = cby[s.owner] = cby[s.owner] || { n: 0, ok: 0 }; o.n++; if (!st.left.length) o.ok++; } });
    for (const ow of new Set([...Object.keys(by), ...Object.keys(cby)])) {
      const L = (await subs('owner', ow)).filter(x => x.role === 't'); if (!L.length) continue;
      const left = [], ok = [], idle = [];
      const cpo = cby[ow];
      for (const s of by[ow] || []) {
        const nm = first(s.D.name) || 'Öğrenci', T = todays(s.D, day), dn = doneSet(s.D, s.j), n = T.filter(t => !dn.has(t.id)).length;
        if (T.length) (n ? left : ok).push(n ? nm + ' ' + n + '/' + T.length : nm);
        const ls = lastSeen(s); if (ls && now - ls >= 48 * 3600e3) idle.push(nm + ' (' + Math.floor((now - ls) / 864e5) + ' gün)');
      }
      for (const sub of L) {
        const off = String(sub.off || '').split(','), a = !off.includes('zozet') && (left.length || ok.length || !!cpo), b = !off.includes('zpasif') && idle.length;
        if (!a && !b) continue;
        const lines = [];
        if (a) { if (left.length) lines.push('⏳ Görevi kalan: ' + left.join(', ')); if (ok.length) lines.push('✅ Tamamlayan: ' + (left.length ? ok.length + ' öğrenci' : 'hepsi 🎉')); }
        if (a && cpo) lines.push('📅 Çalışma programı: ' + cpo.ok + ' / ' + cpo.n + ' öğrenci bugünkü görevlerini bitirdi');
        if (b) lines.push('😴 2+ gündür girmedi: ' + idle.join(', '));
        const bbA = left.length || ok.length, title = a ? (bbA ? (left.length ? '🌙 Günün özeti · ' + left.length + ' öğrencinin görevi kaldı' : '🌙 Günün özeti · herkes tamamladı 🎉') : '🌙 Günün özeti · programda ' + cpo.ok + ' / ' + cpo.n + ' öğrenci tamamladı') : '😴 ' + idle.length + ' öğrenci 2 gündür girmedi';
        await send([sub], a ? 'zozet' : 'zpasif', { title, body: lines.join('\n'), url: './', icon: 'icons/birebir-192.png', tag: 'sp-zozet' });
      }
    }
  }
  return out;
}
export { todays, doneSet, studentMsg, ymd, cpMsg, cpTodayState, veliMsg };
