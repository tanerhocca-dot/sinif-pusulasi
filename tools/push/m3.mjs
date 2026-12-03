// index.html'deki üç yönlü birleştirmenin kopyası (kurtarma betiği için)
function m3eq(a,b){return a===b||JSON.stringify(a)===JSON.stringify(b)}
function m3obj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function m3idArr(b,l,r){if(!Array.isArray(l)||!Array.isArray(r))return false;var all=l.concat(r,Array.isArray(b)?b:[]);return all.length>0&&all.every(function(o){return m3obj(o)&&o.id!=null})}
function merge3(b,l,r){
  if(m3eq(l,r))return l;if(b!==undefined&&m3eq(b,l))return r;if(b!==undefined&&m3eq(b,r))return l;
  if(m3idArr(b,l,r)){var B={},L={},Rm={},out=[],seen={};(Array.isArray(b)?b:[]).forEach(function(o){B[o.id]=o});l.forEach(function(o){L[o.id]=o});r.forEach(function(o){Rm[o.id]=o});
    var put=function(id){if(seen[id])return;seen[id]=1;var bi=B[id],li=L[id],ri=Rm[id],v;
      if(li!==undefined&&ri!==undefined)v=merge3(bi,li,ri);
      else if(li!==undefined)v=(bi!==undefined&&m3eq(bi,li))?undefined:li;
      else v=(bi!==undefined&&m3eq(bi,ri))?undefined:ri;
      if(v!==undefined)out.push(v)};
    r.forEach(function(o){put(o.id)});l.forEach(function(o){put(o.id)});return out}
  if(m3obj(l)&&m3obj(r)){var bo=m3obj(b)?b:{},o={},ks={};Object.keys(l).concat(Object.keys(r)).forEach(function(k){ks[k]=1});
    Object.keys(ks).forEach(function(k){var hb=k in bo,hl=k in l,hr=k in r,v;
      if(hl&&hr)v=merge3(hb?bo[k]:undefined,l[k],r[k]);
      else if(hl)v=(hb&&m3eq(bo[k],l[k]))?undefined:l[k];
      else v=(hb&&m3eq(bo[k],r[k]))?undefined:r[k];
      if(v!==undefined)o[k]=v});return o}
  return l}
function m3n(o){return ((o&&o.classes)||[]).length+((o&&o.lists)||[]).length}
/* Veri kaybı koruması: boş/eksik görünen taraf hiçbir zaman dolu tarafı silemez */

export { merge3, m3n };
