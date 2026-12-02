/* ---------- belge motoru: bloklardan A4 tuval sayfaları (renkli / siyah-beyaz toner dostu) ----------
   blok türleri: h (başlık) · sec (bölüm başlığı) · p (paragraf) · ol (numaralı liste) · tbl (tablo, sayfaya bölünür) · sig (imzalar) · gap */
var EVF='Nunito,system-ui,sans-serif';
function evWrap(x,t,w){var out=[];String(t==null?'':t).split('\n').forEach(function(par){par=par.replace(/\s+$/,'');if(!par.trim()){out.push('');return}var words=par.split(/\s+/),line='';
  words.forEach(function(wd){var tt=line?line+' '+wd:wd;if(x.measureText(tt).width<=w){line=tt;return}if(line)out.push(line);while(x.measureText(wd).width>w&&wd.length>1){var k=wd.length;while(k>1&&x.measureText(wd.slice(0,k)).width>w)k--;out.push(wd.slice(0,k));wd=wd.slice(k)}line=wd});out.push(line)});
  while(out.length>1&&out[out.length-1]==='')out.pop();return out}
function evRender(d){var land=!!d.land,W=land?1754:1240,H=land?1240:1754,M=land?64:78,bw=!!d.bw,
  INK=bw?'#000':'#1F2D44',NAVY=bw?'#000':'#25406B',MUT=bw?'#000':'#5E7192',LINE=bw?'#000':'#B9C9E2',HEADF=bw?null:'#E9F1FC',LABF=bw?null:'#F5F8FD',HLF=bw?null:'#FFF6D6',OFFF=bw?null:'#F1F3F7',ACC=bw?'#000':'#F3C24F',
  pages=[],cv,x,y,top=M,bot=H-M-34,CW=W-2*M;
  function np(){cv=document.createElement('canvas');cv.width=W;cv.height=H;x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.textBaseline='alphabetic';pages.push(cv);y=top;
    if(pages.length>1&&d.run){x.font='700 19px '+EVF;x.fillStyle=MUT;x.textAlign='left';x.fillText(d.run,M,M-26);x.strokeStyle=LINE;x.lineWidth=1.5;x.beginPath();x.moveTo(M,M-16);x.lineTo(W-M,M-16);x.stroke()}}
  function need(h){if(y+h>bot){np();return true}return false}
  function font(wt,fs){x.font=wt+' '+fs+'px '+EVF}
  np();
  (d.blocks||[]).forEach(function(b){if(!b)return;
    if(b.k==='gap'){y+=b.h||16;return}
    if(b.k==='pb'){if(y>top+4)np();return}
    if(b.k==='h'){var L=b.t||[];if(!bw){x.fillStyle=ACC;x.fillRect(W/2-60,y,120,7)}y+=34;L.forEach(function(t,i){var fs=i===0?(b.fs||31):(b.fs2||25);font(i===0?'900':'800',fs);x.fillStyle=i===0?NAVY:INK;x.textAlign='center';var ww=evWrap(x,t,CW);ww.forEach(function(l){x.fillText(l,W/2,y+fs);y+=fs+10})});
      if(b.s){font('700',20);x.fillStyle=MUT;x.textAlign='center';x.fillText(b.s,W/2,y+22);y+=32}x.textAlign='left';y+=14;return}
    if(b.k==='sec'){need(70);y+=10;font('900',23);x.fillStyle=NAVY;x.textAlign='left';x.fillText(b.t,M,y+24);x.strokeStyle=bw?'#000':ACC;x.lineWidth=bw?1.5:3;x.beginPath();x.moveTo(M,y+34);x.lineTo(M+Math.min(CW,x.measureText(b.t).width+30),y+34);x.stroke();y+=48;return}
    if(b.k==='p'||b.k==='ol'){var fs=b.fs||21,lh=Math.round(fs*1.45),items=b.k==='p'?[b.t]:(b.it||[]);font('600',fs);
      items.forEach(function(it,ix){var pre=b.k==='ol'?(ix+1)+'. ':'',ind=b.k==='ol'?x.measureText('00. ').width:0,ww=evWrap(x,it,CW-ind);
        ww.forEach(function(l,li){need(lh);font(li===0&&b.k==='ol'?'700':'600',fs);x.fillStyle=INK;if(li===0&&pre){font('800',fs);x.fillText(pre,M,y+fs);font('600',fs)}x.fillText(l,M+ind,y+fs);y+=lh});y+=b.k==='ol'?4:8});y+=6;return}
    if(b.k==='sig'){var it=b.it||[],per=b.per||Math.min(3,it.length||1),cw=CW/per,rh=110;for(var i=0;i<it.length;i+=per){need(rh+10);for(var j=0;j<per&&i+j<it.length;j++){var s=it[i+j],cx=M+j*cw+cw/2;x.textAlign='center';
        font('800',20);x.fillStyle=INK;if(s[2]){font('700',18);x.fillStyle=MUT;x.fillText(s[2],cx,y+20);font('800',20);x.fillStyle=INK}x.fillText(s[0]||'',cx,y+60);font('700',18);x.fillStyle=MUT;x.fillText(s[1]||'',cx,y+86);x.strokeStyle=LINE;x.lineWidth=1.5;x.setLineDash([5,5]);x.beginPath();x.moveTo(cx-cw/2+30,y+36);x.lineTo(cx+cw/2-30,y+36);x.stroke();x.setLineDash([])}y+=rh}x.textAlign='left';y+=6;return}
    if(b.k==='tbl'){var cols=b.cols,tw=cols.reduce(function(a,c){return a+(c.w||1)},0),cx=[],acc=M;cols.forEach(function(c){cx.push(acc);acc+=CW*(c.w||1)/tw});cx.push(M+CW);
      var fs=b.fs||(land?19:20),lh=Math.round(fs*1.32),pad=9,hfs=b.hfs||fs;
      function cellW(i){return cx[i+1]-cx[i]-pad*2}
      function drawHead(){if(b.nohead)return;font('900',hfs);var Ls=cols.map(function(c,i){return evWrap(x,c.t,cellW(i))}),mh=Math.max.apply(null,Ls.map(function(l){return l.length}))*Math.round(hfs*1.25)+pad*2;
        if(y+mh+lh+pad*2>bot)np();if(HEADF){x.fillStyle=HEADF;x.fillRect(M,y,CW,mh)}x.strokeStyle=LINE;x.lineWidth=1.5;x.strokeRect(M,y,CW,mh);
        Ls.forEach(function(L,i){if(i)line(cx[i],y,cx[i],y+mh);x.fillStyle=NAVY;font('900',hfs);L.forEach(function(l,k){var al=cols[i].hal||'center';x.textAlign=al;var tx=al==='center'?(cx[i]+cx[i+1])/2:cx[i]+pad;x.fillText(l,tx,y+pad+hfs+k*Math.round(hfs*1.25))})});x.textAlign='left';y+=mh}
      function line(a,b1,c,d1){x.beginPath();x.moveTo(a,b1);x.lineTo(c,d1);x.stroke()}
      drawHead();
      (b.rows||[]).forEach(function(r0){var r=Array.isArray(r0)?{c:r0}:r0;
        if(r.band!=null){font('800',fs);var bL=evWrap(x,r.band,CW-pad*2-(cx[r.bandFrom||0]-M)),bh=Math.max(lh+pad*2,bL.length*lh+pad*2);if(y+bh>bot){np();drawHead()}
          var bx=cx[r.bandFrom||0];(r.c||[]).slice(0,r.bandFrom||0).forEach(function(t,i){font('700',fs);x.fillStyle=INK;var ww=evWrap(x,t,cellW(i));ww.forEach(function(l,k){x.textAlign=cols[i].al||'left';var tx=x.textAlign==='center'?(cx[i]+cx[i+1])/2:cx[i]+pad;x.fillText(l,tx,y+pad+fs+k*lh)});x.textAlign='left'});
          if(OFFF){x.fillStyle=OFFF;x.fillRect(bx,y,M+CW-bx,bh)}x.strokeStyle=LINE;x.lineWidth=1.5;x.strokeRect(M,y,CW,bh);for(var q=1;q<=(r.bandFrom||0);q++)line(cx[q],y,cx[q],y+bh);
          x.fillStyle=bw?'#000':'#6B7A90';font('800',fs);x.textAlign='center';bL.forEach(function(l,k){x.fillText(l,(bx+M+CW)/2,y+pad+fs+k*lh)});x.textAlign='left';y+=bh;return}
        var cells=cols.map(function(c,i){var t=r.c[i];font((r.bold||(r.lab&&r.lab.indexOf(i)>=0))?'800':'600',fs);return evWrap(x,t==null?'':String(t),cellW(i))});
        var minH=r.h||b.rowH||0;
        while(true){var avail=bot-y,nl=Math.max.apply(null,cells.map(function(l){return l.length})),rh=Math.max(minH,nl*lh+pad*2);
          if(rh<=avail){drawRow(cells,rh,r);y+=rh;break}
          var fit=Math.floor((avail-pad*2)/lh);if(fit<2||avail<minH){np();drawHead();continue}
          drawRow(cells.map(function(l){return l.slice(0,fit)}),avail,r);cells=cells.map(function(l){return l.slice(fit)});np();drawHead()}
      });y+=b.after==null?14:b.after;
      function drawRow(cells,rh,r){var lab=r.lab||[];if(r.hl&&HLF){x.fillStyle=HLF;x.fillRect(M,y,CW,rh)}cols.forEach(function(c,i){if(lab.indexOf(i)>=0&&LABF){x.fillStyle=LABF;x.fillRect(cx[i],y,cx[i+1]-cx[i],rh)}});
        x.strokeStyle=LINE;x.lineWidth=1.5;x.strokeRect(M,y,CW,rh);for(var i=1;i<cols.length;i++)line(cx[i],y,cx[i],y+rh);
        cells.forEach(function(L,i){var isLab=lab.indexOf(i)>=0;font((r.bold||isLab)?'800':'600',fs);x.fillStyle=isLab?NAVY:INK;var al=cols[i].al||'left';x.textAlign=al;var tx=al==='center'?(cx[i]+cx[i+1])/2:al==='right'?cx[i+1]-pad:cx[i]+pad;L.forEach(function(l,k){x.fillText(l,tx,y+pad+fs+k*lh)})});x.textAlign='left'}
      return}
  });
  var N=pages.length;pages.forEach(function(p,i){var c=p.getContext('2d');c.font='700 17px '+EVF;c.fillStyle=MUT;c.textAlign='center';c.fillText((d.foot||'Sınıf Pusulası')+(N>1?'  ·  '+(i+1)+' / '+N:''),W/2,H-M/2+4);c.textAlign='left'});
  return pages}

/* her belge renkli + siyah-beyaz (toner dostu) birlikte üretilir */
async function evPdf(name,title,build,opt){opt=opt||{};openM('<h3>📄 '+esc(title)+' hazırlanıyor…</h3><div class="spin"></div>');
  try{await ensurePdf();await fontsReady();var out={};
    for(var bw of [false,true]){var d=build(bw),P=evRender(d),pdf=new jspdf.jsPDF({orientation:d.land?'landscape':'portrait',unit:'mm',format:'a4'});
      P.forEach(function(cv,i){if(i)pdf.addPage();pdf.addImage(cv.toDataURL('image/jpeg',.9),'JPEG',0,0,d.land?297:210,d.land?210:297)});
      out[bw?'b':'c']={blob:pdf.output('blob'),pv:bw?null:P.slice(0,40).map(pvImg),n:P.length}}
    var nm=fname(name);window._evSB={blob:out.b.blob,name:nm+'_SB.pdf'};
    pdfDone({title:'📄 '+esc(title)+' hazır',sub:opt.sub||'',pages:out.c.pv,blob:out.c.blob,name:nm+'.pdf',extra:'<button class="btn g" data-a="evSB">🖨 S-B indir</button>'+(opt.extra||''),note:out.c.n+' sayfa · A4 · renkli; siyah-beyaz (toner dostu) sürüm de hazır'})
  }catch(e){console.warn(e);closeM();toast('PDF oluşturulamadı')}}
async function evXlsx(name,sheets){try{if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');var wb=XLSX.utils.book_new();
  sheets.forEach(function(s){var ws=XLSX.utils.aoa_to_sheet(s.rows);if(s.w)ws['!cols']=s.w.map(function(w){return {wch:w}});XLSX.utils.book_append_sheet(wb,ws,(s.n||'Sayfa').slice(0,31))});
  var a=XLSX.write(wb,{type:'array',bookType:'xlsx'});saveFile(fname(name)+'.xlsx',new Blob([a],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}catch(e){console.warn(e);toast('Excel oluşturulamadı')}}
function evHead(lines,s){return {k:'h',t:lines,s:s}}
function evSig(){return {k:'sig',per:2,it:[[evTeacher(),evBrans()+' Öğretmeni'],[evMudur(),'Okul Müdürü','UYGUNDUR · '+evDl(today())]]}}
