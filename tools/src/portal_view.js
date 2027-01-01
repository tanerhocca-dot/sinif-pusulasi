/* Uygulama içi yenilik duyurusu: veli sayfasına girince bir kez görünür (Aralık 2026 sonuna kadar) */
function spNews(id,pid,title,body,ico){try{if(!pid||new Date()>new Date('2026-12-31T23:59:00+03:00'))return;var k='sp-news-'+id+'-'+pid;if(localStorage.getItem(k)||document.getElementById('spNews'))return;
  if(!document.getElementById('spNewsCss')){var st=document.createElement('style');st.id='spNewsCss';st.textContent='#spNews{position:fixed;inset:0;z-index:2147482000;background:rgba(20,24,40,.45);display:flex;align-items:center;justify-content:center;padding:20px;animation:spnI .25s ease}@keyframes spnI{from{opacity:0}}#spNews .b{background:#fff;border-radius:24px;max-width:400px;width:100%;padding:22px 20px 18px;text-align:center;font-family:Nunito,system-ui,sans-serif;color:#25406B;box-shadow:0 24px 60px -20px rgba(20,30,60,.45);animation:spnU .35s cubic-bezier(.2,.9,.3,1.2)}@keyframes spnU{from{transform:translateY(18px) scale(.96)}}#spNews img{width:64px;height:64px;border-radius:18px}#spNews small{display:block;margin-top:10px;font-size:12px;font-weight:800;letter-spacing:.08em;color:#F29A1A}#spNews h3{margin:4px 0 8px;font-size:20px;font-weight:900}#spNews p{margin:0 0 16px;font-size:15px;line-height:1.5;color:#3E5478;font-weight:600}#spNews button{border:0;border-radius:14px;background:linear-gradient(180deg,#FFF0B8,#FFDC6E);color:#25406B;font:900 15px Nunito,system-ui,sans-serif;padding:12px;width:100%;cursor:pointer}';document.head.appendChild(st)}
  var d=document.createElement('div');d.id='spNews';d.setAttribute('role','dialog');d.setAttribute('aria-label',title);d.innerHTML='<div class="b"><img src="'+ico+'" alt=""><small>YENİLİK</small><h3></h3><p></p><button type="button">Tamam</button></div>';d.querySelector('h3').textContent=title;d.querySelector('p').textContent=body;
  var close=function(){try{localStorage.setItem(k,'1')}catch(e){}d.remove()};d.querySelector('button').onclick=close;d.onclick=function(e){if(e.target===d)close()};document.body.appendChild(d)}catch(e){}}
function pkOpenSt(op,now){now=now||Date.now();var L=new Date(now+3*3600e3),dw=(L.getUTCDay()+6)%7+1,mn=L.getUTCHours()*60+L.getUTCMinutes(),hm=function(s){var p=String(s||'').split(':');return (+p[0]||0)*60+(+p[1]||0)},f=function(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},DN=['','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
  if(!op||!op.m||op.m==='on')return {o:1,t:''};if(op.m==='off')return {o:0,t:'Öğretmen salonu kapattı'};
  /* op.s: birbirinden bağımsız zamanlayıcılar [{d:[günler],w:[[baş,bit]]}]; eski kayıtta yalnız op.d + op.w */
  var SS=op.s&&op.s.length?op.s:[{d:op.d,w:op.w}],G=function(dd){var a=[];SS.forEach(function(s){if((s.d||[]).indexOf(dd)>=0)(s.w||[]).forEach(function(x){var b=hm(x[0]),e=hm(x[1]);if(e>b)a.push([b,e])})});a.sort(function(x,y){return x[0]-y[0]});var r=[];a.forEach(function(x){var l=r[r.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else r.push(x)});return r},T=G(dw);
  for(var i=0;i<T.length;i++)if(mn>=T[i][0]&&mn<T[i][1])return {o:1,t:'Kapanış '+f(T[i][1])};
  for(var k=0;k<8;k++){var dd=(dw-1+k)%7+1,st=G(dd).map(function(x){return x[0]}).filter(function(s){return k>0||s>mn})[0];if(st!=null)return {o:0,t:'Açılış: '+(k===0?'bugün':k===1?'yarın':DN[dd])+' '+f(st)}}
  return {o:0,t:'Açılış saati belirlenmedi'}}
// Sınıf Pusulası · veli / öğrenci sayfası (salt okunur)
import { doc, getDoc } from 'firebase/firestore';
import * as ZN from './zincir.js';
import { classItems } from '../push/lib.mjs';

export const PKEY = 'sp-portal', PCACHE = 'sp-portal-cache';
export async function portalId(u, p) {
  const s = 'sp1|' + String(u).trim().toLocaleLowerCase('tr-TR') + '|' + String(p).trim();
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function portalSession() { try { return JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) { return null; } }
export async function portalLogin(fs, u, p, role) {
  const id = await portalId(u, p);
  const s = await getDoc(doc(fs, 'portal', id));
  if (!s.exists()) { const e = new Error('nf'); e.code = 'nf'; throw e; }
  const r = s.data().role, k = !!s.data().k;
  if (r === 'b') return Object.assign({ _bb: 1, _id: id }, s.data()); // Birebir koçluk girişi: birebir.html açılır
  if (role === 'k' && !k) { const e = new Error('notk'); e.code = 'notk'; throw e; }
  if (role && role !== 'k' && k) { const e = new Error('isk'); e.code = 'isk'; throw e; }
  if (role && role !== 'k' && r !== role) { const e = new Error('role'); e.code = 'role'; e.role = r; throw e; }
  localStorage.setItem(PKEY, JSON.stringify({ id, role: r }));
  try { localStorage.setItem(PCACHE, JSON.stringify(s.data())); } catch (e) {}
  return s.data();
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => n == null || isNaN(n) ? '—' : (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
/* Yerel (Türkiye) takvim günü: toISOString UTC verir, gece 00:00–03:00 arası bir gün geride kalıyordu */
const ymdL = t => { const x = new Date(t == null ? Date.now() : t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const fd = (d, o) => { try { return new Date(d + 'T12:00').toLocaleDateString('tr-TR', o || { day: 'numeric', month: 'long' }); } catch (e) { return d; } };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

const CSS = `
body.spport > *:not(#spP):not(#spIntro):not(#spL):not(#ppAvO):not(#sppO):not(#ppNbO):not(script):not(style){display:none!important}
body.spport,html.spport{background:#FFF7D9;overflow:hidden!important}
#spP{position:fixed;inset:0;z-index:9000;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:linear-gradient(180deg,#BFE0FA,#DCEBFB 220px,#FFF7D9 520px);color:#25406B;font-family:Nunito,system-ui,-apple-system,sans-serif;padding:calc(14px + env(safe-area-inset-top,0px)) 14px calc(30px + env(safe-area-inset-bottom,0px))}
#spP *{box-sizing:border-box}#spP svg,#spP img{max-width:100%}#spP .pp-hero>div{min-width:0!important}#spP .pp-hero h1,#spP .pp-hero p{overflow-wrap:anywhere}
#spP .pp-w{max-width:880px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:14px}
#spP .pp-top{display:flex;align-items:center;gap:12px}
#spP .pp-top img{width:44px;height:44px;border-radius:12px}
#spP .pp-top .pp-tt{flex:1;min-width:0}#spP .pp-top small{display:block;font-size:11px;font-weight:900;letter-spacing:.12em;color:#4F6A95}#spP .pp-top b{font-size:18px;font-weight:900}
#spP .pp-tb{display:flex;gap:6px}#spP .pp-nt span{margin-left:4px}@media(max-width:520px){#spP .pp-nt span{display:none}}#spP .pp-tb button{font:inherit;font-weight:800;font-size:13px;border:2px solid #25406B;background:#fff;color:#25406B;border-radius:12px;padding:6px 10px;cursor:pointer}
#spP .pp-hero{background:#fff;border:2.5px solid #25406B;border-radius:24px;box-shadow:0 4px 0 #25406B;padding:18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
#spP .pp-av{width:64px;height:64px;border-radius:50%;background:#FFE08A;border:2.5px solid #25406B;display:grid;place-items:center;font-weight:900;font-size:24px;flex:none}
#spP .pp-hero h1{margin:0;font-size:24px;font-weight:900;line-height:1.15}#spP .pp-hero p{margin:3px 0 0;font-weight:700;color:#5E7598;font-size:14px}
#spP .pp-avi{background:none;padding:0;overflow:hidden;width:84px;height:84px}#spP .pp-avi img{width:100%;height:100%;display:block}
#spP .pp-ave{display:inline-block;margin:8px 8px 0 0;font:inherit;font-weight:900;font-size:13px;border:2px solid #25406B;background:#fff;color:#25406B;border-radius:99px;padding:5px 12px;cursor:pointer;box-shadow:0 2px 0 #25406B}
#ppAvO{position:fixed;inset:0;z-index:9800;background:rgba(5,20,50,.55);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto}#ppAvO .pp-avbx{background:#fff;border:3px solid #25406B;border-radius:24px;box-shadow:0 6px 0 #25406B;padding:16px;width:100%;max-width:520px;max-height:calc(100vh - 28px);overflow:auto;color-scheme:light}.pp-lbh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.pp-lbh h2{margin:0}.pp-lbadd{margin:0!important;background:#FFE08A!important}.pp-lb{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1.5px solid #E3ECF8}.pp-lbt{flex:1;min-width:0}.pp-lbt b{display:block;font-size:15.5px}.pp-lbt small{color:#62789B;font-weight:700}.pp-lbt p{margin:6px 0 0;font-size:13.5px;color:#25406B;white-space:pre-wrap;overflow-wrap:anywhere}.pp-lbs{display:block;color:#E9A800;font-size:15px;letter-spacing:1px}.pp-lbb{display:flex;gap:4px}.pp-lbb button{font:inherit;border:2px solid #D5E5F8;background:#fff;border-radius:10px;width:36px;height:34px;cursor:pointer}.pp-lbf h3{margin:0 0 10px;font-family:Nunito,system-ui,sans-serif;color:#25406B}.pp-lbf label{display:block;font-weight:800;font-size:13.5px;color:#4F6A95;margin:8px 0 0;font-family:Nunito,system-ui,sans-serif}.pp-lbf input,.pp-lbf textarea{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:15px;border:2px solid #D5E5F8;border-radius:12px;padding:9px 10px;margin-top:4px;color:#25406B;background:#fff}.pp-lb2{display:grid;grid-template-columns:1fr 110px;gap:8px}.pp-lbr{display:flex;gap:4px;margin-top:4px}.pp-lbr button{font-size:28px;line-height:1;border:0;background:none;color:#D5DCE7;cursor:pointer;padding:0 2px}.pp-lbr button.on{color:#F2B705}.pp-lbact{display:flex;gap:8px;margin-top:12px}.pp-lbact .pp-ave{margin:0;flex:1;padding:10px;background:#FFE08A}.pp-lbact .pp-lbx{background:#fff;flex:0 0 auto}
.pp-lbhero{position:relative;border-radius:20px;overflow:hidden;min-height:170px;aspect-ratio:1800/764;max-height:300px;width:100%;background:#BFE0FA url(img/lib-oku.webp) right center/cover no-repeat;display:flex;align-items:center;margin:2px 0 10px;box-shadow:inset 0 0 0 1.5px #D5E5F8}.pp-lbhero::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(191,224,250,.96) 0,rgba(191,224,250,.85) 38%,rgba(191,224,250,0) 62%)}.pp-lbhx{position:relative;padding:14px 18px;max-width:58%}.pp-lbhx h2{margin:0 0 6px;font:900 clamp(22px,4vw,32px)/1.05 Nunito,system-ui,sans-serif;color:#25406B}.pp-lbhx .pp-lbst{margin:0 0 10px}.pp-lbhx .pp-lbst span{background:rgba(255,255,255,.85)}@media(max-width:520px){.pp-lbhero{aspect-ratio:auto;min-height:200px;background-position:78% center}.pp-lbhero::before{background:linear-gradient(90deg,rgba(191,224,250,.97) 0,rgba(191,224,250,.88) 52%,rgba(191,224,250,.1) 80%)}.pp-lbhx{max-width:68%;padding:12px}.pp-lbhx .pp-lbst span{font-size:12px;padding:2px 9px}}.pp-lbwi{display:flex;align-items:center;gap:12px;padding:6px 12px 6px 6px}.pp-lbwi img{width:82px;height:62px;object-fit:cover;border-radius:12px;flex:none}.pp-lbwi p{margin:0}.pp-lbempty{display:flex;align-items:center;gap:14px;background:#F4F9FE;border:1.5px solid #D5E5F8;border-radius:18px;padding:10px 14px 10px 10px;margin:8px 0 12px}.pp-lbempty img{width:min(40%,220px);aspect-ratio:4/3;object-fit:cover;border-radius:14px;flex:none}.pp-lbempty b{display:block;font:900 18px Nunito,system-ui,sans-serif;color:#25406B}.pp-lbempty p{margin:4px 0 10px;color:#4F6A95;font-weight:700;font-size:14px}.pp-lbwk{margin:6px 0 2px;padding:7px 11px;border-radius:12px;background:#EAF7F0;border:1.5px solid #BFE3CF;color:#1F6B4A;font-size:13px;font-weight:700}.pp-lbwk.on{background:#FFF6DA;border-color:#F0D58A;color:#7A5A00}.pp-lbst{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 10px}.pp-lbst span{background:#F4F8FE;border:2px solid #D5E5F8;border-radius:99px;padding:3px 12px;font-size:13px;font-weight:800;color:#4F6A95}.pp-lbst b{color:#25406B;font-weight:900}.pp-lbst .pp-lblv{background:#FFF3CC;border-color:#F3DC8F;color:#7A5A12}.pp-shelf{background:linear-gradient(180deg,#8B5A2B,#6E4520);border-radius:18px;padding:14px 14px 4px;box-shadow:inset 0 0 0 4px #5A3818,inset 0 6px 18px rgba(0,0,0,.35)}.pp-row2{margin-bottom:12px}.pp-books2{display:flex;align-items:flex-end;gap:3px;min-height:150px;padding:0 6px;background:linear-gradient(180deg,#5E3A1A,#4A2D13);border-radius:8px 8px 0 0;box-shadow:inset 0 10px 16px rgba(0,0,0,.35);overflow:hidden}.pp-board{height:14px;background:linear-gradient(180deg,#C48A4E,#9A6533);border-radius:3px;box-shadow:0 4px 0 #6B421D,0 7px 10px rgba(0,0,0,.35)}.pp-sp{position:relative;flex:none;border:0;padding:0;cursor:pointer;border-radius:4px 4px 2px 2px;background:linear-gradient(90deg,var(--c2) 0,var(--c1) 22%,var(--c1) 70%,var(--c2) 100%);box-shadow:inset -2px 0 0 rgba(0,0,0,.18),0 -1px 0 rgba(255,255,255,.3) inset;display:flex;align-items:center;justify-content:center;transition:transform .2s;transform-origin:bottom center;animation:ppSpIn .45s cubic-bezier(.2,1.4,.4,1) both}.pp-sp:hover,.pp-sp:focus-visible{transform:translateY(-8px) rotate(-2deg);outline:none}.pp-sp span{writing-mode:vertical-rl;transform:rotate(180deg);color:#fff;font:900 12.5px/1.05 Nunito,system-ui,sans-serif;max-height:calc(100% - 26px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 0 rgba(0,0,0,.35)}.pp-sp em{position:absolute;top:4px;left:50%;transform:translateX(-50%);font-style:normal;font-size:11px;color:#FFE08A;text-shadow:0 1px 0 rgba(0,0,0,.4)}.pp-spb{position:absolute;left:0;right:0;bottom:12px;height:3px;background:rgba(255,224,138,.85)}.pp-spb.b2{bottom:auto;top:18px;height:2px;opacity:.7}.pp-spadd{width:40px;height:120px;background:repeating-linear-gradient(135deg,rgba(255,255,255,.08) 0 6px,transparent 6px 12px);border:2.5px dashed rgba(255,224,138,.7);animation:none}.pp-spadd span{transform:none;writing-mode:horizontal-tb;font-size:24px;color:#FFE08A}@keyframes ppSpIn{from{opacity:0;transform:translateY(-30px)}}.pp-bkd{text-align:left}.pp-bkc{background:linear-gradient(135deg,var(--c1),var(--c2));color:#fff;border-radius:14px;padding:22px 16px;margin-bottom:10px;box-shadow:inset 8px 0 0 rgba(0,0,0,.15)}.pp-bkc b{display:block;font:900 22px/1.15 Nunito,system-ui,sans-serif}.pp-bkc small{display:block;margin-top:6px;font:800 14px Nunito,system-ui,sans-serif;opacity:.9}.pp-bki{font-family:Nunito,system-ui,sans-serif;color:#25406B}.pp-bko{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.5;margin:8px 0 0}.pp-bkd .pp-lbact .pp-ave{flex:1}@media(prefers-reduced-motion:reduce){.pp-sp{animation:none}}
.pp-averr{color:#C4503F;font-weight:800;font-size:13px;margin:8px 0 0;font-family:Nunito,system-ui,sans-serif}
#spP .pp-te{border:2px solid #D5E5F8;border-radius:16px;padding:10px;margin-bottom:8px}#spP .pp-teh{display:inline-block;background:#3D7CC9;color:#fff;font-weight:900;font-size:12.5px;border-radius:99px;padding:2px 12px;margin-bottom:8px}#spP .pp-tep{background:#B9741F}#spP .pp-tg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}#spP .pp-tg2{grid-template-columns:repeat(2,1fr)}#spP .pp-tn{background:#F7FBFF;border-radius:12px;padding:8px 4px;text-align:center}#spP .pp-tn small{display:block;font-size:11.5px;font-weight:800;color:#5E7598}#spP .pp-tn b{display:block;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}#spP .pp-tns{background:#EAF3FE}#spP .pp-tav{display:flex;align-items:center;justify-content:space-between;background:#FFF3CC;border-radius:14px;padding:10px 14px;font-weight:900}#spP .pp-tav b{font-size:24px}@media (max-width:480px){#spP .pp-tg{grid-template-columns:repeat(2,1fr)}}
#spP .pp-chip{display:inline-block;font-size:12px;font-weight:900;border-radius:99px;padding:3px 10px;background:#FFE08A;border:2px solid #25406B;margin-top:6px}
#spP .pp-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
#spP .pp-k{background:#fff;border:2px solid #D5E5F8;border-radius:18px;padding:12px;text-align:center}
#spP .pp-k b{display:block;font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}#spP .pp-k small{font-size:12px;font-weight:800;color:#5E7598}
#spP .pp-card{background:#fff;border:2px solid #D5E5F8;border-radius:22px;padding:16px}
#spP h2{margin:0 0 10px;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px}
#spP .pp-mut{color:#5E7598;font-weight:600;font-size:13px}
#spP .pp-bg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#spP .pp-bc{border:2px solid #D5E5F8;border-radius:16px;padding:12px}
#spP summary .pp-rt b,#spP summary .pp-rt small{display:block}#spP .pp-bc small strong{font-weight:900;color:#25406B}
#spP .pp-bc .pp-be{font-size:30px;letter-spacing:2px;min-height:38px}#spP .pp-bc b{display:block;font-size:15px}#spP .pp-bc small{display:block;font-size:12.5px;font-weight:700;color:#5E7598;margin-top:3px}
#spP .pp-bar{height:10px;border-radius:99px;background:#EAF2FC;overflow:hidden;margin-top:8px}#spP .pp-bar i{display:block;height:100%;background:#2E8B6A;border-radius:99px}
#spP .pp-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #EAF2FC}#spP .pp-row:first-of-type{border-top:0}
#spP .pp-row .pp-rt{flex:1;min-width:0}#spP .pp-row .pp-rt b{display:block;font-size:14.5px}#spP .pp-row .pp-rt small{display:block;font-size:12.5px;color:#5E7598;font-weight:700}
#spP .pp-pv{font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}#spP .pp-pos{color:#2E8B6A}#spP .pp-neg{color:#C4503F}
#spP .pp-dots{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}#spP .pp-dots span{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;font-size:12px;font-weight:900;background:#EAF2FC;color:#5E7598}
#spP .pp-dots .s-y{background:#DDF3E9;color:#2E8B6A}#spP .pp-dots .s-n{background:#FBE1DC;color:#C4503F}#spP .pp-dots .s-e{background:#FCEBCF;color:#B9741F}
#spP table{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}#spP .pp-tw{overflow-x:auto}
#spP th{font-size:11.5px;font-weight:900;color:#5E7598;text-align:center;padding:6px 4px;border-bottom:2px solid #EAF2FC;white-space:nowrap}#spP th:first-child,#spP td:first-child{text-align:left}
#spP td{padding:7px 4px;text-align:center;border-bottom:1px solid #F1F6FC;font-weight:700}#spP td.pp-av2{font-weight:900}
#spP .pp-g-y{color:#2E8B6A}#spP .pp-g-e{color:#B9741F}#spP .pp-g-n{color:#C4503F}
#spP details{border-top:1px solid #EAF2FC;padding:8px 0}#spP summary{cursor:pointer;list-style:none;display:flex;gap:10px;align-items:center}#spP summary::-webkit-details-marker{display:none}
#spP .pp-sub{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:8px}#spP .pp-sub div{background:#F7FBFF;border-radius:10px;padding:6px 8px;font-size:12.5px;font-weight:700}
#spP svg text{font-family:inherit}
#spP .ex-chips{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;margin:10px -2px 4px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
#spP .ex-chips button{flex:none;scroll-snap-align:center;text-align:left;font:inherit;color:#25406B;background:#F7FBFF;border:2px solid #D5E5F8;border-radius:14px;padding:8px 12px;cursor:pointer;max-width:200px}
#spP .ex-chips button b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#spP .ex-chips button small{font-size:12px;font-weight:700;color:#5E7598}
#spP .ex-chips button.on{background:#FFE08A;border-color:#25406B;box-shadow:0 3px 0 #25406B}
#spP .ex-card{border:2.5px solid #25406B;border-radius:20px;padding:14px;margin-top:6px;background:linear-gradient(180deg,#F4F9FF,#fff 120px)}
#spP .ex-hd{display:flex;align-items:center;gap:10px}#spP .ex-hd button{width:44px;height:44px;flex:none;border-radius:50%;border:2px solid #25406B;background:#fff;color:#25406B;font:900 24px/1 Nunito,system-ui,sans-serif;cursor:pointer}#spP .ex-hd button:disabled{opacity:.3;cursor:default}
#spP .ex-ttl{flex:1;min-width:0;text-align:center}#spP .ex-ttl b{display:block;font-size:19px;font-weight:900}#spP .ex-ttl small{font-size:13px;font-weight:700;color:#5E7598}
#spP .ex-badge{margin:10px auto 0;width:max-content;max-width:100%;background:#FFF3CC;border-radius:99px;padding:4px 12px;font-size:13px;font-weight:900}
#spP .ex-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}
#spP .ex-kp>div{background:#fff;border:2px solid #D5E5F8;border-radius:16px;padding:10px;text-align:center;min-width:0}
#spP .ex-kp b{display:block;font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.1}#spP .ex-kp b span{font-size:15px;color:#5E7598}#spP .ex-kp small{display:block;font-size:12px;font-weight:800;color:#5E7598}#spP .ex-kp em{display:block;font-style:normal;font-size:11.5px;font-weight:800;margin-top:4px}
#spP .ex-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;font-weight:800;color:#5E7598;margin:4px 0 6px}#spP .ex-lg i{display:inline-block;vertical-align:middle;margin-right:4px}
#spP .ex-lg .k1{width:18px;height:8px;border-radius:4px;background:#3B7DDD}#spP .ex-lg .k2{width:3px;height:14px;background:#25406B}#spP .ex-lg .k3{width:18px;height:2px;background:#9DBBE6}
#spP .ex-sr{display:grid;grid-template-columns:minmax(110px,1fr) 2fr 124px;gap:12px;align-items:center;padding:10px 0;border-top:1px solid #EAF2FC}#spP .ex-sr:first-child{border-top:0}
#spP .ex-sl b{display:block;font-size:14.5px}#spP .ex-sl small{font-size:12px;font-weight:700;color:#5E7598}
#spP .ex-sb{display:flex;align-items:center;gap:10px;min-width:0}#spP .ex-tr{position:relative;flex:1;height:14px;border-radius:99px;background:#EAF2FC}
#spP .ex-tr i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:#3B7DDD}#spP .ex-tr i.lo{background:#E8915F}
#spP .ex-tr em{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1.5px;background:#25406B;border-radius:2px}
#spP .ex-sv{width:76px;flex:none;text-align:right;font-variant-numeric:tabular-nums}#spP .ex-sv b{font-size:17px;font-weight:900}#spP .ex-sv span{font-size:12px;color:#5E7598;font-weight:800}#spP .ex-sv small{display:block;font-size:11.5px;font-weight:700;color:#5E7598}
#spP .ex-sp{display:flex;justify-content:flex-end}
@media (max-width:640px){#spP .ex-kp{grid-template-columns:repeat(2,1fr)}#spP .ex-sr{grid-template-columns:1fr auto;gap:6px 10px}#spP .ex-sb{grid-column:1/-1;grid-row:2}#spP .ex-sp{grid-row:1;grid-column:2}}
#spP .pp-books{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#spP .pp-books span{font-size:12px;font-weight:800;background:#FFF3CC;border-radius:8px;padding:3px 8px}
#spP .pp-foot{text-align:center;font-size:12px;font-weight:700;color:#5E7598;margin-top:6px}
#spP .pp-empty{font-size:13.5px;color:#5E7598;font-weight:700}
@media (max-width:640px){#spP .pp-kp{grid-template-columns:repeat(2,1fr)}#spP .pp-bg{grid-template-columns:1fr}#spP .pp-hero h1{font-size:20px}}
#spP .ex-ch{margin:6px 0 10px}#spP .ex-ch>b{display:block;font-size:14px;font-weight:800;margin:0 0 4px}
#spP .pp-cpw8.lk{background:#F1EEE7;color:#7D786E}
#spP .pp-rqzl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#spP .pp-rqf .pp-rqzl button.on,#spP .pp-rqf .pp-rqzl button.on b{color:#1E1D1A}#spP .pp-rqf .pp-rqzl{display:grid}#spP .pp-rqf .pp-rqzl button{width:100%;margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;border:1.5px solid #E8E2D6;background:#fff;border-radius:14px;padding:9px 10px;font:inherit;color:inherit;cursor:pointer;min-width:0}#spP .pp-rqzl button b{font-size:14px;font-weight:900}#spP .pp-rqzl button em{font-style:normal;font-size:11.5px;font-weight:800;color:#7D786E}#spP .pp-rqzl button small{font-size:11.5px;line-height:1.3;color:#7D786E}#spP .pp-rqzl button.on.zl-g{background:#E7F6EC;border-color:#2E8B6A}#spP .pp-rqzl button.on.zl-r{background:#FFF3CC;border-color:#E9B949}#spP .pp-rqzl button.on.zl-y{background:#FBE2DE;border-color:#C4503F}@media (max-width:420px){#spP .pp-rqzl{grid-template-columns:1fr}}
#spP .pp-cpzl{margin:10px 0 0;font-size:13px;font-weight:700;border-radius:12px;padding:7px 11px}#spP .pp-cpzl.zl-g{background:#E7F6EC;color:#1F6B4A}#spP .pp-cpzl.zl-r{background:#FFF3CC;color:#7A5A0B}#spP .pp-cpzl.zl-y{background:#FBE2DE;color:#9A3426}
#spP .pp-cpedr{display:grid;grid-template-columns:1fr 1fr;gap:8px}#spP .pp-cpw8.oz{background:#EAE2FB;color:#5B3BB0}
#spP .pp-oz{margin-top:10px;border:1.5px solid #D9CCF5;background:#FBF9FF}#spP .pp-ozh{display:flex;align-items:center;justify-content:space-between}#spP .pp-ozh b{font-size:16px;font-weight:900}#spP .pp-ozh button{border:0;background:none;font-size:18px;cursor:pointer;color:#7D786E}#spP .pp-ozp{margin:4px 0 8px;font-size:13px;color:#62789B;line-height:1.45}
#spP .pp-ozs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}#spP .pp-ozs span{background:#fff;border:1px solid #E8E2D6;border-radius:99px;padding:5px 11px;font-size:12.5px;font-weight:700;color:#62789B}#spP .pp-ozs b{color:#25406B}
#spP .pp-ozd{border-left:4px solid var(--dc);background:#fff;border-radius:12px;padding:8px 10px;margin:8px 0}#spP .pp-ozdh{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}#spP .pp-ozdh b{color:var(--dc);font-weight:900;font-size:14px}#spP .pp-ozdh span{display:flex;align-items:center;gap:4px}#spP .pp-ozdh button{border:1.5px solid #E8E2D6;background:#fff;border-radius:99px;padding:3px 9px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;color:#25406B}#spP .pp-ozdh em{font-style:normal;font-size:11.5px;color:#7D786E;font-weight:700}
#spP .pp-ozr{display:grid;grid-template-columns:1fr auto 66px;align-items:center;gap:8px;padding:5px 0;border-top:1px dashed #EEE8DC}#spP .pp-ozr>span{min-width:0;display:flex;flex-direction:column}#spP .pp-ozr>span b{font-size:13px;font-weight:800}#spP .pp-ozr>span small{font-size:11.5px;color:#7D786E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#spP .pp-ozr label{display:flex;align-items:center;gap:4px}#spP .pp-ozr input{width:62px;border:1.5px solid #D5E5F8;border-radius:10px;padding:6px 6px;font:inherit;font-weight:800;text-align:center}#spP .pp-ozr.ch input{border-color:#7A4FD0;background:#F3EEFF}#spP .pp-ozr label em{font-style:normal;font-size:11.5px;color:#7D786E}#spP .pp-ozm{font-size:12px;font-weight:800;color:#25406B;text-align:right}#spP .pp-ozm s{color:#A59F94;font-weight:600}
#spP .pp-dm{border:1.5px solid #F2D27A;background:linear-gradient(135deg,#FFFBEF,#FFF3CC)!important}#spP .pp-dmh{display:flex;align-items:center;gap:8px;margin-bottom:6px}#spP .pp-dmh b{font-size:15.5px;font-weight:900}#spP .pp-dmh .pp-bdg{position:static}
#spP .pp-dm1{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;background:#fff;border-radius:14px;margin:6px 0;border:1px solid #F1E6C4}#spP .pp-dm1.new{border-color:#E9B949;box-shadow:0 0 0 2px #FFE08A inset}#spP .pp-dm1 em{font-style:normal;font-size:22px;line-height:1.1}#spP .pp-dm1 span{display:flex;flex-direction:column;min-width:0}#spP .pp-dm1 b{font-size:14px;font-weight:700;white-space:pre-wrap;word-wrap:break-word;line-height:1.4}#spP .pp-dm1 small{font-size:11.5px;color:#7D786E;font-weight:700;margin-top:2px}
#spP .pp-dm details summary{cursor:pointer;font-size:12.5px;font-weight:800;color:#7A5A0B;margin:4px 0}#spP .pp-dmf{margin:6px 0 0;font-size:11.5px;color:#7D786E}
#spP .pp-ozg{background:#fff;border-radius:12px;padding:8px 10px;margin:8px 0;border:1px solid #EEE8DC}#spP .pp-ozgd{display:block;font-size:13px;font-weight:900;color:#25406B;margin-bottom:4px}
#spP .pp-oz .pp-ozr{grid-template-columns:1fr auto;border-left:4px solid var(--dc);padding:6px 0 6px 8px;border-top:1px dashed #EEE8DC}#spP .pp-ozc{display:flex;flex-wrap:wrap;gap:6px;min-width:0}#spP .pp-ozc select{border:1.5px solid #D5E5F8;border-radius:10px;padding:6px 8px;font:inherit;font-size:13px;font-weight:700;background:#fff;color:#25406B;max-width:100%}#spP .pp-ozr.ch .pp-ozc select{border-color:#C9B7F1}
#spP .pp-ozv{display:flex;flex-direction:column;align-items:flex-end;gap:2px}#spP .pp-ozl{font-size:12.5px;font-weight:800;color:#7D786E}
#spP .pp-rqkeep{margin:10px 0 0;padding:9px 11px;border-radius:12px;background:#EAF6EE;color:#1F6B4A;font-size:13px;font-weight:700;line-height:1.4}
#spP .pp-gp{display:flex;align-items:center;gap:12px}#spP .pp-gp>span{font-size:30px}#spP .pp-gp b{display:block;font-size:15px;font-weight:900}#spP .pp-gp small{font-size:12.5px;color:#7D786E;font-weight:700}
#spP .ex-an{margin:12px 0;background:#FBF8F1;border:1.5px solid #E8E2D6;border-radius:16px;padding:12px 14px}#spP .ex-an>b{display:block;font-size:15px;font-weight:900;margin-bottom:6px}
#spP .ex-an p{display:flex;gap:8px;margin:6px 0;font-size:13.5px;line-height:1.45}#spP .ex-an i{font-style:normal;flex:none}
#spP .ex-mini{margin:12px 0}#spP .ex-mini>b{display:block;font-size:15px;font-weight:900;margin-bottom:8px}#spP .ex-mini>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#spP .ex-mc{background:#fff;border:1.5px solid #E8E2D6;border-radius:14px;padding:8px 10px}#spP .ex-mc>div{display:flex;justify-content:space-between;align-items:baseline;gap:6px}#spP .ex-mc b{font-size:13px;font-weight:800}#spP .ex-mc em{font-style:normal;font-size:12px;font-weight:900}#spP .ex-mc small{display:block;font-size:11px;color:#7D786E;margin-top:2px}
`;

/* Deneme bölümü (veli/öğrenci): yalnız puan, toplam net, ders netleri ve D/Y/B. Sıra, yüzdelik ve sınıf ortalaması YOK. */
function chart(ex, sel, k, title, col) {
  const pts = ex.map((e, i) => [i, e[k]]).filter(p => p[1] != null); if (pts.length < 2) return '';
  const W = 640, H = 190, L = 40, R = 14, T = 18, B = 34;
  const vals = pts.map(p => p[1]); let mx = Math.max(...vals), mn = Math.min(...vals), st = k === 'p' ? 25 : 5;
  mx = Math.ceil((mx + st / 2) / st) * st; mn = Math.max(0, Math.floor((mn - st / 2) / st) * st); if (mx === mn) mx = mn + st;
  const x = i => L + i * (W - L - R) / (ex.length - 1), y = v => T + (mx - v) * (H - T - B) / (mx - mn);
  let g = ''; const step = Math.max(st, Math.round((mx - mn) / 4 / st) * st);
  for (let v = mn; v <= mx + .01; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#EEE8DC"/><text x="${L - 6}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#7D786E">${v}</text>`;
  const lab = ex.map((e, i) => (i === 0 || i === ex.length - 1 || ex.length <= 6) ? `<text x="${x(i)}" y="${H - 12}" font-size="10.5" text-anchor="${i === 0 ? 'start' : i === ex.length - 1 ? 'end' : 'middle'}" fill="#7D786E">${esc(fd(e.d, { day: 'numeric', month: 'short' }))}</text>` : '').join('');
  const path = pts.map((p, j) => (j ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
  const area = path + ` L${x(pts[pts.length - 1][0]).toFixed(1)} ${H - B} L${x(pts[0][0]).toFixed(1)} ${H - B} Z`;
  const dots = pts.map(p => { const i = p[0], v = p[1], on = i === sel; return `<g data-ex="${i}" style="cursor:pointer"><circle cx="${x(i)}" cy="${y(v)}" r="14" fill="transparent"/>${on ? `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" stroke="#FFE08A" stroke-width="10" opacity=".7"/>` : ''}<circle cx="${x(i)}" cy="${y(v)}" r="${on ? 7 : 4}" fill="${on ? '#fff' : col}" stroke="${col}" stroke-width="3"/>${on || ex.length <= 6 ? `<text x="${x(i) + (i === 0 ? -4 : i === ex.length - 1 ? 4 : 0)}" y="${y(v) - 12}" font-size="11.5" font-weight="800" text-anchor="${i === 0 ? 'start' : i === ex.length - 1 ? 'end' : 'middle'}" fill="#1E1D1A">${fmt(v)}</text>` : ''}</g>`; }).join('');
  return `<div class="ex-ch"><b>${title}</b><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${title}">${g}<path d="${area}" fill="${col}" opacity=".08"/><path d="${path}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>${dots}${lab}</svg></div>`;
}
function spark(vals, sel) {
  const pts = vals.map((v, i) => [i, v]).filter(p => p[1] != null); if (pts.length < 2) return '';
  const W = 120, H = 34, mx = Math.max(...pts.map(p => p[1])), mn = Math.min(...pts.map(p => p[1])), n = vals.length - 1 || 1;
  const X = i => 4 + i * (W - 8) / n, Y = v => 4 + (mx - v) * (H - 8) / ((mx - mn) || 1);
  const s = vals[sel];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="${pts.map((p, k) => (k ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#9DBBE6" stroke-width="2"/>${s != null ? `<circle cx="${X(sel)}" cy="${Y(s)}" r="4" fill="#3B7DDD"/>` : ''}</svg>`;
}
/* öğrencinin kendi denemelerinden analiz (yalnız kendi verisi) */
function exAnaliz(ex, sel) {
  const E = ex.slice(0, sel + 1), cur = E[E.length - 1], first = E[0], prev = E.length > 1 ? E[E.length - 2] : null, L = [];
  if (!cur) return '';
  const rate = (e, n) => { const q = e.s.find(z => z.n === n); return q && q.v != null && +q.q ? q.v / q.q : null; };
  const subs = cur.s.filter(z => z.v != null);
  if (E.length >= 2 && first.t != null && cur.t != null) { const d = Math.round((cur.t - first.t) * 100) / 100; L.push([d >= 0 ? '📈' : '📉', d >= 0 ? `İlk denemeden bu yana toplam net <b>+${fmt(d)}</b> arttı.` : `İlk denemeye göre toplam net <b>${fmt(d)}</b>. Birlikte toparlayabiliriz.`]); }
  if (E.length >= 2 && first.p != null && cur.p != null) { const d = Math.round((cur.p - first.p) * 100) / 100; if (Math.abs(d) >= 1) L.push(['🏅', `Puan ilk denemeye göre <b>${d > 0 ? '+' : ''}${fmt(d)}</b> ${d > 0 ? 'yükseldi' : 'değişti'}.`]); }
  if (prev) {
    const ch = subs.map(z => { const p2 = prev.s.find(k => k.n === z.n); return p2 && p2.v != null ? { n: z.n, d: Math.round((z.v - p2.v) * 100) / 100 } : null; }).filter(Boolean).sort((a, b) => b.d - a.d);
    if (ch.length && ch[0].d > 0.3) L.push(['🚀', `Önceki denemeye göre en çok gelişen ders: <b>${esc(ch[0].n)}</b> (+${fmt(ch[0].d)} net).`]);
    const lo = ch[ch.length - 1]; if (lo && lo.d < -0.3) L.push(['🔎', `<b>${esc(lo.n)}</b> dersinde ${fmt(-lo.d)} net geriledi; bu derse biraz daha zaman ayırmak iyi olur.`]);
  }
  const R = subs.map(z => ({ n: z.n, r: rate(cur, z.n) })).filter(z => z.r != null).sort((a, b) => b.r - a.r);
  if (R.length >= 2) { L.push(['💪', `En güçlü ders: <b>${esc(R[0].n)}</b> (net oranı %${Math.round(Math.max(0, R[0].r) * 100)}).`]); const w = R[R.length - 1]; if (w.r < .6) L.push(['🎯', `Çalışılması gereken ders: <b>${esc(w.n)}</b> (net oranı %${Math.round(Math.max(0, w.r) * 100)}).`]); }
  const yt = e => e.s.reduce((a, z) => a + (z.y || 0), 0), hasY = e => e.s.some(z => z.d != null);
  if (prev && hasY(cur) && hasY(prev)) { const a = yt(prev), b = yt(cur); if (b < a) L.push(['✅', `Yanlış sayısı ${a} → <b>${b}</b>: dikkatli okumanın karşılığı!`]); else if (b > a + 2) L.push(['⚠️', `Yanlış sayısı ${a} → <b>${b}</b>. Emin olmadığın soruları boş bırakmak neti korur (3 yanlış 1 doğruyu götürür).`]); }
  const best = Math.max(...ex.map(z => z.t ?? -1e9)); if (E.length >= 2 && cur.t === best) L.push(['🌟', 'Bu, şimdiye kadarki en yüksek toplam netin!']);
  if (!L.length) return '';
  return `<div class="ex-an"><b>🧭 Gelişim analizi</b>${L.map(x => `<p><i>${x[0]}</i><span>${x[1]}</span></p>`).join('')}</div>`;
}
function exSubCharts(ex, sel) {
  if (ex.length < 2) return '';
  const N = []; ex.forEach(e => e.s.forEach(z => { if (N.indexOf(z.n) < 0) N.push(z.n); }));
  const box = N.map(n => { const vals = ex.map(e => { const q = e.s.find(z => z.n === n); return q && q.v != null ? q.v : null; }), have = vals.filter(v => v != null); if (have.length < 2) return '';
    const q = (ex[sel].s.find(z => z.n === n) || {}).q || '', first = have[0], last = have[have.length - 1], d = Math.round((last - first) * 100) / 100;
    return `<div class="ex-mc"><div><b>${esc(n)}</b><em class="${d > .3 ? 'pp-pos' : d < -.3 ? 'pp-neg' : 'pp-mut'}">${d > .3 ? '▲ +' : d < -.3 ? '▼ ' : '➡ '}${fmt(d)}</em></div>${spark(vals, sel)}<small>${have.map(fmt).join(' → ')}${q ? ' / ' + q : ''}</small></div>`; }).join('');
  return box ? `<div class="ex-mini"><b>📊 Ders ders gelişim</b><div>${box}</div></div>` : '';
}
function examSec(ex, sel) {
  if (!ex.length) return '<h2>📊 Deneme sonuçları</h2><p class="pp-empty">' + (examSec.off ? '🔒 Deneme sonuçları öğretmenin tarafından paylaşıldığında burada görünecek.' : 'Henüz deneme sonucu yok.') + '</p>';
  const e = ex[sel], pr = sel > 0 ? ex[sel - 1] : null, dt = pr && e.t != null && pr.t != null ? Math.round((e.t - pr.t) * 100) / 100 : null;
  const dp = pr && e.p != null && pr.p != null ? Math.round((e.p - pr.p) * 100) / 100 : null;
  const best = Math.max(...ex.map(z => z.t ?? -1e9)), isBest = e.t === best && ex.length > 1;
  const chips = ex.map((z, i) => `<button class="${i === sel ? 'on' : ''}" data-ex="${i}"><b>${esc(z.n)}</b><small>${esc(fd(z.d, { day: 'numeric', month: 'short' }))} · ${z.p != null ? fmt(z.p) + ' puan' : fmt(z.t) + ' net'}</small></button>`).join('');
  const subs = e.s.filter(s => s.v != null);
  const rows = subs.map(s => {
    const M = Math.max(+s.q || 0, s.v || 0, 1), w = Math.max(0, (s.v || 0) / M * 100), p2 = pr ? pr.s.find(k => k.n === s.n) : null, dd = p2 && p2.v != null ? Math.round((s.v - p2.v) * 100) / 100 : null;
    const tr = ex.map(z => { const q = z.s.find(k => k.n === s.n); return q ? q.v : null; });
    return `<div class="ex-sr"><div class="ex-sl"><b>${esc(s.n)}</b><small>${s.d != null ? `D ${s.d} · Y ${s.y}${s.q ? ' · B ' + Math.max(0, s.q - s.d - s.y) : ''}` : (s.q ? s.q + ' soru' : '')}</small></div>
      <div class="ex-sb"><div class="ex-tr"><i class="${dd != null && dd < -0.3 ? 'lo' : ''}" style="width:${w}%"></i></div><div class="ex-sv"><b>${fmt(s.v)}</b>${s.q ? `<span>/${s.q}</span>` : ''}<small>${dd == null ? 'net' : (dd > 0 ? '▲ +' : dd < 0 ? '▼ ' : '') + fmt(dd)}</small></div></div>
      <div class="ex-sp">${spark(tr, sel)}</div></div>`;
  }).join('');
  const kD = subs.reduce((a, z) => a + (z.d || 0), 0), kY = subs.reduce((a, z) => a + (z.y || 0), 0), hasDY = subs.some(z => z.d != null);
  return `<h2>📊 Deneme sonuçları <span class="pp-mut" style="margin-left:auto;font-size:13px">${ex.length} deneme</span></h2>
  ${ex.some(z => z.p != null) ? chart(ex, sel, 'p', '🏅 Puan gelişimi', '#D9822B') : ''}${chart(ex, sel, 't', '📈 Toplam net gelişimi', '#3B7DDD')}
  <div class="ex-chips" role="tablist">${chips}</div>
  <div class="ex-card">
    <div class="ex-hd"><button data-ex="p" ${sel ? '' : 'disabled'} aria-label="Önceki deneme">‹</button><div class="ex-ttl"><b>${esc(e.n)}</b><small>${fd(e.d, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</small></div><button data-ex="n" ${sel < ex.length - 1 ? '' : 'disabled'} aria-label="Sonraki deneme">›</button></div>
    ${isBest ? '<div class="ex-badge">🌟 Şimdiye kadarki en yüksek net!</div>' : ''}
    <div class="ex-kp">
      <div><b>${e.p != null ? fmt(e.p) : '—'}</b><small>Puan</small>${dp != null ? `<em class="${dp >= 0 ? 'pp-pos' : 'pp-neg'}">${dp > 0 ? '▲ +' : dp < 0 ? '▼ ' : ''}${fmt(dp)}</em>` : ''}</div>
      <div><b>${fmt(e.t)}</b><small>Toplam net</small>${dt != null ? `<em class="${dt >= 0 ? 'pp-pos' : 'pp-neg'}">${dt > 0 ? '▲ +' : dt < 0 ? '▼ ' : ''}${fmt(dt)} önceki denemeye göre</em>` : '<em class="pp-mut">ilk deneme</em>'}</div>
      ${hasDY ? `<div><b>${kD}</b><small>Doğru</small></div><div><b>${kY}</b><small>Yanlış</small></div>` : ''}
    </div>
    <div class="ex-lg"><span><i class="k1"></i> Net (soru sayısına göre)</span><span><i class="k3"></i> Dersin bütün denemelerdeki seyri</span></div>
    <div class="ex-subs">${rows || '<p class="pp-empty">Bu deneme için ders netleri girilmemiş.</p>'}</div>
  </div>
  ${exAnaliz(ex, sel)}${exSubCharts(ex, sel)}`;
}
function openAv(cur, save, ak, tab) {
  const o = document.createElement('div'); o.id = 'ppAvO';
  o.innerHTML = '<div class="pp-avbx"><div id="ppAvH"></div></div>'; document.body.appendChild(o);
  const close = () => o.remove();
  window.SPAvatar.editor(o.querySelector('#ppAvH'), cur || window.SPAvatar.random(), {
    ak: ak || null, tab: tab || '',
    title: 'Avatarını yap 🎨', sub: 'Kendine benzet ya da hayalindeki karakteri seç. Öğretmenin de görecek.',
    onSave: async a => { const b = o.querySelector('[data-ava="ok"]'); if (b) { b.disabled = true; b.textContent = 'Kaydediliyor…'; } try { await save(a); close(); } catch (e) { if (b) { b.disabled = false; b.textContent = '✓ Kaydet'; } alert0(o, 'Kaydedilemedi. İnternet bağlantını kontrol edip tekrar dene.'); } },
    onCancel: close
  });
  o.addEventListener('click', ev => { if (ev.target === o) close(); });
}
function alert0(o, m) { let e = o.querySelector('.pp-averr'); if (!e) { e = document.createElement('p'); e.className = 'pp-averr'; o.querySelector('.pp-avbx').appendChild(e); } e.textContent = m; }
const gcl = v => v == null ? '' : v < 50 ? 'pp-g-n' : v < 70 ? 'pp-g-e' : 'pp-g-y';
const SY = { y: '✓', n: '✗', e: '½', a: '–', p: '·' }, SYpm = { y: '+', n: '−', a: '–', p: '·' }, SYatt = { y: '✓', n: '✗', e: 'İ', p: '·' };


// ---- Öğrencinin kendi kitaplığı (bkreq/{giriş kimliği}) ----
const LBK = 'sp-portal-lib';
const wk0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const LBW = 'sp-portal-lib-wk';
const stars = n => '★★★★★'.slice(0, n || 0) + '☆☆☆☆☆'.slice(0, 5 - (n || 0));
function libInit(box, lib) {
  if (!box) return;
  /* Yerel kopya her öğrenci girişine ayrı (aynı cihazı kullanan kardeşlerin kitapları karışmasın) */
  const pid = String((window.SPPushCtx && window.SPPushCtx.pid) || 'x').slice(0, 40), KL = LBK + '-' + pid, KW = LBW + '-' + pid, KP = LBK + '-bekle-' + pid;
  let L = []; try { L = JSON.parse(localStorage.getItem(KL) || '[]'); } catch (e) {}
  const COL = [['#E2463B','#B8322A'],['#3D7CC9','#2C5E9E'],['#2E8B6A','#1F6A50'],['#F2B705','#C99400'],['#8E5BC7','#6C3FA3'],['#E8771E','#BF5C10'],['#1FA3A3','#157E7E'],['#D94C8A','#B0346C'],['#5B6FD6','#4152B0'],['#7A9A2E','#5C7720']];
  const hash = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); };
  const spine = b => { const c = COL[hash(b.id + b.t) % COL.length], pg = +b.p || 150, w = Math.round(Math.max(30, Math.min(54, 26 + pg / 14))), h = Math.round(Math.max(118, Math.min(168, 112 + (hash(b.t) % 56))));
    return `<button class="pp-sp" data-lb="see" data-id="${esc(b.id)}" style="--c1:${c[0]};--c2:${c[1]};width:${w}px;height:${h}px" title="${esc(b.t)}"><i class="pp-spb"></i><span>${esc(b.t)}</span>${b.r >= 4 ? '<em>★</em>' : ''}<i class="pp-spb b2"></i></button>`; };
  const addedWk = () => { const w0 = wk0(); let last = 0; try { last = +localStorage.getItem(KW) || 0; } catch (e) {} return last >= w0 || L.some(b => (b.c || b.at || 0) >= w0); };
  const draw = () => {
    const sorted = L.slice().sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')));
    const pages = L.reduce((a, b) => a + (+b.p || 0), 0);
    const W = Math.max(240, (box.clientWidth || 320) - 36), rows = []; let row = [], used = 0;
    sorted.forEach(b => { const w = Math.round(Math.max(30, Math.min(54, 26 + (+b.p || 150) / 14))) + 3; if (used + w > W - 50 && row.length) { rows.push(row); row = []; used = 0; } row.push(b); used += w; });
    rows.push(row); while (rows.length < 2) rows.push([]);
    const lvl = L.length >= 30 ? ['🏛️', 'Kütüphane Ustası'] : L.length >= 15 ? ['🦉', 'Bilge Okur'] : L.length >= 5 ? ['📗', 'Kitap Kurdu'] : ['🌱', 'Yeni Okur'];
    box.innerHTML = `<div class="pp-lbhero"><div class="pp-lbhx"><h2>Kitaplığım</h2><div class="pp-lbst"><span><b>${L.length}</b> kitap</span>${pages ? `<span><b>${pages.toLocaleString('tr-TR')}</b> sayfa</span>` : ''}<span class="pp-lblv">${lvl[0]} ${lvl[1]}</span></div><button class="pp-ave pp-lbadd" data-lb="add">＋ Kitap ekle</button></div></div>` +
      (addedWk() ? `<div class="pp-lbwk pp-lbwi"><img src="img/lib-kutla.webp" alt="" loading="lazy"><p>✅ <b>Harika!</b> Bu haftanın kitabını ekledin. Yeni kitabını <b>Pazartesi</b> ekleyebilirsin.</p></div>` : `<p class="pp-lbwk on">📖 Haftada en fazla <b>1 kitap</b> ekleyebilirsin. Bu haftaki kitabını ekle!</p>`) +
      (L.length ? '' : `<div class="pp-lbempty"><img src="img/lib-bos.webp" alt="" loading="lazy"><div><b>Rafın seni bekliyor!</b><p>Okuduğun ilk kitabı ekle; rafına dizilsin, lig puanı kazan.</p><button class="pp-ave pp-lbadd" data-lb="add">＋ İlk kitabımı ekle</button></div></div>`) +
      `<div class="pp-shelf">${rows.map((r, i) => `<div class="pp-row2"><div class="pp-books2">${r.map(spine).join('')}${i === rows.length - 1 ? '<button class="pp-sp pp-spadd" data-lb="add" aria-label="Kitap ekle"><span>＋</span></button>' : ''}</div><div class="pp-board"></div></div>`).join('')}</div>` +
      `<p class="pp-mut" style="margin:8px 0 0">${L.length ? 'Bir kitaba dokun: özetini gör, düzenle.' : 'Rafın boş! Okuduğun ilk kitabı ekle, rafına dizilsin. 📖'}</p>`;
  };
  const see = b => { const o = document.createElement('div'); o.id = 'ppAvO'; const c = COL[hash(b.id + b.t) % COL.length];
    o.innerHTML = `<div class="pp-avbx pp-lbf pp-bkd"><div class="pp-bkc" style="--c1:${c[0]};--c2:${c[1]}"><b>${esc(b.t)}</b>${b.a ? `<small>${esc(b.a)}</small>` : ''}</div><div class="pp-bki">${b.r ? `<div class="pp-lbs">${stars(b.r)}</div>` : ''}<p class="pp-mut" style="margin:4px 0">${[b.p ? b.p + ' sayfa' : '', b.d ? 'Bitirdiğin gün: ' + fd(b.d, { day: 'numeric', month: 'long', year: 'numeric' }) : ''].filter(Boolean).map(esc).join(' · ')}</p>${b.o ? `<p class="pp-bko">${esc(b.o)}</p>` : '<p class="pp-mut">Özet yazmadın.</p>'}</div>
      <div class="pp-lbact"><button class="pp-ave" data-sd="ed">✎ Düzenle</button><button class="pp-ave pp-lbx" data-sd="del">🗑 Sil</button><button class="pp-ave pp-lbx" data-sd="x">Kapat</button></div></div>`;
    document.body.appendChild(o);
    o.addEventListener('click', async ev => { if (ev.target === o) return o.remove(); const k = ev.target.closest('[data-sd]'); if (!k) return; const a = k.dataset.sd; o.remove();
      if (a === 'ed') form(b); else if (a === 'del') { if (!confirm('“' + b.t + '” kitaplığından silinsin mi?')) return; const old = L.slice(); L = L.filter(x => x.id !== b.id); draw(); try { await save(); } catch (e) { L = old; draw(); window.alert('Silinemedi. İnternet bağlantını kontrol et.'); } } }); };
  let rzT = null; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (document.body.contains(box)) draw(); }, 200); });
  /* Kaydetme: yerelde hemen saklanır; bulut 20 sn'de onaylamazsa "bekliyor" işaretlenir ve sayfa her açıldığında yeniden gönderilir */
  const okMsg = t => { const m = document.createElement('div'); m.className = 'pp-lbtoast'; m.textContent = t; document.body.appendChild(m); setTimeout(() => m.remove(), 3800); };
  let BID = null; /* bu cihazın bildiği son bulut listesi (kimlikler) */
  const save = async () => {
    try { localStorage.setItem(KL, JSON.stringify(L)); localStorage.setItem(KP, '1'); } catch (e) {}
    /* iki cihaz (telefon + tablet): yazmadan önce buluttaki liste okunur; başka cihazda eklenen kitap korunur, başka cihazda silinen geri gelmez */
    if (BID) { try { const C = await Promise.race([lib.load(), new Promise((_, rj) => setTimeout(() => rj(new Error('zaman')), 8000))]); if (Array.isArray(C)) { const li = new Set(L.map(x => x.id)), ci = new Set(C.map(x => x.id)), n0 = L.length; L = L.filter(x => !(BID.has(x.id) && !ci.has(x.id))); C.forEach(x => { if (!li.has(x.id) && !BID.has(x.id)) L.push(x); }); if (L.length !== n0 || C.some(x => !li.has(x.id) && !BID.has(x.id))) { try { localStorage.setItem(KL, JSON.stringify(L)); } catch (e) {} if (document.body.contains(box)) draw(); } } } catch (e) {} }
    await Promise.race([lib.save(L), new Promise((_, rj) => setTimeout(() => rj(new Error('zaman')), 20000))]);
    BID = new Set(L.map(x => x.id));
    try { localStorage.removeItem(KP); } catch (e) {}
  };
  const form = b => {
    b = b || {}; const o = document.createElement('div'); o.id = 'ppAvO'; const today = ymdL();
    o.innerHTML = `<div class="pp-avbx pp-lbf"><h3>${b.id ? 'Kitabı düzenle' : 'Yeni kitap'} 📖</h3>
      <label>Kitabın adı *<input id="lbT" maxlength="120" value="${esc(b.t || '')}"></label>
      <div class="pp-lb2"><label>Yazar<input id="lbA" maxlength="80" value="${esc(b.a || '')}"></label><label>Sayfa<input id="lbP" type="number" min="1" max="5000" inputmode="numeric" value="${esc(b.p || '')}"></label></div>
      <label>Bitirdiğin gün<input id="lbD" type="date" max="${today}" value="${esc(b.d || today)}"></label>
      <label>Beğenin<div class="pp-lbr">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-r="${i}" class="${(b.r || 0) >= i ? 'on' : ''}">★</button>`).join('')}</div></label>
      <label>Kısa özet <small>(kendi cümlelerinle)</small><textarea id="lbO" rows="5" maxlength="1000" placeholder="Kitap neyi anlatıyor? En çok neyi sevdin?">${esc(b.o || '')}</textarea></label>
      <p class="pp-averr" id="lbE"></p><div class="pp-lbact"><button class="pp-ave" data-lf="ok">✓ Kaydet</button><button class="pp-ave pp-lbx" data-lf="x">Vazgeç</button></div></div>`;
    document.body.appendChild(o); let r = b.r || 0;
    o.addEventListener('click', async ev => {
      if (ev.target === o) return o.remove();
      const rb = ev.target.closest('[data-r]'); if (rb) { r = +rb.dataset.r === r ? 0 : +rb.dataset.r; o.querySelectorAll('[data-r]').forEach(z => z.classList.toggle('on', +z.dataset.r <= r)); return; }
      const f = ev.target.closest('[data-lf]'); if (!f) return; if (f.dataset.lf === 'x') return o.remove();
      const t = o.querySelector('#lbT').value.trim(); if (!t) { o.querySelector('#lbE').textContent = 'Kitabın adını yaz.'; return; }
      const nb = { id: b.id || Math.random().toString(36).slice(2, 10), t, a: o.querySelector('#lbA').value.trim(), p: Math.max(0, Math.min(5000, parseInt(o.querySelector('#lbP').value, 10) || 0)) || '', d: o.querySelector('#lbD').value || '', r, o: o.querySelector('#lbO').value.trim(), at: Date.now(), c: b.id ? (b.c || b.at || Date.now()) : Date.now() };
      if (!b.id && addedWk()) { o.querySelector('#lbE').textContent = 'Haftada en fazla bir kitap ekleyebilirsin.'; return; }
      const old = L.slice(); L = b.id ? L.map(x => x.id === b.id ? nb : x) : L.concat([nb]); if (L.length > 300) L = L.slice(-300);
      f.disabled = true; f.textContent = 'Kaydediliyor…';
      try { await save(); if (!b.id) { try { localStorage.setItem(KW, String(Date.now())); } catch (e) {} } o.remove(); draw(); okMsg('✅ Kaydedildi, öğretmenine gönderildi'); } catch (e) { if (e && e.message === 'zaman') { if (!b.id) { try { localStorage.setItem(KW, String(Date.now())); } catch (x) {} } o.remove(); draw(); okMsg('⏳ İnternet yavaş: kitabın telefonunda kayıtlı, bağlantı gelince öğretmenine gönderilecek'); return; } L = old; try { localStorage.setItem(KL, JSON.stringify(L)); localStorage.removeItem(KP); } catch (x) {} f.disabled = false; f.textContent = '✓ Kaydet'; o.querySelector('#lbE').textContent = 'Kaydedilemedi. İnternet bağlantını kontrol edip tekrar dene.'; }
    });
    setTimeout(() => { const i = o.querySelector('#lbT'); if (i && !b.id) i.focus(); }, 50);
  };
  box.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-lb]'); if (!b) return; ev.stopPropagation();
    if (b.dataset.lb === 'add') { if (addedWk()) { window.alert('Haftada en fazla bir kitap ekleyebilirsin. Bu haftaki kitabını ekledin; yenisini Pazartesi ekleyebilirsin. 📚'); return; } return form(); }
    const it = L.find(x => x.id === b.dataset.id); if (!it) return;
    if (b.dataset.lb === 'see') return see(it);
    if (b.dataset.lb === 'ed') return form(it);
    if (b.dataset.lb === 'del') { if (!confirm('“' + it.t + '” kitaplığından silinsin mi?')) return; const old = L.slice(); L = L.filter(x => x.id !== it.id); draw(); try { await save(); } catch (e) { L = old; draw(); window.alert('Silinemedi. İnternet bağlantını kontrol et.'); } }
  });
  draw();
  lib.load().then(R => {
    let pend = false; try { pend = !!localStorage.getItem(KP); } catch (e) {}
    const C = Array.isArray(R) ? R : [];
    if (pend) { // gönderilemeyen değişiklik var: yereldeki liste buluta yazılır
      const ids = new Set(L.map(x => x.id)); C.forEach(x => { if (!ids.has(x.id)) L.push(x); });
      BID = new Set(C.map(x => x.id)); draw(); save().then(() => okMsg('✅ Bekleyen kitabın öğretmenine gönderildi')).catch(() => {});
      return;
    }
    L = C; BID = new Set(C.map(x => x.id)); try { localStorage.setItem(KL, JSON.stringify(L)); } catch (e) {} draw(); // bulut esas: kayıt yoksa liste boş
  }).catch(() => {});
}

/* ---- Sınıf Pusulası tasarım dili: cam üst bar, sarı etkin sekme, çizgi simgeler, renk şeritli pastel kartlar (29 Kasım 2026) ---- */
export const ISYM = {"home": "<path d=\"M3.5 10.5 12 3.5l8.5 7V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z\"/>", "clip": "<rect x=\"5\" y=\"4.5\" width=\"14\" height=\"16.5\" rx=\"2.5\"/><path d=\"M9 4.5V3.5h6v1\"/><path d=\"m9 12.5 2 2 4-4.5\"/>", "doc": "<path d=\"M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z\"/><path d=\"M14 3.5V8h4.5\"/><path d=\"M9 13h6M9 16.5h4\"/>", "chart": "<path d=\"M4 4v16h16\"/><path d=\"M8.5 16v-4.5M12.5 16V8M16.5 16v-6\"/>", "trophy": "<path d=\"M8 4h8v5a4 4 0 0 1-8 0z\"/><path d=\"M8 6H5.5A2.5 2.5 0 0 0 8 10M16 6h2.5A2.5 2.5 0 0 1 16 10M12 13v4M8.5 20.5h7M10 17h4\"/>", "books": "<path d=\"M5 4.5h3.5v15H5zM10.5 4.5H14v15h-3.5z\"/><path d=\"m15.8 5.4 3.3-.9 3 14.4-3.3.9z\"/>", "bell": "<path d=\"M6 10a6 6 0 1 1 12 0c0 5.5 2 7 2 7H4s2-1.5 2-7\"/><path d=\"M10 20.5a2 2 0 0 0 4 0\"/>", "reset": "<path d=\"M20 12a8 8 0 1 1-2.4-5.7\"/><path d=\"M20 4.5V8.5h-4\"/>", "user": "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5\"/>", "star": "<path d=\"m12 3.8 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.4l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z\"/>", "check": "<path d=\"m5 12.5 4.5 4.5L19 7.5\"/>", "cal": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"2.5\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/>", "alert": "<path d=\"M12 4 3 19.5h18z\"/><path d=\"M12 10v4M12 16.8v.2\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"4.5\"/><circle cx=\"12\" cy=\"12\" r=\".8\"/>", "trend": "<path d=\"m3.5 16.5 6-6 4 4 7-7\"/><path d=\"M15 7.5h5.5V13\"/>", "heart": "<path d=\"M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z\"/><path d=\"M9.5 11.5h5M12 9v5\"/>", "bookopen": "<path d=\"M12 6.5c-2-1.6-5-2-8-1.5V19c3-.5 6-.1 8 1.5 2-1.6 5-2 8-1.5V5c-3-.5-6-.1-8 1.5z\"/><path d=\"M12 6.5v14\"/>", "sparkle": "<path d=\"M12 3.5l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z\"/>", "school": "<path d=\"m3.5 10 8.5-5.5 8.5 5.5\"/><path d=\"M5.5 9.5v10h13v-10M10 19.5v-5h4v5\"/>", "medal": "<path d=\"m8.5 3.5 3.5 6 3.5-6\"/><circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"m12 12.6.8 1.6 1.7.2-1.3 1.2.4 1.7-1.6-.9-1.6.9.4-1.7-1.3-1.2 1.7-.2z\"/>", "note": "<rect x=\"5\" y=\"3.5\" width=\"14\" height=\"17\" rx=\"2.5\"/><path d=\"M9 3.5v17M12.5 8h3M12.5 11.5h3\"/>", "edit": "<path d=\"M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z\"/><path d=\"m13.5 6.5 4 4\"/>", "palette": "<path d=\"M12 3.5a8.5 8.5 0 0 0 0 17c1 0 1.5-.7 1.5-1.4 0-1.1-1-1.4-1-2.3s.8-1.3 1.8-1.3h2.2a4 4 0 0 0 4-4c0-4.4-3.8-8-8.5-8z\"/><circle cx=\"8\" cy=\"11\" r=\".9\"/><circle cx=\"11\" cy=\"7.5\" r=\".9\"/><circle cx=\"15.5\" cy=\"8.5\" r=\".9\"/>", "pin": "<path d=\"M12 16.5V21M8.5 3.5h7l-1 5.5 3 3h-11l3-3z\"/>", "history": "<path d=\"M4 12a8 8 0 1 0 2.4-5.7\"/><path d=\"M4 4.5v4h4M12 8v4l3 2\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"m15.5 8.5-2 5-5 2 2-5z\"/>", "mail": "<rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"13\" rx=\"2.5\"/><path d=\"m4.5 7 7.5 6 7.5-6\"/>", "lock": "<rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2.5\"/><path d=\"M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5\"/>", "eye": "<path d=\"M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "users": "<circle cx=\"9\" cy=\"8.5\" r=\"3.2\"/><path d=\"M3 20c0-3.4 2.7-5.6 6-5.6s6 2.2 6 5.6\"/><circle cx=\"17\" cy=\"9.5\" r=\"2.4\"/><path d=\"M16.5 14.6c2.6.3 4.5 2.2 4.5 5.4\"/>", "bolt": "<path d=\"M13 3.5 5.5 13h6l-1 7.5L18 11h-6z\"/>", "brain": "<path d=\"M12 5.6A2.6 2.6 0 0 0 7.2 6.8 2.6 2.6 0 0 0 5 9.4c0 .8.3 1.5.9 2A2.8 2.8 0 0 0 5 13.6a2.7 2.7 0 0 0 2.2 2.6A2.7 2.7 0 0 0 12 18.4z\"/><path d=\"M12 5.6a2.6 2.6 0 0 1 4.8 1.2A2.6 2.6 0 0 1 19 9.4c0 .8-.3 1.5-.9 2a2.8 2.8 0 0 1 .9 2.2 2.7 2.7 0 0 1-2.2 2.6A2.7 2.7 0 0 1 12 18.4\"/><path d=\"M12 5.6v12.8M8.6 9.4c.9 0 1.7.5 2.1 1.2M15.4 9.4c-.9 0-1.7.5-2.1 1.2M8.4 13.6c1 0 1.9.4 2.4 1.2M15.6 13.6c-1 0-1.9.4-2.4 1.2\"/>"};
ISYM.out = '<path d="M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15"/>';
export const I = (k, c) => `<svg class="pp-i${c ? ' ' + c : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ISYM[k] || ''}</svg>`;
const CSS2 = `
body.spport,html.spport{background:#EAF2FB}
#spP{--tx:#25406B;--mut:#62789B;--glb:rgba(255,255,255,.85);--gls:0 10px 30px rgba(37,64,107,.10),0 1px 2px rgba(37,64,107,.06);--glh:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -1px 0 rgba(255,255,255,.25);
 background:radial-gradient(1200px 700px at -10% -10%,#CFE6FF 0%,transparent 60%),radial-gradient(900px 600px at 110% 0%,#FFF1BF 0%,transparent 55%),radial-gradient(900px 700px at 50% 120%,#DDEBFF 0%,transparent 60%),linear-gradient(180deg,#F3F8FF,#FFFBEC);
 color:var(--tx);font-family:Nunito,system-ui,-apple-system,"Segoe UI",sans-serif;font-weight:600;letter-spacing:-.005em;-webkit-font-smoothing:antialiased;padding:0 clamp(12px,2.4vw,40px) calc(100px + env(safe-area-inset-bottom,0px))}
#spP .pp-w{max-width:1200px;gap:14px}
#spP .pp-i{width:20px;height:20px;flex:none;display:block}
/* üst bar: ana uygulamadaki beyaz cam şerit */
#spP .pp-top2{position:sticky;top:0;z-index:30;margin:0 calc(-1*clamp(12px,2.4vw,40px));padding:calc(8px + env(safe-area-inset-top,0px)) clamp(12px,2.4vw,40px) 6px}
#spP .pp-tin{display:flex;align-items:center;gap:8px;padding:5px;background:linear-gradient(180deg,#FFFFFF,#FBFDFF);border:1px solid var(--glb);box-shadow:var(--gls),var(--glh);border-radius:20px}
#spP .pp-brand{display:flex;align-items:center;gap:9px;min-width:0;flex:1;padding-left:4px}
#spP .pp-brand img{width:38px;height:38px;border-radius:50%;flex:none;filter:drop-shadow(0 4px 8px rgba(37,64,107,.22))}
#spP .pp-brand div{min-width:0;line-height:1.12}#spP .pp-brand small{display:block;font-size:10.5px;font-weight:900;letter-spacing:.1em;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#spP .pp-brand b{display:block;font-size:17px;font-weight:800;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#spP .pp-tabs{display:flex;gap:4px;justify-content:center;flex:2;min-width:0}
#spP .pp-tabs button,#spP .pp-nav button{display:flex;align-items:center;justify-content:center;gap:7px;border:0;background:transparent;color:var(--mut);font:inherit;font-weight:800;font-size:14.5px;padding:9px 13px;border-radius:15px;cursor:pointer;white-space:nowrap;min-width:0;transition:background .25s,color .25s,transform .15s}
#spP .pp-tabs button:active,#spP .pp-nav button:active{transform:scale(.95)}
#spP .pp-tabs button.on,#spP .pp-nav button.on{background:linear-gradient(180deg,#FFF6CF,#FFE08A);color:#25406B;box-shadow:0 4px 12px rgba(233,176,74,.35),inset 0 1px 0 rgba(255,255,255,.9)}
#spP .pp-acts{display:flex;gap:6px;flex:1;justify-content:flex-end;padding-right:2px}
#spP .pp-ib{width:38px;height:38px;flex:none;border-radius:50%;border:1.5px solid #D5E5F8;background:#fff;color:var(--tx);cursor:pointer;display:grid;place-items:center;transition:transform .12s,background .2s}#spP .pp-ib:hover{background:#F3F8FF}#spP .pp-ib:active{transform:scale(.92)}#spP .pp-ib .pp-i{width:19px;height:19px}
#spP .pp-nav{display:none}
@media(min-width:900px) and (max-width:1139px){#spP .pp-brand{flex:0 0 auto}#spP .pp-brand div{display:none}#spP .pp-acts{flex:0 0 auto}#spP .pp-tabs button{font-size:13.5px;padding:8px 10px;gap:6px}}
@media(max-width:899px){
 #spP .pp-tabs{display:none}
 #spP .pp-nav{display:grid;position:fixed;z-index:40;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom,0px));width:min(600px,calc(100% - 20px));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:3px;padding:5px;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,.94),rgba(251,253,255,.94));-webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);border:1px solid var(--glb);box-shadow:0 14px 34px -12px rgba(37,64,107,.35),var(--glh)}
 #spP .pp-nav button{flex-direction:column;gap:2px;padding:7px 0 6px;font-size:11px;border-radius:17px}#spP .pp-nav button .pp-i{width:21px;height:21px}#spP .pp-nav button em{font-style:normal;max-width:100%;overflow:hidden;text-overflow:ellipsis}
}
@media(max-width:420px){#spP .pp-brand small{font-size:9.5px}#spP .pp-brand b{font-size:16px}#spP .pp-ib{width:34px;height:34px}}
/* bölüm */
#spP .pp-sec{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start;animation:ppIn .25s ease-out}
@keyframes ppIn{from{opacity:0;transform:translateY(8px)}}@media(prefers-reduced-motion:reduce){#spP .pp-sec{animation:none}}
@media(min-width:820px){#spP .pp-g2{grid-template-columns:repeat(2,minmax(0,1fr))}#spP .pp-g2>.pp-span,#spP .pp-g2>:only-child{grid-column:1/-1}}
@media(min-width:1180px){#spP .pp-g3{grid-template-columns:repeat(3,minmax(0,1fr))}}
/* renkli cam kartlar (ana sayfa kartlarıyla aynı aile) */
#spP .pp-c{position:relative;overflow:hidden;border-radius:22px;padding:14px 16px 16px;background:linear-gradient(160deg,var(--pb,#F3F8FF),rgba(255,255,255,.92) 70%);border:1px solid var(--pbd,#D5E5F8);box-shadow:var(--gls),var(--glh);min-width:0}
#spP .pp-c::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--pa,linear-gradient(90deg,#5AA9F0,#3D7CC9))}
#spP .pp-ch{display:flex;align-items:center;gap:8px;margin:2px 0 10px;color:var(--px,#2A5E9E)}#spP .pp-ch h2{margin:0;font-size:16.5px;font-weight:800;letter-spacing:-.01em;flex:1;min-width:0;color:inherit}
#spP .pp-ch .pp-i{width:19px;height:19px}
#spP .pp-more{border:0;background:rgba(255,255,255,.75);border:1px solid var(--pbd,#D5E5F8);color:var(--px,#2A5E9E);font:inherit;font-size:12.5px;font-weight:800;padding:4px 11px;border-radius:99px;cursor:pointer}
#spP .t-gr{--pa:linear-gradient(90deg,#34C38F,#2E8B6A);--px:#1F6B4A;--pb:#E4F8EE;--pbd:#BFE6D2;--pt:#2E8B6A}
#spP .t-pu{--pa:linear-gradient(90deg,#A27BF0,#7B5CC9);--px:#5B3A9E;--pb:#F1EAFE;--pbd:#DCCFF6;--pt:#7B5CC9}
#spP .t-bl{--pa:linear-gradient(90deg,#5AA9F0,#3D7CC9);--px:#2A5E9E;--pb:#E2F0FD;--pbd:#C6DDF5;--pt:#3D7CC9}
#spP .t-or{--pa:linear-gradient(90deg,#FFA65C,#E07A2E);--px:#A4511A;--pb:#FFEEDF;--pbd:#F6D3B5;--pt:#E07A2E}
#spP .t-rd{--pa:linear-gradient(90deg,#F27C8F,#D2485D);--px:#A42F43;--pb:#FDE7EB;--pbd:#F4C9D1;--pt:#D2485D}
#spP .t-tl{--pa:linear-gradient(90deg,#3CC6BF,#1F8E8A);--px:#156B67;--pb:#DFF6F4;--pbd:#BCE5E1;--pt:#1F8E8A}
#spP .t-yl{--pa:linear-gradient(90deg,#FFD24D,#F0A81E);--px:#8A5A00;--pb:#FFF4CC;--pbd:#F5E1A0;--pt:#E0A800}
/* kimlik kartı: takvim kartı gibi lacivert şerit */
#spP .pp-id{padding:0;background:rgba(255,255,255,.9);border-color:#C6DDF5}#spP .pp-id::before{display:none}
#spP .pp-idb{display:flex;justify-content:space-between;gap:10px;background:linear-gradient(180deg,#2C4F86,#1E3A66);color:#fff;padding:8px 16px;font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}#spP .pp-idb span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#spP .pp-idc{display:flex;align-items:center;gap:14px;padding:14px 16px 16px}
#spP .pp-av2x{width:74px;height:74px;flex:none;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:26px;color:#25406B;background:radial-gradient(circle at 35% 30%,#FFF6CF,#FFD24D);box-shadow:0 0 0 3px #fff,0 0 0 5px #FFE08A,0 8px 18px -6px rgba(37,64,107,.4);overflow:hidden}#spP .pp-av2x img{width:100%;height:100%;display:block}
#spP .pp-idt{flex:1;min-width:0}#spP img.pp-bim{width:1.35em;height:1.35em;object-fit:contain;vertical-align:middle;filter:drop-shadow(0 2px 2px rgba(30,58,102,.18))}#spP .pp-idc{position:relative;padding-right:min(30%,170px)!important;min-height:132px}#spP img.pp-idart{position:absolute;right:8px;bottom:0;height:calc(100% - 6px);max-height:170px;width:auto;max-width:30%;object-fit:contain;object-position:bottom right;pointer-events:none;filter:drop-shadow(0 8px 10px rgba(30,58,102,.14))}@media(max-width:480px){#spP .pp-idc{padding-right:92px!important}#spP img.pp-idart{width:86px;max-width:86px;height:calc(100% - 10px);max-height:150px;right:4px}}#spP .pp-idt h1{margin:0;font-size:23px;font-weight:900;letter-spacing:-.02em;line-height:1.15;overflow-wrap:anywhere}#spP .pp-idt p{margin:3px 0 0;font-size:13.5px;font-weight:700;color:var(--mut);display:flex;align-items:center;gap:6px}#spP .pp-idt p .pp-i{width:15px;height:15px}
#spP .pp-idx{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#spP .pp-pill{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:800;border-radius:99px;padding:4px 10px;background:#EAF3FE;color:#4F6A95}#spP .pp-pill .pp-i{width:14px;height:14px}
#spP .pp-btn{display:inline-flex;align-items:center;gap:6px;border:0;font:inherit;font-weight:800;font-size:13px;padding:6px 13px;border-radius:99px;cursor:pointer;background:linear-gradient(180deg,#FFF6CF,#FFE08A);color:#25406B;box-shadow:0 4px 12px rgba(233,176,74,.3),inset 0 1px 0 rgba(255,255,255,.9)}#spP .pp-btn .pp-i{width:15px;height:15px}
/* KPI kutuları */
#spP .pp-kq{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
#spP .pp-kt{position:relative;overflow:hidden;text-align:left;border-radius:18px;padding:12px 12px 11px;background:linear-gradient(160deg,var(--pb),rgba(255,255,255,.95) 75%);border:1px solid var(--pbd);box-shadow:var(--gls),var(--glh);font:inherit;color:var(--tx);cursor:pointer;min-width:0;transition:transform .15s}#spP .pp-kt:active{transform:scale(.97)}#spP .pp-kt::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--pa)}
#spP .pp-kt i{width:32px;height:32px;border-radius:11px;display:grid;place-items:center;background:#fff;color:var(--pt);box-shadow:0 2px 6px -2px rgba(37,64,107,.25)}#spP .pp-kt i .pp-i{width:18px;height:18px}
#spP .pp-kt b{display:block;font-size:24px;font-weight:900;margin-top:8px;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1.05}#spP .pp-kt small{display:block;font-size:12px;font-weight:800;color:var(--px);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(max-width:600px){#spP .pp-kq{gap:7px}#spP .pp-kt{padding:10px 8px 9px;border-radius:16px;text-align:center}#spP .pp-kt i{margin:0 auto;width:28px;height:28px;border-radius:9px}#spP .pp-kt b{font-size:19px;margin-top:6px}#spP .pp-kt small{font-size:10.5px}#spP .pp-idc{gap:12px;padding:12px}#spP .pp-av2x{width:60px;height:60px;font-size:21px}#spP .pp-idt h1{font-size:20px}}
/* satırlar */
#spP .pp-ln{display:flex;align-items:center;gap:11px;padding:8px 0;border-top:1px solid rgba(160,190,225,.35)}#spP .pp-ln:first-child{border-top:0;padding-top:2px}
#spP .pp-ln .pp-rt{flex:1;min-width:0}#spP .pp-ln .pp-rt b{display:block;font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#spP .pp-ln .pp-rt small{display:block;font-size:12px;font-weight:700;color:var(--mut)}
#spP .pp-em{width:36px;height:36px;flex:none;border-radius:12px;display:grid;place-items:center;font-size:19px;background:#fff;box-shadow:0 2px 6px -2px rgba(37,64,107,.22)}
#spP .pp-em.p{background:#E4F8EE}#spP .pp-em.n{background:#FDE7EB}
#spP .pp-val{font-weight:900;font-size:15.5px;font-variant-numeric:tabular-nums;white-space:nowrap;border-radius:99px;padding:3px 10px}#spP .pp-val.p{color:#1F6B4A;background:#DDF3E9}#spP .pp-val.n{color:#A42F43;background:#FBE1E5}#spP .pp-val.z{color:var(--tx);background:rgba(255,255,255,.8)}
#spP .pp-pb{height:9px;border-radius:99px;background:rgba(160,190,225,.3);overflow:hidden;margin-top:6px}#spP .pp-pb i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#34C38F,#2E8B6A)}
#spP .pp-pb.t-bl i{background:linear-gradient(90deg,#5AA9F0,#3D7CC9)}#spP .pp-pb.t-pu i{background:linear-gradient(90deg,#A27BF0,#7B5CC9)}
#spP .pp-dt{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;margin-top:7px;padding-bottom:1px}#spP .pp-dt::-webkit-scrollbar{display:none}
#spP .pp-dt span{flex:none;width:24px;height:24px;border-radius:8px;display:grid;place-items:center;font-size:11.5px;font-weight:900;background:rgba(160,190,225,.22);color:var(--mut)}#spP .pp-dt .s-y{background:#DDF3E9;color:#2E8B6A}#spP .pp-dt .s-n{background:#FBE1E5;color:#C4503F}#spP .pp-dt .s-e{background:#FCEBCF;color:#B9741F}
#spP .pp-tr{padding:10px 0;border-top:1px solid rgba(160,190,225,.35)}#spP .pp-tr:first-child{border-top:0;padding-top:2px}
#spP .pp-trk{display:grid;grid-template-columns:minmax(0,1fr);gap:0 22px}@media(min-width:820px){#spP .pp-trk{grid-template-columns:repeat(2,minmax(0,1fr))}#spP .pp-trk>.pp-tr:nth-child(2){border-top:0;padding-top:2px}}
#spP .pp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}#spP .pp-chips span{font-size:12px;font-weight:800;background:#fff;border:1px solid var(--pbd);color:var(--px);border-radius:99px;padding:3px 10px}
#spP .pp-none{font-size:13.5px;font-weight:700;color:var(--mut);margin:2px 0;display:flex;align-items:center;gap:8px}#spP .pp-none .pp-i{opacity:.6}
/* Türkçe notları ve tablo */
#spP .pp-te{background:rgba(255,255,255,.75);border:1px solid var(--pbd);border-radius:16px;padding:10px;margin-bottom:8px}#spP .pp-teh{background:var(--pt);font-weight:800}#spP .pp-tep{background:#E07A2E}
#spP .pp-tn{background:#F5F9FF;border-radius:12px}#spP .pp-tns{background:#E2F0FD}#spP .pp-tav{background:linear-gradient(180deg,#FFF6CF,#FFE08A);border-radius:14px;color:#25406B}
#spP table{background:rgba(255,255,255,.7);border-radius:14px;overflow:hidden}#spP th{background:rgba(226,240,253,.8);color:var(--px);border-bottom:0;padding:8px 4px}#spP td{border-bottom:1px solid rgba(160,190,225,.25)}
#spP .pp-mut{color:var(--mut)}
/* rozetler */
#spP .pp-bg{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}@media(min-width:560px){#spP .pp-bg{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(min-width:1180px){#spP .pp-bg{grid-template-columns:repeat(3,minmax(0,1fr))}}
#spP .pp-bc{background:rgba(255,255,255,.82);border:1px solid var(--pbd);border-radius:18px;padding:12px;box-shadow:var(--glh)}#spP .pp-bc .pp-be{font-size:30px;min-height:38px}#spP .pp-bc b{font-size:15px;font-weight:800}#spP .pp-bc small{color:var(--mut)}#spP .pp-bc .pp-pb{margin:8px 0 4px}
/* lig özet kutuları */
#spP .pp-ls{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px;margin-bottom:10px}#spP .pp-ls div{background:rgba(255,255,255,.85);border:1px solid var(--pbd);border-radius:14px;padding:9px 6px;text-align:center}#spP .pp-ls b{display:block;font-size:21px;font-weight:900;font-variant-numeric:tabular-nums}#spP .pp-ls small{font-size:11.5px;font-weight:800;color:var(--px)}
/* deneme bölümü: kalın lacivert kenarlar yerine cam */
#spP .ex-chips button{background:rgba(255,255,255,.8);border:1px solid #C6DDF5;border-radius:14px}#spP .ex-chips button.on{background:linear-gradient(180deg,#FFF6CF,#FFE08A);border-color:#F5D77A;box-shadow:0 4px 12px rgba(233,176,74,.3)}
#spP .ex-card{border:1px solid #C6DDF5;background:rgba(255,255,255,.85);box-shadow:var(--glh);border-radius:18px}#spP .ex-hd button{border:1.5px solid #C6DDF5;width:40px;height:40px;font-size:22px}
#spP .ex-kp>div{border:1px solid #C6DDF5;background:linear-gradient(160deg,#E2F0FD,#fff 75%)}#spP .ex-badge{background:linear-gradient(180deg,#FFF6CF,#FFE08A)}
#spP .pp-c>h2:first-child{color:var(--px)}
/* kitaplık ve pencereler */
#spP .pp-ave{border:0;box-shadow:0 4px 12px rgba(233,176,74,.3),inset 0 1px 0 rgba(255,255,255,.9);background:linear-gradient(180deg,#FFF6CF,#FFE08A);font-weight:800}
#ppAvO{background:rgba(20,40,80,.32);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}#ppAvO .pp-avbx{border:1px solid rgba(255,255,255,.85);box-shadow:0 30px 70px -20px rgba(20,40,80,.5);border-radius:26px;font-family:Nunito,system-ui,sans-serif}
#ppAvO .pp-ave{border:0;box-shadow:0 4px 12px rgba(233,176,74,.3);background:linear-gradient(180deg,#FFF6CF,#FFE08A)}#ppAvO .pp-lbx{background:#fff!important;border:1.5px solid #D5E5F8!important;box-shadow:none!important}
#ppAvO .pp-lbf input,#ppAvO .pp-lbf textarea{border:1.5px solid #D5E5F8;border-radius:12px}
#spP .pp-foot{display:flex;align-items:center;justify-content:center;gap:6px;text-align:center;font-size:12px;font-weight:700;color:var(--mut);margin:4px 0 0}#spP .pp-foot .pp-i{width:14px;height:14px}

#spP .pp-ib{position:relative}
#spP .pp-bdg{position:absolute;top:-5px;right:-6px;min-width:19px;height:19px;padding:0 5px;border-radius:99px;background:#E5484D;color:#fff;font-size:11px;font-weight:900;line-height:19px;text-align:center;box-shadow:0 0 0 2px #fff;animation:ppBdg 1.6s ease-in-out infinite}
@keyframes ppBdg{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
#ppNbO{position:fixed;inset:0;z-index:10050;background:rgba(20,35,60,.38);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Nunito,system-ui,sans-serif;color:#25406B}
#ppNb{background:#fff;border-radius:22px;width:min(520px,100%);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(20,35,60,.25);overflow:hidden}
#ppNb .nbh{display:flex;align-items:center;gap:10px;padding:16px 18px 10px;border-bottom:1.5px solid #EDF3FB}
#ppNb .nbh b{font-size:18px;font-weight:900;flex:1}
#ppNb .nbh button{font:inherit;font-weight:800;font-size:13px;border:1.5px solid #D5E5F8;background:#F6FAFF;color:#25406B;border-radius:12px;padding:7px 11px;cursor:pointer}
#ppNb .nbh .nbx{width:34px;height:34px;padding:0;border-radius:50%;font-size:16px}
#ppNb .nbl{overflow:auto;padding:6px 10px 14px}
#ppNb .nbg{font-size:11.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#62789B;margin:12px 8px 4px}
#ppNb .nbi{display:flex;gap:11px;align-items:flex-start;padding:11px 10px;border-radius:14px;position:relative}
#ppNb .nbi+.nbi{border-top:1px solid #F0F4FA}
#ppNb .nbi.new{background:#FFF6DC}
#ppNb .nbi.new::after{content:"";position:absolute;right:12px;top:16px;width:9px;height:9px;border-radius:50%;background:#E5484D}
#ppNb .nbi em{font-style:normal;font-size:22px;line-height:1;width:30px;text-align:center;flex:none}
#ppNb .nbi span{display:flex;flex-direction:column;gap:2px;min-width:0;padding-right:16px}
#ppNb .nbi span b{font-size:14.5px;font-weight:900;line-height:1.3}
#ppNb .nbi span small{font-size:13px;color:#4F6A95;font-weight:700;line-height:1.4}
#ppNb .nbi span i{font-style:normal;font-size:11.5px;color:#8A9BB5;font-weight:800}
#ppNb .nbe{text-align:center;padding:34px 16px;color:#62789B;font-weight:700}
@media(max-width:599px){#ppNbO{align-items:flex-end;padding:0}#ppNb{width:100%;max-height:88vh;border-radius:22px 22px 0 0;padding-bottom:env(safe-area-inset-bottom)}}
@font-face{font-family:BBUI;src:url(fonts/pjs-400.woff2) format("woff2");font-weight:100 499;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-400-ext.woff2) format("woff2");font-weight:100 499;font-display:swap;unicode-range:U+0100-024F}
@font-face{font-family:BBUI;src:url(fonts/pjs-500.woff2) format("woff2");font-weight:500 599;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-500-ext.woff2) format("woff2");font-weight:500 599;font-display:swap;unicode-range:U+0100-024F}
@font-face{font-family:BBUI;src:url(fonts/pjs-600.woff2) format("woff2");font-weight:600 799;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-600-ext.woff2) format("woff2");font-weight:600 799;font-display:swap;unicode-range:U+0100-024F}
@font-face{font-family:BBUI;src:url(fonts/pjs-700.woff2) format("woff2");font-weight:800 1000;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}
@font-face{font-family:BBUI;src:url(fonts/pjs-700-ext.woff2) format("woff2");font-weight:800 1000;font-display:swap;unicode-range:U+0100-024F}

/* ===== Tasarım dili v3 (5 Aralık 2026): ana sayfa ve BireBir ile aynı — krem zemin, sade beyaz kartlar, ince yazı, altın vurgu ===== */
body.spport,html.spport{background:#F5F2EC!important}
#spP{--tx:#1E1D1A;--mut:#7D786E;--bdw:rgba(48,38,16,.09);--glb:rgba(48,38,16,.08);--gls:0 1px 1px rgba(48,38,16,.03),0 12px 32px -16px rgba(70,52,16,.22);--glh:0 0 0 transparent;--gold:linear-gradient(135deg,#FFDE6A,#F5A524);
 background:radial-gradient(1200px 460px at 50% -240px,rgba(255,214,90,.28),transparent 70%) no-repeat,radial-gradient(900px 600px at 100% 100%,rgba(222,206,172,.40),transparent 70%) no-repeat,#F5F2EC!important;background-attachment:fixed!important;
 font-family:BBUI,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,system-ui,sans-serif!important;letter-spacing:-.008em;color:var(--tx)}
#spP button,#spP input,#spP select{font-family:inherit!important}
#spP .pp-c,#spP .pp-kt{background:#fff!important;border:1px solid var(--bdw)!important;box-shadow:var(--gls)!important}
#spP .pp-c::before,#spP .pp-kt::before{display:none!important}
#spP .pp-ch{color:var(--tx)!important}#spP .pp-ch .pp-i{color:var(--pt,#B9741F)}
#spP .pp-ch h2{font-weight:700!important}
#spP h1,#spP h2,#spP h3,#spP b,#spP strong{font-weight:700}
#spP .pp-tin{background:rgba(255,255,255,.82)!important;-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);border:1px solid var(--bdw)!important;box-shadow:var(--gls)!important}
#spP .pp-brand small{color:var(--mut)!important;font-weight:600!important}#spP .pp-brand b{color:var(--tx)!important;font-weight:700!important}
#spP .pp-tabs button,#spP .pp-nav button{color:var(--mut)!important;font-weight:600!important}
#spP .pp-tabs button.on,#spP .pp-nav button.on{background:var(--gold)!important;color:#1E1D1A!important;box-shadow:0 8px 18px -10px rgba(200,130,10,.85)!important}
#spP .pp-nav{background:rgba(255,255,255,.86)!important;border:1px solid var(--bdw)!important;box-shadow:0 12px 30px -12px rgba(70,52,16,.30)!important}
/* alt çubuk v3: kenarlarda 4 sekme, ortada dönen pusula (öğretmen uygulamasıyla aynı) */
#spP .pp-cmp{display:none}
@media(max-width:899px){
#spP .pp-nav{grid-auto-flow:row!important;grid-template-columns:1fr 1fr 74px 1fr 1fr!important;align-items:center;padding:4px 6px!important;border-radius:28px!important;background:rgba(255,255,255,.95)!important;-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);box-shadow:0 1px 1px rgba(48,38,16,.04),0 18px 40px -18px rgba(70,52,16,.42)!important}
#spP .pp-nav button{padding:8px 0 7px!important;font-size:11px!important;border-radius:22px!important}
#spP .pp-nav button.on{background:none!important;box-shadow:none!important;color:#1E1D1A!important;font-weight:700!important}
#spP .pp-nav button.on .pp-i{background:rgba(255,214,90,.38);border-radius:14px;padding:3px 11px;box-sizing:content-box}
#spP .pp-nav .pp-cmp{display:grid;place-items:center;width:66px;height:66px;margin:-30px auto 0;padding:0!important;border-radius:50%!important;background:radial-gradient(circle at 50% 30%,#FFFDF6,#F6EEDB)!important;box-shadow:0 0 0 5px #fff,0 0 0 6px rgba(48,38,16,.07),0 14px 26px -10px rgba(120,80,10,.55)!important;position:relative}
#spP .pp-nav .pp-cmp.on,#spP.ppcm .pp-nav .pp-cmp{box-shadow:0 0 0 4px #fff,0 0 0 7px #F5B82E,0 14px 26px -10px rgba(120,80,10,.6)!important}
#spP .pp-cmp svg{width:50px;height:50px;display:block}
#spP .pp-cmp .pp-bdg{position:absolute;top:2px;right:2px}
#spP .mcn{transform-box:view-box;transform-origin:50% 50%;animation:ppWob 5s ease-in-out infinite}
#spP.ppcm .pp-cmp .mcn{animation:ppSpin .9s cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes ppWob{0%,100%{transform:rotate(-12deg)}18%{transform:rotate(16deg)}32%{transform:rotate(-6deg)}46%{transform:rotate(9deg)}60%{transform:rotate(-3deg)}75%{transform:rotate(4deg)}}
@keyframes ppSpin{from{transform:rotate(0)}to{transform:rotate(540deg)}}
@media(prefers-reduced-motion:reduce){#spP .mcn{animation:none!important}}
.pp-w{padding-bottom:calc(110px + env(safe-area-inset-bottom,0px))!important}
}
#spP .pp-nav,#spP .pp-nav *,#ppCm,#ppCm *{-webkit-tap-highlight-color:transparent!important}
#spP .pp-nav button,#ppCm button{outline:none!important;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#spP .pp-nav button:focus-visible{box-shadow:0 0 0 2px #F5B82E!important}
#spP .pp-nav button .pp-i{transition:transform .18s cubic-bezier(.3,1.6,.5,1)}#spP .pp-nav button.prs .pp-i{transform:scale(.86)}
#spP .pp-nav .pp-cmp{transition:transform .2s cubic-bezier(.3,1.6,.5,1),box-shadow .25s}#spP .pp-nav .pp-cmp.prs{transform:scale(.88)}
#ppCm .cmg button{transition:transform .16s cubic-bezier(.3,1.6,.5,1)}#ppCm .cmg button.prs{transform:scale(.94)}
#spP .pp-c.pp-pkoff{filter:saturate(.3);opacity:.9}#spP .pp-c.pp-pkoff small{color:#9C2F24!important;font-weight:700}#spP .pp-c.pp-pk,.pp-pk{display:flex!important;align-items:center;gap:12px;text-decoration:none;color:#1E1D1A!important;padding:14px 16px!important;min-height:86px;background:#F3E6CF url(kutup/salon-pk-s.webp) 88% 60%/auto 250% no-repeat!important;border:1px solid rgba(233,180,60,.30)!important;position:relative;overflow:hidden;-webkit-tap-highlight-color:transparent}
#spP .pp-c.pp-pk::before{content:""!important;display:block!important;position:absolute!important;inset:0!important;height:auto!important;width:auto!important;border-radius:0!important;opacity:1!important;background:linear-gradient(90deg,#FFFBF0 0%,rgba(255,251,240,.95) 52%,rgba(255,251,240,0) 92%)!important;pointer-events:none}
.pp-pk>*{position:relative}.pp-pki img{width:48px;height:48px;border-radius:15px;display:block;box-shadow:0 0 0 3px #fff,0 8px 18px -10px rgba(70,52,16,.5)}
.pp-pkt{flex:1;min-width:0}.pp-pkt b{display:block;font-size:16.5px;font-weight:800;letter-spacing:-.01em}.pp-pkt small{display:block;font-size:12.5px;color:#6B665C;font-weight:600;margin-top:2px}
.pp-pkg{background:linear-gradient(135deg,#FFDE6A,#F5A524);color:#1E1D1A;font-weight:800;font-size:14px;border-radius:14px;padding:9px 14px;box-shadow:0 8px 18px -10px rgba(200,130,10,.85);white-space:nowrap}
.pp-pk:active{transform:scale(.985)}
.pp-lbtoast{position:fixed;left:50%;bottom:calc(110px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;background:#1E1D1A;color:#fff;font:600 14px/1.35 BBUI,system-ui,sans-serif;padding:11px 16px;border-radius:16px;box-shadow:0 14px 30px -12px rgba(0,0,0,.45);max-width:min(92vw,460px);text-align:center;animation:ppUp .22s}
#ppCm{position:fixed;inset:0;z-index:39;background:rgba(30,29,26,.28);display:flex;align-items:flex-end;padding:0 10px calc(96px + env(safe-area-inset-bottom,0px))}
#ppCm .cmb{width:min(600px,100%);margin:0 auto;background:#fff;border:1px solid rgba(48,38,16,.08);border-radius:28px;padding:14px 14px 12px;box-shadow:0 2px 6px rgba(48,38,16,.05),0 28px 60px -24px rgba(70,52,16,.45);animation:ppUp .22s cubic-bezier(.2,.9,.25,1);color:#1E1D1A}
@keyframes ppUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
#ppCm .cmh{display:flex;align-items:center;gap:10px;padding:2px 2px 6px}#ppCm .cmh svg{width:30px;height:30px}#ppCm .cmh b{flex:1;font-size:18px;font-weight:700}
#ppCm .cmx{width:34px;height:34px;border:0;border-radius:50%;background:#F6F2EA;color:#7D786E;font:inherit;font-weight:700;cursor:pointer}
#ppCm .cms{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9A9384;margin:10px 4px 7px}
#ppCm .cmg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#ppCm .cmg button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px 9px;border:1px solid rgba(48,38,16,.07);border-radius:18px;background:#FBF8F2;font:inherit;font-size:12px;font-weight:600;color:#1E1D1A;cursor:pointer;position:relative}
#ppCm .cmg button .pp-i{width:22px;height:22px}
#ppCm .cmg button.on{background:linear-gradient(135deg,#FFDE6A,#F5A524);border-color:transparent}
#ppCm .cma button{background:linear-gradient(160deg,#FFFBEF,#FFF3D2);border-color:rgba(233,180,60,.28)}
#ppCm .cmg .pp-bdg{position:absolute;top:6px;right:calc(50% - 22px)}
#spP .pp-ib{background:#fff!important;border:1px solid var(--bdw)!important;color:var(--tx)!important}
#spP .pp-btn{background:var(--gold)!important;color:#1E1D1A!important;font-weight:700!important;box-shadow:0 8px 18px -10px rgba(200,130,10,.85)!important}
#spP .pp-id{background:#fff!important;border:1px solid var(--bdw)!important}
#spP .pp-idb{background:linear-gradient(135deg,#1E1D1A,#3A3122)!important;color:#FFD86A!important;font-weight:700!important}
#spP .pp-idt h1{font-weight:700!important;color:var(--tx)}
#spP .pp-idt p,#spP .mut,#spP small{color:var(--mut)}
#spP .pp-kt b{color:var(--tx)!important;font-weight:700!important}
#spP .pp-ln{border-top-color:rgba(48,38,16,.08)!important}
#spP .pp-em{background:#FBF8F2!important;box-shadow:none!important;border:1px solid var(--bdw)}
#spP table th{background:#FBF8F2!important;color:var(--tx)!important;font-weight:700!important}#spP table td{border-color:rgba(48,38,16,.08)!important}
#spP .pp-foot{color:var(--mut)!important;font-weight:500!important}
#ppNb,#sppB{font-family:BBUI,-apple-system,system-ui,sans-serif!important;color:#1E1D1A}
#ppNb .nbi.new{background:#FFF6DA!important}#ppNb .nbh button{background:#FBF8F2!important;border-color:rgba(48,38,16,.1)!important;color:#1E1D1A!important}
#ppAvO .ppav-b,#ppAvO>div{font-family:BBUI,-apple-system,system-ui,sans-serif}
`;
let PTAB = 'oz'; try { PTAB = sessionStorage.getItem('sp-ptab') || 'oz'; } catch (e) {}

/* ---- bildirim kutusu: sayfa verisinden kalemler, okunmamış sayacı (cihazda saklanır) ---- */
const NBE = { dmesaj: '✉️', puan: '⭐', yaptirim: '⚠️', rozet: '🏅', kontrol: '📋', yoklama: '🗓️', not: '📝' };
const NBAY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
function nbKey(D) { const c = window.SPPushCtx || {}; return 'sp-nbox-' + (c.pid || String(D.name || 'x')).slice(0, 40); }
function nbItems(D) {
  let I = {}; try { I = classItems(D); } catch (e) {}
  const np = Array.isArray(D.np) ? D.np : [], out = [];
  Object.keys(I).forEach(m => { if (np.includes(m)) return; (I[m] || []).forEach(x => { const dm = /(\d{4}-\d\d-\d\d)/.exec(x.k); out.push({ k: m + ':' + x.k, mod: m, t: x.title, b: x.body, d: dm ? dm[1] : '' }); }); });
  return out;
}
function nbState(D) {
  const key = nbKey(D), L = nbItems(D); let st = null; try { st = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
  const now = Date.now();
  if (!st) { // ilk açılış: yalnız son 2 günün kayıtları okunmamış sayılsın
    const lim = ymdL(now - 2 * 864e5); st = { r: {}, f: {} };
    L.forEach(x => { st.f[x.k] = now; if (!x.d || x.d < lim) st.r[x.k] = 1; });
  }
  L.forEach(x => { if (!st.f[x.k]) st.f[x.k] = now; });
  const keep = new Set(L.map(x => x.k)); Object.keys(st.f).forEach(k => { if (!keep.has(k)) { delete st.f[k]; delete st.r[k]; } });
  try { localStorage.setItem(key, JSON.stringify(st)); } catch (e) {}
  L.forEach(x => { x.new = !st.r[x.k]; x.ts = st.f[x.k]; });
  L.sort((a, b) => (b.d || '').localeCompare(a.d || '') || b.ts - a.ts);
  return { key, st, L, n: L.filter(x => x.new).length };
}
function nbRead(S) { S.L.forEach(x => { S.st.r[x.k] = 1; }); try { localStorage.setItem(S.key, JSON.stringify(S.st)); } catch (e) {} }
function nbDay(d) { if (!d) return 'Diğer'; const t = ymdL(), y = ymdL(Date.now() - 864e5); if (d === t) return 'Bugün'; if (d === y) return 'Dün'; const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d); return m ? (+m[3]) + ' ' + NBAY[+m[2] - 1] : d; }
function nbOpen(D, role, onClose) {
  const S = nbState(D), o = document.createElement('div'); o.id = 'ppNbO';
  let g = '', last = null;
  const rows = S.L.slice(0, 80).map(x => { const gg = nbDay(x.d); const head = gg !== last ? `<div class="nbg">${esc(gg)}</div>` : ''; last = gg; return head + `<div class="nbi${x.new ? ' new' : ''}"><em>${NBE[x.mod] || '🔔'}</em><span><b>${esc(String(x.t || '').replace(/^\S+\s/, m => /[A-Za-zÇĞİÖŞÜçğıöşü0-9]/.test(m) ? m : ''))}</b>${x.b ? `<small>${esc(x.b)}</small>` : ''}</span></div>`; }).join('');
  o.innerHTML = `<div id="ppNb" role="dialog" aria-modal="true" aria-label="Bildirimler"><div class="nbh"><b>🔔 Bildirimler</b>${window.SPPush ? '<button data-nb="set">⚙️ Ayarlar</button>' : ''}<button class="nbx" data-nb="x" aria-label="Kapat">✕</button></div><div class="nbl">${rows || '<div class="nbe">Henüz bildirim yok.<br>Öğretmenin yeni bir şey girdiğinde burada görünecek.</div>'}</div></div>`;
  document.body.appendChild(o); nbRead(S);
  const close = () => { o.remove(); onClose && onClose(); };
  o.addEventListener('click', e => { if (e.target === o) return close(); const b = e.target.closest('[data-nb]'); if (!b) return; if (b.dataset.nb === 'x') return close(); if (b.dataset.nb === 'set') { close(); const c = window.SPPushCtx || {}; window.SPPush && SPPush.open({ pid: c.pid, role: c.role || role, np: D.np || [] }); } });
}
// ---- Çalışma programım (öğretmenin hazırladığı haftalık program; öğrenci işaretler, veli izler + PDF) ----
const gen = n => { const s = String(n || '').trim(); if (!s) return 'Öğretmenin'; const v = (s.toLocaleLowerCase('tr').match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['e'])[0], suf = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }[v], vw = /[aeıioöuü]$/i.test(s); return s + '’' + (vw ? 'n' : '') + suf; };
const CPG = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const cpDc = n => { const L = [[/türk/i, '#E0574F', '#FCE3E1'], [/mat/i, '#3D7CC9', '#DCEBFB'], [/fen/i, '#2E8B6A', '#DDF3E9'], [/sosyal|inkılap/i, '#B9741F', '#FCEBCF'], [/ingiliz/i, '#C2509A', '#F8E1EF'], [/din/i, '#7A5BC7', '#ECE5FA'], [/kitap|okuma/i, '#8A5CC9', '#EFE6FB']]; for (const x of L) if (x[0].test(n || '')) return x; return [0, '#5B6B85', '#E8EDF5']; };
const cpTp = t => t.tp || (/kitap|okuma/i.test(t.ders || '') ? 'kitap' : /soru|deneme|test/i.test(t.is || '') ? 'soru' : 'konu');
const cpWeek = d => { const x = new Date((d || new Date().toISOString().slice(0, 10)) + 'T12:00'), w = x.getDay(); x.setDate(x.getDate() + (w === 6 ? 2 : w === 0 ? 1 : 1 - w)); return [...Array(7)].map((_, i) => { const e = new Date(x); e.setDate(x.getDate() + i); return e; }); };
const cpKey = (cp) => 'sp-plan-' + ((window.SPPushCtx || {}).pid || 'x') + '-' + (cp.id || cp.date || '');
/* m0: önceki programdan taşınan (yapılmış) görevlerin işaretleri; yeni programda yüzde kaldığı yerden sürer */
function cpLoad(cp) { const m0 = () => JSON.parse(JSON.stringify(cp.m0 || {})); try { const v = JSON.parse(localStorage.getItem(cpKey(cp)) || 'null'); if (v && v.id === (cp.id || cp.date)) { v.m = v.m || {}; const z = m0(); Object.keys(z).forEach(k => { if (v.m[k] === undefined || cpKp(cp, k)) v.m[k] = z[k]; }); return v; } } catch (e) {} return { id: cp.id || cp.date || '', m: m0(), at: 0 }; }
function cpKp(cp, k) { const p = String(k).split('-'), t = ((cp.gunler[+p[0]] || {}).gorevler || [])[+p[1]]; return !!(t && t.kp); }
function cpDone(m) { return !!(m && (m.ok || ['d', 'y', 'b', 's'].some(z => m[z] !== undefined && m[z] !== ''))); }
function cpStat(cp, S) { let tot = 0, dn = 0; (cp.gunler || []).forEach((g, gi) => (g.gorevler || []).forEach((t, ti) => { tot++; if (cpDone(S.m[gi + '-' + ti])) dn++; })); return { tot, dn }; }
/* Geriye dönük giriş: öğrenci en fazla CP_BACK gün önceki günün görevini işaretleyebilir; daha eski günler kilitlenir */
const CP_BACK = 2;
function cpOld(cp, gi) { try { const d = cpWeek(cp.date)[+String(gi).split('-')[0]]; if (!d) return false; const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), t = new Date(), b = new Date(t.getFullYear(), t.getMonth(), t.getDate()); return Math.round((b - a) / 864e5) > CP_BACK; } catch (e) { return false; } }
/* Öğrencinin özelleştirmesi: qx = {"gün-görev": {q, d, tp}} (eski kayıtta yalnız sayı = soru). İlk hâl görevde o0 = {q, s, is, d, tp, kn} olarak kalır.
   Ders ve tür değişebilir (Test çöz / Konu tekrarı / Ders videosu izle / Konu çalışması); süre korunur, soru sayısı değişirse süre orantıyla değişir.
   Zorunlu görevlerde (paragraf, kitap) yalnız soru sayısı değişir; paragraf programdakinin yarısının altına inmez. */
const QTP = [['soru', '📝 Test çöz'], ['tekrar', '🔁 Konu tekrarı'], ['video', '🎬 Ders videosu izle'], ['konu', '📖 Konu çalışması']];
function cpQN(e) { if (e == null) return null; if (typeof e !== 'object') { const n = parseInt(e, 10); return n >= 1 ? { q: n } : null; } return e; }
function cpQtx(tp, q) { return tp === 'soru' ? 'Test çöz · ' + q + ' soru' : tp === 'deneme' ? 'Branş denemesi · ' + q + ' soru' : tp === 'tekrar' ? 'Konu tekrarı · özet çıkar, yanlışlarına dön' : tp === 'video' ? 'Ders videosu izle · not al, sonra 5 soru dene' : 'Konu çalışması · konuyu oku, örnekleri çöz'; }
function cpQmin(t, q0) { return t && t.zr ? Math.max(5, Math.round(q0 / 2)) : Math.min(5, q0 || 5); }
function cpQx(cp, qx) { if (!cp || !cp.gunler) return; qx = qx && typeof qx === 'object' ? qx : {}; cp.gunler.forEach((g, gi) => (g.gorevler || []).forEach((t, ti) => {
  if (t.o0 == null && t.q0 != null) { t.o0 = { q: +t.q0, s: +t.s0 || +t.sure || 0, is: t.is0 || t.is || '', d: t.ders, tp: cpTp(t), kn: t.kn || '' }; delete t.q0; delete t.s0; delete t.is0; }
  let e = cpQN(qx[gi + '-' + ti]); if (!e && !t.o0) return; if (t.kp) e = null;
  const o = t.o0 || (t.o0 = { q: +t.q || 0, s: +t.sure || 0, is: t.is || '', d: t.ders, tp: cpTp(t), kn: t.kn || '' });
  if (e && (t.zr || o.tp === 'kitap')) e = e.q ? { q: e.q } : null;
  const d = (e && e.d) || o.d, tp = (e && e.tp) || o.tp, isQ = tp === 'soru' || tp === 'deneme', oQ = (o.tp === 'soru' || o.tp === 'deneme') && o.q;
  const pc = oQ ? o.s / o.q : (/mat|fen/i.test(d) ? 2.5 : 2);
  const q = isQ ? (e && e.q ? Math.max(cpQmin(t, o.q), Math.min(200, +e.q)) : (tp === o.tp && o.q ? o.q : Math.max(5, Math.round(o.s / pc / 5) * 5))) : '';
  const sure = isQ && !(tp === o.tp && q === o.q) ? Math.max(5, Math.round(q * pc / 5) * 5) : o.s;
  t.ders = d; t.tp = tp; t.q = q; t.sure = sure; t.kn = d === o.d ? o.kn : ''; t.is = d === o.d && tp === o.tp ? String(o.is || '').replace(/\d+(\s*soru)/, q + '$1') : cpQtx(tp, q);
  if (d === o.d && tp === o.tp && (!isQ || q === o.q)) { t.is = o.is; t.kn = o.kn; delete t.o0; } })); }
/* Görev o gün açılır: öğrenci gelecek günlerin görevlerini işaretleyemez (özelleştirebilir) */
function cpFut(cp, gi) { try { const d = cpWeek(cp.date)[+String(gi).split('-')[0]]; if (!d) return false; const t = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) > new Date(t.getFullYear(), t.getMonth(), t.getDate()); } catch (e) { return false; } }
function cpLk(cp, k) { return cpOld(cp, k) || cpFut(cp, k); }
function cpTodayIdx(cp) { const wk = cpWeek(cp.date), t = new Date(); for (let i = 0; i < 7; i++) if (wk[i].toDateString() === t.toDateString()) return i; return (t.getDay() + 6) % 7; }
export function cpHomeCard(cp, veli) {
  if (!cp || !cp.gunler) return '';
  const S = veli && cp.m ? { m: cp.m } : cpLoad(cp), gi = cpTodayIdx(cp), g = cp.gunler[gi] || { gorevler: [] }, st = cpStat(cp, S), td = (g.gorevler || []).filter((t, ti) => cpDone(S.m[gi + '-' + ti])).length;
  return `<button class="pp-c pp-span pp-cph" data-go="cp"><span class="pp-cpr" style="--p:${st.tot ? Math.round(st.dn / st.tot * 100) : 0}"><b>${st.dn}/${st.tot}</b></span><span class="pp-cpt"><b>${veli ? 'Çalışma programı' : 'Çalışma programım'}</b><small>Bugün ${(g.gorevler || []).length ? td + ' / ' + g.gorevler.length + ' görev' : 'dinlenme günü'} · haftalık ${st.dn} / ${st.tot}</small></span><span class="pp-cpgo">›</span></button>`;
}
/* ---- Program talebi (öğrenci): süre / blok / dinlenme günü / zorlandığı dersler → planreq.j.rq ---- */
const RQZ = [['g', '🌱 Giriş', 'kolay', 'Alışkanlık kazan: az soru, bol tekrar'], ['r', '⚔️ Rekabetçi', 'orta', 'Dengeli: konu, soru ve tekrar'], ['y', '🛡️ Yenilmez', 'zor', 'Kendini zorla: çok soru, deneme']];
const RQG = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], RQD = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'];
const rqKey = () => 'sp-prq-' + ((window.SPPushCtx && window.SPPushCtx.pid) || 'x');
function rqLoad() { try { return JSON.parse(localStorage.getItem(rqKey()) || 'null'); } catch (e) { return null; } }
function rqStore(r) { try { localStorage.setItem(rqKey(), JSON.stringify(r)); } catch (e) {} }
function cpReq(cpq, io, base, redraw) {
  const es = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let RQ = rqLoad(), F = null, busy = 0, msg = '';
  const r = cpq && cpq.r, st = () => (r && r.st === 'del' && (!RQ || r.at >= RQ.at)) ? 'sil' : !RQ ? 'yok' : (!r || r.at < RQ.at) ? 'bek' : r.st === 'no' ? 'red' : 'ok';
  const chips = (f, L, multi, lab) => `<div class="pp-rqf"><b>${lab}</b><div>${L.map(x => { const v = x[0], on = multi ? (F[f] || []).indexOf(v) >= 0 : F[f] === v; return `<button data-cp="rqv" data-f="${f}" data-v="${es(v)}" data-m="${multi ? 1 : 0}" class="${on ? 'on' : ''}">${es(x[1])}</button>`; }).join('')}</div></div>`;
  const formH = () => `<div class="pp-rqform"><b class="pp-rqh">✨ Programını birlikte kuralım</b><small class="pp-rqs">Birkaç soru: cevaplarına, ödev ve deneme sonuçlarına ve profil anketine göre sana özel haftalık program hazırlanır.</small>
    <div class="pp-rqf"><b>Programının zorluğu ne olsun?</b><div class="pp-rqzl">${RQZ.map(z => `<button data-cp="rqv" data-f="zl" data-v="${z[0]}" data-m="0" class="zl-${z[0]}${F.zl === z[0] ? ' on' : ''}"><b>${z[1]}</b><em>${z[2]}</em><small>${z[3]}</small></button>`).join('')}</div></div>
    ${chips('wd', [[30, '30 dk'], [45, '45 dk'], [60, '1 saat'], [90, '1,5 saat'], [120, '2 saat']], 0, 'Okul günleri günde ne kadar çalışabilirsin?')}
    ${chips('we', [[0, 'Dinlenirim'], [60, '1 saat'], [90, '1,5 saat'], [120, '2 saat'], [180, '3 saat']], 0, 'Hafta sonu günde ne kadar?')}
    ${chips('blk', [[20, '20 dk'], [25, '25 dk'], [30, '30 dk'], [40, '40 dk'], [50, '50 dk']], 0, 'Ara vermeden kaç dakika odaklanabiliyorsun? (blok süresi)')}
    ${chips('off', RQG.map((g, i) => [i, g]), 1, 'Hangi günler dinlenmek istersin?')}
    ${chips('zor', RQD.map(d => [d, d.split(' ')[0]]), 1, 'En çok zorlandığın dersler (daha çok yer verilir)')}
    ${chips('rd', [[20, '20 dk'], [30, '30 dk'], [45, '45 dk']], 0, 'Her gün kitap okumaya kaç dakika? (en az 20 dk)')}
    <label class="pp-rqoto zr"><i class="pp-rqlock" aria-label="Seçili, zorunlu">✓</i> <span><b>📖 Her gün paragraf sorusu çöz <em>zorunlu</em></b><small>Programına her gün paragraf görevi eklenir; soru sayısını öğretmenin senin için belirler.</small></span></label>
    <label class="pp-rqoto"><input type="checkbox" id="rqOto"${F.oto ? ' checked' : ''}> <span><b>Her pazartesi yenilensin</b><small>Programın her hafta pazartesi sabahı güncellenir.</small></span></label>
    <textarea id="rqN" maxlength="140" rows="2" placeholder="Öğretmenine eklemek istediğin bir şey var mı? (isteğe bağlı)">${es(F.n || '')}</textarea>
    ${base().has ? '<p class="pp-rqkeep">🔒 Bu hafta yaptığın görevler silinmez: yeni programında tamamlanmış olarak kalır, yüzden kaldığı yerden devam eder.</p>' : ''}${msg ? `<p class="pp-rqerr">${es(msg)}</p>` : ''}<div class="pp-cpadb"><button data-cp="rqgo"${busy ? ' disabled' : ''}>${busy ? 'Gönderiliyor…' : '✨ Programımı iste'}</button>${RQ || base().has ? '<button data-cp="rqx" class="g">Vazgeç</button>' : ''}</div></div>`;
  const statH = () => { const t = st();
    if (t === 'bek') return `<div class="pp-cpres wt"><b>⏳ Program talebin öğretmenine iletildi.</b><span>${(window.SPPushCtx && 1) ? 'Hazırlanınca burada görünecek; bildirim açıksa haber veririz.' : ''}</span><span class="pp-rqsm">${es(rqSum(RQ))}</span><button data-cp="rqed">Cevaplarımı değiştir</button></div>`;
    if (t === 'red') return `<div class="pp-cpres no"><b>↩️ Öğretmenin bu talebi onaylamadı.</b>${r.not ? `<span>💬 ${es(r.not)}</span>` : ''}<button data-cp="rqed">Yeniden talep et</button></div>`;
    if (t === 'sil') return `<div class="pp-cpres no"><b>🗑 Programın kaldırıldı.</b>${r.not ? `<span>💬 ${es(r.not)}</span>` : ''}<button data-cp="rqed">✨ Yeni program talep et</button></div>`;
    return ''; };
  const prefH = () => { const t = st(); if (F) return formH(); if (!RQ || t !== 'ok') return statH() || `<div class="pp-rqcard"><b>⚙️ Program tercihlerim</b><span>Süreni ve zorlandığın dersleri söyle, sana özel program hazırlansın.</span><button data-cp="rqed">✨ Program talep et</button></div>`;
    return `<div class="pp-rqcard"><b>⚙️ Program tercihlerim</b><span>${es(rqSum(RQ))}</span><span>${RQ.oto ? '🔁 Her pazartesi 08.30’da yenilenir.' : 'Otomatik yenileme kapalı.'}</span><div class="pp-cpadb"><button data-cp="rqed">Değiştir / yeni program iste</button>${RQ.oto ? '<button data-cp="rqstop" class="g">Yenilemeyi durdur</button>' : ''}</div></div>`; };
  const send = async () => { const b = base(), v = Object.assign({ id: b.id || '', m: b.m || {} }, b.ed ? { ed: b.ed } : {}, { rq: RQ }); await io.save(v); };
  return {
    open: () => !!F, pend: () => st() === 'bek',
    emptyH: () => F ? `<div class="pp-c pp-span">${formH()}</div>` : `<div class="pp-c pp-span">${statH() || `<div class="pp-rqhero"><span>🗓</span><b>Sana özel haftalık çalışma programı</b><small>Ne kadar süren olduğunu ve hangi derslerde zorlandığını söyle; ödevlerine, denemelerine ve profil anketine göre programın hazırlansın. %85’ini tamamlarsan +5 lig puanı!</small><button data-cp="rqed">✨ Program talep et</button></div>`}</div>`,
    prefH,
    rq: () => RQ,
    click: async (b, a, box) => {
      if (a === 'rqed') { F = Object.assign({ zl: 'r', wd: 60, we: 90, blk: 30, off: [6], zor: [], rd: 20, oto: true, n: '' }, RQ || {}); if (!/^[gry]$/.test(F.zl)) F.zl = 'r'; if (!(F.rd >= 20)) F.rd = 20; msg = ''; redraw(); const e = box.querySelector('.pp-rqform'); if (e) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); return true; }
      if (a === 'rqx') { F = null; redraw(); return true; }
      if (a === 'rqv' && F) { const f = b.dataset.f, v = /^(wd|we|blk|rd|off)$/.test(f) ? +b.dataset.v : b.dataset.v; keep(box);
        if (b.dataset.m === '1') { const L = F[f] = (F[f] || []).slice(), i = L.indexOf(v); if (i >= 0) L.splice(i, 1); else L.push(v); if (f === 'off' && L.length > 5) L.shift(); } else F[f] = v; redraw(); return true; }
      if (a === 'rqgo' && F && !busy) { keep(box); if (!io) { msg = 'Göndermek için internet bağlantısı gerekiyor.'; redraw(); return true; }
        const prev = RQ; RQ = { at: Date.now(), zl: /^[gry]$/.test(F.zl) ? F.zl : 'r', wd: +F.wd || 0, we: +F.we || 0, blk: +F.blk || 30, off: (F.off || []).map(Number), zor: (F.zor || []).slice(0, 6), rd: Math.max(20, +F.rd || 20), par: 1, oto: !!F.oto, n: String(F.n || '').trim().slice(0, 140) };
        busy = 1; redraw(); try { await send(); rqStore(RQ); F = null; msg = ''; } catch (e) { console.warn('talep', e); RQ = prev; msg = /permission/i.test(String(e && (e.code || e.message))) ? 'Talep gönderilemedi (izin). Öğretmenine haber ver.' : 'Talep gönderilemedi; internetini kontrol edip yeniden dene.'; }
        busy = 0; redraw(); return true; }
      if (a === 'rqstop' && RQ) { RQ = Object.assign({}, RQ, { oto: false }); rqStore(RQ); try { await send(); } catch (e) {} redraw(); return true; }
      return false;
    },
    fromServer: x => { if (x && x.at && (!RQ || x.at > RQ.at || (x.at === RQ.at && x.oto !== RQ.oto))) { RQ = x; rqStore(RQ); return true; } return false; }
  };
  function keep(box) { if (!F) return; const o = box.querySelector('#rqOto'), n = box.querySelector('#rqN'); if (o) F.oto = o.checked; if (n) F.n = n.value; }
}
function rqSum(q) { if (!q) return ''; const z = RQZ.find(x => x[0] === q.zl) || RQZ[1]; return z[1] + ' (' + z[2] + ') · Okul günleri ' + (+q.wd || 0) + ' dk · hafta sonu ' + (+q.we ? q.we + ' dk' : 'dinlenme') + ' · ' + (+q.blk || 0) + ' dk bloklar' + ((q.zor || []).length ? ' · öncelik: ' + q.zor.map(z => String(z).split(' ')[0]).join(', ') : ''); }
const CPDERS = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü', 'Kitap okuma', 'Diğer'];
export function cpInit(box, cp, veli, io, meta) {
  if (!box) return;
  const cpq = (meta && meta.cpq) || null, rqOn = !veli && io && cpq && cpq.on;
  if (!cp || !cp.gunler) {
    if (!rqOn) { box.innerHTML = `<div class="pp-c pp-span"><p class="pp-none">Öğretmenin henüz bu hafta için bir çalışma programı göndermedi.</p></div>`; return; }
    const R0 = cpReq(cpq, io, () => ({ id: '', m: {}, has: false }), () => { box.innerHTML = R0.emptyH(); });
    box.innerHTML = R0.emptyH(); box.onclick = ev => { const b = ev.target.closest('[data-cp]'); if (b && !b.disabled) R0.click(b, b.dataset.cp, box); };
    io.load().then(r => { if (r && R0.fromServer(r.rq) && !R0.open()) box.innerHTML = R0.emptyH(); }).catch(() => {});
    return;
  }
  let S = veli ? { id: cp.id, m: cp.m || {}, at: 0 } : cpLoad(cp), day = cpTodayIdx(cp), tm = 0, ED = null, addOpen = false, KS = null, RQC = null, OZ = null;
  if (!veli) cpQx(cp, S.qx);
  const wk = cpWeek(cp.date), es = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let sv = { st: S.sent && S.sent >= (S.at || 0) ? 'ok' : (S.at ? 'wait' : ''), t: S.sent || 0, er: '' }, rt = 0;
  const svTx = () => veli ? '👀 Veli görünümü · görevleri öğrenci kendi girişiyle işaretler' : !io ? '' : sv.st === 'ok' ? '✓ Kaydedildi · öğretmenine gönderildi ' + new Date(sv.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : sv.st === 'wait' ? '⏳ Kaydediliyor…' : sv.st === 'err' ? (sv.er === 'perm' ? '⚠️ Bu telefona kaydedildi ama öğretmenine gönderilemedi (izin). Öğretmenine haber ver.' : '⚠️ Bu telefona kaydedildi; internet gelince öğretmenine gönderilecek.') : 'Girdiğin sayılar otomatik kaydedilir.';
  const svUpd = () => { const e = box.querySelector('.pp-cpsv'); if (e) { e.textContent = svTx(); e.className = 'pp-cpsv ' + (veli ? 'v' : sv.st); } };
  /* Aynı öğrenci iki cihaz kullanırsa (telefon + tablet) biri diğerinin işaretlerini ezmesin: gönderimden önce sunucudaki son hâl okunur ve
     görev görev birleştirilir (S.b = bu cihazın bildiği son sunucu hâli; bu cihazda değişmeyen görevde sunucudaki geçerlidir). */
  const cl = x => JSON.parse(JSON.stringify(x || {})), eqm = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  const mrg = (r, open) => { const R = cl(r.m), L = S.m || {}; if (cp.m0) Object.keys(cp.m0).forEach(k => { if (R[k] === undefined || cpKp(cp, k)) R[k] = cp.m0[k]; });
    let o; if (S.b) { o = {}; Object.keys(Object.assign({}, L, R)).forEach(k => { const v = eqm(L[k], S.b[k]) ? R[k] : L[k]; if (v !== undefined) o[k] = v; }); }
    else if (!S.at || (r.at || 0) > (S.sent || S.at) + 5000) o = R; else { o = L; if (!open) Object.keys(R).forEach(k => { if (o[k] === undefined) o[k] = R[k]; }); }
    const ch = !eqm(o, L); S.m = o; S.b = R; return ch; };
  const send = async () => { clearTimeout(rt); if (!io) return; try { let mch = false; try { const r0 = await io.load(); if (r0 && r0.id === S.id && r0.m) mch = mrg(r0, false); } catch (e) { console.warn('plan birleştirme', e); } const sentM = cl(S.m); const v0 = S.ed ? { id: S.id, m: S.m, ed: S.ed } : { id: S.id, m: S.m }, rq0 = RQC ? RQC.rq() : rqLoad(); if (rq0) v0.rq = rq0; if (S.qx && Object.keys(S.qx).length) v0.qx = S.qx; v0.ts = +cp.ts || 0; await io.save(v0); S.sent = Date.now(); S.b = sentM; sv = { st: 'ok', t: S.sent, er: '' }; if (mch) { const ae = document.activeElement; if (!ED && !OZ && !(ae && box.contains(ae) && ae.matches('input,textarea'))) draw(); }
      try { const cur = JSON.parse(localStorage.getItem(cpKey(cp)) || 'null'); if (!cur || !(cur.at > S.at)) localStorage.setItem(cpKey(cp), JSON.stringify(S)); } catch (e) {} }
    catch (e) { console.warn('plan kaydı', e); sv = { st: 'err', t: 0, er: e && /permission|izin/i.test(String(e.code || e.message)) ? 'perm' : 'net' }; rt = setTimeout(send, 30000); }
    svUpd(); };
  const persist = () => { S.at = Date.now(); try { localStorage.setItem(cpKey(cp), JSON.stringify(S)); } catch (e) {} if (!io) return; sv.st = 'wait'; svUpd(); clearTimeout(tm); tm = setTimeout(send, 1200); };
  if (io && !veli) { window.addEventListener('online', () => { if (sv.st === 'err') send(); }); if (S.at && !(S.sent >= S.at)) setTimeout(send, 2500); }
  /* girişte bütün ekranı yeniden çizmeden: yüzde, gün çipleri ve kartın "bitti" durumu */
  const upd = k => { const st = cpStat(cp, S), pc = st.tot ? Math.round(st.dn / st.tot * 100) : 0, r = box.querySelector('.pp-cphd .pp-cpr'); if (r) { r.style.setProperty('--p', pc); r.innerHTML = '<b>%' + pc + '</b>'; }
    const sm = box.querySelector('.pp-cpcnt'); if (sm) sm.textContent = st.dn + ' / ' + st.tot + ' görev';
    box.querySelectorAll('[data-cp="d"]').forEach(b2 => { const R = rows(+b2.dataset.i), n = R.length, kk = R.filter(x => cpDone(S.m[x.k])).length, ii = b2.querySelector('i'); if (ii) ii.textContent = n ? kk + '/' + n : '—'; b2.classList.toggle('ok', !!n && kk === n); });
    if (k) box.querySelectorAll('[data-k="' + k + '"]').forEach(x => { const c = x.closest('.pp-cpt1'); if (c) c.classList.toggle('dn', cpDone(S.m[k])); }); };
  // öğretmen öneriyi yanıtladıysa bekleyen öneri kapanır (onaylananlar artık programın kendisinde)
  if (!veli && S.ed && cp.edr && cp.edr.at >= S.ed.at) { delete S.ed; persist(); }
  const rows = gi => { const g = cp.gunler[gi] || { gorevler: [] }, O = g.gorevler || [], R = O.map((t, ti) => ({ t, k: gi + '-' + ti, ns: S.ed && S.ed.s && S.ed.s[gi + '-' + ti] }));
    if (!veli && S.ed) (S.ed.a || []).filter(t => +t.g === gi).forEach((t, j) => R.push({ t, k: gi + '-' + (O.length + j), pend: 1 })); return R; };
  const edCount = e => Object.keys((e && e.s) || {}).length + ((e && e.a) || []).length;
  const ctlH = (t, k, m, ro) => { const tp = cpTp(t);
    return tp === 'soru' || tp === 'deneme' ? `<div class="pp-dyb">${['d', 'y', 'b'].map(z => `<label><em>${z.toLocaleUpperCase('tr-TR')}</em><input type="number" inputmode="numeric" min="0" max="300" data-cp="n" data-k="${k}" data-z="${z}" value="${m[z] != null ? es(m[z]) : ''}"${ro} placeholder="–"></label>`).join('')}</div>`
      : tp === 'kitap' ? `<div class="pp-dyb"><label class="w"><em>Sayfa</em><input type="number" inputmode="numeric" min="0" max="999" data-cp="n" data-k="${k}" data-z="s" value="${m.s != null ? es(m.s) : ''}"${ro} placeholder="–"></label><button class="pp-cpok${m.ok ? ' on' : ''}" data-cp="ok" data-k="${k}"${ro}>${m.ok ? '✓ Okudum' : 'Okudum'}</button></div>`
        : `<div class="pp-dyb"><button class="pp-cpok${m.ok ? ' on' : ''}" data-cp="ok" data-k="${k}"${ro}>${m.ok ? '✓ Yaptım' : 'Yaptım'}</button></div>`; };
  const KL = cp.kl || {};
  const knH = (t, k, m) => { if (t.tp === 'kitap' || t.tp === 'deneme' || !KL[t.ders]) return '';
    const ch = m.kn && m.kn !== t.kn ? m.kn : '', cur = ch || t.kn || '';
    if (veli) return cur ? `<div class="pp-cpkn ro">📚 ${ch ? 'Çalıştığı konu' : 'Konu'}: <b>${es(cur)}</b>${ch && t.kn ? `<s>${es(t.kn)}</s>` : ''}</div>` : '';
    return `<button class="pp-cpkn${ch ? ' ch' : ''}" data-cp="kn" data-k="${k}">📚 <span>${ch ? 'Çalıştığın konu' : 'Konu'}:</span> <b>${es(cur || 'Konuyu seç')}</b><i>▾ değiştir</i>${ch && t.kn ? `<s>Programda: ${es(t.kn)}</s>` : ''}</button>`; };
  const sheetH = () => { const p = KS.k.split('-'), t = rows(+p[0]).find(r => r.k === KS.k), tt = t && t.t; if (!tt) return ''; const L = KL[tt.ders] || [], m = S.m[KS.k] || {}, cur = m.kn || tt.kn || '';
    return `<div class="pp-cpsh" data-cp="shx"><div class="pp-cpshb" role="dialog" aria-label="Konu seç"><b>📚 ${es(tt.ders)} · bu görevde hangi konuyu çalıştın?</b><small>Sınıfta işlediğin konuyu seç; öğretmenin yeni programını buna göre hazırlar.</small><div class="pp-cpshl">${L.map(x => `<button data-cp="knp" data-v="${es(x)}" class="${x === cur ? 'on' : ''}">${x === cur ? '✓ ' : ''}${es(x)}${x === tt.kn ? '<em>programdaki</em>' : ''}</button>`).join('')}</div><button class="pp-cpshx" data-cp="shx">Kapat</button></div></div>`; };
  const editH = () => { const g = cp.gunler[day] || { gorevler: [] }, O = g.gorevler || [], A = ED.a.map((t, j) => ({ t, j })).filter(x => +x.t.g === day);
    let h = `<div class="pp-cped"><p class="pp-cpedi">✎ Süreleri değiştirebilir, yeni görev ekleyebilirsin. Önerin <b>öğretmeninin onayından sonra</b> programına işlenir.</p>`;
    h += O.map((t, ti) => { const k = day + '-' + ti, c = cpDc(t.ders), v = ED.s[k] != null ? +ED.s[k] : (+t.sure || 0), ch = ED.s[k] != null;
      return `<div class="pp-cpt1 ed" style="--dc:${c[1]};--db:${c[2]}"><div class="pp-cpt1h"><span>${es(t.ders)}</span>${ch ? `<small>${+t.sure || 0} dk → ${v} dk</small>` : ''}</div><p>${es(t.is)}</p>${t.zr ? '<small class="pp-cpzr">Zorunlu görev · süre azaltılamaz</small>' : ''}<div class="pp-stp"><button data-cp="st" data-k="${k}" data-v="-5" aria-label="5 dakika azalt"${t.zr && v <= (+t.sure || 0) ? ' disabled' : ''}>−</button><b>${v} dk</b><button data-cp="st" data-k="${k}" data-v="5" aria-label="5 dakika artır">+</button></div></div>`; }).join('');
    h += A.map(x => { const c = cpDc(x.t.ders); return `<div class="pp-cpt1 ed nw" style="--dc:${c[1]};--db:${c[2]}"><div class="pp-cpt1h"><span>${es(x.t.ders)}</span><small>yeni · ${+x.t.sure || 0} dk</small></div><p>${es(x.t.is)}${x.t.q ? ' (' + (+x.t.q) + ' soru)' : ''}</p><button class="pp-cpdel" data-cp="del" data-j="${x.j}">✕ Çıkar</button></div>`; }).join('');
    if (addOpen) h += `<div class="pp-cpadd"><b>Yeni görev · ${CPG[day]}</b><select id="cpaD">${CPDERS.map(d => `<option>${d}</option>`).join('')}</select><select id="cpaT"><option value="soru">Soru çözme</option><option value="konu">Konu çalışma / tekrar</option><option value="kitap">Kitap okuma</option></select><input id="cpaI" maxlength="80" placeholder="Ne yapacaksın? (ör. Paragraf soruları)"><div class="pp-cpadr"><label>Süre<input id="cpaS" type="number" inputmode="numeric" min="5" max="180" value="20"> dk</label><label id="cpaQl">Soru<input id="cpaQ" type="number" inputmode="numeric" min="0" max="300" placeholder="–"></label></div><div class="pp-cpadb"><button data-cp="addok">Ekle</button><button data-cp="addx" class="g">Vazgeç</button></div></div>`;
    else if (ED.a.length < 8) h += `<button class="pp-cpplus" data-cp="add">＋ ${CPG[day]} gününe görev ekle</button>`;
    h += `<textarea id="cpaN" maxlength="140" rows="2" placeholder="Öğretmenine kısa bir not (isteğe bağlı)">${es(ED.n || '')}</textarea><div class="pp-cpadb"><button data-cp="send"${edCount(ED) ? '' : ' disabled'}>Öğretmenime gönder${edCount(ED) ? ' (' + edCount(ED) + ')' : ''}</button><button data-cp="edx" class="g">Vazgeç</button></div></div>`;
    return h; };
  const draw = () => {
    const st = cpStat(cp, S), pc = st.tot ? Math.round(st.dn / st.tot * 100) : 0, g = cp.gunler[day] || { gun: '', gorevler: [] }, ro = veli ? ' disabled' : '';
    let h = `<div class="pp-c pp-span pp-cpw"><div class="pp-cphd"><span class="pp-cpr big" style="--p:${pc}"><b>%${pc}</b></span><div><b>${veli ? 'Haftalık çalışma programı' : 'Bu haftanın programı'}</b><small>${wk[0].toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} – ${wk[6].toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} · <span class="pp-cpcnt">${st.dn} / ${st.tot} görev</span>${veli ? ' · öğrencinin işaretlemeleri' : ''}</small></div><button class="pp-cppdf" data-cp="pdf">⬇ PDF</button></div><p class="pp-cpsv ${veli ? 'v' : sv.st}">${svTx()}</p>${!veli ? `<p class="pp-cpbon">${pc >= 85 ? (pc >= 100 ? '🏅 Programının tamamını bitirdin: +5 ve ek +1 lig puanı!' : '🏆 Programının %85’ini tamamladın: +5 lig puanı. Hepsini bitirirsen +1 daha.') : '🏆 Programının %85’ini tamamlarsan +5, hepsini bitirirsen +1 lig puanı daha'}</p>` : ''}`;
    if (!veli && cp.edr && S.edSeen !== cp.edr.at) h += `<div class="pp-cpres ${cp.edr.st === 'ok' ? 'ok' : 'no'}"><b>${cp.edr.st === 'ok' ? '✅ Öğretmenin önerini onayladı; programın güncellendi.' : '↩️ Öğretmenin önerini bu kez onaylamadı.'}</b>${cp.edr.not ? `<span>💬 ${es(cp.edr.not)}</span>` : ''}<button data-cp="resx" aria-label="Kapat">Tamam</button></div>`;
    if (!veli && S.ed && !ED) h += `<div class="pp-cpres wt"><b>⏳ Değişiklik önerin (${edCount(S.ed)}) öğretmeninin onayını bekliyor.</b><span>Yeni görevlerini şimdiden yapıp işaretleyebilirsin.</span><button data-cp="geri">Geri çek</button></div>`;
    if (cp.zl) { const z = RQZ.find(x => x[0] === cp.zl); if (z) h += `<p class="pp-cpzl zl-${z[0]}">Programının seviyesi: <b>${z[1]}</b> (${z[2]})</p>`; }
    if (cp.ozet) h += `<p class="pp-cpoz"><b>${es(gen(cp.teacher))} notu</b>${es(cp.ozet)}</p>`;
    const MS = (cp.ms || []).filter(x => x && (x.e || x.t)), MG = MS.filter(x => !(x.g >= 0)), MD = MS.filter(x => +x.g === day);
    if (MG.length) h += `<div class="pp-cpms">${MG.slice(-4).reverse().map((x, i) => `<div class="pp-cpm1" style="--i:${i}"><em>${es(x.e || '💌')}</em><span><b>${x.t ? es(x.t) : (veli ? 'Öğretmenden bir motivasyon' : 'Öğretmeninden sana')}</b><small>💌 ${es(cp.teacher || 'Öğretmen')}</small></span></div>`).join('')}</div>`;
    if ((cp.hedefler || []).length) h += `<div class="pp-cphd2">${cp.hedefler.map(x => `<span>🎯 ${es(x)}</span>`).join('')}</div>`;
    h += `<div class="pp-cpdays">${cp.gunler.map((d, i) => { const R = rows(i), n = R.length, k = R.filter(r => cpDone(S.m[r.k])).length; const me = MS.filter(x => +x.g === i).slice(-1)[0]; return `<button data-cp="d" data-i="${i}" class="${i === day ? 'on' : ''}${n && k === n ? ' ok' : ''}">${me ? `<span class="pp-cpde">${es(me.e || '💌')}</span>` : ''}<b>${CPG[i]}</b><small>${wk[i].getDate()}</small><i>${n ? k + '/' + n : '—'}</i></button>`; }).join('')}</div>`;
    if (!veli && io && !ED && !S.ed && !OZ) h += `<div class="pp-cpedr"><button class="pp-cpedb" data-cp="oz">🎛 Özelleştir${S.qx && Object.keys(S.qx).length ? ' · ' + Object.keys(S.qx).length + ' değişiklik' : ''}</button><button class="pp-cpedb" data-cp="ed">✎ Düzenleme öner</button></div>`;
    if (OZ) h += ozH();
    else if (ED) h += editH();
    else { const R = rows(day);
      if (MD.length) h += MD.slice(-2).map(x => `<div class="pp-cpm1 dy"><em>${es(x.e || '💌')}</em><span><b>${x.t ? es(x.t) : 'Bugün için bir motivasyon!'}</b><small>💌 ${es(CPG[day])} · ${es(cp.teacher || 'Öğretmen')}</small></span></div>`).join('');
      h += `<div class="pp-cptl">${R.length ? R.map(r => { const t = r.t, c = cpDc(t.ders), m = S.m[r.k] || {}, dn = cpDone(m);
        return `<div class="pp-cpt1${dn ? ' dn' : ''}${r.pend ? ' pd' : ''}" style="--dc:${c[1]};--db:${c[2]}"><div class="pp-cpt1h"><span>${es(t.ders)}</span><small>${r.ns != null ? `${+t.sure || 0} → ${+r.ns} dk ⏳` : (+t.sure || 0) + ' dk'}</small></div>${r.pend ? '<em class="pp-cpw8">⏳ Onay bekliyor</em>' :  t.ek ? '<em class="pp-cpw8 ok">✎ Senin eklediğin</em>' : t.kp ? '<em class="pp-cpw8 ok">🔒 Tamamlandı · önceki programından</em>' : (!veli && cpOld(cp, r.k)) ? `<em class="pp-cpw8 lk">🔒 Giriş süresi doldu · en fazla ${CP_BACK} gün geriye girilebilir</em>` : (!veli && cpFut(cp, r.k)) ? `<em class="pp-cpw8 lk">🔒 ${es(cp.gunler[+r.k.split('-')[0]].gun)} günü açılır</em>` : t.zr ? '<em class="pp-cpw8 zr">⭐ Her gün</em>' : ''}${t.o0 ? `<em class="pp-cpw8 oz">🎛 ${veli ? 'Öğrencinin seçimi' : 'Senin seçimin'} · programda: ${es(t.o0.d !== t.ders ? t.o0.d + ', ' : '')}${es(t.o0.q && (t.o0.tp === 'soru' || t.o0.tp === 'deneme') ? t.o0.q + ' soru' : (QTP.find(z => z[0] === t.o0.tp) || ['', t.o0.tp])[1].replace(/^\S+\s/, ''))}</em>` : ''}<p>${es(t.is)}</p>${t.kp || (!veli && cpLk(cp, r.k)) ? '' : knH(t, r.k, m)}${ctlH(t, r.k, m, t.kp || (!veli && cpLk(cp, r.k)) ? ' disabled' : ro)}</div>`; }).join('') : `<p class="pp-none">Bugün dinlenme günü. Kitabını unutma! 📖</p>`}</div>`; }
    h += `</div>`;
    if (KS && !ED) h += sheetH();
    if (RQC && !ED) h += `<div class="pp-c pp-span">${RQC.prefH()}</div>`;
    if ((cp.tavsiyeler || []).length) h += `<div class="pp-c pp-cpx t1"><b>💜 ${veli ? 'Öğretmenin tavsiyeleri' : 'Sana özel tavsiyeler'}</b>${cp.tavsiyeler.map(x => `<span>${es(x)}</span>`).join('')}</div>`;
    const kb = cp.kitaplar; if (kb && (kb.okuma || []).length) h += `<div class="pp-c pp-cpx t2"><b>📚 Okuma önerileri</b>${(kb.okuma || []).map(x => `<span>📖 ${es(x)}</span>`).join('')}</div>`;
    if (cp.ipucu) h += `<div class="pp-c pp-cpx t3"><b>💡 İpucu</b><span>${es(cp.ipucu)}</span></div>`;
    box.innerHTML = h;
    const tsel = box.querySelector('#cpaT'), dsel = box.querySelector('#cpaD'); if (tsel && dsel) { const sync = () => { const ql = box.querySelector('#cpaQl'); if (ql) ql.style.display = tsel.value === 'soru' ? '' : 'none'; }; dsel.onchange = () => { if (/kitap/i.test(dsel.value)) tsel.value = 'kitap'; sync(); }; tsel.onchange = sync; sync(); }
  };
  /* Özelleştir: bugün ve sonraki günlerin, yapılmamış görevlerinde ders, tür ve soru sayısı */
  const ozDers = () => { const D = []; cp.gunler.forEach(g => (g.gorevler || []).forEach(t => { const d = (t.o0 && t.o0.d) || t.ders; if (cpTp(t) !== 'kitap' && !t.zr && d && D.indexOf(d) < 0) D.push(d); })); Object.keys(cp.kl || {}).forEach(d => { if (D.indexOf(d) < 0) D.push(d); }); return D; };
  const ozList = () => { const out = []; cp.gunler.forEach((g, gi) => (g.gorevler || []).forEach((t, ti) => { const k = gi + '-' + ti; if (t.kp || cpOld(cp, k) || cpDone(S.m[k])) return; const o = t.o0 || { q: +t.q || 0, s: +t.sure || 0, d: t.ders, tp: cpTp(t) }; if (o.tp === 'kitap') return; if (t.zr && !o.q) return; out.push({ gi, ti, k, t, o }); })); return out; };
  const ozPrev = () => { const c2 = JSON.parse(JSON.stringify(cp)); cpQx(c2, OZ.q); return c2; };
  const ozSet = (k, f, v) => { const p = k.split('-'), t = ((cp.gunler[+p[0]] || {}).gorevler || [])[+p[1]]; if (!t) return; const o = t.o0 || { q: +t.q || 0, d: t.ders, tp: cpTp(t) }, e = Object.assign({}, cpQN(OZ.q[k]) || {});
    if (f === 'q') { const n = Math.max(cpQmin(t, o.q), Math.min(200, parseInt(v, 10) || o.q || 5)); e.q = n; } else e[f] = v;
    if (e.d === o.d) delete e.d; if (e.tp === o.tp) delete e.tp; const tp = e.tp || o.tp; if (!(tp === 'soru' || tp === 'deneme') || (e.q === o.q && tp === o.tp)) delete e.q; if (f === 'tp' && e.tp && e.tp !== o.tp) delete e.q;
    if (Object.keys(e).length) OZ.q[k] = e; else delete OZ.q[k]; };
  const ozH = () => { const L = ozList(), P = ozPrev(), DS = ozDers(), pt = x => P.gunler[x.gi].gorevler[x.ti], isQ = tp => tp === 'soru' || tp === 'deneme';
    const T0 = L.reduce((a, x) => a + (isQ(x.o.tp) ? x.o.q || 0 : 0), 0), T1 = L.reduce((a, x) => a + (isQ(pt(x).tp) ? +pt(x).q || 0 : 0), 0), M0 = L.reduce((a, x) => a + (x.o.s != null ? +x.o.s : +x.t.sure || 0), 0), M1 = L.reduce((a, x) => a + (+pt(x).sure || 0), 0);
    let h = `<div class="pp-c pp-span pp-oz"><div class="pp-ozh"><b>🎛 Programını özelleştir</b><button data-cp="ozx" aria-label="Kapat">✕</button></div><p class="pp-ozp">Bugün ve sonraki günlerin görevlerinde dersi, çalışma biçimini (test, konu tekrarı, ders videosu) ve soru sayısını değiştirebilirsin. Süre ona göre ayarlanır; değişiklik programına ve PDF'ine yansır, öğretmenin de görür. Zorunlu paragraf ve kitap okumada yalnız sayı değişir.</p>`;
    if (!L.length) return h + '<p class="pp-empty">Bu hafta değiştirilebilecek görev kalmadı.</p></div>';
    h += `<div class="pp-ozs"><span>Haftalık soru <b>${T0}${T1 !== T0 ? ' → ' + T1 : ''}</b></span><span>Süre <b>${M0}${M1 !== M0 ? ' → ' + M1 : ''} dk</b></span></div>`;
    let last = -1;
    L.forEach(x => { const t2 = pt(x), c = cpDc(t2.ders), ch = !!OZ.q[x.k], lock = x.t.zr;
      if (x.gi !== last) { h += `${last >= 0 ? '</div>' : ''}<div class="pp-ozg"><b class="pp-ozgd">${es(x.t.gun || cp.gunler[x.gi].gun)}${x.gi === cpTodayIdx(cp) ? ' · bugün' : x.gi < cpTodayIdx(cp) ? ' · yapılmadı' : ''}</b>`; last = x.gi; }
      h += `<div class="pp-ozr${ch ? ' ch' : ''}" style="--dc:${c[1]}"><div class="pp-ozc">${lock ? `<span class="pp-ozl">${es(t2.ders)} · ${t2.zr ? 'zorunlu' : ''}</span>` : `<select data-cp="ozd" data-k="${x.k}" aria-label="Ders">${DS.map(d => `<option${d === t2.ders ? ' selected' : ''}>${es(d)}</option>`).join('')}</select><select data-cp="ozt" data-k="${x.k}" aria-label="Çalışma biçimi">${QTP.concat(x.o.tp === 'deneme' ? [['deneme', '🧪 Branş denemesi']] : []).map(z => `<option value="${z[0]}"${z[0] === t2.tp ? ' selected' : ''}>${z[1]}</option>`).join('')}</select>`}</div>
        <div class="pp-ozv">${isQ(t2.tp) ? `<label><input type="number" inputmode="numeric" min="${cpQmin(x.t, x.o.q)}" max="200" data-cp="ozq" data-k="${x.k}" value="${+t2.q || ''}"><em>soru</em></label>` : '<span class="pp-ozl">—</span>'}<small class="pp-ozm">${+t2.sure || 0} dk${ch && +t2.sure !== +x.o.s ? ` <s>${x.o.s} dk</s>` : ''}</small></div></div>`; });
    return h + `</div><div class="pp-cpadb"><button data-cp="ozok">💾 Kaydet</button><button data-cp="ozrst">Varsayılana dön</button></div></div>`; };

  const keepNote = () => { const n = box.querySelector('#cpaN'); if (n && ED) ED.n = n.value.slice(0, 140); };
  box.onclick = async ev => {
    const b = ev.target.closest('[data-cp]'); if (!b || b.disabled) return; const a = b.dataset.cp;
    if (a === 'd') { keepNote(); day = +b.dataset.i; addOpen = false; draw(); return; }
    if (a === 'ok' && !veli) { const k = b.dataset.k; if (cpKp(cp, k) || cpLk(cp, k)) return; const m = S.m[k] = S.m[k] || {}; m.ok = m.ok ? 0 : 1; if (!m.ok) delete m.ok; if (!Object.keys(m).length) delete S.m[k]; persist(); try { navigator.vibrate && navigator.vibrate(10); } catch (e) {} draw(); return; }
    if (RQC && /^rq/.test(a)) { await RQC.click(b, a, box); return; }
    if (a === 'kn' && !veli) { if (cpLk(cp, b.dataset.k)) return; KS = { k: b.dataset.k }; draw(); const sh = box.querySelector('.pp-cpshl .on'); if (sh) sh.scrollIntoView({ block: 'center' }); return; }
    if (a === 'shx') { if (ev.target.closest('.pp-cpshb') && !b.classList.contains('pp-cpshx')) return; KS = null; draw(); return; }
    if (a === 'knp' && KS && !veli) { const k = KS.k, p = k.split('-'), r = rows(+p[0]).find(x => x.k === k), v = b.dataset.v, m = S.m[k] = S.m[k] || {};
      if (!r || v === r.t.kn) delete m.kn; else m.kn = String(v).slice(0, 80); if (!Object.keys(m).length) delete S.m[k]; KS = null; persist(); draw(); return; }
    if (a === 'resx') { S.edSeen = cp.edr && cp.edr.at; try { localStorage.setItem(cpKey(cp), JSON.stringify(S)); } catch (e) {} draw(); return; }
    if (a === 'ed') { ED = { s: {}, a: [], n: '' }; addOpen = false; OZ = null; draw(); return; }
    if (a === 'oz' && !veli) { OZ = { q: Object.assign({}, S.qx || {}) }; ED = null; draw(); const e = box.querySelector('.pp-oz'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (a === 'ozx') { OZ = null; draw(); return; }
    if (OZ && a === 'ozrst') { OZ.q = {}; draw(); return; }
    if (OZ && a === 'ozok') { const Q = {}; Object.keys(OZ.q).forEach(k => { const e = cpQN(OZ.q[k]); if (e && Object.keys(e).length) Q[k] = e; }); S.qx = Q; cpQx(cp, Q); OZ = null; persist(); draw(); return; }
    if (a === 'edx') { ED = null; addOpen = false; draw(); return; }
    if (a === 'geri') { delete S.ed; persist(); draw(); return; }
    if (ED && a === 'st') { keepNote(); const k = b.dataset.k, p = k.split('-'), t = ((cp.gunler[+p[0]] || {}).gorevler || [])[+p[1]]; if (!t) return; const v = Math.max(t.zr ? (+t.sure || 5) : 5, Math.min(180, (ED.s[k] != null ? +ED.s[k] : (+t.sure || 0)) + (+b.dataset.v))); if (v === (+t.sure || 0)) delete ED.s[k]; else ED.s[k] = v; draw(); return; }
    if (ED && a === 'del') { keepNote(); ED.a.splice(+b.dataset.j, 1); draw(); return; }
    if (ED && a === 'add') { keepNote(); addOpen = true; draw(); const i = box.querySelector('#cpaI'); if (i) i.focus(); return; }
    if (ED && a === 'addx') { keepNote(); addOpen = false; draw(); return; }
    if (ED && a === 'addok') { const v = id => (box.querySelector(id) || {}).value || '', is = v('#cpaI').trim().slice(0, 80); if (!is) { const i = box.querySelector('#cpaI'); if (i) { i.focus(); i.classList.add('err'); } return; }
      keepNote(); const tp = v('#cpaT'), q = tp === 'soru' ? Math.max(0, Math.min(300, parseInt(v('#cpaQ'), 10) || 0)) : 0;
      ED.a.push({ g: day, ders: v('#cpaD') || 'Diğer', tp: tp === 'kitap' || tp === 'konu' ? tp : 'soru', is, sure: Math.max(5, Math.min(180, parseInt(v('#cpaS'), 10) || 20)), q: q || '' }); addOpen = false; draw(); return; }
    if (ED && a === 'send') { keepNote(); if (!edCount(ED)) return; S.ed = { at: Date.now(), s: ED.s, a: ED.a, n: String(ED.n || '').trim() }; ED = null; addOpen = false; persist(); draw(); return; }
    if (a === 'pdf') { b.disabled = true; b.textContent = 'Hazırlanıyor…'; try { if (!window.SPPlan) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'plan_pdf.js?v=20261216c'; s.onload = r; s.onerror = j; document.head.appendChild(s); });
      const r = await window.SPPlan.pdf([{ plan: cp, meta: meta || {} }], false), u = URL.createObjectURL(r.blob), ln = document.createElement('a'); ln.href = u; ln.download = 'calisma_programi.pdf'; document.body.appendChild(ln); ln.click(); ln.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch (e) { console.warn(e); alert('PDF hazırlanamadı. İnternet bağlantınızı kontrol edin.'); }
      b.disabled = false; b.textContent = '⬇ PDF'; }
  };
  if (rqOn) RQC = cpReq(cpq, io, () => ({ id: S.id, m: S.m, ed: S.ed, has: true }), () => draw());
  box.addEventListener('change', ev => { const i = ev.target.closest('[data-cp="ozq"],[data-cp="ozd"],[data-cp="ozt"]'); if (!i || !OZ) return; const k = i.dataset.k, f = { ozq: 'q', ozd: 'd', ozt: 'tp' }[i.dataset.cp]; ozSet(k, f, i.value); draw(); const n = box.querySelector('[data-cp="' + i.dataset.cp + '"][data-k="' + k + '"]'); if (n) n.focus(); });
  box.oninput = ev => { const i = ev.target.closest('[data-cp="n"]'); if (!i || veli || cpKp(cp, i.dataset.k) || cpLk(cp, i.dataset.k)) return; const k = i.dataset.k, z = i.dataset.z, m = S.m[k] = S.m[k] || {}, v = i.value.trim(); if (v === '') delete m[z]; else m[z] = Math.max(0, Math.min(999, parseInt(v, 10) || 0)); if (!Object.keys(m).length) delete S.m[k]; persist(); upd(k); };
  draw();
  const pull = () => io.load().then(r => { if (!box.isConnected) return; if (r && r.id === S.id && r.qx && typeof r.qx === 'object' && !(S.qx && Object.keys(S.qx).length) && !OZ) { S.qx = r.qx; cpQx(cp, S.qx); try { localStorage.setItem(cpKey(cp), JSON.stringify(S)); } catch (e) {} draw(); }
    if (r && RQC && RQC.fromServer(r.rq) && !RQC.open() && !ED) draw(); const typing = document.activeElement && box.contains(document.activeElement) && document.activeElement.matches('input,textarea');
    if (r && r.id === S.id && r.m && !typing) { const srvNew = !S.at || (r.at || 0) > (S.sent || S.at) + 5000, ch = mrg(r, true); if (srvNew) { if (r.ed && r.ed.at && !(cp.edr && cp.edr.at >= r.ed.at)) S.ed = r.ed; else delete S.ed; } try { localStorage.setItem(cpKey(cp), JSON.stringify(S)); } catch (e) {} if ((ch || srvNew) && !ED && !OZ) draw(); } }).catch(() => {});
  if (io && !veli) { pull(); CP_PULL = pull; }
}
/* uygulamaya geri dönünce (başka cihazda işaretlenenler gelsin) program yeniden okunur */
let CP_PULL = null, CP_PULLT = 0;
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && CP_PULL && Date.now() - CP_PULLT > 15000) { CP_PULLT = Date.now(); try { CP_PULL(); } catch (e) {} } });

const CPCSS = `#spP .pp-pkw .pkwh{display:flex;justify-content:space-between;align-items:baseline;gap:10px}#spP .pp-pkw .pkwh b{font-size:15.5px;font-weight:800}#spP .pp-pkw .pkwh span{font-size:13.5px;font-weight:700;color:#8A5A00}#spP .pp-pkw .pkwb{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;height:86px;align-items:end;margin-top:6px}#spP .pp-pkw .pkwb>div{display:flex;flex-direction:column;align-items:center;gap:3px}#spP .pp-pkw .pkwb em{font-style:normal;font-size:11px;font-weight:700;color:#6B6455;line-height:1}#spP .pp-pkw .pkwb i{width:100%;max-width:28px;border-radius:7px;background:#F3DFA8}#spP .pp-pkw .pkwb small{font-size:12px;font-weight:700;color:#7D786E}#spP .pp-pkw .pkwb .td i{background:linear-gradient(180deg,#FFD84D,#F5A524)}#spP .pp-pkw .pkws{display:flex;flex-wrap:wrap;gap:5px 14px;margin-top:10px}#spP .pp-pkw .pkws span{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600}#spP .pp-pkw .pkws i{width:9px;height:9px;border-radius:50%}#spP .pp-pkw p{margin:9px 0 0;font-size:12.5px;font-weight:600;color:#7D786E}
#spP .pp-cph{display:flex;align-items:center;gap:12px;text-align:left;cursor:pointer;border:0;font:inherit;color:inherit;background:linear-gradient(135deg,#F3ECFF,#FFF6D6)!important}#spP .pp-cpt{flex:1;min-width:0}#spP .pp-cpt b{display:block;font-weight:900;font-size:15.5px}#spP .pp-cpt small{display:block;font-weight:700;color:#62789B;font-size:12.5px;margin-top:2px}#spP .pp-cpgo{font-size:24px;color:#7A4FD0;font-weight:900}
#spP .pp-cpr{--p:0;flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#7A4FD0 calc(var(--p)*1%),#E7E0F5 0)}#spP .pp-cpr b{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#fff;font-size:12px;font-weight:900;color:#25406B}#spP .pp-cpr.big{width:64px;height:64px}#spP .pp-cpr.big b{width:50px;height:50px;font-size:14px}
#spP .pp-cphd{display:flex;align-items:center;gap:12px}#spP .pp-cphd>div{flex:1;min-width:0}#spP .pp-cphd>div b{display:block;font-size:17px;font-weight:900}#spP .pp-cphd small{display:block;color:#62789B;font-weight:700;font-size:12.5px}#spP .pp-cppdf{border:0;border-radius:12px;background:linear-gradient(135deg,#7A4FD0,#C9A227);color:#fff;font:inherit;font-weight:900;font-size:13px;padding:9px 12px;cursor:pointer;white-space:nowrap}
#spP .pp-cpoz{margin:12px 0 0;background:#F7FAFF;border:1.5px solid #D5E5F8;border-radius:14px;padding:10px 12px;font-size:14px;line-height:1.45;font-weight:600}#spP .pp-cpoz b{display:block;font-size:12.5px;font-weight:900;color:#4F6A95;margin-bottom:2px}
#spP .pp-cphd2{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#spP .pp-cphd2 span{background:#FFF6D6;border:1px solid #F3D17A;border-radius:99px;padding:4px 10px;font-size:12.5px;font-weight:800}
#spP .pp-cpdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin:14px 0 10px}#spP .pp-cpdays button{border:1.5px solid #E5DDCF;background:#fff;border-radius:14px;padding:7px 0 6px;font:inherit;color:#25406B;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px}#spP .pp-cpdays b{font-size:12.5px;font-weight:900}#spP .pp-cpdays small{font-size:15px;font-weight:900}#spP .pp-cpdays i{font-style:normal;font-size:10.5px;font-weight:800;color:#62789B}#spP .pp-cpdays button.on{background:#25406B;color:#fff;border-color:#25406B}#spP .pp-cpdays button.on i{color:#CFE0F7}#spP .pp-cpdays button.ok:not(.on){background:#E9F7EF;border-color:#9AD3B3}
#spP .pp-cptl{display:flex;flex-direction:column;gap:9px}#spP .pp-cpt1{position:relative;border-radius:16px;padding:10px 12px 11px 16px;background:linear-gradient(120deg,var(--db),#fff 70%);border:1.5px solid color-mix(in srgb,var(--dc) 35%,transparent);overflow:hidden}#spP .pp-cpt1::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--dc)}#spP .pp-cpt1.dn{opacity:.78}#spP .pp-cpt1.dn p{text-decoration:line-through;text-decoration-color:rgba(37,64,107,.35)}
#spP .pp-cpt1h{display:flex;justify-content:space-between;align-items:center}#spP .pp-cpt1h span{background:var(--dc);color:#fff;border-radius:99px;padding:2px 10px;font-size:12px;font-weight:900}#spP .pp-cpt1h small{font-weight:900;color:var(--dc);font-size:12.5px}#spP .pp-cpt1 p{margin:6px 0 8px;font-size:14px;font-weight:700;line-height:1.4}
#spP .pp-dyb{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#spP .pp-dyb label{display:flex;align-items:center;gap:5px;flex:1;min-width:70px}#spP .pp-dyb label.w{flex:1.4}#spP .pp-dyb em{font-style:normal;font-weight:900;font-size:13px;color:#25406B}#spP .pp-dyb input{width:100%;min-width:0;border:1.5px solid #C9D6EA;border-radius:10px;padding:7px 6px;font:inherit;font-weight:900;font-size:15px;text-align:center;color:#25406B;background:#fff}#spP .pp-dyb input:disabled{background:#F6F8FC}
#spP .pp-cpok{margin-left:auto;border:1.5px solid #C9D6EA;background:#fff;border-radius:12px;padding:8px 14px;font:inherit;font-weight:900;font-size:13.5px;color:#25406B;cursor:pointer}#spP .pp-cpok.on{background:#2E8B6A;border-color:#2E8B6A;color:#fff}#spP .pp-cpok:disabled{cursor:default}
#spP .pp-cpx{display:flex;flex-direction:column;gap:6px}#spP .pp-cpx b{font-weight:900;font-size:14.5px}#spP .pp-cpx span{font-size:13.5px;font-weight:600;line-height:1.45}#spP .pp-cpx.t1{background:#F6F1FF!important}#spP .pp-cpx.t2{background:#FFF8E6!important}#spP .pp-cpx.t3{background:#EEF6FF!important}
#spP .pp-cpedb{width:100%;margin:0 0 10px;border:1.5px dashed #9CCBF2;background:#F2F7FE;color:#25406B;border-radius:14px;padding:10px;font:inherit;font-weight:900;font-size:14px;cursor:pointer}
#spP .pp-cped{display:flex;flex-direction:column;gap:9px}#spP .pp-cpedi{margin:0;font-size:13px;font-weight:700;color:#4F6A95;background:#FFF8E1;border:1.5px solid #F3D17A;border-radius:12px;padding:8px 10px;line-height:1.4}
#spP .pp-stp{display:flex;align-items:center;gap:10px}#spP .pp-stp button{width:42px;height:38px;border-radius:12px;border:1.5px solid #C9D6EA;background:#fff;font:inherit;font-size:22px;font-weight:900;color:#25406B;cursor:pointer}#spP .pp-stp b{min-width:70px;text-align:center;font-size:16px;font-weight:900}
#spP .pp-cpt1.nw{border-style:dashed}#spP .pp-cpdel{border:0;background:none;color:#C4503F;font:inherit;font-weight:900;font-size:13px;padding:0;cursor:pointer}
#spP .pp-cpplus{border:1.5px dashed #2E8B6A;background:#EDF8F2;color:#1F6E52;border-radius:14px;padding:10px;font:inherit;font-weight:900;font-size:14px;cursor:pointer}
#spP .pp-cpadd{display:flex;flex-direction:column;gap:7px;background:#F7FAFF;border:1.5px solid #D5E5F8;border-radius:16px;padding:11px 12px}#spP .pp-cpadd b{font-weight:900;font-size:14px}
#spP .pp-cpadd select,#spP .pp-cpadd input,#spP .pp-cped textarea{width:100%;box-sizing:border-box;border:1.5px solid #C9D6EA;border-radius:10px;padding:8px 9px;font:inherit;font-size:14px;font-weight:700;color:#25406B;background:#fff}#spP .pp-cpadd input.err{border-color:#C4503F}
#spP .pp-cpadr{display:flex;gap:8px}#spP .pp-cpadr label{flex:1;display:flex;align-items:center;gap:6px;font-weight:800;font-size:13px}#spP .pp-cpadr input{text-align:center}
#spP .pp-cpadb{display:flex;gap:8px}#spP .pp-cpadb button{flex:1;border:0;border-radius:12px;padding:10px;font:inherit;font-weight:900;font-size:14px;background:#25406B;color:#fff;cursor:pointer}#spP .pp-cpadb button.g{background:#EEF1F6;color:#25406B}#spP .pp-cpadb button:disabled{opacity:.5;cursor:default}
#spP .pp-cpres{display:flex;flex-direction:column;gap:4px;border-radius:14px;padding:10px 12px;margin:10px 0 0;font-size:13.5px}#spP .pp-cpres b{font-weight:900}#spP .pp-cpres span{font-weight:600}#spP .pp-cpres button{align-self:flex-start;border:0;border-radius:10px;padding:6px 12px;font:inherit;font-weight:900;font-size:12.5px;cursor:pointer;background:#fff;color:#25406B}
#spP .pp-cpres.ok{background:#E9F7EF;border:1.5px solid #9AD3B3}#spP .pp-cpres.no{background:#FDF1EE;border:1.5px solid #EDB9AE}#spP .pp-cpres.wt{background:#FFF8E1;border:1.5px solid #F3D17A}
#spP .pp-cpw8{display:inline-block;font-style:normal;font-size:11.5px;font-weight:900;background:#FFE08A;border-radius:99px;padding:2px 8px;margin-top:6px}#spP .pp-cpw8.ok{background:#DDF3E9;color:#1F6E52}#spP .pp-cpt1.pd{border-style:dashed}
#spP .pp-cpkn{display:flex;flex-wrap:wrap;align-items:center;gap:4px;width:100%;text-align:left;margin:2px 0 8px;border:1.5px dashed #9CCBF2;background:#F5F9FF;border-radius:12px;padding:7px 10px;font:inherit;font-size:13px;color:#25406B;cursor:pointer}#spP .pp-cpkn b{font-weight:900}#spP .pp-cpkn i{margin-left:auto;font-style:normal;font-size:11.5px;font-weight:800;color:#3D7CC9}#spP .pp-cpkn s{flex-basis:100%;font-size:11.5px;color:#8A98AE}#spP .pp-cpkn.ch{border-style:solid;border-color:#E9C46A;background:#FFF8E1}#spP .pp-cpkn.ro{cursor:default}
#spP .pp-cpsh{position:fixed;inset:0;z-index:9999;background:rgba(20,34,58,.45);display:flex;align-items:flex-end;justify-content:center}#spP .pp-cpshb{width:100%;max-width:560px;max-height:82vh;display:flex;flex-direction:column;gap:6px;background:#fff;border-radius:22px 22px 0 0;padding:16px 14px calc(14px + env(safe-area-inset-bottom))}#spP .pp-cpshb>b{font-size:15.5px;font-weight:900}#spP .pp-cpshb>small{font-size:12.5px;color:#62789B;font-weight:600}
#spP .pp-cpshl{overflow:auto;display:flex;flex-direction:column;gap:6px;padding:4px 0}#spP .pp-cpshl button{text-align:left;border:1.5px solid #D5E5F8;background:#fff;border-radius:12px;padding:11px 12px;font:inherit;font-size:14px;font-weight:800;color:#25406B;cursor:pointer}#spP .pp-cpshl button.on{background:#25406B;color:#fff;border-color:#25406B}#spP .pp-cpshl em{font-style:normal;font-size:11px;font-weight:800;margin-left:8px;padding:2px 7px;border-radius:99px;background:#FFE08A;color:#25406B}#spP .pp-cpshx{border:0;background:#EEF1F6;border-radius:12px;padding:11px;font:inherit;font-weight:900;color:#25406B;cursor:pointer}
#spP .pp-cpsv{margin:8px 0 0;font-size:12.5px;font-weight:800;color:#2E8B6A}#spP .pp-cpsv.wait{color:#62789B}#spP .pp-cpsv.err{color:#C4503F}#spP .pp-cpsv.v{color:#4F6A95}#spP .pp-cpsv:empty{display:none}
#spP .pp-cpbon{margin:4px 0 0;font-size:12.5px;font-weight:800;color:#B9741F}
#spP .pp-rqhero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:18px 8px}#spP .pp-rqhero>span{font-size:44px}#spP .pp-rqhero b{font-size:18px;font-weight:900}#spP .pp-rqhero small{font-size:13.5px;color:#62789B;font-weight:600;max-width:420px}
#spP .pp-rqhero button,#spP .pp-rqcard button{border:0;border-radius:14px;padding:12px 18px;font:inherit;font-weight:900;font-size:15px;background:linear-gradient(135deg,#3D7CC9,#25406B);color:#fff;cursor:pointer}
#spP .pp-rqcard{display:flex;flex-direction:column;gap:6px}#spP .pp-rqcard b{font-size:15px;font-weight:900}#spP .pp-rqcard span{font-size:13px;color:#4F6A95;font-weight:600}#spP .pp-rqcard .pp-cpadb button.g{background:#EEF1F6;color:#25406B}
#spP .pp-rqform{display:flex;flex-direction:column;gap:12px}#spP .pp-rqh{font-size:17px;font-weight:900}#spP .pp-rqs{font-size:13px;color:#62789B;font-weight:600;margin-top:-6px}
#spP .pp-rqf>b{display:block;font-size:13.5px;font-weight:900;margin-bottom:6px}#spP .pp-rqf>div{display:flex;flex-wrap:wrap;gap:6px}#spP .pp-rqf button{border:1.5px solid #C9D6EA;background:#fff;border-radius:99px;padding:8px 13px;font:inherit;font-size:13.5px;font-weight:800;color:#25406B;cursor:pointer}#spP .pp-rqf button.on{background:#25406B;border-color:#25406B;color:#fff}
#spP .pp-rqoto{display:flex;gap:10px;align-items:flex-start;cursor:pointer}#spP .pp-rqoto input{width:20px;height:20px;accent-color:#3D7CC9;margin-top:2px}#spP .pp-rqoto b{display:block;font-size:13.5px;font-weight:900}#spP .pp-rqoto small{display:block;font-size:12px;color:#62789B}
#spP .pp-rqform textarea{width:100%;box-sizing:border-box;border:1.5px solid #C9D6EA;border-radius:10px;padding:8px 9px;font:inherit;font-size:14px;color:#25406B}#spP .pp-rqoto.zr{background:#FFF8E1;border:1.5px solid #F3D17A;border-radius:12px;padding:8px 10px;cursor:default}#spP .pp-rqlock{flex:none;width:20px;height:20px;border-radius:5px;background:#25406B;color:#fff;display:grid;place-items:center;font-style:normal;font-weight:900;font-size:13px;margin-top:2px}#spP .pp-rqoto.zr em{font-style:normal;font-size:11px;background:#25406B;color:#fff;border-radius:99px;padding:1px 7px;margin-left:4px}#spP .pp-cpzr{display:block;font-size:11.5px;font-weight:800;color:#B9741F;margin-bottom:4px}#spP .pp-cpw8.zr{background:#E3EAF5;color:#25406B}#spP .pp-stp button:disabled{opacity:.35}#spP .pp-rqerr{margin:0;color:#C4503F;font-weight:800;font-size:13px}#spP .pp-rqsm{font-size:12.5px;color:#4F6A95}
#spP .pp-cpdays button{position:relative}#spP .pp-cpde{position:absolute;top:-9px;right:-5px;font-size:16px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.15));animation:ppPop .5s cubic-bezier(.3,1.6,.5,1) both}
#spP .pp-cpms{display:flex;flex-direction:column;gap:8px;margin:10px 0}
#spP .pp-cpm1{display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:18px;background:linear-gradient(135deg,#FFFBEF,#FFEFC2);border:1px solid rgba(233,180,60,.35);animation:ppMsg .55s cubic-bezier(.2,1.3,.4,1) both;animation-delay:calc(var(--i,0)*90ms)}
#spP .pp-cpm1.dy{margin:6px 0 10px;background:linear-gradient(135deg,#F3F8FF,#E4EEFF);border-color:rgba(61,124,201,.25)}
#spP .pp-cpm1 em{font-style:normal;font-size:30px;line-height:1;animation:ppWig 2.4s ease-in-out infinite;display:inline-block}
#spP .pp-cpm1 span{display:flex;flex-direction:column;min-width:0}#spP .pp-cpm1 b{font-weight:700;font-size:15px;color:#1E1D1A;line-height:1.3}#spP .pp-cpm1 small{font-size:11.5px;font-weight:600;color:#7D786E;margin-top:2px}
@keyframes ppMsg{from{opacity:0;transform:translateY(8px) scale(.97)}}@keyframes ppPop{from{transform:scale(0)}}@keyframes ppWig{0%,70%,100%{transform:rotate(0)}80%{transform:rotate(-12deg) scale(1.1)}90%{transform:rotate(10deg)}}
@media(prefers-reduced-motion:reduce){#spP .pp-cpm1,#spP .pp-cpm1 em,#spP .pp-cpde{animation:none}}`;

/* Pusula Zinciri: programa ve kütüphaneye girilen kayıtlardan hedefe ulaşılan günler */
function znGunler(D, h, x) { const L = [];
  if (h.g === 2) { let K = {}; const li = D.pk && (D.pk.o || ''); if (li) try { K = JSON.parse(localStorage.getItem('ku-dy-' + li) || '{}') || {}; } catch (e) {} [K, PKC.d || {}].forEach(M => Object.keys(M).forEach(d => { if (M[d] && +M[d].m >= x) L.push(d); })); return L; }
  if (h.g === 4 || !D.cp || !D.cp.gunler) return L; const cp = JSON.parse(JSON.stringify(D.cp)), S = cpLoad(cp); cpQx(cp, S.qx); const wk = cpWeek(cp.date), n = v => Math.max(0, parseInt(v, 10) || 0);
  cp.gunler.forEach((g, gi) => { const T = g.gorevler || [], M = T.map((t, ti) => S.m[gi + '-' + ti] || {}); let ok = false;
    if (h.g === 3) ok = T.length > 0 && M.filter(cpDone).length / T.length >= [.5, .75, 1][h.a] - 1e-9;
    else if (h.g === 1) ok = T.reduce((a, t, i) => a + (/paragraf/i.test((t.is || '') + ' ' + (t.kn || '')) ? n(M[i].d) + n(M[i].y) + n(M[i].b) : 0), 0) >= x;
    else if (h.g === 0) ok = T.reduce((a, t, i) => a + (cpTp(t) === 'kitap' ? n(M[i].s) : 0), 0) >= x;
    if (ok) L.push(ymdL(wk[gi].getTime())); }); return L; }
function znBagla(el, D, veli) { const box = el.querySelector('#ppZn'), pid = (window.SPPushCtx || {}).pid || ''; if (!D.zn || !D.zn.on || !pid) return; ZN.hazirla(pid, D.zn, veli);
  const ciz = () => ZN.kart(el.querySelector('#ppZn'), D, veli); if (!veli) ZN.otomatik(D, D.zn, (h, x) => znGunler(D, h, x)); if (box) ciz(); if (!veli) { ZN.esitle(ciz); setTimeout(() => { if (ZN.otomatik(D, D.zn, (h, x) => znGunler(D, h, x))) ZN.esitle(ciz); }, 6000); } }
/* Programın kararlılığı: son görülen program bu cihazda saklanır. Gelen sayfada program yoksa ya da daha eskiyse
   (eski bir cihazın yazdığı sayfa, yarım kalan yükleme) program kaybolmaz; hafta geçince saklanan kopya kullanılmaz. */
/* ---- Pusula Kütüphanesi köprüsü: kütüphane sayfası (aynı tarayıcı) bugünkü görevleri buradan okur ve sonucu programa işler ---- */
function pkBridge(D, li, veli) {
  try {
    const pid = (window.SPPushCtx && window.SPPushCtx.pid) || ''; if (!pid) return;
    /* 30 Aralık: üye kimliği g… → k… olduysa bu cihazdaki kütüphane kayıtları (avatar, süre, masa) yeni kimliğe taşınır */
    if (li.charAt(0) === 'k') { const e = 'g' + li.slice(1); for (let i = localStorage.length - 1; i >= 0; i--) { const K0 = localStorage.key(i); if (K0 && K0.endsWith('-' + e) && /^(ku|pk)-/.test(K0)) { const Y = K0.slice(0, -e.length) + li; if (localStorage.getItem(Y) == null) localStorage.setItem(Y, localStorage.getItem(K0)); } } }
    localStorage.setItem('pk-me-' + li, JSON.stringify({ pid }));
    if (!veli && D.ak && D.ak.o) localStorage.setItem('pk-ak-' + li, JSON.stringify(D.ak));
    const K = 'pk-prog-' + li; if (veli) return; if (!D.cp || !D.cp.gunler) { localStorage.removeItem(K); return; }
    const cp = JSON.parse(JSON.stringify(D.cp)), S = cpLoad(cp); cpQx(cp, S.qx); const wk = cpWeek(cp.date), z = n => String(n).padStart(2, '0');
    if (cp.m0 && !localStorage.getItem(cpKey(cp))) localStorage.setItem(cpKey(cp), JSON.stringify(S));
    localStorage.setItem(K, JSON.stringify({ pid, cid: cp.id || cp.date || '', at: Date.now(), g: cp.gunler.map((g, gi) => ({ d: wk[gi].getFullYear() + '-' + z(wk[gi].getMonth() + 1) + '-' + z(wk[gi].getDate()), t: (g.gorevler || []).map((t, ti) => ({ k: gi + '-' + ti, ders: t.ders || '', is: t.is || '', tp: cpTp(t), s: +t.sure || 0, kn: t.kn || '', kp: t.kp ? 1 : 0 })) })) }));
  } catch (e) { console.warn('kütüphane köprüsü', e); }
}
/* Haftalık kütüphane özeti: sunucunun yazdığı kroom/{oda}/h/{giriş kimliği}; öğrencide henüz yoksa bu cihazın kaydı */
const PKC = { t: 0, k: '', d: null };
async function pkWeek(el, room, li, veli) {
  const pid = (window.SPPushCtx && window.SPPushCtx.pid) || '', C = window.SP_FIREBASE || {}, key = room + pid; if (!pid) return;
  if (PKC.k !== key || Date.now() - PKC.t > 6e5) { PKC.k = key; PKC.t = Date.now(); PKC.d = null;
    try { const r = await fetch('https://firestore.googleapis.com/v1/projects/' + (C.projectId || 'sinif-pusulasi') + '/databases/(default)/documents/kroom/' + encodeURIComponent(room) + '/h/' + pid + '?key=' + (C.apiKey || ''), { cache: 'no-store' });
      if (r.ok) { const j = await r.json(), M = (((j.fields || {}).d || {}).mapValue || {}).fields, n = v => v ? +(v.integerValue || v.doubleValue || 0) : 0; if (M) { PKC.d = {}; Object.keys(M).forEach(d => { const f = (M[d].mapValue || {}).fields || {}, s = {}; Object.entries(((f.s || {}).mapValue || {}).fields || {}).forEach(x => { s[x[0]] = n(x[1]); }); PKC.d[d] = { m: n(f.m), s }; }); } } } catch (e) {} }
  let L = {}; if (!veli) try { L = JSON.parse(localStorage.getItem('ku-dy-' + li) || '{}') || {}; } catch (e) {}
  const t = ymdL(), X = PKC.d ? Object.assign({}, PKC.d) : L; if (PKC.d && !X[t] && L[t]) X[t] = L[t];
  const box = el.querySelector('#ppPkw'); if (!box) return;
  const wk = off => { const a = new Date(); a.setHours(12, 0, 0, 0); a.setDate(a.getDate() - (a.getDay() + 6) % 7 + 7 * off); const R = { d: [], m: 0, n: 0, s: {} }; for (let i = 0; i < 7; i++) { const k = ymdL(a.getTime() + i * 864e5), g = X[k], m = g ? Math.round(g.m || 0) : 0; R.d.push([k, m]); if (m) { R.m += m; R.n++; Object.keys(g.s || {}).forEach(z => { R.s[z] = (R.s[z] || 0) + g.s[z]; }); } } return R; };
  const W = wk(0), B = wk(-1); if (!W.m && !B.m) return;
  const dk = m => { m = Math.round(m); const s = Math.floor(m / 60), d = m % 60; return s ? s + ' sa' + (d ? ' ' + d + ' dk' : '') : d + ' dk'; }, mx = Math.max(30, ...W.d.map(x => x[1]));
  const N = { tr: ['Türkçe', '#E0574F'], mat: ['Matematik', '#3D7CC9'], fen: ['Fen Bilimleri', '#2E8B6A'], sos: ['Sosyal Bilgiler', '#B9741F'], ing: ['İngilizce', '#C2509A'], din: ['Din Kültürü', '#7A5BC7'], kit: ['Kitap okuma', '#8A5CC9'], odv: ['Ödev', '#C98A1B'], dig: ['Diğer', '#8A97AD'] };
  box.className = 'pp-c pp-span pp-pkw'; box.hidden = false;
  box.innerHTML = `<div class="pkwh"><b>Kütüphanede bu hafta</b><span>${W.m ? dk(W.m) + ' · ' + W.n + ' gün' : 'Henüz çalışma yok'}</span></div><div class="pkwb">${W.d.map((x, i) => `<div class="${x[0] === t ? 'td' : ''}"><em>${x[1] || ''}</em><i style="height:${x[1] ? Math.max(6, Math.round(x[1] / mx * 48)) : 3}px"></i><small>${CPG[i]}</small></div>`).join('')}</div>` +
    (W.m ? `<div class="pkws">${Object.keys(W.s).filter(k => W.s[k] >= 1).sort((a, b) => W.s[b] - W.s[a]).slice(0, 5).map(k => { const n = N[k] || N.dig; return `<span><i style="background:${n[1]}"></i>${n[0]} ${dk(W.s[k])}</span>`; }).join('')}</div>` : '') + (B.m ? `<p>Geçen hafta ${dk(B.m)} · ${B.n} gün</p>` : '');
}
function cpKeep(D) {
  try {
    const pid = (window.SPPushCtx && window.SPPushCtx.pid) || '', key = 'sp-cpc-' + pid; if (!pid || !D) return D;
    let C = null; try { C = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    const cur = D.cp && D.cp.gunler ? D.cp : null, cts = cp => (cp && +cp.ts) || 0;
    /* öğretmen programı kaldırdıysa (cpx) bu cihazda saklanan eski program geri getirilmez */
    if (!cur && D.cpx && C && C.cp && cts(C.cp) <= D.cpx.at) { localStorage.removeItem(key); return D; }
    const fresh = cp => { if (!cp || !cp.date) return false; const w = cpWeek(cp.date), end = new Date(w[6]); end.setDate(end.getDate() + 7); return end >= new Date(); };
    if (cur && (!C || !C.cp || cts(cur) >= cts(C.cp) || (cur.id && C.cp.id === cur.id))) { localStorage.setItem(key, JSON.stringify({ cp: cur, at: Date.now() })); return D; }
    if (C && C.cp && C.cp.gunler && fresh(C.cp) && (!cur || cts(C.cp) > cts(cur))) { const keepM = cur && cur.id === C.cp.id ? cur.m : C.cp.m; return Object.assign({}, D, { cp: Object.assign({}, C.cp, keepM ? { m: keepM } : {}) }); }
    if (cur) localStorage.setItem(key, JSON.stringify({ cp: cur, at: Date.now() }));
  } catch (e) {}
  return D;
}
/* Öğretmen duyurusu: öğrenci sayfası açılınca üstte 5 sn yüzen balon (sayfa her açılışta bir kez) */
let ANN_DONE = false;
/* Öğretmenden gelen mesajlar (tek yönlü): Özet'te kart, okunmamış olan açılışta balon olarak gelir */
function dmKey() { const c = window.SPPushCtx || {}; return 'sp-dmr-' + (c.pid || 'x'); }
function dmSeen() { try { return +localStorage.getItem(dmKey()) || 0; } catch (e) { return 0; } }
function dmCard(D, veli) { const L = (D.dm || []).filter(x => x && x.t); if (veli || !L.length) return ''; const R = L.slice().sort((a, b) => b.at - a.at), sn = dmSeen(), nw = R.filter(x => x.at > sn).length;
  const one = x => `<div class="pp-dm1${x.at > sn ? ' new' : ''}"><em>${esc(x.e || '💬')}</em><span><b>${esc(x.t)}</b><small>${esc(x.by || 'Öğretmenin')} · ${new Date(x.at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span></div>`;
  return `<div class="pp-c pp-span pp-dm"><div class="pp-dmh"><b>✉️ Öğretmeninden mesajlar</b>${nw ? `<span class="pp-bdg">${nw} yeni</span>` : ''}</div>${R.slice(0, 3).map(one).join('')}${R.length > 3 ? `<details><summary>Bütün mesajlar (${R.length})</summary>${R.slice(3).map(one).join('')}</details>` : ''}<p class="pp-dmf">Bu mesajlara yanıt verilemez; sorun olursa öğretmenine okulda söyle.</p></div>`; }
let DM_DONE = false;
function dmShow(D, veli) { if (DM_DONE || veli) return; DM_DONE = true; const sn = dmSeen(), Q = (D.dm || []).filter(x => x && x.t && x.at > sn).sort((a, b) => a.at - b.at); if (!Q.length) return;
  const mx = Math.max(...Q.map(x => x.at)); setTimeout(() => { annShow(Q.map(x => ({ e: x.e, t: x.t, by: x.by, u: Date.now() + 864e5, to: 'o', at: x.at, lab: '✉️ Mesaj' })), false, true); try { localStorage.setItem(dmKey(), String(mx)); } catch (e) {} }, 400); }
function annShow(L, veli, dm) {
  if (!dm) { if (ANN_DONE) return; ANN_DONE = true; } else if (document.getElementById('spAnn')) { setTimeout(() => annShow(L, veli, dm), 5600); return; }
  const now = Date.now(), Q = (L || []).filter(x => x && x.t && (x.u || 0) > now && String(x.to || 'o').indexOf(veli ? 'v' : 'o') >= 0).sort((a, b) => (b.at || 0) - (a.at || 0));
  if (!Q.length) return;
  if (!document.getElementById('spAnnCss')) { const c = document.createElement('style'); c.id = 'spAnnCss'; c.textContent = `#spAnn{display:block!important;position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147483000;width:min(440px,calc(100vw - 24px));transform:translate(-50%,-140%);transition:transform .55s cubic-bezier(.2,1.25,.4,1),opacity .4s;opacity:0;cursor:pointer;font-family:BBUI,Nunito,system-ui,sans-serif}
#spAnn.on{transform:translate(-50%,0);opacity:1}#spAnn .b{position:relative;display:flex;gap:12px;align-items:center;padding:13px 16px 15px;border-radius:22px;background:linear-gradient(135deg,rgba(255,253,246,.96),rgba(255,240,200,.96));border:1px solid rgba(233,180,60,.45);box-shadow:0 14px 40px -12px rgba(120,80,0,.35),0 2px 6px rgba(0,0,0,.06);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);overflow:hidden}
#spAnn .b::after{content:'';position:absolute;left:0;bottom:0;height:3px;width:100%;background:linear-gradient(90deg,#FFDE6A,#F5A524);transform-origin:left;animation:spAnnT 5s linear forwards}
#spAnn em{font-style:normal;font-size:30px;line-height:1;flex:none;animation:spAnnW 1.2s ease-in-out .5s 2}#spAnn span{display:flex;flex-direction:column;min-width:0}#spAnn small{font-size:11px;font-weight:800;letter-spacing:.06em;color:#B07A00;text-transform:uppercase}#spAnn b{font-size:15px;font-weight:700;color:#1E1D1A;line-height:1.35;word-wrap:break-word}#spAnn i{position:absolute;top:8px;right:12px;font-style:normal;font-size:11px;font-weight:700;color:#9A8F7A}
@keyframes spAnnT{from{transform:scaleX(1)}to{transform:scaleX(0)}}@keyframes spAnnW{50%{transform:rotate(-14deg) scale(1.15)}}
@media(prefers-reduced-motion:reduce){#spAnn{transition:opacity .3s}#spAnn em{animation:none}}`; document.head.appendChild(c); }
  const es = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let i = 0, tm = 0;
  const show = () => { const x = Q[i]; if (!x) return; let w = document.getElementById('spAnn'); if (w) w.remove(); w = document.createElement('div'); w.id = 'spAnn'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite');
    w.innerHTML = `<div class="b"><em>${es(x.e || '📣')}</em><span><small>${x.lab ? es(x.lab) : '📣 Duyuru'}${x.by ? ' · ' + es(x.by) : ''}</small><b>${es(x.t)}</b></span>${Q.length > 1 ? `<i>${i + 1}/${Q.length}</i>` : ''}</div>`;
    (document.getElementById('spP') || document.body).appendChild(w); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on')));
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
    const next = () => { clearTimeout(tm); w.classList.remove('on'); setTimeout(() => { w.remove(); i++; if (i < Q.length) show(); }, 450); };
    w.onclick = next; tm = setTimeout(next, x.lab ? 7000 : 5000); };
  const first = () => puBusy() ? setTimeout(first, 500) : show();
  setTimeout(first, 700);
}
/* ===== Açılış ekranı: öğretmenin hazırladığı fotoğraflı pencere (veri: portalData().pu; içerik portal/{id}, role 'im') ===== */
const POPT = { altin: ['#FFE27D', '#F6AE2D', '#8A5A00', '#FFF9E6'], mavi: ['#CFE4FB', '#7FB0EA', '#1F4F8F', '#F3F8FE'], yesil: ['#CDEFDF', '#5DB894', '#1C6248', '#F1FAF6'], pembe: ['#FDD9E5', '#EE8FB0', '#98305A', '#FEF4F8'], sade: ['#F7F3EA', '#E8E2D6', '#6B665C', '#FFFFFF'] };
const POPCSS = `#spPu{display:grid!important;position:fixed;inset:0;z-index:2147483100;place-items:center;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 14px);background:rgba(30,29,26,.58);font-family:BBUI,PJS,Nunito,system-ui,sans-serif;color:#1E1D1A;overflow:hidden;box-sizing:border-box}
#spPu *{box-sizing:border-box}#spPu .c{position:relative;width:min(500px,100%);max-height:100%;display:flex;flex-direction:column;background:var(--p4);border-radius:28px;overflow:hidden;animation:puIn .45s cubic-bezier(.2,1.2,.4,1) both}
#spPu .s{overflow-y:auto;-webkit-overflow-scrolling:touch;min-height:0;flex:1 1 auto}#spPu .h{position:relative;padding:24px 56px 18px;text-align:center;background:linear-gradient(135deg,var(--p1),var(--p2));overflow:hidden}
#spPu .h .e{font-size:44px;line-height:1.1}#spPu .h .t{font-size:25px;line-height:1.2;font-weight:800;margin-top:4px;overflow-wrap:anywhere}#spPu .h .e,#spPu .h .t{position:relative;z-index:1}#spPu{outline:none}#spPu .cf{position:absolute;inset:0;pointer-events:none}#spPu .cf i{position:absolute;top:-14px;width:8px;height:13px;border-radius:2px;animation:puC 3.2s linear infinite}
#spPu .x{position:absolute;top:10px;right:10px;z-index:3;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.88);color:#1E1D1A;font:700 18px/1 system-ui;cursor:pointer}
#spPu .w{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:16px 12px;padding:20px 18px 4px;text-align:center}#spPu .w img,#spPu .w .a{display:grid;place-items:center;width:min(var(--z),100%);aspect-ratio:1;height:auto;border-radius:50%;object-fit:cover;margin:0 auto 8px;border:4px solid #fff;box-shadow:0 0 0 3px var(--p2);background:var(--p1);font-size:26px;font-weight:800;color:var(--p3)}
#spPu .w b{display:block;font-size:15px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}#spPu .w small{display:block;font-size:12.5px;font-weight:500;color:#6B665C;line-height:1.35;margin-top:2px}
#spPu .nl{padding:14px 16px 0;display:grid;gap:8px}#spPu .nl>div{display:flex;align-items:center;gap:12px;background:#fff;border:1.5px solid var(--p1);border-radius:16px;padding:9px 14px}#spPu .nl i{font-style:normal;font-size:28px;line-height:1;flex:none}#spPu .nl span{min-width:0}#spPu .nl b{display:block;font-size:16.5px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}#spPu .nl small{display:block;font-size:13px;font-weight:500;color:#6B665C;margin-top:1px}
#spPu .g{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;align-items:center}#spPu .g::-webkit-scrollbar{display:none}#spPu .g>div{flex:0 0 100%;scroll-snap-align:center;padding:14px 14px 0;display:grid;place-items:center}#spPu .g img{display:block;max-width:100%;max-height:58vh;max-height:58dvh;border-radius:18px;object-fit:contain}
#spPu .crop .g img{width:100%;height:var(--ih,240px);max-height:none;object-fit:cover;object-position:50% var(--cy,30%)}#spPu .ed .g{overflow:hidden}#spPu .ed .g>div{position:relative}#spPu .ed .g img{touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#spPu .ed .g img.dr{cursor:grabbing;outline:3px solid #1F4F8F;outline-offset:-3px}#spPu .hn{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:rgba(30,29,26,.78);color:#fff;border-radius:99px;padding:7px 14px;font-size:13px;font-weight:700;white-space:nowrap;pointer-events:none;transition:opacity .2s}#spPu img.dr+.hn{opacity:0}#spPu .nv{display:flex;justify-content:center;align-items:center;gap:14px;padding:8px 0 0;font-size:13px;font-weight:700}#spPu .nv button{width:44px;height:38px;border:1.5px solid var(--p2);border-radius:12px;background:#fff;font:700 18px/1 system-ui;color:#1E1D1A;cursor:pointer}#spPu .fit .g img{max-height:var(--ih,58vh)}
#spPu .nl.two{grid-template-columns:1fr 1fr}#spPu .nl.two>div{padding:7px 9px;gap:8px}#spPu .nl.two i{font-size:21px}#spPu .nl.two b{font-size:14px}#spPu .nl.two small{font-size:11.5px}
#spPu .k .h{padding:12px 56px 10px}#spPu .k .h .e{font-size:28px}#spPu .k .h .t{font-size:20px;margin-top:0}#spPu .k .nl{padding:10px 14px 0;gap:6px}#spPu .k .nl>div{padding:5px 12px}#spPu .k .nl i{font-size:22px}#spPu .k .nl b{font-size:15px}#spPu .k .nl small{font-size:12px;margin-top:0}#spPu .k .nl.two{gap:5px}#spPu .k .nl.two>div{padding:3px 9px;border-radius:11px}#spPu .k .nl.two b{font-size:13px;line-height:1.15}#spPu .k .nl.two small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;line-height:1.2}#spPu .k .nl.two i{font-size:17px}#spPu .k .w{padding:12px 14px 0;gap:8px}#spPu .k .w img,#spPu .k .w .a{width:min(calc(var(--z)*.62),100%);margin-bottom:5px;font-size:19px}#spPu .k .w b{font-size:13.5px}#spPu .k .w small{font-size:11.5px}#spPu .k .g>div{padding:10px 14px 0}#spPu .k .m{padding:8px 18px 0;font-size:14.5px;line-height:1.4}#spPu .k .by{padding:4px 18px 0;font-size:12px}#spPu .k .d{padding-top:7px}#spPu .k .f{padding:10px 14px 12px}#spPu .k .f button{min-height:44px}
#spPu .bare .g>div{padding:0}#spPu .bare .g img{border-radius:0}#spPu .d{display:flex;justify-content:center;gap:7px;padding:10px 0 0}#spPu .d i{width:8px;height:8px;border-radius:50%;background:#D9D2C3}#spPu .d i.on{background:var(--p3)}
#spPu .m{padding:14px 22px 2px;font-size:16px;line-height:1.5;text-align:center;white-space:pre-line;overflow-wrap:anywhere}#spPu .by{text-align:center;font-size:13px;font-weight:600;color:#7D786E;padding:8px 18px 2px}
#spPu .f{flex:none;padding:14px 18px 18px}#spPu .f button{width:100%;min-height:50px;border:0;border-radius:16px;background:linear-gradient(145deg,#FFDE6A,#F5A524);color:#2B1F00;font:inherit;font-size:16px;font-weight:800;cursor:pointer}#spPu button:focus-visible{outline:3px solid #1F4F8F;outline-offset:2px}
@keyframes puIn{from{opacity:0;transform:translateY(24px) scale(.94)}}@keyframes puC{to{transform:translateY(260px) rotate(540deg)}}@media(prefers-reduced-motion:reduce){#spPu .c{animation:none}#spPu .cf{display:none}}@media(min-width:900px){#spPu .c{width:560px}}`;
const popSrc = u => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) ? u : '';
export function popOpen(C, o) { o = o || {}; const T = POPT[C.th] || POPT.altin, im = (C.im || []).map(popSrc).filter(Boolean).slice(0, 4), st = (C.st || []).slice(0, 8), bare = !C.t && !C.m && !st.length && im.length, n = st.length;
  if (!document.getElementById('spPuCss')) { const s = document.createElement('style'); s.id = 'spPuCss'; s.textContent = POPCSS; document.head.appendChild(s); }
  const old = document.getElementById('spPu'); if (old) old.remove(); const pf = document.activeElement, w = document.createElement('div'); w.id = 'spPu'; w.className = 'noico'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', C.t || 'Öğretmeninizden');
  T.forEach((v, i) => w.style.setProperty('--p' + (i + 1), v)); const cols = n <= 1 ? 1 : n === 2 || n === 4 ? 2 : 3, z = n <= 1 ? 170 : n === 2 ? 130 : n === 4 ? 116 : 96;
  const cf = C.th !== 'sade' ? '<div class="cf" aria-hidden="true">' + Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 6.3 + 2).toFixed(1)}%;background:${['#fff', '#F5A524', '#3D7CC9', '#2E8B6A', '#EE8FB0'][i % 5]};animation-delay:${(-(i * 0.73) % 3.2).toFixed(2)}s"></i>`).join('') + '</div>' : '';
  const head = C.t || (C.e && !bare) ? `<div class="h">${cf}${C.e ? `<div class="e">${esc(C.e)}</div>` : ''}${C.t ? `<div class="t">${esc(C.t)}</div>` : ''}</div>` : '';
  const md = s => s.r >= 1 && s.r <= 3 ? ['🥇', '🥈', '🥉'][s.r - 1] : '';
  const win = !n ? '' : C.nf ? `<div class="nl${n > 4 ? ' two' : ''}">${st.map(s => `<div><i>${md(s) || '⭐'}</i><span><b>${esc(s.n)}</b><small>${[s.c, s.d].filter(Boolean).map(esc).join(' · ')}</small></span></div>`).join('')}</div>` : n ? `<div class="w" style="--n:${cols};--z:${z}px">${st.map(s => { const p = popSrc(s.p); return `<div>${p ? `<img src="${p}" alt="">` : `<span class="a">${esc(String(s.n || '?').split(/\s+/).slice(0, 2).map(x => x[0] || '').join(''))}</span>`}<b>${md(s) ? md(s) + ' ' : ''}${esc(s.n)}</b><small>${[s.c, s.d].filter(Boolean).map(esc).join(' · ')}</small></div>`; }).join('')}</div>` : '';
  const pos = i => { const q = (C.ps || [])[i]; return Array.isArray(q) && q.length === 2 && q.every(v => typeof v === 'number' && v >= 0 && v <= 100) ? q : null; }, ed = !!(o.pos && n && im.length);
  const pics = im.length ? `<div class="g">${im.map((u, i) => { const q = pos(i); return `<div><img src="${u}" alt="Görsel ${i + 1}" draggable="false"${q ? ` style="object-position:${q[0]}% ${q[1]}%"` : ''}></div>`; }).join('')}</div>${im.length > 1 ? `<div class="d" aria-hidden="true">${im.map((u, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}` : '';
  w.innerHTML = `<div class="c${bare ? ' bare' : ''}${im.length ? n ? ' crop' : ' fit' : ''}" style="--cy:${[8, 30, 50, 92].includes(+C.cy) ? +C.cy : 30}%"><button class="x" aria-label="Kapat">✕</button><div class="s">${head}${win}${pics}${C.m ? `<div class="m">${esc(C.m)}</div>` : ''}${C.by && !bare ? `<div class="by">${esc(C.by)}</div>` : ''}</div><div class="f"><button>${ed ? 'Tamam, forma dön' : o.i < o.n - 1 ? 'Sıradaki' : 'Kapat'}</button></div></div>`;
  const g = w.querySelector('.g'), ds = w.querySelectorAll('.d i'); if (g && ds.length) g.addEventListener('scroll', () => { const k = Math.round(g.scrollLeft / g.clientWidth); ds.forEach((d, i) => d.classList.toggle('on', i === k)); }, { passive: true });
  /* öğretmen önizlemesi: fotoğraf sürüklenerek kadraj ayarlanır (yüzde olarak saklanır, her ekranda geçerli) */
  if (ed) { w.querySelector('.c').classList.add('ed'); const G = w.querySelector('.g'), I = [...G.querySelectorAll('img')];
    I.forEach((e, i) => { const q = pos(i) || [50, [8, 30, 50, 92].includes(+C.cy) ? +C.cy : 30], P = [q[0], q[1]]; let b = null; e.tabIndex = 0; e.setAttribute('aria-label', 'Fotoğraf ' + (i + 1) + ': kadrajı sürükleyerek ya da ok tuşlarıyla ayarlayın');
      const hn = document.createElement('span'); hn.className = 'hn'; hn.textContent = '✋ Fotoğrafı sürükleyin'; e.after(hn);
      const put = (x, y) => { P[0] = Math.max(0, Math.min(100, x)); P[1] = Math.max(0, Math.min(100, y)); e.style.objectPosition = P[0].toFixed(1) + '% ' + P[1].toFixed(1) + '%'; };
      const room = () => { const k = Math.max(e.clientWidth / (e.naturalWidth || 1), e.clientHeight / (e.naturalHeight || 1)); return [e.naturalWidth * k - e.clientWidth, e.naturalHeight * k - e.clientHeight]; }, sv = () => o.pos(i, [Math.round(P[0] * 10) / 10, Math.round(P[1] * 10) / 10]);
      e.addEventListener('pointerdown', ev => { if (b || (ev.button || 0) > 0) return; ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch (x) {} b = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, p: P.slice(), r: room() }; e.classList.add('dr'); });
      e.addEventListener('pointermove', ev => { if (!b || ev.pointerId !== b.id) return; put(b.r[0] > 1 ? b.p[0] - (ev.clientX - b.x) / b.r[0] * 100 : b.p[0], b.r[1] > 1 ? b.p[1] - (ev.clientY - b.y) / b.r[1] * 100 : b.p[1]); });
      const up = ev => { if (!b || ev.pointerId !== b.id) return; b = null; e.classList.remove('dr'); sv(); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
      e.addEventListener('keydown', ev => { const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[ev.key]; if (!d) return; ev.preventDefault(); put(P[0] + d[0], P[1] + d[1]); sv(); }); });
    if (I.length > 1) { const v = document.createElement('div'); v.className = 'nv'; v.innerHTML = `<button data-nv="-1" aria-label="Önceki fotoğraf">‹</button><span>1 / ${I.length}</span><button data-nv="1" aria-label="Sonraki fotoğraf">›</button>`; const D = w.querySelector('.d'); if (D) D.remove(); G.after(v); let k = 0;
      v.addEventListener('click', ev => { const t = ev.target.closest('button'); if (!t) return; ev.stopPropagation(); k = (k + +t.dataset.nv + I.length) % I.length; G.scrollLeft = k * G.clientWidth; v.querySelector('span').textContent = (k + 1) + ' / ' + I.length; }); } }
  /* kart kaydırma istemesin: görsel, yazı ve isimlerden kalan yere sığar (isim varsa kırpılır, yoksa küçülür); yer azsa kart sıkışık düzene geçer */
  const cd = w.querySelector('.c'), sc = w.querySelector('.s'), pi = [...w.querySelectorAll('.g img')];
  const fit = () => { if (!w.isConnected) return; const cs = getComputedStyle(w), H = w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); let a = 0;
    for (const k of [false, true]) { cd.classList.toggle('k', k); if (!pi.length) { if (sc.scrollHeight <= sc.clientHeight + 1) break; continue; }
      cd.style.setProperty('--ih', '0px'); a = H - w.querySelector('.f').offsetHeight - [...sc.children].reduce((t, e) => t + e.offsetHeight, 0) - 2; if (a >= (n ? 210 : 260)) break; }
    if (pi.length) { const nat = Math.max(...pi.map(e => e.naturalWidth ? (e.parentNode.clientWidth - (bare ? 0 : 28)) * e.naturalHeight / e.naturalWidth : 240)); cd.style.setProperty('--ih', Math.round(Math.max(90, n ? Math.min(a, nat) : a)) + 'px'); } };
  pi.forEach(e => { if (!e.complete) e.addEventListener('load', fit); }); window.addEventListener('resize', fit);
  const key = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } else if (ev.key === 'Tab') { const B = [...w.querySelectorAll('button,img[tabindex]')], a = B.indexOf(document.activeElement); ev.preventDefault(); B[(a + (ev.shiftKey ? B.length - 1 : 1)) % B.length].focus(); } };
  const close = () => { document.removeEventListener('keydown', key, true); window.removeEventListener('resize', fit); w.remove(); try { pf && pf.focus && pf.focus({ preventScroll: true }); } catch (e) {} if (o.done) o.done(); };
  w.addEventListener('click', ev => { ev.stopPropagation(); if (ev.target === w || ev.target.closest('button')) close(); }); document.addEventListener('keydown', key, true);
  (document.body.classList.contains('spport') && document.getElementById('spP') || document.body).appendChild(w); try { fit(); setTimeout(fit, 60); w.tabIndex = -1; w.focus({ preventScroll: true }); } catch (e) {} }
/* zamanlama: açılışta (a), dolaşırken (d) ya da ikisi (i) · sıklık: her açılış (h), günde bir (g), bir kez (b) */
const PU = { L: [], veli: false, t0: Date.now(), s: {}, busy: false, last: 0, act: 0, tm: 0 };
const puKey = () => { const c = window.SPPushCtx || {}; return 'sp-pop-' + (c.pid || 'x'); };
const puSeen = () => { try { return JSON.parse(localStorage.getItem(puKey()) || '{}') || {}; } catch (e) { return {}; } };
const puDay = () => new Date().toLocaleDateString('sv-SE');
export function popDue(x, ph, seen, sess, day, now, veli) { if (!x || !x.id || (x.u || 0) <= now || String(x.to || 'ov').indexOf(veli ? 'v' : 'o') < 0) return false; if (x.w !== 'i' && (x.w || 'a') !== ph) return false; if (sess[ph + x.id] === x.at) return false; const r = seen[x.id], ok = r && r.at === x.at; if (!ok) return true; if (x.f === 'b') return false; if (x.f === 'h') return true; return r.a !== day && r.d !== day; }
async function puRun(ph) { if (PU.busy || !window.SPPopIO) return; const now = Date.now(), Q = PU.L.filter(x => popDue(x, ph, puSeen(), PU.s, puDay(), now, PU.veli)).sort((a, b) => b.at - a.at).slice(0, 3); if (!Q.length) return; PU.busy = true;
  try { const R = []; for (const x of Q) { try { const c = await window.SPPopIO.get(x.id, x.at); if (c) R.push([x, c]); else PU.s[ph + x.id] = x.at; } catch (e) { PU.s[ph + x.id] = x.at; } }
    for (let i = 0; i < R.length; i++) { while (document.getElementById('spAnn') || document.getElementById('spPy')) await new Promise(r => setTimeout(r, 400)); const x = R[i][0]; PU.s[ph + x.id] = x.at; const S = puSeen(), r = S[x.id] && S[x.id].at === x.at ? S[x.id] : { at: x.at }; r[ph] = puDay(); S[x.id] = r; Object.keys(S).forEach(k => { if (S[k].at < now - 90 * 864e5) delete S[k]; }); try { localStorage.setItem(puKey(), JSON.stringify(S)); } catch (e) {}
      await new Promise(ok => popOpen(R[i][1], { i, n: R.length, done: ok })); } } finally { PU.busy = false; PU.last = Date.now(); } }
const puIdle = () => { const a = document.activeElement; return document.visibilityState === 'visible' && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !document.fullscreenElement && Date.now() - PU.act > 1500 && !document.querySelector('#ppCm,.lbo,#spZn,#spPu,#spAnn,#spPy,#spP [role="dialog"]'); };
export function popFeed(L, veli) { PU.L = Array.isArray(L) ? L : []; PU.veli = veli;
  if (Date.now() - PU.t0 < 20000) puRun('a');
  if (PU.tm) return; let hid = 0, pl = Date.now(); ['pointerdown', 'keydown'].forEach(k => document.addEventListener(k, () => { PU.act = Date.now(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hid = Date.now(); else if (hid && Date.now() - hid > 30 * 60000) { PU.s = {}; PU.t0 = Date.now(); puRun('a'); } });
  PU.tm = setInterval(async () => { if (document.visibilityState !== 'visible') return; const n = Date.now(); if (n - pl > 5 * 60000 && window.SPPopIO) { pl = n; try { const N = await window.SPPopIO.list(); if (N) PU.L = N; } catch (e) {} } if (n - PU.t0 > 90000 && n - PU.last > 90000 && puIdle()) puRun('d'); }, 10000); }
/* ===== %100 otomatik tebrik: haftalık programının tamamını bitiren öğrenciye ve velisine, açılışta bir kez =====
   Kaynak: öğretmenin yazdığı D.tk (bu hafta / geçen hafta) ya da ekrandaki programın kendi işaretleri. Hafta başına cihazda bir kez (sp-pz-<pid>). */
let PZ = false;
const pzIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function pzDue(D, veli) { const T = D.tk; if (!T) return null; const now = cpWkMon(new Date()), prev = new Date(now); prev.setDate(prev.getDate() - 7); const ok = [pzIso(now), pzIso(prev)].filter(k => k >= (T.w0 || '')), L = (T.L || []).slice();
  try { if (D.cp && D.cp.gunler) { const s = cpStat(D.cp, veli ? { m: D.cp.m || {} } : cpLoad(D.cp)); if (s.tot && s.dn >= s.tot) L.push({ w: pzIso(cpWeek(D.cp.date)[0]), n: s.tot }); } } catch (e) {}
  let sn = {}; try { sn = JSON.parse(localStorage.getItem(pzKey()) || '{}') || {}; } catch (e) {} return L.filter(x => x && ok.includes(x.w) && !sn[x.w]).sort((a, b) => a.w < b.w ? 1 : -1)[0] || null; }
const pzKey = () => 'sp-pz-' + ((window.SPPushCtx || {}).pid || 'x'), cpWkMon = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const pzAv = u => new Promise(ok => { if (!u) return ok(''); const im = new Image(), t = setTimeout(() => ok(''), 1500); im.onerror = () => { clearTimeout(t); ok(''); }; im.onload = () => { clearTimeout(t); try { const c = document.createElement('canvas'); c.width = c.height = 340; c.getContext('2d').drawImage(im, 0, 0, 340, 340); ok(c.toDataURL('image/png')); } catch (e) { ok(''); } }; im.src = u; });
function pzShow(D, veli, av) { if (PZ || !pzDue(D, veli)) return; PZ = true; let n = 0; const go = async () => { if (PU.busy || document.getElementById('spPu') || document.getElementById('spAnn') || document.getElementById('spPy') || document.querySelector('#ppAvO,#ppCm,.lbo')) { if (++n < 400) setTimeout(go, 1500); else PZ = false; return; }
    const x = pzDue(D, veli); if (!x) { PZ = false; return; } PU.busy = true; let p = ''; try { p = await pzAv(av && window.SPAvatar ? window.SPAvatar.url(av) : ''); } catch (e) {}
    const a = new Date(x.w + 'T12:00'), b = new Date(a); b.setDate(b.getDate() + 6); const ay = d => d.toLocaleDateString('tr-TR', { month: 'long' }), hf = a.getMonth() === b.getMonth() ? a.getDate() + '–' + b.getDate() + ' ' + ay(b) : a.getDate() + ' ' + ay(a) + ' – ' + b.getDate() + ' ' + ay(b), kac = x.n ? x.n + ' görevin' : 'görevlerin', ad = (D.name || '').split(' ')[0];
    const end = () => { PU.busy = false; PZ = false; PU.last = Date.now(); if (Date.now() - PU.t0 < 120000) puRun('a'); };
    try { let sn = {}; try { sn = JSON.parse(localStorage.getItem(pzKey()) || '{}') || {}; } catch (e) {} sn[x.w] = Date.now(); try { localStorage.setItem(pzKey(), JSON.stringify(sn)); } catch (e) {}
      popOpen({ th: 'altin', e: '🏅', t: veli ? ad + ' programının tamamını bitirdi' : 'Programının tamamını bitirdin, ' + ad + '!', m: veli ? hf + ' haftasındaki ' + kac + ' hepsini tamamladı. %85 için verilen +5 lig puanına ek olarak +1 puan daha alıyor.' : hf + ' haftasındaki ' + kac + ' hepsini tamamladın. %85 için verilen +5 lig puanına ek olarak +1 puan daha alıyorsun.', by: D.teacher || '', st: [{ n: D.name || '', c: D.cls || '', p, d: '%100' }] }, { i: 0, n: 1, done: end }); } catch (e) { console.warn('tebrik', e); end(); } };
  go(); }
const puBusy = () => PU.busy || !!document.getElementById('spPu');
/* ===== Pusula Yıldızı ve nadir rozetler (veri: portalData().py) ===== */
const PYR = { n: ['Nadir', '#3D7CC9', '#E4EEFB'], e: ['Epik', '#7A5BC4', '#EEE8FB'], f: ['Efsane', '#C98410', '#FFF0C9'] };
const PYCSS = `#spP .pp-py{background:linear-gradient(150deg,#FFFDF6,#FFF1C9 130%);border-color:#F0DDA6}
#spP .pp-pyh{display:flex;align-items:center;gap:10px;margin-bottom:6px}#spP .pp-pyh h2{flex:1;min-width:0;margin:0;font-size:17px;font-weight:800;color:#1E1D1A}#spP .pp-pyh em{font-style:normal;font-size:14px;font-weight:800;color:#8A6200;white-space:nowrap}
#spP .pp-pyg{display:grid;grid-template-columns:176px minmax(0,1fr);gap:16px;align-items:center}#spP .pp-pyc{position:relative;width:176px;height:176px}#spP .pp-pyc svg{width:100%;height:100%;display:block}
#spP .pp-pyc .o{position:absolute;inset:0;display:grid;place-content:center;text-align:center;line-height:1.1}#spP .pp-pyc .o b{font-size:30px;font-weight:800;color:#1E1D1A}#spP .pp-pyc .o small{font-size:11.5px;font-weight:700;color:#7D786E}
#spP .pp-pyl{display:grid;gap:5px}#spP .pp-pyl>div{display:grid;grid-template-columns:26px minmax(0,1fr) 20px;gap:8px;align-items:center;font-size:13px}#spP .pp-pyl i{font-style:normal;font-size:17px;text-align:center}#spP .pp-pyl b{display:block;font-weight:700;color:#1E1D1A;line-height:1.25}#spP .pp-pyl small{display:block;font-size:11.5px;color:#7D786E;font-weight:500;line-height:1.3}
#spP .pp-pyl u{text-decoration:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:800;border:1.5px solid #DCD2BC;color:#fff}#spP .pp-pyl .y u{background:#2E8B6A;border-color:#2E8B6A}#spP .pp-pyl .n u{background:#C4503F;border-color:#C4503F}#spP .pp-pyl .m{opacity:.5}
#spP .pp-pyf{display:flex;align-items:center;gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid rgba(201,132,16,.2);font-size:13px;font-weight:600;color:#4A463E}#spP .pp-pyf span{display:flex;gap:4px;flex:none}#spP .pp-pyf span i{width:20px;height:20px;border-radius:50%;border:2px solid #E3CB8C}#spP .pp-pyf span i.on{background:linear-gradient(145deg,#FFDE6A,#F5A524);border-color:#E39A12}
#spP .pp-pyb{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}#spP .pp-pyb>div{border-radius:18px;padding:14px 10px 12px;text-align:center;background:#fff;border:1.5px solid #ECE5D7}#spP .pp-pyb .ok{background:linear-gradient(170deg,var(--rb),#fff 75%);border-color:var(--rc)}
#spP .pp-pyb>div>i{font-style:normal;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;margin:0 auto 8px;font-size:29px;background:#F6F2EA}#spP .pp-pyb>div>i em{font-style:normal;filter:grayscale(1);opacity:.4}#spP .pp-pyb>.ok>i{background:#fff;box-shadow:0 0 0 3px var(--rc),0 8px 18px -8px var(--rc)}#spP .pp-pyb>.ok>i em{filter:none;opacity:1}
#spP .pp-pyb b{display:block;font-size:13.5px;font-weight:800;color:#1E1D1A;line-height:1.25}#spP .pp-pyb s{text-decoration:none;display:inline-block;font-size:10.5px;font-weight:800;color:var(--rc);margin:2px 0 4px}#spP .pp-pyb small{display:block;font-size:11.5px;color:#6B665C;line-height:1.35;font-weight:500}#spP .pp-pyb .pp-pb{margin-top:8px}
#spPy{display:grid!important;position:fixed;inset:0;z-index:2147482500;place-items:center;padding:20px;background:rgba(30,29,26,.45);font-family:BBUI,Nunito,system-ui,sans-serif}#spPy .b{width:min(360px,100%);background:linear-gradient(170deg,#FFF6D6,#fff 60%);border-radius:28px;padding:26px 22px 20px;text-align:center;animation:pyIn .5s cubic-bezier(.2,1.3,.4,1) both}#spPy i{font-style:normal;width:104px;height:104px;border-radius:50%;margin:0 auto 14px;display:grid;place-items:center;font-size:54px;background:#fff;box-shadow:0 0 0 5px var(--rc),0 18px 36px -16px var(--rc)}
#spPy .b small{display:block;font-size:13px;font-weight:800;color:var(--rc)!important}#spPy .b h2{display:block!important;text-align:center!important;margin:4px 0 6px!important;font-size:23px;font-weight:800;color:#1E1D1A}#spPy p{margin:0 0 16px;font-size:14.5px;line-height:1.45;color:#4A463E}#spPy button{width:100%;border:0;border-radius:16px;padding:13px;font:inherit;font-weight:800;font-size:15.5px;background:linear-gradient(145deg,#FFDE6A,#F5A524);color:#2B1F00;cursor:pointer}
@keyframes pyIn{from{opacity:0;transform:scale(.85)}}@media(prefers-reduced-motion:reduce){#spPy .b{animation:none}}@media(max-width:480px){#spP .pp-pyg{grid-template-columns:128px minmax(0,1fr);gap:12px}#spP .pp-pyc{width:128px;height:128px}#spP .pp-pyc .o b{font-size:23px}#spP .pp-pyc .o small{font-size:10px}#spP .pp-pyb{grid-template-columns:1fr 1fr}}`;
function pyDial(P) { const C = { y: '#F5A524', b: '#EDE4CF', n: '#EBC2B9', m: '#F6F1E5' }, R = 88, r = 58, seg = P.d.map((z, i) => { const a = (i * 60 - 30 + 2.5 - 90) * Math.PI / 180, b = (i * 60 + 30 - 2.5 - 90) * Math.PI / 180, p = (q, t) => (100 + q * Math.cos(t)).toFixed(1) + ' ' + (100 + q * Math.sin(t)).toFixed(1), m = (i * 60 - 90) * Math.PI / 180;
  return `<path d="M${p(R, a)}A${R} ${R} 0 0 1 ${p(R, b)}L${p(r, b)}A${r} ${r} 0 0 0 ${p(r, a)}Z" fill="${C[z.s] || C.b}" stroke="${C[z.s] || C.b}" stroke-width="3" stroke-linejoin="round"/><text x="${(100 + 73 * Math.cos(m)).toFixed(1)}" y="${(100 + 73 * Math.sin(m) + 6.5).toFixed(1)}" font-size="19" text-anchor="middle"${z.s === 'y' ? '' : ' opacity=".45"'}>${esc(z.i)}</text>`; }).join('');
  return `<div class="pp-pyc"><svg viewBox="0 0 200 200" role="img" aria-label="${P.y} yön tamam">${seg}</svg><div class="o"><b>${P.y}/${P.need}</b><small>yön tamam</small></div></div>`; }
function pyCard(D, veli) { const P = D.py; if (!P || !P.d) return ''; const kal = Math.max(0, P.need - P.y), done = !kal && P.can;
  const lead = !P.can ? 'Bu hafta yeterli yön açılmadı; açıldıkça burada görünür.' : done ? (veli ? 'Bu hafta Tam Pusula yolunda. Hafta pazar biter, sonuç pazartesi yazılır.' : 'Tam Pusula’dasın! Pazar gecesine kadar koru, sonuç pazartesi yazılır.') : (veli ? 'Tam Pusula için ' : 'Tam Pusula’ya ') + kal + (veli ? ' yön daha gerekiyor.' : ' yön kaldı.');
  return `<div class="pp-c pp-span pp-py"><div class="pp-pyh"><h2>${veli ? 'Bu haftanın pusulası' : 'Bu haftaki pusulan'}</h2><em>${P.st ? '⭐ ' + P.st + ' yıldız' : ''}</em></div><div class="pp-pyg">${pyDial(P)}<div class="pp-pyl">${P.d.map(z => `<div class="${/^[ybnm]$/.test(z.s) ? z.s : 'b'}"><i>${esc(z.i)}</i><span><b>${esc(z.t)}</b><small>${esc(z.x)}</small></span><u>${z.s === 'y' ? '✓' : z.s === 'n' ? '✕' : ''}</u></div>`).join('')}</div></div><div class="pp-pyf"><span aria-label="${P.r} / 4">${[0, 1, 2, 3].map(i => `<i class="${i < P.r ? 'on' : ''}"></i>`).join('')}</span><div>${esc(lead)} 4 Tam Pusula = 1 Pusula Yıldızı.</div></div></div>`; }
function pyRz(D) { const P = D.py; if (!P || !P.b) return ''; const L = P.b.slice().sort((a, b) => (b.at ? 1 : 0) - (a.at ? 1 : 0)), n = L.filter(x => x.at).length;
  return `<div class="pp-c pp-span"><div class="pp-ch">${I('star')}<h2>Nadir rozetler · ${n}/${L.length}</h2></div><div class="pp-pyb">${L.map(x => { const r = PYR[x.r] || PYR.n; return `<div class="${x.at ? 'ok' : ''}" style="--rc:${r[1]};--rb:${r[2]}"><i><em>${x.g && !x.at ? '❔' : esc(x.e)}</em></i><b>${x.g && !x.at ? 'Gizli rozet' : esc(x.t)}</b><s>${r[0]}</s><small>${esc(x.d)}</small>${x.at ? `<small>${esc(fd(x.at))}</small>` : x.n > 1 ? `<div class="pp-pb t-pu"><i style="width:${Math.min(100, Math.round((x.c || 0) / x.n * 100))}%"></i></div><small>${x.c || 0} / ${x.n}</small>` : ''}</div>`; }).join('')}</div></div>`; }
/* yeni yıldız / rozet kutlaması: her kazanım bu cihazda bir kez */
let PY_DONE = false;
/* ödül dolabı: kazanılan avatar aksesuarları ve sıradakiler */
function akCard(D, veli, av) { const A = D.ak, AV = window.SPAvatar; if (!A || !A.o || !AV || !AV.AK) return ''; const L = AV.AK.slice().sort((a, b) => (A.o[b.k] ? 1 : 0) - (A.o[a.k] ? 1 : 0)), n = L.filter(x => A.o[x.k]).length, k3 = AV.is3(av) ? av.k : 'k01';
  return `<div class="pp-c pp-span pp-ak"><div class="pp-ch">${I('star')}<h2>${veli ? 'Avatar ödülleri' : 'Ödül dolabım'} · ${n}/${L.length}</h2></div><p class="pp-akp">${veli ? 'Çalıştıkça avatarına takacağı aksesuarlar kazanır.' : n ? 'Kazandığın ödüle dokun, avatarına tak. Kütüphanede de onunla görünürsün.' : 'Kütüphanede 25 dakikadan fazla çalıştığın 3. günde ilk ödülün açılır.'}</p><div class="pp-akg">${L.map(x => { const ok = A.o[x.k], on = ok && AV.is3(av) && av.ak === x.k, c = (A.p || {})[x.k] || 0, tg = ok && !veli ? 'button' : 'div';
    return `<${tg} class="${ok ? 'ok' : ''}${on ? ' on' : ''}"${ok && !veli ? ` data-pp="ak" data-k="${x.k}"` : ''}><img src="${ok ? 'av3d/x/' + x.k + '/' + k3 + '.webp' : x.i}" alt="" loading="lazy"><b>${esc(x.t)}</b><small>${on ? 'Takılı ✓' : ok ? esc(fd(ok)) : esc(x.d)}</small>${!ok && x.n > 1 ? `<div class="pp-pb t-pu"><i style="width:${Math.min(100, Math.round(c / x.n * 100))}%"></i></div><small>${c} / ${x.n}</small>` : ''}</${tg}>`; }).join('')}</div></div>`; }
const AKCSS = `#spP .pp-akp{margin:-4px 0 12px;font-size:13px;line-height:1.45;color:#6B665C}#spP .pp-akg{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}#spP .pp-akg>*{border-radius:18px;padding:12px 8px;text-align:center;background:#FAF7F0;border:1.5px solid #ECE5D7;font:inherit;display:block;width:100%}#spP .pp-akg>.ok{background:linear-gradient(170deg,#FFF3C9,#fff 75%);border-color:#EBC255}#spP .pp-akg>button{cursor:pointer}#spP .pp-akg>.on{box-shadow:0 0 0 2.5px #2E8B6A;border-color:#2E8B6A}
#spP .pp-akg img{width:72px;height:72px;object-fit:cover;border-radius:16px;display:block;margin:0 auto 6px;filter:grayscale(1);opacity:.4}#spP .pp-akg .ok img{filter:none;opacity:1;border-radius:50%}#spP .pp-akg b{display:block;font-size:13px;font-weight:800;color:#1E1D1A;line-height:1.25}#spP .pp-akg small{display:block;font-size:11.5px;color:#6B665C;line-height:1.35;font-weight:500;margin-top:2px}#spP .pp-akg .pp-pb{margin-top:6px}#spPy i img{width:100%;height:100%;border-radius:50%;object-fit:cover}#spPy button+button{margin-top:8px;background:#F4EFE5}`;
function pyShow(D, veli, av, tak) { const P = D.py || { n: 0, st: 0, r: 0 }; if (PY_DONE || veli || (!D.py && !D.ak)) return; PY_DONE = true; const key = 'sp-pys-' + ((window.SPPushCtx || {}).pid || 'x'); let sn = {}; try { sn = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) {}
  const Q = []; if (P.n > (sn.n || 0)) { const st = P.st > Math.floor((sn.n || 0) / 4); Q.push(st ? { e: '⭐', l: 'Pusula Yıldızı', t: P.st + '. yıldızını kazandın!', d: 'Dört haftayı Tam Pusula ile bitirdin. +15 lig puanı kazandın.', c: '#F5A524' } : { e: '🧭', l: 'Tam Pusula', t: 'Geçen haftayı tamamladın!', d: 'Yıldızına ' + (4 - P.r) + ' Tam Pusula kaldı. +5 lig puanı kazandın.', c: '#F5A524' }); }
  const nb = (P.b || []).filter(x => x.at && !(sn.b || {})[x.k]); if (nb.length > 3) Q.push({ e: nb[0].e, l: 'Nadir rozetler', t: nb.length + ' nadir rozetin var!', d: nb.map(x => x.t).join(', ') + '. Hepsi Başarılar sekmesinde.', c: '#7A5BC4' }); else nb.forEach(x => { const r = PYR[x.r] || PYR.n; Q.push({ e: x.e, l: r[0] + ' rozet', t: x.t, d: x.d, c: r[1] }); });
  const AV = window.SPAvatar, ak = D.ak && D.ak.o && AV && AV.AK ? AV.AK.filter(x => D.ak.o[x.k] && !(sn.a || {})[x.k]) : [], k3 = AV && AV.is3 && AV.is3(av) ? av.k : 'k01';
  if (ak.length > 2) Q.push({ im: 'av3d/x/' + ak[ak.length - 1].k + '/' + k3 + '.webp', l: 'Avatar ödülleri', t: ak.length + ' ödül kazandın!', d: ak.map(x => x.t).join(', ') + '. Avatarına takabilirsin.', c: '#E0A020', go: 1 }); else ak.forEach(x => Q.push({ im: 'av3d/x/' + x.k + '/' + k3 + '.webp', l: 'Yeni avatar ödülü', t: x.t + ' senin!', d: x.d.replace(/(çalış|oku|tamamla|kazan|gir|bitir)( \(.*)?$/, m => ({ 'çalış': 'çalıştın', oku: 'okudun', tamamla: 'tamamladın', kazan: 'kazandın', gir: 'girdin', bitir: 'bitirdin' })[m.split(' ')[0]] || m) + '. Kütüphanede de bununla görünebilirsin.', c: x.f ? '#C98410' : '#E0A020', k: x.k }));
  if (!Q.length) return; let i = 0; const show = () => { if (puBusy() || document.getElementById('spAnn')) { setTimeout(show, 1500); return; } const x = Q[i]; let w = document.getElementById('spPy'); if (w) w.remove(); if (!x) { const b = sn.b || {}; nb.forEach(z => { b[z.k] = 1; }); const a = sn.a || {}; ak.forEach(z => { a[z.k] = 1; }); try { localStorage.setItem(key, JSON.stringify({ n: P.n, b, a })); } catch (e) {} return; }
    w = document.createElement('div'); w.id = 'spPy'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', x.t); w.style.setProperty('--rc', x.c); w.innerHTML = `<div class="b"><i>${x.im ? `<img src="${x.im}" alt="">` : esc(x.e)}</i><small>${esc(x.l)}</small><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p>${tak && (x.k || x.go) ? '<button data-tak="1">Hemen tak</button>' : ''}<button>${i < Q.length - 1 ? 'Sıradaki' : 'Devam et'}</button></div>`; (document.getElementById('spP') || document.body).appendChild(w); w.onclick = ev => { ev.stopPropagation(); if (ev.target.closest('[data-tak]')) { i++; show(); tak(x.k || ''); return; } if (ev.target === w || ev.target.closest('button')) { i++; show(); } }; try { navigator.vibrate && navigator.vibrate([20, 40, 30]); } catch (e) {} };
  setTimeout(show, 1600); }
export function renderPortal(D, role, at, onOut, onRefresh, onAvatar, lib) {
  D = cpKeep(D);
  if (!document.getElementById('ppCpCss')) { const cs = document.createElement('style'); cs.id = 'ppCpCss'; cs.textContent = CPCSS + PYCSS + AKCSS; document.head.appendChild(cs); }
  if (!document.getElementById('spPcss')) { const s = document.createElement('style'); s.id = 'spPcss'; s.textContent = CSS + CSS2; document.head.appendChild(s); }
  document.body.classList.add('spport');
  let el = document.getElementById('spP'); if (!el) { el = document.createElement('div'); el.id = 'spP'; document.body.appendChild(el); }
  const ic = (document.querySelector('link[rel="apple-touch-icon"]') || {}).href || '';
  const first = (D.name || '').split(' ')[0], veli = role === 'v';
  const ini = (D.name || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase('tr-TR');
  const lg = D.lg || {}, ex = D.ex || [], lastEx = ex[ex.length - 1];
  let ov = null; try { ov = JSON.parse(localStorage.getItem('sp-portal-av') || 'null'); } catch (e) {}
  const av = ov && ov.at > (at || 0) ? ov.av : D.av, AV = window.SPAvatar;
  const hwT = (D.trk || []).filter(t => t.mode === 'status'), hwY = hwT.reduce((a, t) => a + (t.c.y || 0), 0), hwN = hwT.reduce((a, t) => a + t.tot, 0);
  const nb = (D.badges || []).reduce((a, b) => a + b.got.length, 0);
  const tabs = [['oz', 'home', 'Özet'], ['od', 'clip', 'Ödev'], ['nt', 'doc', 'Notlar'], ['dn', 'chart', 'Deneme'], ['rz', 'trophy', 'Başarılar']];
  const cpTab = (D.cp && D.cp.gunler) || (!veli && D.cpq && D.cpq.on); if (cpTab) tabs.splice(1, 0, ['cp', 'cal', veli ? 'Program' : 'Programım']);
  if (window.SPOyun) tabs.push(['oy', 'brain', 'Oyunlar']);
  if (!veli && lib) tabs.push(['kt', 'books', 'Kitaplık']);
  if (!tabs.some(t => t[0] === PTAB)) PTAB = 'oz';
  const lab = D.club ? (esc(D.ck || 'Kulüp/DYK') + ' · ' + (veli ? 'Veli' : 'Öğrenci')) : (veli ? 'Veli sayfası' : 'Öğrenci sayfası');
  const sgn = v => (v > 0 ? '+' : '') + v;
  const card = (t, icon, title, body, more, cls) => `<div class="pp-c t-${t}${cls ? ' ' + cls : ''}"><div class="pp-ch">${I(icon)}<h2>${title}</h2>${more || ''}</div>${body}</div>`;
  const more = (go, txt) => `<button class="pp-more" data-go="${go}">${txt} ›</button>`;
  const none = (icon, txt) => `<p class="pp-none">${I(icon)}${txt}</p>`;
  const lgRow = p => `<div class="pp-ln"><span class="pp-em ${p.v >= 0 ? 'p' : 'n'}">${p.e}</span><span class="pp-rt"><b>${esc(p.t)}</b><small>${fd(p.d)}${p.n ? ' · ' + esc(p.n) : ''}</small></span><span class="pp-val ${p.v > 0 ? 'p' : p.v < 0 ? 'n' : 'z'}">${sgn(p.v)}</span></div>`;
  const trSub = t => { const c = t.c || {}; return t.mode === 'count' ? `${t.sum} ${esc(t.unit)} · ${t.tot} kayıt` : t.mode === 'att' ? `Geldi ${c.y || 0} · İzinli ${c.e || 0} · Gelmedi ${c.n || 0}` : t.mode === 'pm' ? `Okudu ${c.y || 0} · Okumadı ${c.n || 0} · ${t.tot} kontrol` : `Yaptı ${c.y || 0} · Yarım ${c.e || 0} · Yapmadı ${c.n || 0} · ${t.tot} kontrol`; };
  const trAvg = (D.trn || []).length ? D.trn[D.trn.length - 1].avg : null;
  const upd = at ? new Date(at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—';

  const secOz = () => {
    let h = `<div class="pp-c pp-id pp-span"><div class="pp-idb"><span>${esc(D.cls || '')}${D.no ? ' · No ' + esc(D.no) : ''}</span><span>${esc(D.term || '')}</span></div><div class="pp-idc"><img class="pp-idart" src="img/${veli ? 'wel-veli' : 'wel-ogrenci'}.webp" alt="" aria-hidden="true"><div class="pp-av2x">${av && AV ? `<img src="${AV.url(av)}" alt="">` : esc(ini)}</div><div class="pp-idt"><h1>${veli ? esc(D.name) : 'Merhaba ' + esc(first) + '!'}</h1><p>${I('school')}${esc(D.school || '')}</p>${D.teacher ? `<p>${I('user')}${esc(D.teacher)}</p>` : ''}<div class="pp-idx"><span class="pp-pill">${I('history')}Güncelleme: ${upd}</span>${!veli && AV && onAvatar ? `<button class="pp-btn" data-pp="av">${I('palette')}Avatarımı düzenle</button>` : ''}</div></div></div></div>`;
    const kt = (t, icon, val, txt, go, cls) => `<button class="pp-kt t-${t}" data-go="${go}"><i>${I(icon)}</i><b class="${cls || ''}">${val}</b><small>${txt}</small></button>`;
    h += `<div class="pp-kq pp-span">${kt('pu', 'medal', nb, 'Rozet', 'rz')}${kt('or', 'trophy', sgn(lg.net || 0), 'Lig puanı' + (lg.r ? ' · ' + lg.r + '/' + lg.n : ''), 'rz', (lg.net || 0) < 0 ? 'pp-neg' : '')}${kt('gr', 'check', hwN ? '%' + pct(hwY, hwN) : '—', 'Ödev', 'od')}${trAvg != null ? kt('bl', 'doc', fmt(trAvg), 'Türkçe ort.', 'nt') : kt('bl', 'chart', lastEx ? fmt(lastEx.t) : '—', 'Son net', 'dn')}</div>`;
    if (window.SPOyun) h += '<div class="pp-span" id="ppOyH"></div>';
    const H = lg.h || [];
    h += card('or', 'trend', 'Son puan hareketleri', H.length ? H.slice(0, 5).map(lgRow).join('') : none('star', 'Bu dönem henüz puan hareketi yok.'), H.length > 5 ? more('rz', 'Tümü') : '');
    const T = D.trk || [];
    h += card('gr', 'clip', 'Ödev ve takip', (T.length ? T.slice(0, 6).map(t => `<div class="pp-ln"><span class="pp-em">${t.em}</span><span class="pp-rt"><b>${esc(t.ti)}</b>${t.mode !== 'count' ? `<div class="pp-pb"><i style="width:${pct((t.c || {}).y || 0, t.tot)}%"></i></div>` : `<small>${t.sum} ${esc(t.unit)}</small>`}</span>${t.mode !== 'count' ? `<span class="pp-val z">%${pct((t.c || {}).y || 0, t.tot)}</span>` : ''}</div>`).join('') : none('clip', 'Henüz kontrol kaydı yok.')) + (D.abs && (D.abs.n || D.abs.e) ? `<div class="pp-ln"><span class="pp-em">${I('cal')}</span><span class="pp-rt"><b>Devamsızlık</b><small>Gelmedi ${D.abs.n} gün · İzinli ${D.abs.e} gün</small></span></div>` : ''), T.length ? more('od', 'Ayrıntı') : '');
    return h;
  };
  const secOd = () => card('gr', 'clip', 'Ödev ve takip performansı', `<div class="pp-trk">` + ((D.trk || []).length ? (D.trk || []).map(t => {
    const c = t.c || {}, ok = c.y || 0, sy = t.mode === 'pm' ? SYpm : t.mode === 'att' ? SYatt : SY;
    return `<div class="pp-tr"><div style="display:flex;gap:11px;align-items:center"><span class="pp-em">${t.em}</span><span class="pp-rt" style="flex:1;min-width:0"><b style="display:block;font-size:14.5px;font-weight:800">${esc(t.ti)}</b><small style="display:block;font-size:12px;font-weight:700;color:var(--mut)">${trSub(t)}</small></span>${t.mode !== 'count' ? `<span class="pp-val z">%${pct(ok, t.tot)}</span>` : ''}</div>${t.mode !== 'count' ? `<div class="pp-pb"><i style="width:${pct(ok, t.tot)}%"></i></div>` : ''}<div class="pp-dt">${t.rec.slice().reverse().map(r => `<span class="s-${r.s}" title="${esc(fd(r.d))}${r.k ? ' · ' + esc(r.k) : ''}${r.nt ? ' · ' + esc(r.nt) : ''}">${t.mode === 'count' ? (r.v == null ? '·' : r.v) : (sy[r.s] || '·')}</span>`).join('')}</div></div>`;
  }).join('') : none('clip', 'Henüz kontrol kaydı yok.')) + `</div>`) +
    `<div class="pp-g2 pp-sec" style="animation:none">` + card('pu', 'books', 'Okunan kitaplar · ' + (D.books || 0), (D.bookNames || []).length ? `<div class="pp-chips">${D.bookNames.map(b => `<span>${esc(b)}</span>`).join('')}</div>` : none('bookopen', 'Henüz kitap kaydı yok.')) +
    (D.abs && (D.abs.n || D.abs.e) ? card('rd', 'cal', 'Devamsızlık', `<div class="pp-ls"><div><b>${D.abs.n}</b><small>Gelmedi (gün)</small></div><div><b>${D.abs.e}</b><small>İzinli (gün)</small></div></div>`) : '') + `</div>`;
  const secNt = () => {
    let h = '';
    if ((D.trn || []).length) h += card('bl', 'doc', 'Türkçe notları', D.trn.map(T => {
      const e = T.d || {}, cell = (k, lb, cls) => `<div class="pp-tn${cls ? ' ' + cls : ''}"><small>${lb}</small><b class="${gcl(e[k])}">${e[k] ?? '—'}</b></div>`;
      const exm = n => { const s = T['s' + n], f = T['f' + n]; return `<div class="pp-te"><div class="pp-teh">${n}. Sınav</div><div class="pp-tg">${cell('y' + n, 'Yazılı')}${cell('d' + n, 'Dinleme')}${cell('k' + n, 'Konuşma')}<div class="pp-tn pp-tns"><small>Sınav puanı</small><b class="${gcl(s)}">${s == null ? '—' : fmt(s) + (f ? '' : '*')}</b></div></div></div>`; };
      return `<div class="pp-mut" style="margin:0 0 8px;font-weight:900">${esc(T.lab)}</div>${exm(1)}${T.e2 ? exm(2) : ''}${T.pf ? `<div class="pp-te"><div class="pp-teh pp-tep">Performans</div><div class="pp-tg pp-tg2">${cell('p1', '1. Performans')}${cell('p2', '2. Performans')}</div></div>` : ''}<div class="pp-tav"><span>Türkçe ortalaması</span><b class="${gcl(T.avg)}">${fmt(T.avg)}</b></div><p class="pp-mut" style="margin:8px 0 0;font-size:12px">Sınav puanı: Yazılı %${T.w[0]} · Dinleme %${T.w[1]} · Konuşma %${T.w[2]}${(T.f1 && T.f2) ? '' : ' · * eksik notla hesaplandı'}. Ortalama: sınav puanları ve performans notlarının ortalaması.</p>`;
    }).join(''));
    h += card('tl', 'note', 'Bütün dersler', (D.grades || []).length ? D.grades.slice().reverse().map(T => {
      const ks = ['y1', 'y2', 'y3', 'p1', 'p2', 'p3', 'pr'].filter(k => Object.values(T.d).some(x => x[k] != null));
      const lb = { y1: '1. Yazılı', y2: '2. Yazılı', y3: '3. Yazılı', p1: '1. Perf.', p2: '2. Perf.', p3: '3. Perf.', pr: 'Proje' };
      return `<div class="pp-mut" style="margin:0 0 8px;font-weight:900">${esc(T.lab)}</div><div class="pp-tw"><table><thead><tr><th>Ders</th>${ks.map(k => `<th>${lb[k]}</th>`).join('')}<th>Ort.</th></tr></thead><tbody>${Object.keys(T.d).map(d => { const x = T.d[d]; return `<tr><td>${esc(d.replace(' ve Ahlak Bilgisi', '').replace(' Teknolojileri ve Yazılım', '').replace(' Eğitimi ve Spor', ''))}</td>${ks.map(k => `<td class="${gcl(x[k])}">${x[k] ?? ''}</td>`).join('')}<td class="pp-av2 ${gcl(x.a ?? x.o)}">${fmt(x.a ?? x.o)}</td></tr>`; }).join('')}</tbody></table></div>`;
    }).join('') : none('note', 'Henüz not girilmedi.'));
    return h;
  };
  const secRz = () => {
    let h = pyCard(D, veli) + akCard(D, veli, av) + pyRz(D) + card('pu', 'medal', 'Rozetler', `<div class="pp-bg">` + ((D.badges || []).length ? (D.badges || []).map(b => {
      const goal = b.next ? b.next.n : (b.got.length ? b.got[b.got.length - 1].n : 1);
      return `<div class="pp-bc"><div class="pp-be">${b.got.length ? b.got.map(t => `<span title="${esc(t.t)}">${t.im && /^img\/bdg\/[a-z0-9-]+\.webp$/.test(t.im) ? `<img class="pp-bim" src="${t.im}" alt="">` : t.e}</span>`).join('') : '<span style="opacity:.25">' + b.ic + '</span>'}</div><b>${b.ic} ${esc(b.lab)}</b><small>${b.got.length ? 'Kazanılan: ' + b.got.map(t => esc(t.t)).join(', ') : 'Henüz rozet yok'}</small><small>${b.k === 'kd' ? 'Toplam iyilik: ' + b.cur : 'Şu an üst üste: <strong>' + b.cur + '</strong> · en iyi: ' + b.best}</small>${b.next ? `<div class="pp-pb t-pu"><i style="width:${Math.min(100, pct(b.k === 'kd' ? b.cur : b.best, goal))}%"></i></div><small>Sıradaki: ${b.next.e} ${esc(b.next.t)} (${b.next.n})</small>` : '<small>🎉 Bütün rozetler kazanıldı!</small>'}</div>`;
    }).join('') : none('medal', 'Henüz rozet yok.')) + `</div>`);
    h += card('or', 'trophy', 'Sınıf ligi', `<div class="pp-ls"><div><b class="${(lg.net || 0) >= 0 ? 'pp-pos' : 'pp-neg'}">${sgn(lg.net || 0)}</b><small>Puan</small></div>${lg.r ? `<div><b>${lg.r}/${lg.n}</b><small>Lig sırası</small></div>` : ''}${lg.pg != null ? `<div><b>${lg.pg}</b><small>Perf. notu önerisi</small></div>` : ''}<div><b>${lg.sh || 0}</b><small>Kalkan</small></div></div>` +
      ((lg.h || []).length ? (lg.h || []).slice(0, 12).map(lgRow).join('') : none('star', 'Bu dönem henüz puan hareketi yok.')));
    return h;
  };
  /* Pusula Kütüphanesi: öğretmen salonu açtıysa öğrenci ve veli kendi kimliğiyle girer */
  const pkLi = D.pk && D.pk.r ? (veli ? D.pk.v : D.pk.o) : '';
  const pkHref = pkLi ? 'kutuphane.html#r=' + encodeURIComponent(D.pk.r) + '&i=' + encodeURIComponent(pkLi) + '&rl=' + (veli ? 'v' : 'o') + '&n=' + encodeURIComponent(veli ? first + ' (veli)' : (D.name || first)) : '';
  const pkSt = pkHref ? pkOpenSt(D.pk.op) : null;
  if (pkLi) pkBridge(D, pkLi, veli);
  const pkCard = () => pkHref ? (!pkSt.o ? `<div class="pp-c pp-span pp-pk pp-pkoff"><span class="pp-pki"><img src="icons/icon-192.png" alt=""></span><span class="pp-pkt"><b>Pusula Kütüphanesi</b><small>🔒 Şu an kapalı · ${esc(pkSt.t)}</small></span></div>` : `<a class="pp-c pp-span pp-pk" href="${pkHref}"><span class="pp-pki"><img src="icons/icon-192.png" alt=""></span><span class="pp-pkt"><b>Pusula Kütüphanesi</b><small>${veli ? 'Sessiz etüt salonu · çocuğunla birlikte çalış' : 'Arkadaşlarınla birlikte çalış · lig puanı 22.00’ye kadar'}</small></span><span class="pp-pkg">Gir ›</span></a>`) + '<div class="pp-span" id="ppPkw" hidden></div>' : '';
  const body = { cp: () => '<div class="pp-span" id="ppCp"></div>', oz: () => dmCard(D, veli) + (D.zn && D.zn.on ? '<div class="pp-span" id="ppZn"></div>' : '') + pyCard(D, veli) + pkCard() + (cpHomeCard(D.cp, veli) || (!veli && D.cpq && D.cpq.on ? `<button class="pp-c pp-span pp-cph" data-go="cp"><span class="pp-cpr" style="--p:0"><b>✨</b></span><span class="pp-cpt"><b>Sana özel çalışma programı</b><small>Süreni söyle, programın hazırlansın · %85’ini bitirene +5 lig puanı</small></span><span class="pp-cpgo">›</span></button>` : '')) + secOz(), od: secOd, nt: secNt, dn: () => (D.gp ? `<div class="pp-c t-yl pp-span pp-gp"><span>${D.gp.ld ? '👑' : '👥'}</span><div><b>${D.gp.ld ? (veli ? 'Çocuğunuz ' + D.gp.n + '. grubun başkanı!' : D.gp.n + '. grubun başkanısın!') : (veli ? 'Çocuğunuzun grubu: ' + D.gp.n + '. grup' : 'Grubun: ' + D.gp.n + '. grup')}</b><small>${esc(D.gp.ex)} sonrası sınıf eş seviyeli 4 gruba ayrıldı · grupta ${D.gp.sz} kişi</small></div></div>` : '') + '<div class="pp-c t-bl pp-span" id="ppEx"></div>', rz: secRz, oy: () => '<div class="pp-span" id="ppOy"></div>', kt: () => '<div class="pp-c t-tl pp-span" id="ppLib"><div class="pp-ch">' + I('books') + '<h2>Kitaplığım</h2></div><p class="pp-none">Yükleniyor…</p></div>' }[PTAB]();
  const g2 = PTAB === 'oz' || PTAB === 'nt' || PTAB === 'rz';
  const NBN = nbState(D).n;
  const tb = tabs.map(t => `<button data-go="${t[0]}" class="${t[0] === PTAB ? 'on' : ''}" aria-current="${t[0] === PTAB ? 'page' : 'false'}">${I(t[1])}<em>${t[2]}</em></button>`).join('');
  let h = `<div class="pp-w"><div class="pp-top2"><div class="pp-tin"><div class="pp-brand">${ic ? `<img src="${ic}" alt="">` : ''}<div><small>${lab.toLocaleUpperCase('tr-TR')}</small><b>${PTAB === 'oz' ? 'Sınıf Pusulası' : esc(D.name || 'Sınıf Pusulası')}</b></div></div><div class="pp-tabs" role="navigation" aria-label="Bölümler">${tb.replace(/<em>/g, '<span>').replace(/<\/em>/g, '</span>')}</div><div class="pp-acts"><button class="pp-ib" data-pp="nt" aria-label="Bildirimler${NBN ? ' (' + NBN + ' yeni)' : ''}" title="Bildirimler">${I('bell')}${NBN ? `<span class="pp-bdg">${NBN > 99 ? '99+' : NBN}</span>` : ''}</button><button class="pp-ib" data-pp="re" aria-label="Yenile" title="Yenile">${I('reset')}</button><button class="pp-ib" data-pp="out" aria-label="Çıkış" title="Çıkış">${I('out')}</button></div></div></div>`;
  h += `<div class="pp-sec${g2 ? ' pp-g2' : ''}">${body}</div>`;
  h += `<p class="pp-foot">${I('compass')}Bilgileri öğretmeniniz paylaşır, kayıt girdikçe güncellenir. ${veli ? 'Giriş bilgilerinizi kimseyle paylaşmayın.' : 'Şifreni kimseye söyleme.'}</p></div>`;
  const EDGE = cpTab ? ['oz', 'cp', 'od', window.SPOyun ? 'oy' : 'rz'] : window.SPOyun ? ['oz', 'od', 'oy', 'rz'] : (!veli && lib) ? ['oz', 'od', 'kt', 'rz'] : ['oz', 'od', 'nt', 'rz'], tbE = t => `<button data-go="${t[0]}" class="${t[0] === PTAB ? 'on' : ''}" aria-current="${t[0] === PTAB ? 'page' : 'false'}">${I(t[1])}<em>${t[2]}</em></button>`;
  const PCMP = '<svg viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="PcG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE9A3"/><stop offset=".5" stop-color="#F6C445"/><stop offset=".5" stop-color="#E0A020"/><stop offset="1" stop-color="#B57708"/></linearGradient></defs><circle cx="512" cy="512" r="400" fill="none" stroke="#1E1D1A" stroke-width="64"/><g fill="#1E1D1A" opacity=".55"><circle cx="512" cy="196" r="22"/><circle cx="828" cy="512" r="22"/><circle cx="512" cy="828" r="22"/><circle cx="196" cy="512" r="22"/></g><g class="mcn"><path d="M512 230 L598 512 L426 512Z" fill="url(#PcG)"/><path d="M426 512 L598 512 L512 794Z" fill="#1E1D1A"/></g><circle cx="512" cy="512" r="30" fill="#fff" stroke="#1E1D1A" stroke-width="12"/></svg>';
  const eT = EDGE.map(k => tabs.find(t => t[0] === k)).filter(Boolean);
  h += `<div class="pp-nav" role="navigation" aria-label="Bölümler">${tbE(eT[0])}${tbE(eT[1])}<button class="pp-cmp${EDGE.indexOf(PTAB) < 0 ? ' on' : ''}" data-pp="cm" aria-label="Pusula: bütün bölümler">${PCMP}${NBN ? `<span class="pp-bdg">${NBN > 99 ? '99+' : NBN}</span>` : ''}</button>${tbE(eT[2])}${tbE(eT[3])}</div>`;
  const cmSheet = () => `<div id="ppCm"><div class="cmb" role="menu"><div class="cmh">${PCMP}<b>Pusula</b><button class="cmx" data-pp="cmx" aria-label="Kapat">✕</button></div><div class="cms">Bölümler</div><div class="cmg">${tabs.map(t => `<button data-go="${t[0]}" class="${t[0] === PTAB ? 'on' : ''}">${I(t[1])}${t[2]}</button>`).join('')}</div><div class="cms">İşlemler</div><div class="cmg cma">${pkHref ? `<button data-pp="pk">${I('books')}Kütüphane</button>` : ''}<button data-pp="nt">${I('bell')}Bildirimler${NBN ? `<span class="pp-bdg">${NBN > 99 ? '99+' : NBN}</span>` : ''}</button><button data-pp="re">${I('reset')}Yenile</button><button data-pp="out">${I('out')}Çıkış</button></div></div></div>`;
  const cmClose = () => { const o = el.querySelector('#ppCm'); if (o) o.remove(); el.classList.remove('ppcm'); };
  el.innerHTML = h;
  let sel = ex.length - 1;
  const drawEx = () => { const box = el.querySelector('#ppEx'); if (!box) return; examSec.off = !!D.exoff; box.innerHTML = examSec(ex, sel).replace('<h2>📊 Deneme sonuçları', '<h2 class="pp-ch" style="margin-top:2px">' + I('chart') + 'Deneme sonuçları'); const c = box.querySelector('.ex-chips .on'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); };
  drawEx();
  if (PTAB === 'kt' && !veli && lib) libInit(el.querySelector('#ppLib'), lib);
  if (PTAB === 'cp') cpInit(el.querySelector('#ppCp'), D.cp, veli, veli ? null : window.SPPlanIO, { name: D.name || '', cls: D.cls || '', teacher: (D.cp && D.cp.teacher) || '', logo: (D.cp && D.cp.lg) || '', cpq: D.cpq || null });
  if (pkLi) pkWeek(el, D.pk.r, pkLi, veli);
  const again = () => renderPortal(D, role, at, onOut, onRefresh, onAvatar, lib);
  znBagla(el, D, veli);
  pzShow(D, veli, av);/* önce kişisel tebrik; kapanınca sınıfın açılış ekranları sürer */
  popFeed(D.pu, veli);
  annShow(D.an, veli);
  dmShow(D, veli);
  /* avatar kaydı: öğretmene gider, kütüphanedeki hazır karakter de aynı olur */
  const avSave = async spec => { await onAvatar(spec); try { localStorage.setItem('sp-portal-av', JSON.stringify({ av: spec, at: Date.now() })); if (pkLi && spec.k) { const k = 'ku-av-' + pkLi, o = JSON.parse(localStorage.getItem(k) || 'null') || {}; delete o.ak; localStorage.setItem(k, JSON.stringify(Object.assign(o, spec))); } } catch (e) {} again(); };
  const tak = async k => { const A = window.SPAvatar; if (!k || !A.is3(av) || !onAvatar) return openAv(k ? { k: 'k01', ak: k } : av, avSave, D.ak, k ? '3d' : 'ak'); try { await avSave({ k: av.k, ak: k }); } catch (e) { openAv({ k: av.k, ak: k }, avSave, D.ak, 'ak'); } };
  pyShow(D, veli, av, onAvatar ? tak : null);
  if (veli) setTimeout(() => spNews('1210', (window.SPPushCtx || {}).pid || D.name || '', "Sınıf Pusulası'nda yenilikler", "Çocuğunuz artık Oyunlar sekmesinde haftalık zekâ oyunu liginde yarışabilir (haftada 3 hak). Pusula Kütüphanesi'ne dikkat dağıtmayan Odak modu eklendi. Kütüphanede 25 dakika ve üzeri çalışan öğrenci +1 lig puanı kazanır. Siz de oyunlarda antrenman yapabilirsiniz.", 'icons/icon-192.png'), 900);
  /* Oyun Ligi (oyun.js): beyin sekmesi + Özet'te haftanın şampiyonları */
  if (window.SPOyun) { const pc = window.SPPushCtx || {}, oc = { pid: pc.pid || '', own: pc.owner || '', role: veli ? 'v' : 'o', name: D.name || '', cls: D.cls || '', kid: veli ? (D.name || '') : '', theme: 'sp', layer: el, go: () => { PTAB = 'oy'; try { sessionStorage.setItem('sp-ptab', 'oy'); } catch (e) {} again(); el.scrollTop = 0; } };
    try { const a = el.querySelector('#ppOy'), b = el.querySelector('#ppOyH'); if (a) SPOyun.mount(a, oc); if (b) SPOyun.home(b, oc); } catch (e) { console.warn(e); } }
  el.onclick = ev => {
    if (ev.target.id === 'ppCm') return cmClose();
    const cb = ev.target.closest('[data-pp="cm"],[data-pp="cmx"]'); if (cb) { if (el.querySelector('#ppCm') || cb.dataset.pp === 'cmx') cmClose(); else { el.insertAdjacentHTML('beforeend', cmSheet()); el.classList.add('ppcm'); } return; }
    if (ev.target.closest('#ppCm [data-go],#ppCm [data-pp]')) cmClose();
    const g = ev.target.closest('[data-go]'); if (g) { const v = g.dataset.go; if (v !== PTAB) { PTAB = v; try { sessionStorage.setItem('sp-ptab', v); } catch (e) {} again(); } el.scrollTop = 0; return; }
    const x = ev.target.closest('[data-ex]'); if (x) { const v = x.dataset.ex; sel = v === 'p' ? Math.max(0, sel - 1) : v === 'n' ? Math.min(ex.length - 1, sel + 1) : +v; drawEx(); return; }
    const b = ev.target.closest('[data-pp]'); if (!b) return;
    if (b.dataset.pp === 'av') return openAv(av, avSave, D.ak);
    if (b.dataset.pp === 'ak') { if (!onAvatar) return; const on = window.SPAvatar.is3(av) && av.ak === b.dataset.k; return tak(on ? '' : b.dataset.k); }
    if (b.dataset.pp && b.dataset.pp.indexOf('lb') === 0) return;
    if (b.dataset.pp === 'pk') { if (pkHref) location.href = pkHref; return; }
    if (b.dataset.pp === 'nt') { const bd = b.querySelector('.pp-bdg'); if (bd) bd.remove(); return nbOpen(D, role); }
    if (b.dataset.pp === 'out') onOut(); else onRefresh();
  };
}
