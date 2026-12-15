#!/usr/bin/env python3
"""Sınıf Pusulası · çalışma programı akışı testi (öğretmen tarafı, sahte veriyle; bulut bağlantısı gerekmez).
Kullanım:  pip install playwright && playwright install chromium
           python3 tools/test/program_test.py
Depo kökünden çalıştırın. index.html'in geçici bir kopyasını açar, sahte sınıf kurar, kuralları denetler."""
import asyncio, http.server, os, socketserver, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TMP = os.path.join(ROOT, '_test_index.html')
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
hook = 'load().then(function(){window.SPIntroDone'
assert hook in s, 'test kancası bulunamadı (load().then...)'
open(TMP, 'w', encoding='utf-8').write(s.replace(hook, 'window.__ev=function(s){return eval(s)};' + hook, 1))

CHECKS = r'''(async function(){var R=[],ok=function(n,c,info){R.push([n,!!c,info===undefined?'':String(info)])};try{
 window.BBAI={json:async()=>{var e=new Error('x');e.code='disabled';throw e}};
 S.classes.push({id:'tc',name:'6-T',students:['Test Bir','Test İki'].map(function(n,i){return {id:'t'+i,name:n,no:String(i+1)}})});var c=S.classes[S.classes.length-1],st=c.students[0];
 S.portal={t0:{o:{id:'po0'}},t1:{o:{id:'po1'}}};S.plp={};
 var p=await rgBuild(c,st,false);rgS().plans.t0=p;
 ok('her gün paragraf zorunlu',p.gunler.every(function(g){return g.gorevler.some(function(t){return t.zr&&/paragraf/i.test(t.is)})}));
 ok('her gün kitap en az 20 dk',p.gunler.every(function(g){return g.gorevler.some(function(t){return t.zr&&t.tp==='kitap'&&t.sure>=20})}));
 ok('kaynak kitap önerisi yok',!(p.kitaplar&&p.kitaplar.kaynak&&p.kitaplar.kaynak.length));
 ok('6. sınıf okuma listesi',(p.kitaplar.okuma||[]).length===3,(p.kitaplar.okuma||[]).join(' | '));
 ok('plan.ts var',p.ts>0);
 var m={};p.gunler.forEach(function(g,gi){g.gorevler.forEach(function(t,ti){m[gi+'-'+ti]=t.tp==='kitap'?{s:20}:t.tp==='soru'?{d:8,y:1,b:1}:{ok:1}})});
 S.plp.t0={at:5,id:p.id,m:m};rgKonUpd('t0');var K=rgKonOf('t0');
 ok('zorunlu paragraf konu kaydını ezmez',!K['Türkçe']||!/paragraf/i.test(K['Türkçe'].kn),JSON.stringify(K['Türkçe']||null));
 ok('+5 puan',prqBonus('t0')===true);var p2=await rgBuild(c,st,false);rgS().plans.t0=p2;S.plp.t0={at:6,id:p2.id,m:m};
 ok('+5 puan haftada bir',!prqBonus('t0'));ok('lig puanı kaydı tek',autoPts('t0').filter(function(x){return x.k==='prg'}).length===1);
 ARS.ld=1;ok('arşive yazılır',arsUp('t0')===true);var W=arsWeeks('t0');ok('arşiv haftası',W.length===1&&W[0].t>0&&W[0].n===W[0].t,JSON.stringify(W[0]&&{t:W[0].t,n:W[0].n}));
 ok('konu haritası verisi',khData(c).length>0);ok('rozet listesinde program',badgesOf('t0').some(function(b){return b.k==='pr'}));
 ok('rozet sırası korunur (badgesOf[2] = iyilik)',badgesOf('t0')[2].k==='kd');
 var d=portalData('t0');ok('portala program gider',d.cp&&d.cp.gunler&&d.cp.ts>0);ok('veli özeti anahtarı',d.sk==='t0');ok('portalda kaynak yok',!(d.cp.kitaplar&&d.cp.kitaplar.kaynak&&d.cp.kitaplar.kaynak.length));
 ok('LGS Türkiye ort. işlevi',typeof lgsTrAvg==='function'&&lgsTrAvg('Türkçe')>0);ok('Türkçe not ort. işlevi',trAvg(null)===null);
 ok('sürüm koruması',typeof APPV==='number'&&typeof spOld==='function');
 var pdf=null;try{await planLib();var cv=await SPPlan.repCanvas(arsRepItem('t0'),false,1,1);pdf=cv.width}catch(e){pdf=String(e)}ok('gelişim raporu çizilir',pdf===2480,pdf);
}catch(e){ok('beklenmeyen hata',false,e.stack)}return JSON.stringify(R)})()'''

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    os.chdir(ROOT); srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await pg.goto('http://127.0.0.1:%d/_test_index.html?nointro' % port); await pg.wait_for_timeout(3500)
            import json; R = json.loads(await pg.evaluate('(c)=>__ev(c)', CHECKS)); await b.close()
    finally:
        srv.shutdown(); os.remove(TMP)
    bad = [r for r in R if not r[1]]
    for n, k, i in R: print(('✓ ' if k else '✗ ') + n + (('  · ' + i) if i and not k else ''))
    if errs: print('Sayfa hataları:', errs[:5])
    print('\n%d / %d geçti' % (len(R) - len(bad), len(R))); sys.exit(1 if bad or errs else 0)
asyncio.run(main())
