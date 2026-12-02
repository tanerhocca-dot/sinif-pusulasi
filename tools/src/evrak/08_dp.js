/* ---------- DERS PROGRAMI (Aralık 2026) ----------
   S.ev.dp = {sl:[{id,g:gün 0-4,p:saat 1..n,cid,yp,ders,ad}], zm:['08:30-09:10',…]}
   Haftalık ızgara · bugün/şu anki ders · hücreye dokununca o dersin bu haftaki öğrenme çıktısı (ders kartı) · yıllık plana bağlama · e-Okul/MEBBİS/Excel'den yapıştırma · PDF */
var DPG=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma'],DPK=['Pzt','Sal','Çar','Per','Cum'];
var DPZ=['08:30-09:10','09:20-10:00','10:10-10:50','11:00-11:40','11:50-12:30','13:10-13:50','14:00-14:40','14:50-15:30'];
var DPC=[['#EAF2FD','#6FA4E6'],['#E5F6EE','#4FB989'],['#FDEFE3','#F09A55'],['#F0EAFB','#9B7FE0'],['#E2F5F6','#3FAEB8'],['#FFF6D6','#E0AE2E'],['#FCE9E7','#E4776A'],['#EEF0F4','#8C97A8']];
function evDp(){var E=evS();if(!E.dp||typeof E.dp!=='object')E.dp={};if(!Array.isArray(E.dp.sl))E.dp.sl=[];if(!Array.isArray(E.dp.zm)||!E.dp.zm.length)E.dp.zm=DPZ.slice();return E.dp}
function evDpN(){var D=evDp(),mx=D.sl.reduce(function(a,s){return Math.max(a,s.p||0)},0);return Math.max(D.zm.length,mx,6)}
function evDpAt(g,p){return evDp().sl.find(function(s){return s.g===g&&s.p===p})}
function evDpCol(cid){var i=S.classes.findIndex(function(c){return c.id===cid});return DPC[i<0?7:i%7]}
function evDpPlan(s){if(!s)return null;var E=evS();if(s.yp){var p=evFind('yp',s.yp);if(p)return p}if(!s.cid)return null;var L=E.yp.filter(function(p){return (p.cids||[]).indexOf(s.cid)>=0});if(!L.length)return null;
  var d=evLow(s.ders||'');if(!d)return L[0];return L.find(function(p){return evLow(p.ders).slice(0,4)===d.slice(0,4)})||null}
function evDpLab(s){if(!s)return '';var p=evDpPlan(s);return s.ders||(p&&p.ders)||''}
function evDpTime(p){var z=evDp().zm[p-1]||'';return z.replace(/\s/g,'')}
function evDpMin(t){var m=String(t||'').match(/(\d{1,2})[:.](\d\d)/);return m?(+m[1])*60+(+m[2]):null}
/* bugün (0-4) ve şu anki ders saati */
function evDpNow(){var d=new Date(),g=(d.getDay()+6)%7,mn=d.getHours()*60+d.getMinutes(),cur=0,nxt=0;if(g>4)return {g:-1,cur:0,nxt:0};
  evDp().zm.forEach(function(z,i){var a=z.split('-'),b=evDpMin(a[0]),e=evDpMin(a[1]);if(b==null)return;if(mn>=b&&mn<=(e==null?b+40:e))cur=i+1;if(!nxt&&mn<b)nxt=i+1});return {g:g,cur:cur,nxt:nxt}}
/* hangi haftanın kazanımı: içinde bulunulan öğretim haftası; hafta sonu/tatilde sıradaki hafta */
function evDpWeek(){var w=evWkNow(),g=(new Date().getDay()+6)%7;if(w&&!w.off&&g<=4)return w;var t=today();return evWeeks().find(function(x){return !x.off&&x.m>t})||w||evWkNext()}
function evDpNth(s){var L=evDp().sl.filter(function(x){return x.cid&&x.cid===s.cid&&evDpPlan(x)===evDpPlan(s)}).sort(function(a,b){return a.g-b.g||a.p-b.p});return {i:L.indexOf(s)+1,n:L.length}}

function evDpView(){var D=evDp(),n=evDpN(),now=evDpNow(),ed=!!UI.evDpEd,w=evDpWeek(),has=D.sl.length;
  var h='<div class="evtop"><h2>▦ Ders programı</h2><div style="display:flex;gap:6px;flex-wrap:wrap">'+(has?'<button class="btn '+(ed?'y':'g')+'" data-a="evDpEd">'+(ed?'✓ Düzenlemeyi bitir':'✎ Düzenle')+'</button>':'')+'<button class="btn g" data-a="evDpImp">📥 Yapıştır / içe aktar</button>'+(has?'<button class="btn g" data-a="evDpPdf">📄 PDF</button>':'')+'<button class="btn g" data-a="evDpZm">⏱ Ders saatleri</button></div></div>';
  h+='<div class="evgi">'+(ed?'✎ Düzenleme açık: boş ya da dolu bir saate dokunun, sınıfı ve yıllık planı seçin.':'Bir derse dokunduğunuzda o sınıfın <b>bu haftaki öğrenme çıktısı</b> açılır; oradan yıllık plandaki haftaya, günlük plana ya da sınıf defteri metnine geçersiniz.')+(w?' · '+w.n+'. hafta ('+evRange(w)+')':'')+'</div>';
  if(!has&&!ed)return h+evEmpty('▦','Ders programınızı ekleyin','e-Okul / MEBBİS’teki öğretmen ders programı tablosunu kopyalayıp yapıştırın ya da saatlere tek tek dokunarak doldurun. Dersler yıllık planlarınızla otomatik eşleşir.','<div class="evacts" style="justify-content:center"><button class="btn y" data-a="evDpImp">📥 Tabloyu yapıştır</button><button class="btn g" data-a="evDpEd">✎ Elle doldur</button></div>');
  h+='<div class="evdp'+(ed?' ed':'')+'"><div class="evdph"></div>'+DPG.map(function(d,g){return '<div class="evdph'+(now.g===g?' td':'')+'"><span class="evdl">'+d+'</span><span class="evds">'+DPK[g]+'</span></div>'}).join('');
  for(var p=1;p<=n;p++){h+='<div class="evdpt"><b>'+p+'</b><small>'+esc(evDpTime(p).replace('-','\n'))+'</small></div>';
    for(var g=0;g<5;g++){var s=evDpAt(g,p),cur=now.g===g&&now.cur===p,nx=now.g===g&&!now.cur&&now.nxt===p;
      if(!s){h+='<div class="evdc emp'+(cur?' cur':'')+'"'+(ed?' data-a="evDpSet" data-g="'+g+'" data-p="'+p+'"':'')+'>'+(ed?'＋':'')+'</div>';continue}
      var c=evDpCol(s.cid),pl=evDpPlan(s),r=pl&&w?(pl.rows||{})[w.m]||{}:{};
      h+='<button class="evdc'+(cur?' cur':'')+(nx?' nx':'')+(now.g===g?' td':'')+'" style="--dc:'+c[0]+';--ds:'+c[1]+'" data-a="'+(ed?'evDpSet':'evDpCard')+'" data-g="'+g+'" data-p="'+p+'"><b>'+esc(s.cid?evClsName(s.cid):(s.ad||'—'))+'</b><span>'+esc(evDpLab(s))+'</span>'+(!ed&&pl&&(r.o||r.t)?'<i>'+esc((r.o||r.t).replace(/^[A-ZÇĞİÖŞÜ]+\.\d+\.\d+\.\d*\.?\s*/,'').slice(0,60))+'</i>':(!pl&&s.cid?'<i class="np">plan bağlı değil</i>':''))+(cur?'<em>ŞİMDİ</em>':nx?'<em>SIRADAKİ</em>':'')+'</button>'}}
  h+='</div>';
  var tot=D.sl.length,byc={};D.sl.forEach(function(s){var k=s.cid||'_';byc[k]=(byc[k]||0)+1});
  h+='<div class="evtags" style="margin:10px 2px">'+Object.keys(byc).map(function(k){var c=evDpCol(k==='_'?'':k);return '<span style="background:'+c[0]+';color:#25406B">'+esc(k==='_'?'Diğer':evClsName(k))+' · '+byc[k]+' saat</span>'}).join('')+'<span style="background:#EEF0F4;color:#25406B">Toplam '+tot+' saat</span></div>';
  return h}
function evDpToday(){var D=evDp();if(!D.sl.length)return '';var now=evDpNow(),g=now.g,w=evDpWeek(),lbl='Bugünkü derslerim';
  if(g<0||!D.sl.some(function(s){return s.g===g})){g=g<0?0:(g+1)%5;var k=0;while(k<5&&!D.sl.some(function(s){return s.g===g})){g=(g+1)%5;k++}lbl=DPG[g]+' dersleri'}
  var L=D.sl.filter(function(s){return s.g===g}).sort(function(a,b){return a.p-b.p});if(!L.length)return '';
  return '<div class="evmo">'+lbl+(w?' · '+w.n+'. hafta':'')+'</div><div class="evtoday">'+L.map(function(s){var c=evDpCol(s.cid),cur=now.g===g&&now.cur===s.p,nx=now.g===g&&!now.cur&&now.nxt===s.p,pl=evDpPlan(s),r=pl&&w?(pl.rows||{})[w.m]||{}:{};
    return '<button class="evdc'+(cur?' cur':'')+(nx?' nx':'')+'" style="--dc:'+c[0]+';--ds:'+c[1]+'" data-a="evDpCard" data-g="'+s.g+'" data-p="'+s.p+'"><small class="evdtm">'+s.p+'. ders · '+esc(evDpTime(s.p))+'</small><b>'+esc(s.cid?evClsName(s.cid):(s.ad||'—'))+' · '+esc(evDpLab(s))+'</b><i>'+esc(((r.t?r.t+' — ':'')+(r.o||(pl?'Bu hafta plan boş':'Yıllık plan bağlı değil'))).slice(0,90))+'</i>'+(cur?'<em>ŞİMDİ</em>':nx?'<em>SIRADAKİ</em>':'')+'</button>'}).join('')+'</div>'}

/* ders kartı: bu haftanın öğrenme çıktısı */
function evDpCard(g,p,m){var s=evDpAt(g,p);if(!s)return;var pl=evDpPlan(s),W=evWeeks().filter(function(x){return !x.off}),w=m?W.find(function(x){return x.m===m}):evDpWeek();if(!w)w=W[0];var wi=W.indexOf(w),th=evDpNth(s),cw=evDpWeek();
  var head='<div class="evh"><div><h3>'+esc((s.cid?evClsName(s.cid):s.ad||'')+' · '+evDpLab(s))+'</h3><div class="evsub">'+DPG[g]+' · '+p+'. ders'+(evDpTime(p)?' ('+esc(evDpTime(p))+')':'')+(th.n>1?' · haftanın '+th.i+'. / '+th.n+' dersi':'')+'</div></div></div>';
  if(!pl){openM(head+'<div class="evgi" style="margin-top:10px">Bu ders henüz bir yıllık plana bağlı değil. Bağlayınca her hafta öğrenme çıktısı burada görünür.</div><div class="acts">'+(evS().yp.length?'<button class="btn y" data-a="evDpSet" data-g="'+g+'" data-p="'+p+'">🔗 Yıllık plana bağla</button>':'<button class="btn y" data-a="evDpGoYp">🗓 Yıllık plan oluştur</button>')+'<button class="btn g" data-a="close">Kapat</button></div>');return}
  var r=(pl.rows||{})[w.m]||{},F=[['t','Tema / Ünite'],['o','Öğrenme çıktıları'],['sb','Süreç bileşenleri'],['i','İçerik / Konular'],['y','Yöntem ve teknikler'],['m','Ölçme ve değerlendirme']].filter(function(f){return r[f[0]]});
  openM(head+'<div class="evdpw"><button class="btn g" data-a="evDpCw" data-g="'+g+'" data-p="'+p+'" data-m="'+(W[wi-1]?W[wi-1].m:'')+'"'+(W[wi-1]?'':' disabled')+' aria-label="Önceki hafta">‹</button><div><b>'+w.n+'. hafta</b><small>'+evRange(w)+(cw&&cw.m===w.m?' · bu hafta':'')+'</small></div><button class="btn g" data-a="evDpCw" data-g="'+g+'" data-p="'+p+'" data-m="'+(W[wi+1]?W[wi+1].m:'')+'"'+(W[wi+1]?'':' disabled')+' aria-label="Sonraki hafta">›</button></div>'+
   (F.length?F.map(function(f){return '<div class="evkz'+(f[0]==='o'?' main':'')+'"><span>'+f[1]+'</span><p>'+esc(r[f[0]])+'</p></div>'}).join(''):'<div class="evgi">Yıllık planda bu hafta boş. “Plandaki haftaya git” ile doldurabilirsiniz.</div>')+
   (w.bg.length?'<div class="evtags" style="margin:8px 0">'+w.bg.map(function(b){return '<span>'+esc(b)+'</span>'}).join('')+'</div>':'')+
   '<div class="acts" style="flex-wrap:wrap"><button class="btn y" data-a="evDpToYp" data-id="'+pl.id+'" data-m="'+w.m+'">🗓 Plandaki haftaya git</button><button class="btn g" data-a="evDpGp" data-g="'+g+'" data-p="'+p+'" data-m="'+w.m+'">📒 Günlük plan</button><button class="btn g" data-a="evDefter" data-id="'+pl.id+'" data-m="'+w.m+'">📋 Defter metni</button><button class="btn g" data-a="close">Kapat</button></div>')}
EVA.evDpCard=function(b){evDpCard(+b.dataset.g,+b.dataset.p)};
EVA.evDpCw=function(b){if(b.dataset.m)evDpCard(+b.dataset.g,+b.dataset.p,b.dataset.m)};
EVA.evDpGoYp=function(){closeM();evGo('yp')};
EVA.evDpToYp=function(b,id){closeM();UI.evScroll='[data-m="'+b.dataset.m+'"].evrow';evGo('yp',id);var p=evFind('yp',id);setTimeout(function(){if(p)evWkModal(p,b.dataset.m)},260)};
EVA.evDpGp=function(b,id,E){var s=evDpAt(+b.dataset.g,+b.dataset.p),p=evDpPlan(s),m=b.dataset.m;if(!p)return;var cid=s.cid&&(p.cids||[]).indexOf(s.cid)>=0?s.cid:((p.cids||[])[0]||'');
  var g=E.gp.find(function(x){return x.yp===p.id&&x.m===m&&(x.cid||'')===cid});if(!g){g=evGpNew(p,m,cid);E.gp.push(g);save()}closeM();evGo('gp',g.id)};
EVA.evDpEd=function(){UI.evDpEd=!UI.evDpEd;evR()};

/* hücre düzenleme */
EVA.evDpSet=function(b){var g=+b.dataset.g,p=+b.dataset.p,s=evDpAt(g,p)||{},E=evS();UI.evDpS={g:g,p:p,cid:s.cid||'',yp:s.yp||'',ders:s.ders||'',ad:s.ad||''};evDpSetM()};
function evDpSetM(){var X=UI.evDpS,E=evS(),cand=E.yp.filter(function(p){return !X.cid||(p.cids||[]).indexOf(X.cid)>=0}),others=E.yp.filter(function(p){return cand.indexOf(p)<0});
  openM('<h3>'+DPG[X.g]+' · '+X.p+'. ders'+(evDpTime(X.p)?' <span class="evsub">'+esc(evDpTime(X.p))+'</span>':'')+'</h3><label class="evf"><span>Sınıf</span></label><div class="evseg">'+S.classes.map(function(c){return '<button class="'+(c.id===X.cid?'on':'')+'" data-a="evDpSc" data-c="'+c.id+'">'+esc(c.name)+'</button>'}).join('')+'<button class="'+(!X.cid?'on':'')+'" data-a="evDpSc" data-c="">Diğer</button></div>'+
   (!X.cid?'<label class="evf"><span>Ad (nöbet, kulüp, DYK…)</span><input class="evin" id="dpAd" value="'+esc(X.ad)+'" placeholder="Örn. Kulüp"></label>':'')+
   '<label class="evf"><span>Yıllık plan</span><select class="evin" id="dpYp"><option value="">'+(cand.length&&X.cid?'Otomatik ('+esc(evYpName(evDpPlan({cid:X.cid,ders:X.ders})||cand[0]))+')':'— bağlama —')+'</option>'+cand.concat(others).map(function(p){return '<option value="'+p.id+'"'+(X.yp===p.id?' selected':'')+'>'+esc(evYpName(p))+'</option>'}).join('')+'</select></label>'+
   '<label class="evf"><span>Ders adı</span><input class="evin" id="dpD" value="'+esc(X.ders||(cand[0]&&cand[0].ders)||evBrans())+'"></label>'+
   '<div class="acts" style="flex-wrap:wrap"><button class="btn y" data-a="evDpSave">Kaydet</button>'+(evDpAt(X.g,X.p)?'<button class="btn g" data-a="evDpClr">🗑 Saati boşalt</button>':'')+'<button class="btn g" data-a="close">Vazgeç</button></div>')}
EVA.evDpSc=function(b){var X=UI.evDpS;X.ders=$('dpD')?$('dpD').value:X.ders;X.yp=$('dpYp')?$('dpYp').value:'';X.cid=b.dataset.c;if(X.yp){var p=evFind('yp',X.yp);if(p&&X.cid&&(p.cids||[]).indexOf(X.cid)<0)X.yp=''}evDpSetM()};
EVA.evDpSave=function(){var X=UI.evDpS,D=evDp(),s=evDpAt(X.g,X.p);if(!s){s={id:uid(),g:X.g,p:X.p};D.sl.push(s)}s.cid=X.cid;s.yp=$('dpYp').value;s.ders=$('dpD').value.trim();s.ad=X.cid?'':($('dpAd')?$('dpAd').value.trim():'');s.up=Date.now();save();closeM();evR()};
EVA.evDpClr=function(){var X=UI.evDpS,D=evDp();evS().dp.sl=D.sl.filter(function(s){return !(s.g===X.g&&s.p===X.p)});save();closeM();evR()};
EVA.evDpZm=function(){var D=evDp();openM('<h3>⏱ Ders saatleri</h3><p class="mut" style="margin-top:-4px">Her satıra bir ders saati: <b>başlangıç-bitiş</b>. “Şimdi” ve “sıradaki” ders bu saatlere göre işaretlenir.</p><textarea class="evta" id="dpZ" rows="10">'+esc(D.zm.join('\n'))+'</textarea><div class="acts"><button class="btn y" data-a="evDpZm2">Kaydet</button><button class="btn g" data-a="evDpZm0">Varsayılan</button><button class="btn g" data-a="close">Vazgeç</button></div>')};
EVA.evDpZm2=function(){var L=evLines($('dpZ').value).map(function(l){var m=l.match(/(\d{1,2})[:.](\d\d)\D+(\d{1,2})[:.](\d\d)/);return m?String(m[1]).padStart(2,'0')+':'+m[2]+'-'+String(m[3]).padStart(2,'0')+':'+m[4]:''}).filter(Boolean);if(!L.length){toast('Saat biçimi: 08:30-09:10');return}evDp().zm=L;save();closeM();evR()};
EVA.evDpZm0=function(){$('dpZ').value=DPZ.join('\n')};

/* içe aktarma: e-Okul / MEBBİS öğretmen ders programı tablosu ya da Excel */
EVA.evDpImp=function(){openM('<h3>📥 Ders programını içe aktar</h3><div class="evgi">e-Okul ya da MEBBİS’te <b>öğretmen ders programı</b> sayfasındaki tabloyu (başlıkta Pazartesi…Cuma olacak şekilde) seçip kopyalayın ve aşağıya yapıştırın; Excel, Word (.docx) dosyası ya da fotoğraf da seçebilirsiniz. Hücrelerdeki “5-A Türkçe” gibi yazılardan sınıf ve ders tanınır, saatler varsa ders saatleri de alınır.</div>'+
  '<div class="evacts" style="margin:4px 0 8px"><label class="btn g">📄 Word / Excel dosyası<input type="file" id="dpF" hidden></label><label class="btn g">📷 Fotoğraf / ekran görüntüsü<input type="file" id="dpF2" accept="image/*" hidden></label></div><div class="evmini">📷 Programın ekran görüntüsü ya da düz çekilmiş net bir fotoğrafı yeterli. Okunan tablo kutuya yazılır; hatalıysa düzeltip “Tabloyu oku”ya basın.</div><div id="dpS0"></div><textarea class="evta" id="dpT" rows="7" placeholder="…ya da tabloyu buraya yapıştırın"></textarea><div id="dpP"></div><div class="acts" id="dpA"><button class="btn y" data-a="evDpRead">Tabloyu oku</button><button class="btn g" data-a="close">Vazgeç</button></div>');
  [$('dpF'),$('dpF2')].forEach(function(f){if(f)f.onchange=async function(){var fl=f.files[0];if(!fl)return;try{var rows=await evReadAny(fl,$('dpS0'));if($('dpT'))$('dpT').value=evTsv(rows);evDpParse(rows)}catch(e){console.warn(e);evSt($('dpS0'),'');toast(e&&e.message&&e.message.length<160?e.message:'Dosya okunamadı')}f.value=''}})};
EVA.evDpRead=function(){var t=$('dpT');if(!t||!t.value.trim()){toast('Önce tabloyu yapıştırın');return}evDpParse(evSplit(t.value))};
function evDpNorm(t){return evLow(t).replace(/[^0-9a-zçğıöşü]/g,'')}
function evDpCls(txt){var u=String(txt||'').toLocaleUpperCase('tr-TR'),m=u.match(/(\d{1,2})\s*[-\/. ]?\s*(?:SINIFI?\s*)?([A-ZÇĞİÖŞÜ])(?![A-ZÇĞİÖŞÜ])/);if(!m){var m3=u.match(/(\d{1,2})\s*[-\/. ]?\s*([A-ZÇĞİÖŞÜ])/),c3=m3&&S.classes.find(function(c){return evDpNorm(c.name)===evDpNorm(m3[1]+m3[2])});return c3?{c:c3,raw:m3[0],name:m3[1]+'-'+m3[2]}:null}var key=evDpNorm(m[1]+m[2]),c=S.classes.find(function(c){return evDpNorm(c.name)===key});if(!c){var m2=u.match(/(\d{1,2})\s*[-\/. ]?\s*([A-ZÇĞİÖŞÜ])/),c2=m2&&S.classes.find(function(c){return evDpNorm(c.name)===evDpNorm(m2[1]+m2[2])});if(c2)return {c:c2,raw:m2[0],name:m2[1]+'-'+m2[2]}}return {c:c,raw:m[0],name:m[1]+'-'+m[2]}}
function evDpTitle(t){return String(t||'').toLocaleLowerCase('tr-TR').replace(/(^|[\s(\/-])(\S)/g,function(a,b,c){return b+c.toLocaleUpperCase('tr-TR')})}
function evDpParse(rows){rows=(rows||[]).map(function(r){return r.map(function(c){return String(c==null?'':c).replace(/\s+/g,' ').trim()})});
  var DAY=[/^pazartesi|^pzt/,/^salı|^sal$/,/^çarşamba|^çar/,/^perşembe|^per/,/^cuma|^cum/];function dayOf(c){c=evLow(c);for(var i=0;i<5;i++)if(DAY[i].test(c))return i;return -1}
  /* günler sütunda mı satırda mı? */
  var hi=-1,map=null;for(var i=0;i<Math.min(8,rows.length);i++){var mm={};rows[i].forEach(function(c,j){var d=dayOf(c);if(d>=0&&mm[d]==null)mm[d]=j});if(Object.keys(mm).length>=3){hi=i;map=mm;break}}
  if(hi<0){var cols=Math.max.apply(null,rows.map(function(r){return r.length})),T=[];for(var j=0;j<cols;j++)T.push(rows.map(function(r){return r[j]||''}));for(var i2=0;i2<Math.min(8,T.length);i2++){var m2={};T[i2].forEach(function(c,j){var d=dayOf(c);if(d>=0&&m2[d]==null)m2[d]=j});if(Object.keys(m2).length>=3){rows=T;hi=i2;map=m2;break}}}
  if(hi<0){$('dpP').innerHTML='<p class="evmini" style="color:#A2463A">Tabloda gün adları (Pazartesi, Salı…) bulunamadı. Başlık satırıyla birlikte kopyalayın.</p>';return}
  var out=[],zm=[],p=0,miss={},HL=rows[hi].length;while(HL&&!rows[hi][HL-1])HL--;rows.slice(hi+1).forEach(function(r0){var r=r0.slice();while(r.length&&!r[r.length-1])r.pop();var d0=Math.min.apply(null,Object.values(map)),off=0,TR=/^\d{1,2}[:.]\d\d\D+\d{1,2}[:.]\d\d$/;if(r0.length>HL)while(off<2&&(/^\d{1,2}\.?$/.test(r0[d0+off]||'')||TR.test(r0[d0+off]||'')))off++;var at=function(d){return r[map[d]+off]||''};var any=Object.keys(map).some(function(d){return at(d)&&!/^\d{1,2}[:.]\d\d\D+\d{1,2}[:.]\d\d$/.test(at(d))});var lead=r.slice(0,Math.min.apply(null,Object.values(map))+off).join(' ');
    var tm=lead.match(/(\d{1,2})[:.](\d\d)\D+(\d{1,2})[:.](\d\d)/),num=lead.match(/^\s*(\d{1,2})\b/);if(!any&&!tm)return;if(num&&+num[1]>15)num=null;p=num&&!tm?+num[1]:(num&&tm&&+num[1]<=12&&lead.indexOf(num[1])<lead.indexOf(tm[0])?+num[1]:p+1);
    if(tm)zm[p-1]=String(tm[1]).padStart(2,'0')+':'+tm[2]+'-'+String(tm[3]).padStart(2,'0')+':'+tm[4];
    Object.keys(map).forEach(function(d){var c=at(d);if(!c||/^\d{1,2}[:.]\d\d\D+\d{1,2}[:.]\d\d$/.test(c))return;var k=evDpCls(c),ders=c;if(k){ders=c.replace(k.raw,' ')}ders=ders.replace(/\b(sınıfı?|şubesi?)\b/gi,'').replace(/[-–·,;:\/]+/g,' ').replace(/\s+/g,' ').trim().replace(/^\S\s+(?=\S{3})/,'');if(!k||!k.c)miss[k?k.name:c]=1;
      out.push({g:+d,p:p,cid:k&&k.c?k.c.id:'',ders:evDpTitle(ders),ad:k&&k.c?'':(k?k.name:c)})})});
  UI.evDpI={sl:out,zm:zm.filter(Boolean).length===zm.length&&zm.length?zm:null};
  var mk=Object.keys(miss);$('dpP').innerHTML='<p class="evmini">'+out.length+' ders saati bulundu'+(UI.evDpI.zm?' · '+zm.length+' ders saati zamanı alındı':'')+'.</p>'+(mk.length?'<p class="evmini" style="color:#8A6410">Sınıflarınızda bulunamadı: '+esc(mk.slice(0,6).join(', '))+' — “Diğer” olarak eklenir, sonra düzenleyebilirsiniz.</p>':'')+
    '<div class="evtw" style="margin:8px 0;max-height:220px"><table class="evtbl"><thead><tr><th>Gün</th><th>Saat</th><th>Sınıf</th><th>Ders</th></tr></thead><tbody>'+out.slice(0,40).map(function(s){return '<tr><td>'+DPK[s.g]+'</td><td>'+s.p+'</td><td>'+esc(s.cid?evClsName(s.cid):s.ad)+'</td><td>'+esc(s.ders)+'</td></tr>'}).join('')+'</tbody></table></div>';
  $('dpA').innerHTML='<button class="btn y" data-a="evDpImpDo">✓ Programı kaydet</button><button class="btn g" data-a="evDpImp">Yeniden yapıştır</button><button class="btn g" data-a="close">Vazgeç</button>'+(evDp().sl.length?'<p class="evmini" style="width:100%">Mevcut program bunun yerine geçer.</p>':'')}
EVA.evDpImpDo=function(){var I=UI.evDpI,D=evDp();if(!I||!I.sl.length){toast('Ders bulunamadı');return}D.sl=I.sl.map(function(s){return Object.assign({id:uid(),yp:''},s)});if(I.zm)D.zm=I.zm;save();closeM();UI.evDpEd=false;evGo('dp');
  var nl=D.sl.filter(function(s){return s.cid&&!evDpPlan(s)}).length;toast('✓ '+D.sl.length+' ders saati kaydedildi'+(nl?' · '+nl+' saat için yıllık plan yok':''))};

/* PDF: haftalık program (yatay A4) */
EVA.evDpPdf=function(){var n=evDpN();evPdf('ders_programi','Ders programı',function(bw){var rows=[];for(var p=1;p<=n;p++){rows.push({c:[p+'. ders\n'+evDpTime(p)].concat([0,1,2,3,4].map(function(g){var s=evDpAt(g,p);return s?(s.cid?evClsName(s.cid):s.ad||'')+'\n'+evDpLab(s):''})),h:96})}
  return {land:true,bw:bw,foot:(evTeacher()?evTeacher()+' · ':'')+'Sınıf Pusulası',blocks:[evHead([evSchool().toLocaleUpperCase('tr-TR'),evYear()+' · '+(evTeacher()?evTeacher().toLocaleUpperCase('tr-TR')+' · ':'')+'HAFTALIK DERS PROGRAMI']),{k:'tbl',cols:[{t:'Saat',w:12,al:'center'}].concat(DPG.map(function(d){return {t:d,w:17.6,al:'center'}})),rows:rows,fs:22,hfs:20},{k:'p',t:'Toplam '+evDp().sl.length+' ders saati.',fs:17}]}})};
