/* ---------- görünüm: evrak masası ve alt bölümler ---------- */
var EVT=[['pano','🧭','Evrak masası','Masa','t-bl'],['dp','▦','Ders programı','Program','t-yl'],['yp','🗓','Yıllık planlar','Yıllık','t-bl'],['gp','📒','Günlük planlar','Günlük','t-gr'],['sl','👥','Sınıf listeleri','Liste','t-tl'],['bep','🎯','BEP planları','BEP','t-pu'],['nc','📊','Not çizelgeleri','Not','t-or'],['tt','📑','Tutanaklar','Tutanak','t-yl'],['ds','🗂','Evrak dosyam','Dosyam','t-rd']];
function evCss(){if($('evcss'))return;var s=document.createElement('style');s.id='evcss';s.textContent=[
'#view.evv{--evc:#EAF2FD;--evs:#7FB0EA}',
'.evv .t-bl{--evc:#EAF2FD;--evs:#6FA4E6}.evv .t-gr{--evc:#E5F6EE;--evs:#4FB989}.evv .t-tl{--evc:#E2F5F6;--evs:#3FAEB8}.evv .t-pu{--evc:#F0EAFB;--evs:#9B7FE0}.evv .t-or{--evc:#FDEFE3;--evs:#F09A55}.evv .t-yl{--evc:#FFF6D6;--evs:#F3C24F}.evv .t-rd{--evc:#FCE9E7;--evs:#E4776A}',
'.evnav{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 2px 10px;margin:0 0 4px;-webkit-overflow-scrolling:touch}.evnav::-webkit-scrollbar{display:none}',
'.evnav button{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:99px;border:1px solid var(--glb,#fff);background:var(--gl,#fff);color:var(--tx);font:inherit;font-weight:800;font-size:14px;cursor:pointer;box-shadow:var(--gls,none)}',
'.evnav button.on{background:linear-gradient(180deg,#FFF6CF,#FFE08A);color:#25406B;border-color:#F3D27A}',
'.evhero{position:relative;overflow:hidden;padding:16px 18px!important}.evhero .evk{font-size:12px;font-weight:900;letter-spacing:.08em;color:var(--mut)}.evhero h2{margin:2px 0 4px;font-size:24px}.evhero .evwk{display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}',
'.evpill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;background:var(--evc);color:#25406B;font-weight:800;font-size:12.5px;border:1px solid rgba(37,64,107,.08)}',
'.evgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin:0 0 12px}',
'.evtile{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:15px 14px 13px;border-radius:20px;border:1px solid var(--glb,#fff);background:var(--evc);font:inherit;color:#25406B;text-align:left;cursor:pointer;min-height:108px;overflow:hidden}',
'.evtile:before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--evs)}.evtile:active{transform:scale(.97)}.evtile .evti{font-size:22px;line-height:1}.evtile b{font-size:15.5px}.evtile small{font-size:12.5px;color:#4F6A95;font-weight:700}',
'.evc{background:var(--gl,#fff);border:1px solid var(--glb,#fff);box-shadow:var(--gls,none);border-radius:20px;padding:14px;margin:0 0 10px;color:var(--tx)}',
'.evc.tint{background:var(--evc);color:#25406B;border-top:4px solid var(--evs)}',
'.evh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.evh h3{margin:0;font-size:18px}.evh .evsub{color:var(--mut);font-weight:700;font-size:13px}',
'.evacts{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.evacts .btn{padding:8px 12px;font-size:14px}',
'.evbk{margin:0 0 8px}.evtop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}.evtop h2{margin:0;font-size:22px}',
'.evrow{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:var(--gl2,#fff);border:1px solid var(--bd);margin:6px 0;cursor:pointer;color:var(--tx)}',
'.evrow:active{transform:scale(.99)}.evrow .evn{flex:0 0 74px;font-weight:900;font-size:13px;color:var(--mut);line-height:1.25}.evrow .evn b{display:block;font-size:15px;color:var(--tx)}.evrow .evb{flex:1;min-width:0}.evrow .evb b{display:block;font-size:14.5px}.evrow .evb p{margin:2px 0 0;font-size:13px;color:var(--mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
'.evrow.now{background:linear-gradient(180deg,#FFF9E3,#FFF1C2);border-color:#F3D27A;color:#25406B}.evrow.now .evn,.evrow.now .evb p{color:#4F6A95}.evrow.off{cursor:default;opacity:.75;background:transparent;border-style:dashed;justify-content:center;font-weight:800;color:var(--mut)}',
'.evrow.emp .evb p{font-style:italic}.evtags{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}.evtags span{font-size:11px;font-weight:800;padding:2px 7px;border-radius:99px;background:#FFF6D6;color:#8A6410}.evtags span.h{background:#FCE9E7;color:#A2463A}',
'.evmo{font-size:12px;font-weight:900;letter-spacing:.08em;color:var(--mut);margin:14px 4px 2px;text-transform:uppercase}',
'.evin,.evta{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:12px;border:1.5px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;font-size:15px}.evta{resize:vertical;line-height:1.45;min-height:64px}',
'.evf{display:grid;gap:4px;margin:0 0 10px}.evf>span{font-size:12.5px;font-weight:900;color:var(--mut);letter-spacing:.02em}.evf2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.evf3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}',
'@media(max-width:599px){.evf2,.evf3{grid-template-columns:1fr}.evgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.evtile{min-height:96px;padding:13px 12px 11px}.evhero h2{font-size:20px}.evrow .evn{flex-basis:62px}}',
'.evempty{text-align:center;padding:22px 16px!important}.evempty .evei{font-size:34px;margin-bottom:6px}.evempty p{margin:6px 0 12px}',
'.evlist{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}.evlist .evc{margin:0}',
'.evprog{height:7px;border-radius:99px;background:rgba(37,64,107,.10);overflow:hidden;margin-top:8px}.evprog i{display:block;height:100%;background:var(--evs);border-radius:99px}',
'.evtw{overflow:auto;max-width:100%;border-radius:14px;border:1px solid var(--bd);background:var(--card)}.evtbl{border-collapse:collapse;width:100%;font-size:14px}.evtbl th,.evtbl td{border-bottom:1px solid var(--bd);padding:6px 8px;text-align:left;white-space:nowrap}.evtbl th{position:sticky;top:0;background:var(--card);font-size:12px;color:var(--mut);font-weight:900;z-index:1}',
'.evtbl td.evnm{position:sticky;left:0;background:var(--card);font-weight:800;max-width:170px;overflow:hidden;text-overflow:ellipsis;z-index:1}.evtbl input{width:58px;padding:6px;border-radius:9px;border:1.5px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;text-align:center}.evtbl .evtot{font-weight:900;text-align:center;color:#25406B}',
'.evchk{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--gl2,#fff);border:1px solid var(--bd);margin:6px 0;color:var(--tx)}.evchk.ok{opacity:.72}.evchk.ok b{text-decoration:line-through}.evchk.late{border-color:#E4776A;background:#FFF4F2;color:#7A2E24}',
'.evtick{flex:0 0 30px;height:30px;border-radius:10px;border:2px solid var(--bd);background:var(--card);display:grid;place-items:center;font-weight:900;cursor:pointer;color:#fff}.evchk.ok .evtick{background:#3FAE76;border-color:#3FAE76}',
'.evchk .evb{flex:1;min-width:0}.evchk .evb small{display:block;color:var(--mut);font-weight:700;font-size:12px}',
'.evring{--p:0;width:64px;height:64px;border-radius:50%;background:conic-gradient(#3FAE76 calc(var(--p)*1%),rgba(37,64,107,.12) 0);display:grid;place-items:center;flex:0 0 64px}.evring b{width:50px;height:50px;border-radius:50%;background:var(--card);display:grid;place-items:center;font-size:14px;color:var(--tx)}',
'.evuda{border:1px solid var(--bd);border-radius:16px;padding:10px;margin:8px 0;background:var(--gl2,#fff)}.evkda{border-left:3px solid #9B7FE0;padding:6px 0 6px 10px;margin:8px 0}',
'.evdg{display:grid;grid-template-columns:minmax(150px,1fr) repeat(10,34px);gap:3px;align-items:center;font-size:12.5px}.evdg .evdh{font-weight:900;color:var(--mut);text-align:center;font-size:11px}.evdg button{height:30px;border-radius:8px;border:1.5px solid var(--bd);background:var(--card);font:inherit;font-weight:900;cursor:pointer;color:var(--tx)}',
'.evdg button.p{background:#DDF3E9;border-color:#3FAE76;color:#1F6E4C}.evdg button.k{background:#FFF1CC;border-color:#F3C24F;color:#8A6410}.evdg button.m{background:#FCE3DF;border-color:#E4776A;color:#A2463A}.evdg .evdk{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}',
'.evbank label{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;font-weight:700;font-size:14px}.evbank h4{margin:12px 0 2px;font-size:14px;color:var(--mut)}',
'.evarm{background:#FCE3DF!important;border-color:#E4776A!important;color:#A2463A!important}',
'.evmini{font-size:12.5px;color:var(--mut);font-weight:700}.evgi{margin:4px 0 10px;padding:10px 12px;border-radius:14px;background:var(--evc);color:#25406B;font-size:13.5px;font-weight:700}',
'.evgun{display:grid;grid-template-columns:28px 1fr auto;gap:8px;align-items:start;margin:6px 0}.evgun>b{padding-top:9px;text-align:right;color:var(--mut)}',
'.evx{border:0;background:transparent;color:var(--mut);font-size:20px;cursor:pointer;padding:6px 8px}',
'.evseg{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.evseg button{padding:7px 12px;border-radius:99px;border:1.5px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;font-weight:800;font-size:13.5px;cursor:pointer}.evseg button.on{background:#FFE08A;border-color:#F3C24F;color:#25406B}',
'.evdp{display:grid;grid-template-columns:62px repeat(5,minmax(0,1fr));gap:6px;align-items:stretch}.evdph{font-weight:900;font-size:13px;color:var(--mut);text-align:center;padding:4px 0}.evdph.td{color:#25406B}.evdph.td .evdl,.evdph.td .evds{background:#FFE08A;border-radius:99px;padding:2px 10px}.evds{display:none}',
'.evdpt{display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--mut);font-weight:800;line-height:1.1}.evdpt b{font-size:16px;color:var(--tx)}.evdpt small{font-size:10.5px;white-space:pre;text-align:center}',
'.evdc{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-height:66px;padding:8px 9px;border-radius:14px;border:1px solid rgba(37,64,107,.08);border-left:4px solid var(--ds,#ccc);background:var(--dc,#fff);color:#25406B;font:inherit;text-align:left;cursor:pointer;overflow:hidden;min-width:0}',
'.evdc b{font-size:14.5px;line-height:1.15}.evdc span{font-size:12px;font-weight:800;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.evdc i{font-style:normal;font-size:11.5px;font-weight:700;color:#4F6A95;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px}.evdc i.np{color:#A2463A}',
'.evdc.emp{background:transparent;border:1.5px dashed var(--bd);cursor:default;align-items:center;justify-content:center;color:var(--mut);font-size:20px}.evdp.ed .evdc.emp{cursor:pointer}.evdp.ed .evdc:not(.emp){outline:2px dashed rgba(37,64,107,.25);outline-offset:-3px}',
'.evdc.cur{box-shadow:0 0 0 3px #F3C24F;border-color:#F3C24F}.evdc.nx{box-shadow:0 0 0 2px rgba(243,194,79,.55)}.evdc em{position:absolute;top:6px;right:6px;font-style:normal;font-size:9.5px;font-weight:900;letter-spacing:.06em;background:#25406B;color:#fff;border-radius:99px;padding:2px 6px}.evdc.nx em{background:#F3C24F;color:#25406B}.evdc:active{transform:scale(.97)}',
'.evtoday{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;scrollbar-width:none}.evtoday::-webkit-scrollbar{display:none}.evtoday .evdc{flex:0 0 210px;min-height:92px}.evdtm{font-size:11px;font-weight:900;color:#4F6A95}',
'.evdpw{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0;padding:6px;border-radius:14px;background:var(--gl2,#F5F8FD)}.evdpw>div{text-align:center}.evdpw b{display:block}.evdpw small{color:var(--mut);font-weight:700}',
'.evkz{margin:8px 0;padding:9px 12px;border-radius:12px;border:1px solid var(--bd)}.evkz span{display:block;font-size:11.5px;font-weight:900;color:var(--mut);letter-spacing:.03em;text-transform:uppercase}.evkz p{margin:3px 0 0;white-space:pre-wrap;font-weight:700;font-size:14.5px}.evkz.main{background:#FFF9E3;border-color:#F3D27A;color:#25406B}.evkz.main p{font-size:15.5px}',
'@media(max-width:599px){.evdp{grid-template-columns:34px repeat(5,minmax(0,1fr));gap:3px}.evdl{display:none}.evds{display:inline}.evdc{min-height:54px;padding:5px 4px 5px 5px;border-radius:10px;border-left-width:3px}.evdc b{font-size:12px}.evdc span{font-size:10px}.evdc i{display:none}.evdc em{top:auto;bottom:3px;right:3px;font-size:8px;padding:1px 4px}.evdpt small{display:none}.evtoday .evdc{flex-basis:200px;padding:8px 9px}.evtoday .evdc b{font-size:13.5px}.evtoday .evdc i{display:-webkit-box}.evtoday .evdc em{top:6px;bottom:auto;right:6px;font-size:9px}}',
'.evimp th select{min-width:130px;font:inherit;font-size:12px;padding:4px;border-radius:8px;border:1.5px solid var(--bd);background:var(--card);color:var(--tx)}.evimp td{max-width:220px;overflow:hidden;text-overflow:ellipsis}'
].join('\n');document.head.appendChild(s)}

function evNavH(k){return '<div class="evnav" role="tablist">'+EVT.map(function(t){return '<button class="'+(k===t[0]?'on':'')+'" data-a="evGo" data-k="'+t[0]+'">'+t[1]+' '+t[2]+'</button>'}).join('')+'</div>'}
function vEvrak(v){evCss();evS();v.className='evv';var k=UI.ev||'pano',h=evNavH(k),id=UI.evId;
  if(k==='yp')h+=id&&evFind('yp',id)?evYpOne(evFind('yp',id)):evYpList();
  else if(k==='gp')h+=id&&evFind('gp',id)?evGpOne(evFind('gp',id)):evGpList();
  else if(k==='sl')h+=id&&evFind('sl',id)?evSlOne(evFind('sl',id)):evSlList();
  else if(k==='bep')h+=id&&evFind('bep',id)?evBepOne(evFind('bep',id)):evBepList();
  else if(k==='nc')h+=id&&evFind('nc',id)?evNcOne(evFind('nc',id)):evNcList();
  else if(k==='tt')h+=id&&evFind('tt',id)?evTtOne(evFind('tt',id)):evTtList();
  else if(k==='ds')h+=evDsView();
  else if(k==='dp')h+=evDpView();
  else h+=evPano();
  v.innerHTML=h;var on=v.querySelector('.evnav .on');if(on&&on.scrollIntoView)try{on.scrollIntoView({block:'nearest',inline:'center'})}catch(e){}
  if(UI.evScroll){var el=v.querySelector(UI.evScroll);UI.evScroll=null;if(el)setTimeout(function(){try{el.scrollIntoView({block:'center'})}catch(e){}},60)}}

function evPano(){var E=evS(),w=evWkNow(),nx=w&&!w.off?w:evWkNext(),C=evCal();
  var h='<div class="evc evhero tint t-bl"><div class="evk">EVRAK YÖNETİMİ · '+esc(evYear())+'</div><h2>🧭 Evrak masası</h2><div class="mut">Yıllık ve günlük planlar, sınıf listeleri, BEP, not çizelgeleri ve tutanaklar tek yerde; her çıktı renkli ve siyah-beyaz PDF.</div><div class="evwk">'+
    (w?'<span class="evpill">📅 '+(w.off?esc(w.off):w.n+'. öğretim haftası')+' · '+evRange(w)+'</span>':today()<C.s?'<span class="evpill">📅 Ders yılı '+evDl(C.s)+' tarihinde başlıyor</span>':'<span class="evpill">📅 Ders yılı tamamlandı</span>')+
    (w&&w.bg.length?w.bg.map(function(b){return '<span class="evpill">📌 '+esc(b)+'</span>'}).join(''):'')+(w&&w.hol.length?'<span class="evpill">🗓 '+esc(w.hol.join(', '))+'</span>':'')+'</div>'+
    '<div class="evacts"><button class="btn g" data-a="evSetOpen">⚙️ Evrak ayarları</button></div></div>';
  h+=evDpToday();
  /* bu hafta derste */
  if(E.yp.length&&nx){h+='<div class="evmo">'+(w&&!w.off&&nx===w?'Bu hafta derste':'Sıradaki öğretim haftası · '+evRange(nx))+'</div><div class="evlist">'+E.yp.map(function(p){var r=(p.rows||{})[nx.m]||{};var nm=evYpName(p);
      return '<div class="evc tint t-bl"><div class="evh"><h3>'+esc(nm)+'</h3><span class="evsub">'+nx.n+'. hafta</span></div><p style="margin:6px 0 0;font-weight:800">'+esc(r.t||'Tema girilmemiş')+'</p><p class="mut" style="margin:4px 0 0;font-size:13.5px">'+esc((r.o||'Bu haftanın öğrenme çıktısı boş — planı açıp doldurun.').slice(0,220))+'</p>'+
        '<div class="evacts"><button class="btn y" data-a="evGpMake" data-id="'+p.id+'" data-m="'+nx.m+'">📒 Günlük plan</button><button class="btn g" data-a="evDefter" data-id="'+p.id+'" data-m="'+nx.m+'">📋 Defter metni</button><button class="btn g" data-a="evYpOpen" data-id="'+p.id+'" data-m="'+nx.m+'">🗓 Plan</button></div></div>'}).join('')+'</div>'}
  else if(!E.yp.length)h+='<div class="evc tint t-yl"><div class="evh"><h3>👋 Başlamak için yıllık planınızı ekleyin</h3></div><p class="mut" style="margin:6px 0 0">Zümrede hazırladığınız Excel/Word yıllık planını yapıştırın ya da dosyadan seçin; haftalar 2026-2027 çalışma takvimine göre otomatik yerleşir. Sonra her hafta tek dokunuşla günlük plan ve sınıf defteri metni hazır olur.</p><div class="evacts"><button class="btn y" data-a="evYpNew">➕ Yıllık plan ekle</button></div></div>';
  /* bölümler */
  var I=evDsItems(),dn=I.filter(function(i){return evDsSt(i).ok}).length;
  var cnt={dp:evDp().sl.length+' saat',yp:E.yp.length+' plan',gp:E.gp.length+' plan',sl:E.sl.length+' liste',bep:E.bep.length+' öğrenci',nc:E.nc.length+' çizelge',tt:E.tt.length+' tutanak',ds:dn+' / '+I.length+' tamam'};
  var sub={dp:'Derse dokun → kazanım',yp:'Takvime oturan haftalık plan',gp:'Maarif modeli ders planı',sl:'Yoklama, imza, veli, ödev',bep:'UDA · KDA · değerlendirme',nc:'Performans ve proje ölçekleri',tt:'Zümre, veli, şube, kulüp',ds:'Yıl boyu evrak kontrol listesi'};
  h+='<div class="evmo">Bölümler</div><div class="evgrid">'+EVT.slice(1).map(function(t){return '<button class="evtile '+t[4]+'" data-a="evGo" data-k="'+t[0]+'"><span class="evti">'+t[1]+'</span><b>'+t[2]+'</b><small>'+cnt[t[0]]+' · '+sub[t[0]]+'</small></button>'}).join('')+'</div>';
  /* evrak durumu: geciken ve bu ay teslim edilecekler (özet) */
  var late=I.filter(function(it){return evDsSt(it).late}),soon=I.filter(function(it){return evDsSt(it).soon}),pc=I.length?Math.round(dn/I.length*100):0,top=soon.concat(late).slice(0,3);
  h+='<div class="evc tint t-rd"><div style="display:flex;gap:14px;align-items:center"><div class="evring" style="--p:'+pc+'"><b>%'+pc+'</b></div><div style="flex:1;min-width:0"><div class="evh"><h3>🗂 Evrak durumu</h3><button class="btn g" data-a="evGo" data-k="ds">Dosyamı aç</button></div><div class="evsub">'+dn+' / '+I.length+' tamam'+(soon.length?' · '+soon.length+' evrak bu ay':'')+(late.length?' · '+late.length+' evrak işaretlenmedi (önceki aylar)':'')+'</div></div></div>'+
    (top.length?top.map(function(it){var st=evDsSt(it);return '<div class="evchk" style="margin:8px 0 0"><button class="evtick" data-a="evDsTg" data-id="'+it.id+'" aria-label="Tamamlandı"></button><div class="evb"><b>'+esc(it.t)+'</b><small>'+EVAY[it.ay-1]+(st.late?' · önceki ay':' · bu ay')+'</small></div>'+(it.go?'<button class="btn g" style="padding:6px 10px" data-a="evDsGo" data-id="'+it.id+'">'+(it.go.tt?'Oluştur':'Aç')+'</button>':'')+'</div>'}).join(''):'<p class="evmini" style="margin:8px 0 0">Bu ay için bekleyen evrak yok 🎉</p>')+'</div>';
  return h}

function evSetOpen(){var E=evS(),C=evCal();
  openM('<h3>⚙️ Evrak ayarları</h3><p class="mut" style="margin-top:-4px">Bu bilgiler bütün plan, liste ve tutanakların başlığına ve imza bölümüne yazılır.</p>'+
   '<label class="evf"><span>Okul adı</span>'+evInp('S','','school',S.set.school,{ph:'Örn. ………… Ortaokulu'})+'</label>'+
   '<div class="evf2"><label class="evf"><span>Öğretmen (ad soyad)</span>'+evInp('S','','teacherFull',S.set.teacherFull,{})+'</label><label class="evf"><span>Branş</span>'+evInp('set','','brans',E.set.brans||'Türkçe',{})+'</label></div>'+
   '<div class="evf2"><label class="evf"><span>Okul müdürü</span>'+evInp('set','','mudur',E.set.mudur,{ph:'İmza bölümünde görünür'})+'</label><label class="evf"><span>Eğitim-öğretim yılı</span><input class="evin" value="'+esc(evYear())+'" readonly></label></div>'+
   '<details style="margin:6px 0 10px"><summary style="font-weight:800;cursor:pointer">🗓 Çalışma takvimi ('+(EVCAL[evYear()]&&!(E.set.cal&&E.set.cal.y===evYear())?'MEB '+esc(evYear())+' genelgesi':'özel')+')</summary><p class="mut" style="font-size:13px">Ders yılı '+evDl(C.s)+' – '+evDl(C.e)+' · 2. dönem '+evDl(C.t2)+'. Okulunuzun takvimi farklıysa düzenleyin (her satır: başlangıç;bitiş;ad).</p>'+
   '<div class="evf3"><label class="evf"><span>Başlangıç</span><input class="evin" type="date" id="evcS" value="'+C.s+'"></label><label class="evf"><span>2. dönem</span><input class="evin" type="date" id="evcT" value="'+C.t2+'"></label><label class="evf"><span>Bitiş</span><input class="evin" type="date" id="evcE" value="'+C.e+'"></label></div>'+
   '<label class="evf"><span>Tatil haftaları</span><textarea class="evta" id="evcO" rows="3">'+esc((C.off||[]).map(function(o){return o.join(';')}).join('\n'))+'</textarea></label><div class="evacts"><button class="btn g" data-a="evCalSave">Takvimi kaydet</button>'+(E.set.cal?'<button class="btn g" data-a="evCalReset">MEB takvimine dön</button>':'')+'</div></details>'+
   '<div class="acts"><button class="btn y" data-a="close">Tamam</button></div>')}

document.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;if(a.indexOf('ev')!==0)return;var E=evS(),id=b.dataset.id;
  if(a==='evGo'){evGo(b.dataset.k||'pano');return}
  if(a==='evSB'){var sb=window._evSB;if(sb)saveFile(sb.name,sb.blob);return}
  if(a==='evSetOpen'){evSetOpen();return}
  if(a==='evCalSave'){var off=evLines($('evcO').value).map(function(l){var p=l.split(/[;,\t]/).map(function(s){return s.trim()});return [p[0],p[1]||p[0],p[2]||'Tatil']}).filter(function(o){return /^\d{4}-\d\d-\d\d$/.test(o[0])&&/^\d{4}-\d\d-\d\d$/.test(o[1])});
    var C=evCal();E.set.cal={y:evYear(),s:$('evcS').value||C.s,e:$('evcE').value||C.e,t2:$('evcT').value||C.t2,off:off,hol:C.hol||[]};EVWK=null;save();closeM();evR();toast('Takvim kaydedildi');return}
  if(a==='evCalReset'){delete E.set.cal;EVWK=null;save();closeM();evR();return}
  if(a==='evDefter'){var p=evFind('yp',id),r=p&&(p.rows||{})[b.dataset.m]||{};evCopy(evDefterTxt(p,r));return}
  if(evAct(a,b,id,E)===false)return;
});
var EVA={};function evAct(a,b,id,E){var f=EVA[a];if(f){f(b,id,E);return false}}
