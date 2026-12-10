// Firestore kurallarını yayınlar (firestore.rules) — servis hesabıyla, geçici iş akışından çalışır. Yalnız durum yazdırır.
import admin from 'firebase-admin';
import fs from 'node:fs';
const sa = JSON.parse(process.env.FIREBASE_SA), P = sa.project_id;
const tok = (await admin.credential.cert(sa).getAccessToken()).access_token;
const src = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
const H = { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
let r = await fetch(`https://firebaserules.googleapis.com/v1/projects/${P}/rulesets`, { method: 'POST', headers: H, body: JSON.stringify({ source: { files: [{ name: 'firestore.rules', content: src }] } }) });
let j = await r.json(); if (!j.name) { console.log('kural oluşturulamadı', r.status, JSON.stringify(j).slice(0, 600)); process.exit(1); }
r = await fetch(`https://firebaserules.googleapis.com/v1/projects/${P}/releases/cloud.firestore`, { method: 'PATCH', headers: H, body: JSON.stringify({ release: { name: `projects/${P}/releases/cloud.firestore`, rulesetName: j.name } }) });
const j2 = await r.json(); console.log(j2.rulesetName ? '✅ kurallar yayınlandı' : 'yayınlanamadı ' + r.status + ' ' + JSON.stringify(j2).slice(0, 400));
