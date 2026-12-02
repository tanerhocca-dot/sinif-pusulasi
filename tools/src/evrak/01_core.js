/* ================= EVRAK YÖNETİMİ (Aralık 2026) =================
   Yıllık planlar · günlük (ders) planları · sınıf listeleri · BEP · not çizelgeleri · tutanaklar · evrak dosyam
   Veri: S.ev = {yp:[], gp:[], sl:[], bep:[], nc:[], tt:[], ds:{}, dsx:[], set:{}}  (id'li diziler → çok cihazlı birleştirme öğe öğe)
   Kaynak: tools/src/evrak klasöründeki js dosyaları; tools/build_evrak.py ile index.html içindeki EVRAK işaretleri arasına gömülür. */
function evS(){var E=S.ev=S.ev||{};['yp','gp','sl','bep','nc','tt','dsx'].forEach(function(k){if(!Array.isArray(E[k]))E[k]=[]});if(!E.ds||typeof E.ds!=='object')E.ds={};if(!E.set||typeof E.set!=='object')E.set={};return E}
var evT=null;function evSave(){clearTimeout(evT);evT=setTimeout(save,350)}
function evR(){if(UI.tab!=='evrak')return;var y=scrollY,v=$('view');vEvrak(v);scrollTo(0,y)}
function evGo(k,id){UI.ev=k;UI.evId=id||null;var v=$('view');vEvrak(v);scrollTo({top:0})}

/* ---------- tarih yardımcıları ---------- */
var EVAY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],EVAK=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
function evD(s){return new Date(s+'T12:00')}
function evIso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function evAdd(s,n){var d=evD(s);d.setDate(d.getDate()+n);return evIso(d)}
function evMon(s){var d=evD(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return evIso(d)}
function evDm(s){var d=evD(s);return d.getDate()+' '+EVAK[d.getMonth()]}
function evDl(s){if(!s)return '…/…/……';var d=evD(s);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()}
function evRange(w){return evDm(w.m)+' – '+evDm(w.f)}

/* ---------- MEB çalışma takvimi (2026-2027 genelgesi, 13 Haziran 2026) ---------- */
var EVCAL={'2026-2027':{s:'2026-09-14',e:'2027-06-25',t2:'2027-02-08',
  off:[['2026-11-16','2026-11-20','1. dönem ara tatili'],['2027-01-25','2027-02-05','Yarıyıl tatili'],['2027-03-08','2027-03-12','2. dönem ara tatili · Ramazan Bayramı']],
  hol:[['2026-10-29','2026-10-29','29 Ekim tatil'],['2027-01-01','2027-01-01','1 Ocak tatil'],['2027-04-23','2027-04-23','23 Nisan tatil'],['2027-05-17','2027-05-19','Kurban Bayramı tatili'],['2027-05-19','2027-05-19','19 Mayıs tatil']]}};
var EVBG=[['10-04','','Hayvanları Koruma Günü'],['10-29','','Cumhuriyet Bayramı'],['10-29','11-04','Kızılay Haftası'],['11-10','11-16','Atatürk Haftası'],['11-24','','Öğretmenler Günü'],['12-03','','Dünya Engelliler Günü'],['12-10','12-16','İnsan Hakları ve Demokrasi Haftası'],['12-12','12-18','Tutum, Yatırım ve Türk Malları Haftası'],['02-28','','Sivil Savunma Günü'],['03-01','03-07','Yeşilay Haftası'],['03-12','','İstiklal Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü'],['03-18','','Çanakkale Zaferi ve Şehitleri Anma Günü'],['03-21','03-26','Orman Haftası'],['03-29','04-04','Kütüphaneler Haftası'],['04-23','','Ulusal Egemenlik ve Çocuk Bayramı'],['05-19','','Atatürk’ü Anma, Gençlik ve Spor Bayramı'],['06-05','','Dünya Çevre Günü']];
function evYear(){return S.set.year||'2026-2027'}
function evCal(){var y=evYear(),o=evS().set.cal;if(o&&o.y===y)return o;if(EVCAL[y])return EVCAL[y];
  var sy=parseInt(y)||new Date().getFullYear(),s=evMon(sy+'-09-08');s=evAdd(s,7);var e=evAdd(evMon((sy+1)+'-06-20'),4);return {s:s,e:e,t2:evMon((sy+1)+'-02-08'),off:[],hol:[]}}
var EVWK=null;
function evWeeks(){var C=evCal(),key=JSON.stringify(C)+evYear();if(EVWK&&EVWK.k===key)return EVWK.w;var W=[],sy=parseInt(evYear())||2026;
  for(var m=evMon(C.s);m<=C.e;m=evAdd(m,7)){var f=evAdd(m,4),su=evAdd(m,6),off=null,hol=[],bg=[];
    (C.off||[]).forEach(function(o){if(m>=o[0]&&f<=o[1])off=o[2]});
    (C.hol||[]).forEach(function(o){if(o[1]>=m&&o[0]<=f&&hol.indexOf(o[2])<0)hol.push(o[2])});
    if(!W.length)bg.push('İlköğretim Haftası');
    EVBG.forEach(function(b){var yy=function(md){return (parseInt(md)>=8?sy:sy+1)+'-'+md},a=yy(b[0]),z=b[1]?yy(b[1]):a;if(z>=m&&a<=su)bg.push(b[2])});
    W.push({i:W.length,m:m,f:f,ay:EVAY[evD(evAdd(m,2)).getMonth()],off:off,hol:hol,bg:bg,term:m>=C.t2?2:1})}
  var n=0;W.forEach(function(w){w.n=w.off?0:++n});EVWK={k:key,w:W};return W}
function evWkNow(){var t=today();return evWeeks().find(function(w){return t>=w.m&&t<=evAdd(w.m,6)})||null}
function evWkNext(){var t=today();return evWeeks().find(function(w){return !w.off&&evAdd(w.m,6)>=t})||null}
function evWkLab(w){return w.off?w.off:w.n+'. hafta'}

/* ---------- ortak ---------- */
function evSchool(){return S.set.school||'………… Okulu'}
function evTeacher(){return S.set.teacherFull||S.set.teacher||''}
function evMudur(){return evS().set.mudur||''}
function evBrans(){return evS().set.brans||'Türkçe'}
function evCopy(t){var ok=function(){toast('Kopyalandı')};try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){evCopy0(t);ok()});return}}catch(e){}evCopy0(t);ok()}
function evCopy0(t){var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove()}
function evLines(t){return String(t||'').split('\n').map(function(s){return s.trim()}).filter(Boolean)}
function evFind(k,id){return (evS()[k]||[]).find(function(x){return x.id===id})}
function evClsName(cid){var c=cls(cid);return c?c.name:''}
function evStuOf(cid){var c=cls(cid);return c?c.students.slice().sort(byNo):[]}
function evNum(v){if(v===''||v==null)return null;var n=parseFloat(String(v).replace(',','.'));return isNaN(n)?null:n}
function evBack(t){return '<button class="back evbk" data-a="evGo" data-k="'+(t||'')+'">‹ '+(t?evTabName(t):'Evrak masası')+'</button>'}
function evTabName(k){var t=EVT.find(function(x){return x[0]===k});return t?t[2]:'Evrak'}
function evEmpty(ic,t,s,btn){return '<div class="card evempty"><div class="evei">'+ic+'</div><b>'+t+'</b><p class="mut">'+s+'</p>'+(btn||'')+'</div>'}
function evConfirm(b,msg){if(b._arm&&Date.now()-b._arm<5000){b._arm=0;return true}b._arm=Date.now();var o=b.textContent;b.textContent=msg||'Emin misiniz? Tekrar dokunun';b.classList.add('evarm');setTimeout(function(){if(b.isConnected&&b._arm){b._arm=0;b.textContent=o;b.classList.remove('evarm')}},5000);return false}

/* değer bağlama: data-evb="tür|id|yol" (yol: a.b.0.c) — yazdıkça kaydeder, ekranı yeniden çizmez */
function evSet(o,path,val){var p=path.split('.'),x=o;for(var i=0;i<p.length-1;i++){var k=p[i];if(x[k]==null||typeof x[k]!=='object')x[k]=/^\d+$/.test(p[i+1])?[]:{};x=x[k]}x[p[p.length-1]]=val}
function evGet(o,path){var p=path.split('.'),x=o;for(var i=0;i<p.length;i++){if(x==null)return undefined;x=x[p[i]]}return x}
function evRoot(kind,id){if(kind==='set')return evS().set;if(kind==='S')return S.set;return evFind(kind,id)}
document.addEventListener('input',function(e){var el=e.target;if(!el||!el.dataset||!el.dataset.evb)return;var p=el.dataset.evb.split('|'),o=evRoot(p[0],p[1]);if(!o)return;var v=el.type==='checkbox'?(el.checked?1:0):el.value;if(el.dataset.num){v=evNum(v);var mx=+el.dataset.num;if(v!=null&&mx&&v>mx){v=mx;el.value=mx}if(v!=null&&v<0){v=0;el.value=0}}
  evSet(o,p[2],v);o.up=Date.now();if(el.closest('#mb'))UI.evDirty=1;evSave();if(el.dataset.evl)evLive(el)});
document.addEventListener('change',function(e){var el=e.target;if(el&&el.dataset&&el.dataset.evb&&el.dataset.evr)setTimeout(evR,0)});
document.addEventListener('click',function(){setTimeout(function(){var md=$('md');if(UI.evDirty&&UI.tab==='evrak'&&md&&md.hidden){UI.evDirty=0;evR()}},0)});
function evLive(el){if(el.dataset.evl==='nc'){var tr=el.closest('tr');if(tr){var t=0,any=false;tr.querySelectorAll('input[data-num]').forEach(function(i){var n=evNum(i.value);if(n!=null){t+=n;any=true}});var c=tr.querySelector('.evtot');if(c)c.textContent=any?String(Math.round(t*100)/100):'—'}}}
function evInp(kind,id,path,val,o){o=o||{};var a=' data-evb="'+kind+'|'+id+'|'+path+'"'+(o.num?' data-num="'+o.num+'" inputmode="decimal"':'')+(o.live?' data-evl="'+o.live+'"':'')+(o.r?' data-evr="1"':'')+(o.ph?' placeholder="'+esc(o.ph)+'"':'');
  if(o.ta)return '<textarea class="evta" rows="'+(o.rows||3)+'"'+a+'>'+esc(val==null?'':val)+'</textarea>';
  if(o.sel)return '<select class="evin"'+a+'>'+o.sel.map(function(x){return '<option value="'+esc(x[0])+'"'+(String(val)===String(x[0])?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select>';
  return '<input class="evin'+(o.cls?' '+o.cls:'')+'" type="'+(o.type||'text')+'" value="'+esc(val==null?'':val)+'"'+a+'>'}
