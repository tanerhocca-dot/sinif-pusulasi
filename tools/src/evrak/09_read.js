/* ---------- Dosyadan tablo okuma: Excel/CSV · Word (.docx) · fotoğraf (JPEG/PNG, metin tanıma) ----------
   evReadAny(dosya, durumKutusu) → Promise<satırlar[][]> ; yıllık plan ve ders programı içe aktarmada ortak.
   Fotoğraf: tablo çizgileri görüntüden bulunur (yatay/dikey uzun koyu çizgiler) → hücreler; Tesseract.js (tur) ile okunan
   kelimeler konumlarına göre hücrelere yerleşir. Çizgi yoksa satır/sütun boşluklarından tablo kurulur. */
var EVTESS='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/',EVTCORE='https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',EVTLANG='https://cdn.jsdelivr.net/npm/@tesseract.js-data/tur/4.0.0_best_int';
function evSt(el,t){if(el)el.innerHTML=t?'<div class="evgi" style="margin:6px 0">'+t+'</div>':''}
function evTsv(rows){return rows.map(function(r){return r.map(function(c){c=String(c==null?'':c);return /[\t\n"]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join('\t')}).join('\n')}
async function evReadAny(fl,st){var n=fl.name||'',lo=n.toLowerCase(),ty=fl.type||'';
  if(/\.(xlsx|xls)$/.test(lo)){if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');var wb=XLSX.read(await fl.arrayBuffer(),{type:'array'}),best=null;wb.SheetNames.forEach(function(s){var r=XLSX.utils.sheet_to_json(wb.Sheets[s],{header:1,defval:'',blankrows:false});if(!best||r.length>best.length)best=r});return best||[]}
  if(/\.docx$/.test(lo)||/wordprocessingml/.test(ty)){evSt(st,'📄 Word belgesi okunuyor…');return evReadDocx(await fl.arrayBuffer())}
  if(/\.doc$/.test(lo))throw new Error('Eski .doc biçimi okunamıyor. Word’de “Farklı kaydet › Word Belgesi (.docx)” yapıp tekrar seçin.');
  if(/^image\//.test(ty)||/\.(jpe?g|png|webp|bmp|gif|heic)$/.test(lo))return evReadImg(fl,st);
  if(/\.(pages|numbers|odt)$/.test(lo))throw new Error('Bu biçim okunamıyor. Belgeyi Word (.docx) ya da Excel (.xlsx) olarak dışa aktarıp seçin.');
  if(/\.pdf$/.test(lo)||ty==='application/pdf')throw new Error('PDF henüz okunamıyor. Word/Excel dosyasını seçin ya da sayfanın ekran görüntüsünü “Fotoğraf” ile yükleyin.');
  var buf=await fl.arrayBuffer(),u=new Uint8Array(buf.slice(0,4));
  if(u[0]===0x50&&u[1]===0x4B){var str=new TextDecoder('latin1').decode(new Uint8Array(buf));if(str.indexOf('word/document.xml')>=0){evSt(st,'📄 Word belgesi okunuyor…');return evReadDocx(buf)}if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');var wb2=XLSX.read(buf,{type:'array'});return XLSX.utils.sheet_to_json(wb2.Sheets[wb2.SheetNames[0]],{header:1,defval:'',blankrows:false})}
  if(u[0]===0xD0&&u[1]===0xCF){if(/\.xls$/.test(lo)){}throw new Error('Eski Word/Excel (.doc/.xls) biçimi. Dosyayı .docx ya da .xlsx olarak kaydedip tekrar seçin.')}
  if(u[0]===0xFF&&u[1]===0xD8||u[0]===0x89&&u[1]===0x50)return evReadImg(fl,st);
  return evSplit(new TextDecoder('utf-8').decode(new Uint8Array(buf)))}

/* Word: belgedeki tablolar (birleştirilmiş hücreler korunur: yatay birleşmede boş hücre, dikey birleşmede üstteki değer) */
async function evReadDocx(buf){if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  var z=XLSX.CFB.read(new Uint8Array(buf),{type:'array'}),f=XLSX.CFB.find(z,'word/document.xml')||XLSX.CFB.find(z,'/word/document.xml');if(!f)throw new Error('Word belgesi açılamadı');
  var xml=new TextDecoder('utf-8').decode(f.content instanceof Uint8Array?f.content:new Uint8Array(f.content)),doc=new DOMParser().parseFromString(xml,'application/xml');
  var kids=function(el,nm){return [].filter.call(el.childNodes,function(c){return c.localName===nm})};
  var txt=function(tc){return [].slice.call(tc.getElementsByTagNameNS('*','p')).filter(function(p){var q=p.parentNode;while(q&&q!==tc){if(q.localName==='tbl')return false;q=q.parentNode}return true}).map(function(p){var s='';[].forEach.call(p.getElementsByTagNameNS('*','*'),function(e){if(e.localName==='t')s+=e.textContent;else if(e.localName==='tab')s+=' ';else if(e.localName==='br'||e.localName==='cr')s+='\n'});return s.replace(/[ \u00a0]+/g,' ').trim()}).filter(Boolean).join('\n')};
  var T=[].slice.call(doc.getElementsByTagNameNS('*','tbl')).filter(function(t){var p=t.parentNode;while(p){if(p.localName==='tbl')return false;p=p.parentNode}return true}),all=[];
  T.forEach(function(t){var prev=[];kids(t,'tr').forEach(function(tr){var row=[];kids(tr,'tc').forEach(function(tc){var pr=kids(tc,'tcPr')[0],span=1,vm=null;if(pr){var gs=kids(pr,'gridSpan')[0];if(gs)span=parseInt(gs.getAttribute('w:val')||gs.getAttributeNS('*','val'))||1;var v=kids(pr,'vMerge')[0];if(v)vm=v.getAttribute('w:val')||'continue'}
      var col=row.length,val=vm==='continue'?(prev[col]||''):txt(tc);row.push(val);for(var k=1;k<span;k++)row.push(vm==='continue'?(prev[col+k]||''):'')});prev=row;if(row.some(Boolean))all.push(row)})});
  if(!all.length)throw new Error('Word belgesinde tablo bulunamadı. Planın tablo olarak yazıldığından emin olun.');
  var h=all[0].map(evLow).join('|');return all.filter(function(r,i){return i===0||r.map(evLow).join('|')!==h})}

/* fotoğraf → tablo */
async function evReadImg(fl,st){evSt(st,'🖼 Fotoğraf hazırlanıyor…');
  var url=URL.createObjectURL(fl),img=await new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=function(){no(new Error('Görsel açılamadı (iPhone’da HEIC ise ekran görüntüsü alın ya da JPEG olarak paylaşın)'))};i.src=url});
  var sc=Math.min(3,Math.max(1,2000/Math.max(img.width,1))),W=Math.round(img.width*sc),H=Math.round(img.height*sc);if(W*H>14e6){var k=Math.sqrt(14e6/(W*H));W=Math.round(W*k);H=Math.round(H*k)}
  var cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';x.drawImage(img,0,0,W,H);URL.revokeObjectURL(url);
  var ang=evSkew(x,W,H);if(Math.abs(ang)>=0.12){var c2=document.createElement('canvas');c2.width=W;c2.height=H;var x2=c2.getContext('2d',{willReadFrequently:true});x2.fillStyle='#fff';x2.fillRect(0,0,W,H);x2.translate(W/2,H/2);x2.rotate(-ang*Math.PI/180);x2.drawImage(cv,-W/2,-H/2);cv=c2;x=x2;x.setTransform(1,0,0,1,0,0)}
  var G=evGrid(x,W,H);
  evSt(st,'🔤 Yazılar tanınıyor… (ilk seferde dil dosyası indirilir, 10–30 sn sürebilir)');
  if(!window.Tesseract)await loadScript(EVTESS+'tesseract.min.js');
  var wk=window._evTw;if(!wk){wk=window._evTw=await Tesseract.createWorker('tur',1,{workerPath:EVTESS+'worker.min.js',corePath:EVTCORE,langPath:EVTLANG,logger:function(m){if(m&&m.status==='recognizing text')evSt(st,'🔤 Yazılar tanınıyor… %'+Math.round((m.progress||0)*100))}});try{await wk.setParameters({preserve_interword_spaces:'1'})}catch(e){}}
  var R=(await wk.recognize(cv)).data,words=(R.words||[]).filter(function(w){var t=(w.text||'').trim();return t&&!/^[|_\-—–=:;.,'"`~!¦‖]+$/.test(t)&&(w.confidence==null||w.confidence>25)}).map(function(w){var b=w.bbox;return {t:w.text.trim().replace(/^\||\|$/g,''),x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1,cx:(b.x0+b.x1)/2,cy:(b.y0+b.y1)/2,h:b.y1-b.y0}}).filter(function(w){return w.t});
  evSt(st,'');if(!words.length)throw new Error('Fotoğrafta yazı okunamadı. Daha net, düz ve yakından çekin ya da ekran görüntüsü kullanın.');
  var rows;if(G){var cells=evCellsFromGrid(words,G),todo=[];cells.forEach(function(r,i){r.forEach(function(c,j){var w=G.v[j+1]-G.v[j],h=G.h[i+1]-G.h[i];if(!c&&w>24&&h>18)todo.push([i,j])})});
    todo=todo.slice(0,220);for(var q=0;q<todo.length;q++){var i=todo[q][0],j=todo[q][1];if(q%6===0)evSt(st,'🔍 Boş görünen hücreler yeniden okunuyor… %'+Math.round(q/todo.length*100));
      try{var cw=G.v[j+1]-G.v[j]-8,ch=G.h[i+1]-G.h[i]-8,cc=document.createElement('canvas');cc.width=cw*2+40;cc.height=ch*2+40;var cx=cc.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cc.width,cc.height);cx.imageSmoothingQuality='high';cx.drawImage(cv,G.v[j]+4,G.h[i]+4,cw,ch,20,20,cw*2,ch*2);var rr=(await wk.recognize(cc)).data,tx=(rr.text||'').replace(/[|_]/g,' ').replace(/\s+/g,' ').trim();var okc=rr.confidence==null?60:rr.confidence,key=/\d{1,2}\s*[-\/.]?\s*[A-ZÇĞİÖŞÜ]\b|\d{1,2}[:.]\d\d/.test(tx);if((key&&okc>15)||(/[0-9A-Za-zÇĞİÖŞÜçğıöşü]{3,}/.test(tx)&&okc>40))cells[i][j]=tx}catch(e){}}
    evSt(st,'');rows=cells}else rows=evCellsFromGaps(words,W);
  rows=rows.map(function(r){return r.map(function(c){return c.replace(/\s+/g,' ').trim()})}).filter(function(r){return r.some(Boolean)});
  /* tamamen boş sütunları at */
  var nc=Math.max.apply(null,rows.map(function(r){return r.length})),keep=[];for(var j=0;j<nc;j++)if(rows.some(function(r){return r[j]}))keep.push(j);
  return rows.map(function(r){return keep.map(function(j){return r[j]||''})})}
/* eğikliği bul (yatay izdüşüm keskinliği en yüksek açı) */
function evSkew(x,W,H){var k=Math.min(1,900/W),w=Math.round(W*k),h=Math.round(H*k),c=document.createElement('canvas');c.width=w;c.height=h;var y=c.getContext('2d',{willReadFrequently:true});y.drawImage(x.canvas,0,0,w,h);var d=y.getImageData(0,0,w,h).data,P=[];
  for(var py=0;py<h;py+=1)for(var px=0;px<w;px+=2){var i=(py*w+px)*4;if(d[i]*0.3+d[i+1]*0.59+d[i+2]*0.11<150)P.push(px,py)}if(P.length<200)return 0;
  var best=0,bs=-1;for(var a=-4;a<=4.001;a+=0.2){var t=Math.tan(a*Math.PI/180),cnt=new Float64Array(h+w+10),off=w;for(var j=0;j<P.length;j+=2){var r=Math.round(P[j+1]-P[j]*t)+off;if(r>=0&&r<cnt.length)cnt[r]++}var sc=0;for(var r2=0;r2<cnt.length;r2++)sc+=cnt[r2]*cnt[r2];if(sc>bs){bs=sc;best=a}}
  return best}
/* tablo çizgilerini bul */
function evGrid(x,W,H){var d=x.getImageData(0,0,W,H).data,g=new Uint8Array(W*H),hist=new Array(256).fill(0);for(var i=0,p=0;i<d.length;i+=4,p++){var l=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000|0;g[p]=l;hist[l]++}
  /* Otsu eşiği */
  var tot=W*H,sum=0;for(var t=0;t<256;t++)sum+=t*hist[t];var sB=0,wB=0,best=0,th=128;for(t=0;t<256;t++){wB+=hist[t];if(!wB)continue;var wF=tot-wB;if(!wF)break;sB+=t*hist[t];var mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;th=t}}th=Math.min(th+10,200);
  var dk=function(px,py){return py>=0&&py<H&&px>=0&&px<W&&g[py*W+px]<th};var dark=function(px,py){return dk(px,py)||dk(px,py-1)||dk(px,py+1)};var darkV=function(px,py){return dk(px,py)||dk(px-1,py)||dk(px+1,py)};
  function runs(len,get,minRun){var bestR=0,cur=0,gap=0;for(var k=0;k<len;k++){if(get(k)){cur+=gap+1;gap=0;if(cur>bestR)bestR=cur}else if(cur){gap++;if(gap>4){cur=0;gap=0}}}return bestR>=minRun}
  function group(arr){var out=[];arr.forEach(function(v){var l=out[out.length-1];if(l&&v-l.b<=4){l.b=v;l.n++}else out.push({a:v,b:v,n:1})});return out.filter(function(o){return o.n<=12}).map(function(o){return Math.round((o.a+o.b)/2)})}
  var hy=[];for(var y=0;y<H;y++)if(runs(W,function(k){return dark(k,y)},W*0.45))hy.push(y);var HL=group(hy);if(HL.length<3)return null;
  var top=HL[0],bot=HL[HL.length-1],span=bot-top,vx=[];if(span<H*0.12)return null;for(var xx=0;xx<W;xx++)if(runs(span,function(k){return darkV(xx,top+k)},span*0.55))vx.push(xx);var VL=group(vx);if(VL.length<3)return null;
  HL=HL.filter(function(v,i){return i===0||v-HL[i-1]>10});VL=VL.filter(function(v,i){return i===0||v-VL[i-1]>12});return HL.length>=3&&VL.length>=3?{h:HL,v:VL}:null}
function evCellsFromGrid(words,G){var R=G.h.length-1,C=G.v.length-1,cells=[];for(var r=0;r<R;r++){cells.push([]);for(var c=0;c<C;c++)cells[r].push([])}
  words.forEach(function(w){var r=-1,c=-1;for(var i=0;i<R;i++)if(w.cy>=G.h[i]&&w.cy<G.h[i+1]){r=i;break}for(var j=0;j<C;j++)if(w.cx>=G.v[j]&&w.cx<G.v[j+1]){c=j;break}if(r>=0&&c>=0)cells[r][c].push(w)});
  return cells.map(function(row){return row.map(evJoin)})}
function evJoin(ws){if(!ws.length)return '';ws.sort(function(a,b){return a.cy-b.cy});var lines=[];ws.forEach(function(w){var l=lines[lines.length-1];if(l&&Math.abs(w.cy-l.cy)<Math.max(6,w.h*0.6)){l.w.push(w);l.cy=(l.cy*(l.w.length-1)+w.cy)/l.w.length}else lines.push({cy:w.cy,w:[w]})});
  return lines.map(function(l){return l.w.sort(function(a,b){return a.x0-b.x0}).map(function(w){return w.t}).join(' ')}).join(' ').replace(/(\S)- (\S)/g,'$1$2')}
/* çizgisiz tablo: satırları y'ye, sütunları x başlangıç kümelerine göre kur */
function evCellsFromGaps(words,W){var hs=words.map(function(w){return w.h}).sort(function(a,b){return a-b}),mh=hs[hs.length>>1]||20;
  words.sort(function(a,b){return a.cy-b.cy});var lines=[];words.forEach(function(w){var l=lines[lines.length-1];if(l&&Math.abs(w.cy-l.cy)<mh*0.6)l.w.push(w);else lines.push({cy:w.cy,w:[w]})});
  var segs=lines.map(function(l){l.w.sort(function(a,b){return a.x0-b.x0});var out=[],cur=null;l.w.forEach(function(w){if(cur&&w.x0-cur.x1<mh*1.6){cur.t+=' '+w.t;cur.x1=w.x1}else{cur={t:w.t,x0:w.x0,x1:w.x1};out.push(cur)}});return out});
  var xs=[].concat.apply([],segs.map(function(s){return s.map(function(z){return z.x0})})).sort(function(a,b){return a-b}),anc=[];xs.forEach(function(v){var a=anc[anc.length-1];if(a&&v-a.m<W*0.04){a.s+=v;a.n++;a.m=a.s/a.n}else anc.push({s:v,n:1,m:v})});
  anc=anc.filter(function(a){return a.n>=2||anc.length<4}).map(function(a){return a.m});if(!anc.length)anc=[0];
  return segs.map(function(s){var row=anc.map(function(){return ''});s.forEach(function(z){var k=0,bd=1e9;anc.forEach(function(a,i){var dd=Math.abs(z.x0-a);if(dd<bd){bd=dd;k=i}});row[k]=row[k]?row[k]+' '+z.t:z.t});return row})}
