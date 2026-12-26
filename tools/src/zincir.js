/* ===== Pusula Zinciri (öğrenci/veli) =====
   Haftada en az 4 gün = bir halka. Hafta pazartesi başlar; ay (haftanın pazartesisinin ayı) = bir ada; ay başında hedef seçilir ya da aynı hedefle devam edilir.
   Öğrenci kaydı: znreq/{giriş kimliği} {j:{v:1,h:{"2027-01":{g,a,t,at}},w:[haftalık 7 bitlik gün maskesi]},at}. Öğretmen kararı portal D.zn.ok içindedir.
   Lig puanı vermez (beyana dayalı); rozetler öğretmen uygulamasında (PYB) hesaplanır. */
export const BASLA = '2027-01-04', HAFTA = 25;
export const AYK = ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'];
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'], BAS = [0, 4, 8, 13, 17, 22], SAY = [4, 4, 5, 4, 5, 3], TAT = { 3: 1, 4: 1, 9: 1 }, GUN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const YER = ['#EAF6FA','#CFE9EE','#8CC77A','#6DB866','#58A95A','#F2B84B'];
const G=[['Kitap okuma',[10,15,20],'sayfa','<path d="M5 8q8-4 13 1v19q-5-4-13-1zM31 8q-8-4-13 1v19q5-4 13-1z"/>'],['Paragraf sorusu',[5,10,15],'soru','<path d="M7 29l2-8L24 6l6 6-15 15z"/>'],['Kütüphanede çalışma',[25,40,50],'dakika','<path d="M4 13L18 5l14 8v3H4zM7 18h4v9H7zM16 18h4v9h-4zM25 18h4v9h-4zM4 28h28v3H4z"/>'],['Çalışma programım',['Yarısı','Çoğu','Tamamı'],'görevler','<path d="M6 8h5V4h3v4h8V4h3v4h5v23H6zm4 9v3h16v-3z" fill-rule="evenodd"/>'],['Kendi hedefimi yazacağım',null,'','<path d="M18 3l4.500 10 10.500 1-8 7 2.500 11-9.500-6-9.500 6L11 21l-8-7 10.500-1z"/>']];
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const bugun = () => window.__znT || ymd(new Date());
const fark = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
export const yer = d => { const n = fark(BASLA, d); return { w: Math.floor(n / 7), g: ((n % 7) + 7) % 7 }; };
export const ayOf = w => w < 0 ? 0 : w >= HAFTA ? 5 : BAS.reduce((a, b, i) => w >= b ? i : a, 0);
export const say = m => { let n = 0; m = +m || 0; while (m) { n += m & 1; m >>= 1; } return n; };
export const gecerli = h => !!(h && typeof h === 'object' && h.g >= 0 && h.g <= 4 && (h.g === 4 ? String(h.t || '').trim() : h.a >= 0 && h.a <= 2));
export const metin = h => !gecerli(h) ? '' : h.g === 4 ? String(h.t).slice(0, 40) : h.g === 3 ? 'günün görevlerinin ' + ['yarısı', 'çoğu', 'tamamı'][h.a] : h.g === 2 ? 'günde ' + G[2][1][h.a] + ' dakika kütüphane' : h.g === 1 ? 'günde ' + G[1][1][h.a] + ' paragraf sorusu' : 'günde ' + G[0][1][h.a] + ' sayfa kitap';
const ayni = (a, b) => a.g === b.g && (a.g === 4 ? String(a.t || '').trim() === String(b.t || '').trim() : a.a === b.a);
/* ayın hedefi ve durumu: ok (onaylı) · bek (öğretmen onayı bekliyor) · no (geri çevrildi). Önceki ayın onaylı hedefiyle aynen devam ayrıca onay istemez. */
export function hedef(s, T, m) { const h = ((s && s.h) || {})[AYK[m]]; if (!gecerli(h)) return null; const k = ((T && T.ok) || {})[AYK[m]];
  if (k && +k.at >= +h.at) return k.st === 'no' ? Object.assign({}, h, { st: 'no', n: k.n || '' }) : { g: k.g, a: k.a, t: k.t || '', at: h.at, st: 'ok' };
  if (T && T.oto && h.g < 4) return Object.assign({}, h, { st: 'ok' }); if (m > 0) { const p = hedef(s, T, m - 1); if (p && p.st === 'ok' && ayni(p, h)) return Object.assign({}, h, { st: 'ok' }); }
  return Object.assign({}, h, { st: 'bek' }); }
export const kapali = (s, m) => { let k = 0; for (let i = 0; i < SAY[m]; i++) if (say(((s && s.w) || [])[BAS[m] + i]) >= 4) k++; return k; };
export const toplam = s => ((s && s.w) || []).filter(x => say(x) >= 4).length;
export const bayrak = s => SAY.filter((n, m) => kapali(s, m) >= n - 1).length;
/* boş ya da yarım kalan bir haftadan (tatil hariç) sonra yeniden halka kapatmak */
export const donus = s => { const W = (s && s.w) || []; let bas = false, bos = false; for (let i = 0; i < W.length; i++) { const k = say(W[i]) >= 4; if (k && bos) return true; if (k) { bas = true; bos = false; } else if (bas && !TAT[i]) bos = true; } return false; };
/* ---- kayıt: cihazda durur, işlem kuyruğu (q) buluta uygulanır; iki cihazdan işaretlenen günler birbirini silmez ---- */
const ST = { pid: '', s: null, q: [], busy: false, err: false, demo: false, dl: 0, ro: false };
const key = () => 'sp-zn-' + ST.pid, bos = () => ({ v: 1, h: {}, w: [] });
const norm = o => { const r = bos(); if (o && typeof o === 'object') { AYK.forEach(k => { const h = (o.h || {})[k]; if (gecerli(h)) r.h[k] = { g: +h.g, a: +h.a || 0, t: String(h.t || '').slice(0, 40), at: +h.at || 0 }; }); for (let i = 0; i < HAFTA; i++) r.w[i] = (+((o.w || [])[i]) || 0) & 127; } return r; };
const uygula = (s, q) => { q.forEach(o => { if (o.k === 'd') { const b = 1 << o.d; s.w[o.w] = o.v ? (s.w[o.w] | b) : (s.w[o.w] & ~b); } else if (o.k === 'h') s.h[o.m] = o.h; }); return s; };
const sakla = () => { if (ST.demo || ST.ro) return; try { localStorage.setItem(key(), JSON.stringify({ s: ST.s, q: ST.q })); } catch (e) {} };
export function hazirla(pid, T, veli) { if (ST.demo) ST.pid = ''; ST.demo = false; if (ST.pid === pid && ST.s && !veli) return; ST.pid = pid; ST.ro = !!veli; ST.q = []; ST.s = norm(T && T.r); ST.dl = 0; if (veli) return;
  try { const v = JSON.parse(localStorage.getItem(key()) || 'null'); if (v && v.s) { ST.s = norm(v.s); ST.q = Array.isArray(v.q) ? v.q : []; } } catch (e) {} }
export async function esitle(cb) { const io = window.SPZnIO; if (ST.demo || ST.ro || !io || ST.busy) return; if (!ST.q.length && Date.now() - ST.dl < 12e4) return; ST.busy = true; const n = ST.q.length, pid = ST.pid;
  try { const s = uygula(norm(await io.load()), ST.q.slice(0, n)); if (n) await io.save(s); if (ST.pid === pid) { ST.q = ST.q.slice(n); ST.s = uygula(s, ST.q); ST.dl = Date.now(); ST.err = false; sakla(); } } catch (e) { ST.err = true; console.warn('[zincir] eşitleme', e && (e.code || e.message)); }
  ST.busy = false; if (cb) cb(); if (ST.q.length) setTimeout(() => esitle(cb), ST.err ? 30000 : 400); }
const islem = (o, cb) => { ST.q.push(o); uygula(ST.s, [o]); if (ST.demo) ST.q = []; sakla(); clearTimeout(ST.tm); ST.tm = setTimeout(() => esitle(cb), 900); };
/* programdan ve kütüphaneden gelen günler kendiliğinden işaretlenir */
export function otomatik(D, T, gunler) { if (ST.ro || ST.demo || !ST.s) return 0; let n = 0; const b = bugun(), m0 = ayOf(yer(b).w); [m0 - 1, m0].forEach(m => { if (m < 0) return; const h = hedef(ST.s, T, m); if (!h || h.st === 'no') return; let L = []; try { L = gunler(h, G[h.g] && G[h.g][1] ? G[h.g][1][h.a] : 0) || []; } catch (e) { console.warn('[zincir]', e); }
    L.forEach(d => { if (d > b) return; const y = yer(d); if (y.w < 0 || y.w >= HAFTA || ayOf(y.w) !== m || (ST.s.w[y.w] >> y.g) & 1) return; ST.q.push({ k: 'd', w: y.w, d: y.g, v: 1 }); uygula(ST.s, ST.q.slice(-1)); n++; }); }); if (n) sakla(); return n; }
/* ---- görünüm ---- */
const DIR = [0, 90, 180, 270, 45, 135, 225];
const pol = (r, a) => { a = (a - 90) * Math.PI / 180; return (195 + r * Math.cos(a)).toFixed(1) + ' ' + (226 + r * Math.sin(a)).toFixed(1); };
const star=(x,y,r)=>{let s='';for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,q=i%2?r*.36:r;s+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1)}return s+'Z'};
const ada=(x,y,k,m,fl)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 12q-8-26 18-30 12-20 34-8 28-4 36 18 10 24-20 28-46 8-68-8z" fill="#7FD0D3"/><path d="M-38 9q-6-20 16-24 11-16 28-6 24-3 29 14 8 18-17 21-37 7-56-5z" fill="#F6DFA6"/><path d="M-26 4q-2-14 14-16 10-10 21-3 16 0 18 11 2 11-14 12-26 4-39-4z" fill="${YER[m]}"/>${[
'<path d="M-6 0V-9" stroke="#7A4B22" stroke-width="4"/><path d="M-6-38l15 30h-30z" fill="#3C7F8C"/><path d="M-6-38l7 14q-7 5-14 0z" fill="#fff"/>',
'<circle cx="-5" cy="-6" r="11" fill="#fff"/><circle cx="-5" cy="-23" r="8" fill="#fff"/><path d="M-5-23l10 2-10 2z" fill="#E4583E"/><path d="M-13-29h16M-9-29v-8H-1v8" stroke="#123A52" stroke-width="3" fill="#123A52"/>',
'<path d="M-7 2l2-18h4l2 18z" fill="#7A4B22"/><circle cx="-3" cy="-24" r="13" fill="#F29BB2"/><circle cx="-13" cy="-16" r="8" fill="#F7BACB"/><circle cx="8" cy="-17" r="8" fill="#F7BACB"/>',
'<path d="M-7 2l2-14h4l2 14z" fill="#7A4B22"/><circle cx="-3" cy="-22" r="14" fill="#2F8B4F"/><circle cx="-8" cy="-26" r="7" fill="#58B36B"/>',
'<path d="M-3 2V-20" stroke="#2F7D4F" stroke-width="3"/><g fill="#E4583E"><circle cx="-3" cy="-28" r="7"/><circle cx="-11" cy="-22" r="7"/><circle cx="5" cy="-22" r="7"/><circle cx="-3" cy="-16" r="7"/></g><circle cx="-3" cy="-22" r="5" fill="#FFDE6A"/>',
'<path d="M-6 2q-2-16 5-28" fill="none" stroke="#8A5A2B" stroke-width="4"/><path d="M-1-26q-20-7-24 6 14-7 24-6zM-1-26q20-9 25 5-14-7-25-5zM-1-26q-6-16 8-20 2 12-8 20z" fill="#2F8B4F"/>'][m]}${fl?'<path d="M20 4v-40" stroke="#5A3A1C" stroke-width="3"/><path d="M21-36h24l-7 8 7 8H21z" fill="#F5A524"/>':''}</g>`;
const BOAT = '<g class="boat"><path d="M-2-44v44" stroke="#5A3A1C" stroke-width="3"/><path d="M1-44q28 14 26 38H1z" fill="#FFF9EA"/><path d="M-5-36q-20 14-20 30h20z" fill="#F5A524"/><path d="M-32 0h66q-6 20-20 20h-28q-14 0-18-20z" fill="#D8573F"/></g>';
const SCENE = `<svg viewBox="0 0 390 452" data-z="sc" role="img" aria-label="Denizin üzerinde büyük bir pusula; işaretlenen her gün bir yönü altın renge çevirir">
<defs>
<linearGradient id="zg-n0" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0B2233"/><stop offset="1" stop-color="#1D5A73"/></linearGradient>
<linearGradient id="zg-n1" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2B5C86"/><stop offset=".6" stop-color="#E08E79"/><stop offset="1" stop-color="#FFC27A"/></linearGradient>
<linearGradient id="zg-n2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2F93C4"/><stop offset=".7" stop-color="#A9DFEE"/><stop offset="1" stop-color="#FFF0C2"/></linearGradient>
<linearGradient id="zg-bz" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFE9A3"/><stop offset=".5" stop-color="#D9922B"/><stop offset="1" stop-color="#8A5312"/></linearGradient>
<radialGradient id="zg-fc" cx=".4" cy=".32"><stop stop-color="#1F5E79"/><stop offset="1" stop-color="#0A2436"/></radialGradient>
<radialGradient id="zg-gl"><stop offset=".45" stop-color="#FFE27D" stop-opacity=".85"/><stop offset="1" stop-color="#FFE27D" stop-opacity="0"/></radialGradient>
</defs>
<rect width="390" height="452" fill="url(#zg-n0)"/><rect class="sky" data-z="s1" width="390" height="452" fill="url(#zg-n1)"/><rect class="sky" data-z="s2" width="390" height="452" fill="url(#zg-n2)"/>
<g data-z="stars" class="sky" fill="#fff"></g>
<g fill="#fff" opacity=".28"><path d="M-20 128q18-24 44-14 14-26 42-12 30-4 30 26z"/><path d="M300 104q14-20 36-10 16-20 40-6 26 0 26 22h-102z"/></g>
<path d="M0 352q34-46 72-30 26-34 58-6 24 2 34 36z" fill="#174B62" opacity=".75"/><path d="M276 352q20-40 56-32 30-22 62 0v32z" fill="#174B62" opacity=".75"/>
<g transform="translate(330 268)"><path d="M-9 56l4-46h10l4 46z" fill="#F7F0DF"/><path d="M-7.400 38l1-11h12.800l1 11z" fill="#D8573F"/><path d="M-8 10h16v-9h-16z" fill="#FFDE6A"/><path d="M-10 1h20l-10-10z" fill="#D8573F"/></g>
<path class="w1" d="M-40 356q30-16 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0V460H-40z" fill="#1F7C99"/>
<circle class="glow" cx="195" cy="226" r="190" fill="url(#zg-gl)"/>
<circle cx="195" cy="232" r="134" fill="#051522" opacity=".35"/><circle cx="195" cy="226" r="134" fill="url(#zg-bz)"/><circle cx="195" cy="226" r="119" fill="#5E390B"/><circle cx="195" cy="226" r="116" fill="url(#zg-fc)"/>
<g data-z="arcs" fill="none" stroke-width="9" stroke-linecap="round"></g><g data-z="rose"></g>
<g class="nd" data-z="nd"><path d="M195 148l9 78h-18z" fill="#E4583E"/><path d="M195 304l9-78h-18z" fill="#F4F0E4"/></g>
<circle cx="195" cy="226" r="27" fill="url(#zg-bz)"/><circle cx="195" cy="226" r="22" fill="#FFF9EA"/><text data-z="num" x="195" y="235" text-anchor="middle" font-size="25" font-weight="800" fill="#1E1D1A">3</text>
<path class="w2" d="M-40 384q34-18 68 0t68 0 68 0 68 0 68 0 68 0 68 0V460H-40z" fill="#2B98B0"/>
<g transform="translate(74 366)"><g class="boat"><path d="M-2-44v44" stroke="#5A3A1C" stroke-width="3"/><path d="M1-44q28 14 26 38H1z" fill="#FFF9EA"/><path d="M-5-36q-20 14-20 30h20z" fill="#F5A524"/><path d="M-32 0h66q-6 20-20 20h-28q-14 0-18-20z" fill="#B5452F"/><path d="M-32 0h66l-2 6h-62z" fill="#E4583E"/></g></g>
<path class="w1" d="M-40 404q26-14 52 0t52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0V460H-40z" fill="#57BCC6"/>
</svg>`;
const CSS = `#spZn{--ink:#1E1D1A;--mut:#6B665C;--cream:#FFF9EA;--gold:#F5A524;--gold2:#FFDE6A;display:block!important;position:fixed;inset:0;z-index:2147482600;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:#0F3247;color:var(--ink);font:500 16px/1.45 PJS,"Plus Jakarta Sans",Nunito,system-ui,sans-serif}
#spZn *{box-sizing:border-box;min-width:0}#spZn button{font:inherit;color:inherit;cursor:pointer}#spZn button:focus-visible,#spZn input:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 5px #123A52}#spZn h2,#spZn h3,#spZn p{color:inherit;letter-spacing:0;text-transform:none}
#spZn [hidden]{display:none!important}#spZn .panel h2,#spZn .panel>p{text-align:center!important;justify-content:center;width:100%;max-width:none}#spZn small{color:inherit!important}#spZn .pick .nt{text-align:left!important}#spZn .pick p{max-width:520px}
#spZn .app{max-width:1040px;margin:auto;display:grid;grid-template-columns:minmax(0,1fr)}
@keyframes zn-pop{0%{transform:scale(.55)}60%{transform:scale(1.12)}}
@keyframes zn-wv{to{transform:translateX(-34px)}}
@keyframes zn-bob{from{transform:rotate(-3deg)}to{transform:translateY(-3px) rotate(3deg)}}
@keyframes zn-fly{to{transform:translate(var(--x),var(--y)) rotate(540deg);opacity:0}}
@keyframes zn-cn{0%{transform:scale(.3)}55%{transform:scale(1.45)}}
#spZn .scene{position:relative;background:#0B2233}
#spZn .scene>svg{display:block;width:100%;height:auto}
#spZn .top{position:absolute;inset:0 0 auto;padding:18px 20px;color:#fff;display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
#spZn .top h1{margin:0;font-size:25px;line-height:1.1;font-weight:800}
#spZn .top p{margin:4px 0 0;font-size:14.5px;font-weight:600}
#spZn .top div:last-child{flex:none;background:rgba(9,28,42,.5);border-radius:99px;padding:7px 13px;font-size:14px;font-weight:700}
#spZn .sky{transition:opacity .9s}
#spZn .pt path{transition:fill .45s}
#spZn .pt.new{animation:zn-pop .7s cubic-bezier(.2,1.6,.4,1)}
#spZn .pt,#spZn .nd,#spZn .glow{transform-origin:195px 226px}
#spZn .nd{transition:transform 1s cubic-bezier(.3,1.7,.5,1)}
#spZn .arc{transition:stroke .4s}
#spZn .w1{animation:zn-wv 7s ease-in-out infinite alternate}
#spZn .w2{animation:zn-wv 9s ease-in-out infinite alternate-reverse}
#spZn .boat{animation:zn-bob 3.4s ease-in-out infinite alternate;transform-origin:center;transform-box:fill-box}
#spZn .glow{opacity:0;transition:opacity .8s}
#spZn .done .glow{opacity:1}
#spZn .fx i{position:absolute;left:50%;top:39%;width:12px;height:12px;border-radius:3px;animation:zn-fly 1.5s cubic-bezier(.1,.7,.4,1) forwards}
#spZn .panel{position:relative;margin-top:-26px;background:var(--cream);border-radius:28px 28px 0 0;padding:18px 20px 22px}
#spZn .panel h2{margin:0;font-size:21px;line-height:1.2;font-weight:800;text-align:center}
#spZn .panel h2+p{margin:3px 0 14px;text-align:center;color:var(--mut);font-size:15px}
#spZn .days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-bottom:16px;text-align:center;font-size:13px;font-weight:700;color:var(--mut)}
#spZn .days i{display:grid;place-items:center;aspect-ratio:1;max-width:44px;margin:0 auto 4px;border-radius:50%;background:#F1E8D2;font-style:normal;color:#9A8F78}
#spZn .days .y i{background:linear-gradient(145deg,var(--gold2),var(--gold));color:#5A3A00}
#spZn .days .t i{box-shadow:0 0 0 2.5px var(--cream),0 0 0 5px #1F6F8B}
#spZn .days .t{color:var(--ink)}
#spZn .go{width:100%;min-height:58px;border:0;border-radius:20px;background:linear-gradient(145deg,var(--gold2),var(--gold));font-size:18px;font-weight:800;color:#2B1F00;box-shadow:0 5px 0 #C97F0E;transition:transform .1s,box-shadow .1s}
#spZn .go:active{transform:translateY(4px);box-shadow:0 1px 0 #C97F0E}
#spZn .go[disabled]{background:#DDEFE6;color:#1C6248;box-shadow:none;cursor:default}
#spZn .re{display:block;margin:12px auto 0;border:0;background:none;color:var(--mut);font-size:14px;font-weight:600;text-decoration:underline;min-height:44px}
#spZn .two{display:flex;flex-wrap:wrap;justify-content:center;gap:0 22px}
#spZn .pick{position:absolute;inset:0;z-index:5;background:linear-gradient(#174F69,#1B7F9B 44%,#2B98B0);color:#fff;padding:22px 18px;display:flex;flex-direction:column;gap:12px;overflow:auto}
#spZn .pick[hidden]{display:none}
#spZn .pick h2{margin:0;font-size:27px;line-height:1.1;font-weight:800}
#spZn .pick h2+p{margin:-6px 0 0;font-size:15px}
#spZn .pick button{border:0;border-radius:18px;text-align:left}
#spZn .keep{background:var(--cream);color:var(--ink);padding:13px 15px;border-radius:20px}
#spZn .keep p{margin:0 0 10px;font-size:15px}
#spZn .keep b{display:block;font-size:17px}
#spZn .keep div{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#spZn .keep button{min-height:48px;text-align:center;font-weight:700;font-size:15px;background:#F1E8D2;padding:6px}
#spZn .gs{display:grid;grid-template-columns:1fr 1fr;gap:9px}
#spZn .gs button{background:rgba(6,34,50,.34);min-height:78px;padding:11px 12px;font-size:15px;font-weight:700;line-height:1.2;display:flex;align-items:center;gap:10px}
#spZn .gs button:last-child{grid-column:1/-1;min-height:58px}
#spZn .gs svg{width:34px;height:34px;flex:none}
#spZn .pick button[aria-pressed=true]{background:linear-gradient(145deg,var(--gold2),var(--gold));color:#2B1F00}
#spZn .am{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#spZn .am button{background:rgba(6,34,50,.34);min-height:60px;text-align:center;font-weight:800;font-size:18px;line-height:1.15;padding:6px}
#spZn .am small{display:block;font-size:13px;font-weight:600}
#spZn .pick input{width:100%;min-height:52px;border:0;border-radius:16px;padding:0 15px;font:600 16px "Plus Jakarta Sans",system-ui,sans-serif;background:#fff;color:var(--ink)}
#spZn .pick .go{text-align:center;margin-top:auto;flex:none}
#spZn .pick .nt{margin:0;font-size:14px}
#spZn .map{position:relative;background:#1B7F9B;color:#fff}
#spZn .map>svg{display:block;width:100%;height:auto}
#spZn .mh{padding:24px 20px 6px;display:flex;justify-content:space-between;align-items:flex-end;gap:14px}
#spZn .mh h2{margin:0;font-size:24px;line-height:1.1;font-weight:800}
#spZn .mh p{margin:5px 0 0;font-size:15px}
#spZn .mh strong{font-size:52px;line-height:.9;font-weight:800;color:var(--gold2);flex:none}
#spZn .bar{margin:10px 20px 4px;height:12px;border-radius:9px;background:rgba(6,34,50,.42);overflow:hidden}
#spZn .bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--gold2),var(--gold));transition:width .8s}
#spZn .mf{padding:4px 20px 24px;font-size:14px}
#spZn .coin.new{animation:zn-cn 1s cubic-bezier(.2,1.7,.4,1)}
#spZn .coin{transform-box:fill-box;transform-origin:center}
#spZn .isl{padding:4px 20px 0}
#spZn .isl h3{margin:0 0 10px;font-size:19px;font-weight:800}
#spZn .isl ul{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#spZn .isl li{background:rgba(6,34,50,.26);border-radius:20px;padding:8px 8px 12px;text-align:center;font-size:13.5px;line-height:1.25}
#spZn .isl li svg{display:block;width:100%;height:auto}
#spZn .isl b{display:block;font-size:15.5px}
#spZn .isl .c{background:var(--cream);color:var(--ink)}
#spZn .isl .f svg{opacity:.5}
#spZn .top{padding-top:calc(18px + env(safe-area-inset-top,0px));padding-right:74px}#spZn .top h1{margin:0;font-size:25px;line-height:1.1;font-weight:700;color:#fff}#spZn .top p{color:#fff;margin:4px 0 0}#spZn .top em{display:inline-block;margin-top:7px;background:rgba(9,28,42,.5);border-radius:99px;padding:5px 12px;font-size:13.5px;font-weight:700;font-style:normal}#spZn .top>div:last-child{flex:initial;background:none;padding:0}
#spZn .kx{position:fixed;z-index:9;top:calc(14px + env(safe-area-inset-top,0px));right:max(14px,env(safe-area-inset-right,0px));width:46px;height:46px;border:0;border-radius:50%;background:rgba(9,28,42,.72);color:#fff;font-size:19px;font-weight:700}
#spZn .days button{display:block;width:100%;border:0;background:none;padding:0;font:inherit;color:inherit}#spZn .bn{border-radius:16px;padding:11px 14px;margin:0 0 14px;font-size:14.5px;background:#FFF0C4}#spZn .bn.r{background:#FBE1DA}#spZn .bn b{display:block}
#spZn .re{margin:12px 0 0}#spZn .pick{position:fixed;padding-top:calc(24px + env(safe-area-inset-top,0px));padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))}#spZn .pick>*{width:100%;max-width:520px;margin-left:auto;margin-right:auto;flex:none}#spZn .pick h2{padding-right:56px}#spZn .pick .go{margin-top:auto}#spZn .keep button{color:var(--ink)}#spZn .mf{padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}
@media(min-width:860px){#spZn .app{grid-template-columns:minmax(0,430px) minmax(0,1fr);gap:28px;padding:28px;align-items:start}#spZn .scene,#spZn .map{border-radius:32px;overflow:hidden}}
@media(prefers-reduced-motion:reduce){#spZn *,.zn-hc *{animation:none!important;transition:none!important}}
.zn-hc{position:relative;display:flex;align-items:center;gap:14px;width:100%;overflow:hidden;border-radius:24px;padding:14px 16px;background:linear-gradient(120deg,#123A52,#1F7C99 70%,#57BCC6);color:#fff;font-family:inherit;text-align:left;border:0}
.zn-hc.gd{background:linear-gradient(120deg,#2F93C4,#7CC8DF 60%,#FFE9A8)}.zn-hc .o{position:absolute;inset:0;width:100%;height:100%;border:0;background:none;cursor:pointer;z-index:1}.zn-hc svg{width:84px;height:84px;flex:none}.zn-hc div{flex:1;min-width:0}.zn-hc b{display:block;font-size:17px;font-weight:700;line-height:1.25}.zn-hc small{display:block;font-size:13.5px;font-weight:500;margin-top:2px;line-height:1.35;color:#fff!important}.zn-hc.gd b,.zn-hc.gd small{color:#0E2C40!important}
.zn-hc .y{position:relative;z-index:2;flex:none;min-height:46px;border:0;border-radius:15px;padding:0 15px;background:linear-gradient(145deg,#FFDE6A,#F5A524);color:#2B1F00;font:700 14.5px/1.15 inherit;font-family:inherit;font-weight:700;font-size:14.5px;cursor:pointer}@media(max-width:420px){.zn-hc{flex-wrap:wrap}.zn-hc svg{width:68px;height:68px}.zn-hc .y{width:100%}}`;
function css() { if (document.getElementById('spZnCss')) return; const s = document.createElement('style'); s.id = 'spZnCss'; s.textContent = CSS; document.head.appendChild(s); }
const mini = n => { const f = (R, b, a, on) => { const p = (r, z) => { z = (z - 90) * Math.PI / 180; return (50 + r * Math.cos(z)).toFixed(1) + ' ' + (50 + r * Math.sin(z)).toFixed(1); }; return `<path d="M${p(R, a)}L${p(b, a - 45)}L50 50Z" fill="${on ? '#FFE27D' : '#3A7089'}"/><path d="M${p(R, a)}L${p(b, a + 45)}L50 50Z" fill="${on ? '#EE9B1E' : '#25556C'}"/>`; }; return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#D9922B"/><circle cx="50" cy="50" r="42" fill="#0D2F45"/>${[4, 5, 6].map(i => f(24, 8, DIR[i], i < n)).join('')}${[0, 1, 2, 3].map(i => f(37, 11, DIR[i], i < n)).join('')}<circle cx="50" cy="50" r="13" fill="#FFF9EA"/><text x="50" y="55.500" text-anchor="middle" font-size="16" font-weight="700" fill="#1E1D1A">${n}</text></svg>`; };
/* durum özeti: kart ve büyük ekran aynı hesabı kullanır */
function durum(T) { const b = bugun(), y = yer(b), once = y.w < 0, bitti = y.w >= HAFTA, w = Math.max(0, Math.min(HAFTA - 1, y.w)), m = ayOf(w), h = hedef(ST.s, T, m), msk = ST.s.w[w] || 0, n = say(msk), son = !once && !bitti && m < 5 && w === BAS[m] + SAY[m] - 1; return { b, y, once, bitti, w, m, h, msk, n, son, g: y.g, sec: !bitti && (!h || h.st === 'no') ? m : son && !hedef(ST.s, T, m + 1) ? m + 1 : -1 }; }
export function kart(box, D, veli) { const T = D.zn; if (!box || !T || !T.on || !ST.s) return; css(); const d = durum(T), bugunOk = (d.msk >> d.g) & 1; let t, s, y = '';
  if (d.bitti) { t = 'Zincirin tamamlandı'; s = toplam(ST.s) + ' halka, ' + bayrak(ST.s) + ' ada'; }
  else if (!d.h) { t = veli ? AY[d.m] + ' hedefi henüz seçilmedi' : AY[d.m] + ' hedefini seç'; s = d.once ? 'Pusula Zinciri 4 Ocak’ta yola çıkıyor.' : 'Haftada dört gün, bir ay boyunca.'; if (!veli) y = 'Hedef seç'; }
  else if (d.h.st === 'no') { t = 'Hedefini yeniden seç'; s = d.h.n ? 'Öğretmenin: ' + d.h.n : 'Öğretmenin başka bir hedef seçmeni istedi.'; if (!veli) y = 'Hedef seç'; }
  else if (d.once) { t = 'Pusula Zinciri 4 Ocak’ta başlıyor'; s = (d.h.st === 'bek' ? 'Onay bekliyor: ' : 'Hedef hazır: ') + metin(d.h); }
  else { t = d.n >= 4 ? 'Bu haftanın halkası kapandı!' : d.n === 3 ? 'Son bir yön kaldı!' : (4 - d.n) + ' yön kaldı'; s = metin(d.h) + (d.h.st === 'bek' ? ' · onay bekliyor' : ''); if (!veli && d.sec > d.m) y = AY[d.sec] + ' hedefini seç'; if (!veli && !bugunOk) y = 'Bugün yaptım'; }
  box.innerHTML = `<div class="zn-hc${d.n >= 4 && !d.once && !d.bitti ? ' gd' : ''}"><button class="o" aria-label="Pusula Zinciri ekranını aç"></button>${mini(d.once || d.bitti ? 0 : d.n)}<div><b>${esc(t)}</b><small>${esc(s)}</small></div>${y ? `<button class="y">${esc(y)}</button>` : ''}</div>`;
  box.querySelector('.o').onclick = () => ac(D, veli, () => kart(box, D, veli)); const yb = box.querySelector('.y'); if (yb) yb.onclick = () => { const yap = y === 'Bugün yaptım'; ac(D, veli, () => kart(box, D, veli), yap ? 'yap' : 'sec'); }; }
/* büyük ekran */
export function ac(D, veli, bitince, ne) { css(); const T = D.zn || {}, eski = document.getElementById('spZn'); if (eski) eski.remove(); const R = document.createElement('div'); R.id = 'spZn'; R.className = 'noico'; R.setAttribute('role', 'dialog'); R.setAttribute('aria-modal', 'true'); R.setAttribute('aria-label', 'Pusula Zinciri'); R.tabIndex = -1;
  R.innerHTML = `<button class="kx" data-z="kx" aria-label="Kapat">✕</button><div class="app"><section class="scene" data-z="scene">${SCENE}<div class="top"><div><h1>Pusula Zinciri</h1><p data-z="gx"></p><em data-z="wk"></em></div></div><div class="fx" data-z="fx" aria-hidden="true"></div><div class="panel"><div data-z="bn"></div><h2 data-z="hd" aria-live="polite"></h2><p data-z="sb"></p><div class="days" data-z="days"></div><button class="go" data-z="go"></button><div class="two"><button class="re" data-z="nx"></button><button class="re" data-z="ge">Bugünü geri al</button></div></div></section><section class="map"><div class="mh"><div><h2 data-z="mt"></h2><p data-z="rz"></p></div><strong data-z="tot"></strong></div><svg viewBox="0 0 390 250" data-z="mp" role="img" aria-label="Bu ayın haftalık halkaları"></svg><div class="isl"><h3>Yılın adaları</h3><ul data-z="is"></ul></div><div class="mf" style="padding-top:14px">Dört gün yapınca halka kapanır. Ayda en çok bir halkan eksikse adaya varırsın. Tatil haftaları isteğe bağlıdır.</div></section></div><div class="pick" data-z="pick" role="dialog" aria-label="Aylık hedef seçimi" hidden></div>`;
  const $ = k => R.querySelector('[data-z="' + k + '"]'), pf = document.activeElement; let sel = null, pm = 0;
  let st = ''; for (let i = 0; i < 60; i++) if ((i * 47.3) % 250 > 118 || (i * 83.7) % 390 > 375) st += `<circle cx="${(i * 83.7) % 390}" cy="${(i * 47.3) % 250}" r="${.7 + (i % 4) * .45}" opacity="${.45 + (i % 5) * .12}"/>`; $('stars').innerHTML = st;
  $('arcs').innerHTML = [0, 1, 2, 3].map(i => `<path class="arc" d="M${pol(107, i * 90 - 38)}A107 107 0 0 1 ${pol(107, i * 90 + 38)}"/>`).join('');
  $('rose').innerHTML = [4, 5, 6, 0, 1, 2, 3].map(i => { const a = DIR[i], r = i < 4 ? 92 : 62, b = i < 4 ? 27 : 20; return `<g class="pt" data-z="p${i}"><path d="M${pol(r, a)}L${pol(b, a - 45)}L195 226Z"/><path d="M${pol(r, a)}L${pol(b, a + 45)}L195 226Z"/></g>`; }).join('');
  const kal = () => !document.body.contains(R);
  const harita = (d, yeni) => { const M = d.m, n = SAY[M], b = BAS[M], P = [], sp = n === 5 ? 62 : n === 4 ? 76 : 98, V = ST.s.w.map(say), WI = d.once ? -1 : d.bitti ? HAFTA : d.w; for (let i = 0; i < n; i++) P.push([34 + i * sp, 168 + Math.sin(i * 1.5 + .4) * 26]); const ex = Math.min(316, P[n - 1][0]);
    let s = '<path d="M0 0h390v250H0z" fill="#1B7F9B"/>'; for (let i = 0; i < 14; i++) { const x = (i * 137) % 360 + 4, y = (i * 89 + 30) % 232 + 10; s += `<path d="M${x} ${y}q6-6 12 0t12 0" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="2" stroke-linecap="round"/>`; }
    const k = kapali(ST.s, M), var_ = k >= n - 1; s += ada(ex, 68, 1.15, M, var_);
    for (let i = 0; i < n; i++) { const [a, y1] = P[i], [c, e] = P[i + 1] || [ex, 92], an = Math.atan2(e - y1, c - a) * 180 / Math.PI, L = Math.max(18, Math.hypot(c - a, e - y1) - 32), on = b + i < WI || (V[b + i] || 0) >= 4, q = Math.max(2, Math.round(L / 18)); for (let j = 0; j < q; j++) { const t = (j - (q - 1) / 2) * (L / q); s += `<g transform="translate(${(a + c) / 2} ${(y1 + e) / 2}) rotate(${an}) translate(${t.toFixed(1)} 0)"><rect x="-10" y="${j % 2 ? -2.5 : -6.5}" width="20" height="${j % 2 ? 5 : 13}" rx="${j % 2 ? 2.5 : 6.5}" fill="${j % 2 ? (on ? '#E09A2C' : '#4FA3B8') : 'none'}" stroke="${on ? '#FFD35C' : '#4FA3B8'}" stroke-width="${j % 2 ? 0 : 4}"/></g>`; } }
    P.forEach(([x, y], i) => { const w = b + i, gec = w <= WI, v = V[w] || 0, cur = w === WI, full = v >= 4, r = cur ? 28 : 23; s += `<g class="coin${cur && yeni ? ' new' : ''}"><circle cx="${x}" cy="${y + 3}" r="${r}" fill="#062232" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="${full ? '#FFCB47' : gec ? '#FFF9EA' : '#12627B'}" stroke="${full ? '#B9741F' : cur ? '#FFDE6A' : gec ? '#E3C88C' : '#5DB3C6'}" stroke-width="${cur ? 4 : 3}" ${TAT[w] && !full ? 'stroke-dasharray="5 4"' : ''}/>`;
      if (full) { s += `<path d="${star(x, y, r - 5)}" fill="#fff"/><circle cx="${x}" cy="${y}" r="4" fill="#D8573F"/>`; for (let z = 4; z < v; z++) s += `<circle cx="${x + (z - 5) * 10}" cy="${y - r - 8}" r="4" fill="#FFDE6A"/>`; }
      else if (gec) for (let z = 0; z < 4; z++) { const f = a => (x + (r - 8) * Math.cos(a)).toFixed(1) + ' ' + (y + (r - 8) * Math.sin(a)).toFixed(1), a = z * Math.PI / 2 - Math.PI / 2 - .6; s += `<path d="M${f(a)}A${r - 8} ${r - 8} 0 0 1 ${f(a + 1.2)}" fill="none" stroke="${z < v ? '#F0A420' : '#E6DCC4'}" stroke-width="6" stroke-linecap="round"/>`; }
      s += `</g><text x="${x}" y="${y + r + 19}" text-anchor="middle" font-size="13.500" font-weight="700" fill="#fff">${TAT[w] ? 'Tatil' : (i + 1) + '. hafta'}</text>`; });
    const i0 = WI - b; if (i0 >= 0 && i0 < n) { const [x, y] = P[i0]; s += `<g transform="translate(${x} ${y - 41 - (V[WI] > 4 ? 8 : 0)}) scale(.72)">${BOAT}</g>`; }
    $('mp').innerHTML = s; const e = n - 1 - k; $('mt').textContent = AY[M] + ' adasına yolculuk'; $('tot').textContent = k + '/' + n; $('rz').textContent = e > 0 ? 'Adaya varmak için ' + e + ' halka daha' : veli ? 'Adaya vardı, bayrağını dikti!' : 'Adaya vardın, bayrağını diktin!';
    $('is').innerHTML = AY.map((t, m) => { const f = m > M || (d.once && m > 0), ok = !f && kapali(ST.s, m) >= SAY[m] - 1, h = hedef(ST.s, T, m); return `<li class="${m === M ? 'c' : f ? 'f' : ''}"><svg viewBox="-56 -48 112 82" aria-hidden="true">${ada(0, 4, .92, m, ok)}</svg><b>${t}</b>${h ? esc(metin(h)) : f ? 'Hedef ay başında' : 'Hedef seçilmedi'}</li>`; }).join(''); };
  const ciz = yeni => { if (kal()) return; const d = durum(T), n = d.once ? 0 : d.n, h = d.h, ok = (d.msk >> d.g) & 1;
    for (let i = 0; i < 7; i++) { const g = $('p' + i), on = i < n, [a, b] = g.children; a.setAttribute('fill', on ? '#FFE27D' : '#3A7089'); b.setAttribute('fill', on ? '#EE9B1E' : '#25556C'); g.setAttribute('opacity', i > 3 && !on ? .45 : 1); g.classList.toggle('new', !!yeni && i === n - 1); }
    [...$('arcs').children].forEach((p, i) => p.setAttribute('stroke', i < n ? '#FFD35C' : '#2C6078')); $('num').textContent = n; $('nd').style.transform = `rotate(${n < 4 ? DIR[n] : 360}deg)`; $('s1').style.opacity = n >= 2 ? 1 : n * .35; $('s2').style.opacity = n >= 4 ? 1 : 0; $('stars').style.opacity = n >= 4 ? 0 : n >= 2 ? .35 : 1; $('scene').classList.toggle('done', n >= 4);
    $('gx').textContent = h && h.st !== 'no' ? (veli ? 'Hedefi: ' : 'Hedefim: ') + metin(h) : AY[d.m] + ' hedefi seçilmedi'; $('wk').textContent = d.once ? '4 Ocak’ta başlıyor' : d.bitti ? '2027 tamamlandı' : AY[d.m] + ' · ' + (TAT[d.w] ? 'tatil haftası' : (d.w - BAS[d.m] + 1) + '. hafta');
    $('bn').innerHTML = !h || d.bitti ? '' : h.st === 'bek' ? `<div class="bn"><b>Hedef öğretmen onayı bekliyor</b>${veli ? '' : 'Beklerken günlerini işaretleyebilirsin.'}</div>` : h.st === 'no' ? `<div class="bn r"><b>Öğretmen başka bir hedef istedi</b>${esc(h.n || 'Daha küçük ve ölçülebilir bir hedef seç.')}</div>` : '';
    $('hd').textContent = d.bitti ? toplam(ST.s) + ' halka kapattın' : d.once ? (h ? 'Yola çıkmaya hazırsın' : 'İlk hedefini seç') : !h || h.st === 'no' ? AY[d.m] + ' hedefini seç' : !n ? 'Yeni hafta, yeni rota' : n < 3 ? (4 - n) + ' yön kaldı' : n === 3 ? 'Son bir yön kaldı!' : n === 4 ? (veli ? 'Halka kapandı!' : 'Halkan kapandı!') : (n - 4) + ' ara yön eklendi!';
    $('sb').textContent = d.bitti ? bayrak(ST.s) + ' adaya bayrak dikildi.' : d.once ? 'Zincir 4 Ocak Pazartesi günü başlıyor.' : !h || h.st === 'no' ? 'Bir ay boyunca, haftada en az dört gün.' : n < 3 ? 'Dört gün yetiyor, hangileri olduğu ' + (veli ? 'öğrenciye' : 'sana') + ' kalmış.' : n === 3 ? 'Bir gün daha, halka kapansın.' : n === 4 ? 'Bu hafta tamam. Fazlası isteğe bağlı.' : 'Dört gün yeterdi, daha fazlası yapıldı.';
    const acik = !veli && !d.once && !d.bitti && h && h.st !== 'no'; $('days').hidden = d.once || d.bitti; $('days').innerHTML = GUN.map((g, i) => { const v = (d.msk >> i) & 1, dk = acik && (i === d.g || i === d.g - 1), ic = `<i>${v ? '✓' : i < d.g ? '–' : ''}</i>${g}`; return `<div class="${v ? 'y' : ''} ${i === d.g ? 't' : ''}">${dk ? `<button data-g="${i}" aria-pressed="${!!v}" aria-label="${g}${v ? ', yapıldı' : ', işaretle'}">${ic}</button>` : ic}</div>`; }).join('');
    $('days').querySelectorAll('[data-g]').forEach(x => x.onclick = () => isaret(+x.dataset.g, !((ST.s.w[d.w] >> +x.dataset.g) & 1)));
    const go = $('go'); go.hidden = veli || d.bitti; go.disabled = false; if (!h || h.st === 'no') { go.textContent = AY[d.m] + ' hedefini seç'; go.onclick = () => sec(d.m); } else if (d.once) { go.textContent = 'Hedefimi değiştir'; go.onclick = () => sec(0); } else if (ok) { go.disabled = true; go.textContent = 'Bugün tamam'; } else { go.textContent = 'Bugün yaptım'; go.onclick = () => isaret(d.g, true); }
    const nx = $('nx'); nx.hidden = veli || !(d.sec > d.m || (acik && h.st === 'bek')); if (d.sec > d.m) { nx.textContent = AY[d.sec] + ' hedefini seç'; nx.onclick = () => sec(d.sec); } else { nx.textContent = 'Hedefimi değiştir'; nx.onclick = () => sec(d.m); } $('ge').hidden = !(acik && ok); $('ge').onclick = () => isaret(d.g, false); harita(d, yeni && n === 4);
    if (yeni && n === 4 && !matchMedia('(prefers-reduced-motion:reduce)').matches) { $('fx').innerHTML = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.283, q = 130 + (i * 37) % 110; return `<i style="--x:${(q * Math.cos(a)).toFixed()}px;--y:${(q * Math.sin(a)).toFixed()}px;background:${['#FFDE6A', '#E4583E', '#FFF9EA', '#57BCC6'][i % 4]}"></i>`; }).join(''); setTimeout(() => { if (!kal()) $('fx').innerHTML = ''; }, 1700); } };
  const isaret = (g, v) => { const d = durum(T); if (d.once || d.bitti || g > d.g) return; islem({ k: 'd', w: d.w, d: g, v: v ? 1 : 0 }, () => ciz()); ciz(v); if (bitince) bitince(); };
  const sec = m => { pm = m; const h = hedef(ST.s, T, m); sel = h && h.st !== 'no' ? { g: h.g, a: h.a, t: h.t } : null; pick(); };
  const pick = () => { const P = $('pick'), e = pm > 0 ? hedef(ST.s, T, pm - 1) : null, k = e && e.st === 'ok' ? e : null, up = k && k.g < 4 && k.a < 2, c = sel; P.hidden = false;
    P.innerHTML = `<h2>${AY[pm]} hedefin ne olsun?</h2><p>Bir ay boyunca, haftada en az dört gün.</p>${k ? `<div class="keep"><p>${AY[pm - 1]} hedefin<b>${esc(metin(k))}</b></p><div><button data-k="d">Aynen devam et</button>${up ? '<button data-k="u">Biraz artır</button>' : ''}</div></div>` : ''}<div class="gs">${G.map((g, i) => `<button data-g="${i}" aria-pressed="${!!c && c.g === i}"><svg viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">${g[3]}</svg>${g[0]}</button>`).join('')}</div>${c ? c.g === 4 ? `<input data-k="t" maxlength="40" placeholder="ör. 15 dakika gitar" aria-label="Kendi hedefim" value="${esc(c.t || '')}">` : `<div class="am">${G[c.g][1].map((x, i) => `<button data-a="${i}" aria-pressed="${c.a === i}">${x}<small>${G[c.g][2]}</small></button>`).join('')}</div>` : ''}${c ? `<p class="nt">${T.oto && c.g < 4 ? 'Hedefin hemen başlar.' : 'Hedefin öğretmeninin onayına gider.'}</p>` : ''}<button class="go" data-k="ok" ${c && gecerli(c) ? '' : 'disabled'}>${c ? 'Hedefimi seç' : 'Bir hedef seç'}</button>`;
    const q = s => P.querySelector(s); P.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { sel = { g: +x.dataset.g, a: 0, t: '' }; pick(); P.scrollTop = 1e4; if (sel.g === 4) q('[data-k="t"]').focus(); }); P.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { sel.a = +x.dataset.a; pick(); P.scrollTop = 1e4; });
    const son = h => { islem({ k: 'h', m: AYK[pm], h: { g: h.g, a: h.a || 0, t: String(h.t || '').trim().slice(0, 40), at: Date.now() } }, () => ciz()); P.hidden = true; ciz(); R.scrollTop = 0; if (bitince) bitince(); };
    if (k) { q('[data-k="d"]').onclick = () => son(k); if (up) q('[data-k="u"]').onclick = () => son({ g: k.g, a: k.a + 1 }); } q('[data-k="ok"]').onclick = () => { if (gecerli(sel)) son(sel); }; const t = q('[data-k="t"]'); if (t) t.oninput = () => { sel.t = t.value; q('[data-k="ok"]').disabled = !gecerli(sel); }; };
  const kapat = () => { if (!$('pick').hidden) { $('pick').hidden = true; return; } document.removeEventListener('keydown', tus, true); R.remove(); try { pf && pf.focus && pf.focus({ preventScroll: true }); } catch (e) {} if (ST.demo) { ST.demo = false; ST.s = null; ST.pid = ''; } if (bitince) bitince(); };
  const tus = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); kapat(); } else if (ev.key === 'Tab') { const B = [...($('pick').hidden ? R : $('pick')).querySelectorAll('button:not([disabled]),input')].filter(x => x.offsetParent !== null || x.classList.contains('kx')); if (!B.length) return; const i = B.indexOf(document.activeElement); if (ev.shiftKey ? i <= 0 : i === B.length - 1 || i < 0) { ev.preventDefault(); B[ev.shiftKey ? B.length - 1 : 0].focus(); } } };
  $('kx').onclick = kapat; document.addEventListener('keydown', tus, true); (document.body.classList.contains('spport') && document.getElementById('spP') || document.body).appendChild(R); ciz(); try { R.focus({ preventScroll: true }); } catch (e) {}
  const d0 = durum(T); if (ne === 'yap') setTimeout(() => { if (!kal()) isaret(d0.g, true); }, 450); else if (ne === 'sec') sec(d0.sec >= 0 ? d0.sec : d0.m); esitle(() => ciz()); }
/* öğretmen önizlemesi: kayıt yapmayan örnek öğrenci (Mart'ın ilk haftası) */
export function ornek() { ST.demo = true; ST.ro = false; ST.pid = 'ornek'; ST.q = []; const h = {}, z = (k, g, a) => { h[k] = { g, a, t: '', at: 1 }; }; z(AYK[0], 1, 0); z(AYK[1], 1, 1); z(AYK[2], 0, 0); ST.s = norm({ h, w: [31, 15, 127, 3, 15, 63, 7, 31, 11] }); const t0 = window.__znT; window.__znT = '2027-03-05'; ac({ zn: { on: 1, oto: 1, ok: {} } }, false, () => { if (!document.getElementById('spZn')) window.__znT = t0; }); }
