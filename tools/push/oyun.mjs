// Sınıf Pusulası · Oyun Ligi derleyici (sunucu tarafı, run.mjs her çalışmada çağırır)
// Son çalışmadan beri değişen oyunreq/{portal id} belgelerini okur, portal belgesinden öğretmeni (owner) ve adı bulur,
// oyunlig/{owner} sıralamasını günceller. Öğretmen uygulaması da aynı hesabı yapar (oyun.js · compile).
// ⚠️ G, best(), mask(), hid() oyun.js ile aynı olmalı.
import crypto from 'node:crypto';

const EP = Date.UTC(2026, 11, 10, 5, 0, 0), WK = 7 * 864e5, HAK = 3, KEEP = 8;
const G = [
  { id: 'haf', ty: 't', min: 8000 },
  { id: 'say', ty: 't', min: 6000 },
  { id: 'ren', ty: 's', max: 150 },
  { id: 'kel', ty: 's', max: 400 }
];
const gameOf = i => G[((i % G.length) + G.length) % G.length];
const keyIdx = k => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k || ''); return m ? Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3], 5) - EP) / WK) : null; };
const valid = (g, x) => !!(x && x.en) && (g.ty === 't' ? (x.t >= g.min && x.t < 600000) : (x.s >= 0 && x.s <= g.max));
const cmp = g => g.ty === 't' ? (a, b) => a.t - b.t || a.at - b.at : (a, b) => b.s - a.s || a.at - b.at;
export function best(wr, g) {
  if (!wr || !Array.isArray(wr.a) || wr.g !== g.id) return null;
  const A = wr.a.slice().sort((a, b) => a.st - b.st).slice(0, HAK), c = cmp(g); let B = null;
  for (const x of A) { if (!valid(g, x)) continue; const e = { s: Math.round(+x.s || 0), t: Math.round(+x.t || 0), at: +x.en }; if (!B || c(e, B) < 0) B = e; }
  if (B) B.k = A.length; return B;
}
export const mask = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); if (!w.length) return 'Öğrenci'; return w.length > 1 ? w[0] + ' ' + w[w.length - 1].charAt(0).toLocaleUpperCase('tr-TR') + '.' : w[0]; };
export const hid = pid => crypto.createHash('sha256').update('oy|' + pid).digest('hex').slice(0, 12);
export function entries(j, n, c) {
  const o = {}; if (!j || !j.w) return o;
  for (const k of Object.keys(j.w)) { const i = keyIdx(k); if (i == null) continue; const b = best(j.w[k], gameOf(i)); if (b) o[k] = { n: mask(n), c: String(c || '').slice(0, 24), s: b.s, t: b.t, at: b.at, k: b.k }; }
  return o;
}

export async function oyunLig(db, { dry } = {}) {
  const mref = db.collection('pushst').doc('_oyun'), meta = (await mref.get()).data() || {}, now = Date.now();
  const since = meta.t ? meta.t - 5 * 60e3 : 0;
  const qs = await (since ? db.collection('oyunreq').where('at', '>', since).get() : db.collection('oyunreq').get());
  if (!qs.size) { if (!dry) await mref.set({ t: now }); return { docs: 0, owners: 0 }; }
  const per = new Map();
  for (const d of qs.docs) {
    let j; try { j = JSON.parse(d.data().j || 'null'); } catch (e) { continue; }
    const ps = await db.collection('portal').doc(d.id).get(); if (!ps.exists) continue;
    const p = ps.data(); if (!p.owner || (p.role !== 'o' && p.role !== 'b')) continue;
    let D = {}; try { D = JSON.parse(p.d || '{}'); } catch (e) {}
    if (D.par) continue; // BireBir veli hesabı: yalnız antrenman
    const E = entries(j, D.name, p.role === 'b' ? 'BireBir' : (D.cls || ''));
    if (!per.has(p.owner)) per.set(p.owner, []);
    per.get(p.owner).push([hid(d.id), E]);
  }
  let owners = 0;
  for (const [own, list] of per) {
    const ref = db.collection('oyunlig').doc(own), snap = await ref.get();
    let L = { v: 1, w: {} }; try { if (snap.exists) L = JSON.parse(snap.data().j || '{}'); } catch (e) {} L.w = L.w || {};
    const before = JSON.stringify(L.w);
    for (const [h, E] of list) for (const k of Object.keys(E)) { const W = L.w[k] = L.w[k] || { g: gameOf(keyIdx(k)).id, e: {} }; W.e = W.e || {}; W.e[h] = E[k]; }
    const ks = Object.keys(L.w).sort(); while (ks.length > KEEP) delete L.w[ks.shift()];
    if (JSON.stringify(L.w) === before) continue;
    L.v = 1; L.at = now; owners++;
    if (!dry) await ref.set({ j: JSON.stringify(L), at: now }); else console.log('DRY oyunlig', own.slice(0, 6), Object.keys(L.w));
  }
  if (!dry) await mref.set({ t: now });
  return { docs: qs.size, owners };
}
