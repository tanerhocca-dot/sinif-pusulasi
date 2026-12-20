// Sınıf Pusulası · Shopier Otomatik Sipariş Bildirimi (OSB)
// Shopier her yeni siparişte bu adrese res (base64 JSON) + hash (HMAC-SHA256) yollar.
// Doğrulanan siparişte ödeyen e-postasıyla öğretmen hesabı bulunur ve üyelik süresi uzatılır:
//   fiyat ≥ YIL_ALT → 1 yıl, fiyat ≥ AY_ALT → 1 ay (adet kadar). Daha düşük tutar üyelik açmaz.
// OSB kullanıcı adı/anahtarı secret/shopier belgesinde (yönetici panelinden girilir, istemciye kapalı).
// Bütün siparişler orders/{orderid} belgesine yazılır; eşleşmeyenler yönetici panelinde "Siparişler"de görünür.
import crypto from 'node:crypto';

const DAY = 864e5, AY_ALT = 150, YIL_ALT = 900;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

function fields(req) {
  const b = req.body || {};
  if (typeof b === 'object' && !Array.isArray(b) && b.res) return { res: String(b.res), hash: String(b.hash || '') };
  if (Array.isArray(b) && b[0] && b[1]) return { res: String(b[0].value || b[0]), hash: String(b[1].value || b[1]) };
  if (typeof b === 'string' || Buffer.isBuffer(b)) { const p = new URLSearchParams(String(b)); return { res: p.get('res') || '', hash: p.get('hash') || '' }; }
  return { res: '', hash: '' };
}
function same(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

async function findUid(admin, db, mails) {
  for (const m of mails) {
    try { return (await admin.auth().getUserByEmail(m)).uid; } catch (e) {}
  }
  const qs = await db.collection('accounts').get();
  for (const d of qs.docs) if (mails.includes(String(d.data().email || '').toLowerCase())) return d.id;
  return null;
}

// Süreyi hesaba işler (yönetici panelindeki "hesaba ata" da aynı kuralı kullanır)
export function planOf(price, count) {
  const p = parseFloat(String(price).replace(',', '.')) || 0, n = Math.max(1, parseInt(count, 10) || 1);
  const per = p / n;
  if (per >= YIL_ALT) return { plan: 'y', days: 365 * n };
  if (per >= AY_ALT) return { plan: 'm', days: 31 * n };
  return null;
}

export async function shopierOsb(req, res, admin, db) {
  if (req.method !== 'POST') { res.status(200).send('Sınıf Pusulası · Shopier OSB'); return; }
  const { res: r, hash } = fields(req);
  if (!r || !hash) { res.status(400).send('missing parameter'); return; }
  const sec = (await db.collection('secret').doc('shopier').get()).data() || {};
  if (!sec.u || !sec.k) { console.error('shopier: OSB kullanıcı adı/anahtarı girilmemiş'); res.status(500).send('not configured'); return; }
  const want = crypto.createHmac('sha256', String(sec.k)).update(r + String(sec.u)).digest('hex');
  if (!same(want, hash)) { console.warn('shopier: imza tutmadı'); res.status(401).send('bad hash'); return; }
  let o = {}; try { o = JSON.parse(Buffer.from(r, 'base64').toString('utf8')); } catch (e) { res.status(400).send('bad data'); return; }
  const oid = String(o.orderid || '').replace(/[^\w-]/g, '').slice(0, 60);
  if (!oid) { res.status(400).send('no order id'); return; }
  const oref = db.collection('orders').doc(oid);
  if ((await oref.get()).exists) { res.status(200).send('success'); return; } // aynı bildirim ikinci kez geldi

  const mails = [];
  const add = m => { m = String(m || '').trim().toLowerCase(); if (m && !mails.includes(m)) mails.push(m); };
  const note = String(o.customernote || ''); (note.match(new RegExp(EMAIL.source, 'gi')) || []).forEach(add); // sipariş notundaki hesap e-postası önce
  add(o.email);
  const pl = planOf(o.price, o.productcount);
  const rec = {
    at: Date.now(), email: String(o.email || '').toLowerCase(), note: note.slice(0, 300),
    name: (String(o.buyername || '') + ' ' + String(o.buyersurname || '')).trim().slice(0, 80),
    price: String(o.price || ''), cur: String(o.currency || ''), n: +o.productcount || 1,
    pid: String(o.productid || ''), test: !!(+o.istest), plan: pl ? pl.plan : '', days: pl ? pl.days : 0, st: 'eslesmedi', uid: ''
  };
  const uid = pl ? await findUid(admin, db, mails) : null;
  if (!pl) rec.st = 'tutar';
  if (uid) {
    const aref = db.collection('accounts').doc(uid);
    await db.runTransaction(async tx => {
      const a = (await tx.get(aref)).data() || {};
      const base = Math.max(Date.now(), +a.until || 0), until = base + pl.days * DAY;
      const upd = { plan: a.plan === 'y' && +a.until > Date.now() ? 'y' : pl.plan, until, lo: oid };
      if (!a.email) upd.email = mails[mails.length - 1] || ''; // ödeme onay yerine geçmez: durum (status) değişmez
      tx.set(aref, upd, { merge: true });
      tx.set(oref, Object.assign(rec, { st: 'tamam', uid, until }));
    });
    console.log('shopier: üyelik uzatıldı', oid, uid, pl.plan);
  } else {
    await oref.set(rec);
    console.warn('shopier: sipariş hesaba bağlanamadı', oid, rec.st);
  }
  res.status(200).send('success');
}
