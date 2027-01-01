#!/usr/bin/env python3
"""İyilik Ligi testi (puan kuralı, ağaç, giriş yolları). Depo kökünden: python3 tools/test/iyilik_test.py"""
import asyncio, http.server, json, os, socketserver, sys, threading
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); TMP = os.path.join(ROOT, '_test_index.html')
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); hook = 'load().then(function(){window.SPIntroDone'; assert hook in s
open(TMP, 'w', encoding='utf-8').write(s.replace(hook, 'window.__ev=function(s){return eval(s)};' + hook, 1))
A = r'''(function(){var R=[],ok=function(n,c,i){R.push([n,!!c,i===undefined?'':String(i)])};try{
 var mk=function(id,nm,n){var c={id:id,name:nm,students:[]};for(var i=0;i<n;i++)c.students.push({id:id+i,name:'Öğrenci '+(i+1)+' Deneme',no:String(i+1)});S.classes.push(c);return c},a=mk('ka','5-T',20),b=mk('kb','6-T',10);
 rgS().cid='ka';S.portal=Object.assign({},S.portal,{ka1:{o:{id:'p'}}});
 rgS().kind.push({id:'eski',sid:'ka0',cat:'yard',note:'x',date:'2026-12-15',cr:1});
 ok('eski kayıt puan vermez',netPts('ka0')===0&&netPts('ka1')===0);ok('eski kayıt ağaçta',iyList(a).length===1);
 var r=iyAdd(a,['ka0'],'nez','gizli not');ok('sahibi +3',netPts('ka0')===3,netPts('ka0'));ok('sınıf +1',a.students.slice(1).every(function(s){return netPts(s.id)===1}));ok('başka sınıf etkilenmez',netPts('kb0')===0);
 iyAdd(a,['ka1','ka2'],'pay','n');ok('birlikte: sahipler +3',netPts('ka1')===4&&netPts('ka2')===4,netPts('ka1'));ok('birlikte: kalana bir kez +1',netPts('ka5')===2&&netPts('ka0')===4,netPts('ka5'));
 iyAdd(b,['kb3'],'sor','n');ok('rehberlik dışı sınıf da çalışır',netPts('kb3')===3&&netPts('kb4')===1&&iyActs(iyList(b))===1);
 var L=ptsOf('ka5').filter(function(p){return p.k==='liy'});ok('günlük tek satır',L.length===1&&L[0].v===2);ok('perf: sınıf payı sayılmaz',(S.set.pbMig=1,S.set.perfBase=50,perfGrade('ka5')===50&&perfGrade('ka0')===53),perfGrade('ka0'));
 var d=portalData('ka1'),js=JSON.stringify(d.lg.h);ok('not metni portala gitmez',js.indexOf('gizli not')<0);ok('bildirim dışı kod',d.lg.h.some(function(x){return x.k==='liy'}));
 var k=rgS().kind.find(function(x){return x.note==='gizli not'});rgS().kind=rgS().kind.filter(function(x){return x!==k});ok('silince puanlar geri alınır',netPts('ka0')===1&&netPts('ka5')===1);
 rgS().kind.push({id:'z',sid:'ka7',cat:'yard',note:'',date:today(),cr:2});S.pts.push({id:'zp',cid:'ka',sid:'ka7',k:'iyilik',v:2,date:today(),t:curTerm(),kid:'z'});ok('eski sürüm kaydı 3e tamamlanır',ptsOf('ka7').filter(function(p){return p.k==='iyilik'||p.k==='iyk'}).reduce(function(x,p){return x+p.v},0)===3);
 ok('aşamalar',iyStage(0).t==='Tohum'&&iyStage(1).t==='Filiz'&&iyStage(69).t==='Gür ağaç'&&iyStage(500).nx===null);
 var n0=iyActs(iyList(a));for(var i=0;i<33;i++)iyAdd(a,['ka'+(i%20)],['yard','pay','nez','sor','cev','emp'][i%6],'n');ok('ağaç büyüdü',iyStage(iyActs(iyList(a))).t==='Gür ağaç',iyActs(iyList(a)));
 [0,3,12,50,90,130,230].forEach(function(n){var q=[];for(var i=0;i<n;i++)q.push({cat:'yard',date:today()});if(treeSvg(q).indexOf('NaN')>=0)ok('ağaç '+n,false)});
 UI.tab='classes';UI.ht='lig';UI.hl='iyi';UI.hc='ka';UI.grp='c';render();
}catch(e){ok('beklenmeyen hata',false,e.stack)}return JSON.stringify(R)})()'''
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    os.chdir(ROOT); srv = socketserver.TCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start(); shot = os.environ.get('SHOT')
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await pg.clock.install(time='2027-01-04T09:00:00Z')
            await pg.goto('http://127.0.0.1:%d/_test_index.html?nointro' % srv.server_address[1]); await pg.clock.run_for(4000); await pg.wait_for_timeout(1500); await pg.clock.run_for(2000)
            R = json.loads(await pg.evaluate('(c)=>__ev(c)', A)); ck = lambda n, c, i='': R.append([n, bool(c), str(i)])
            clk = lambda sel: pg.evaluate("(s)=>{var e=document.querySelector(s);if(!e)return false;e.click();return true}", sel)
            async def snap(n):
                if not shot: return
                await pg.add_style_tag(content='#wzP,.wzchip{display:none!important}')
                await pg.evaluate("()=>{[].slice.call(document.body.children).forEach(function(d){if(/Hoş geldiniz/.test(d.innerText||'')&&/Şifremi/.test(d.innerText))d.remove()})}")
                await pg.clock.run_for(3000); await pg.wait_for_timeout(500); await pg.evaluate("()=>{var d=document.elementFromPoint(195,600);while(d&&d.parentElement&&d.parentElement!==document.body)d=d.parentElement;if(d&&/Hoş geldiniz/.test(d.innerText))d.remove()}"); await pg.screenshot(path='%s_%s.png' % (shot, n))
            t = await pg.inner_text('#view'); ck('İyilik sayfası', 'iyilik ağacı' in t and 'Sınıflar arası' in t and '6-T' in t, t[:300]); await snap('1')
            await pg.evaluate("()=>__ev(\"goTab('guide');UI.rg='kind';renderView()\")"); await pg.clock.run_for(500); ck('Rehberlik kutusu sayfayı açar', 'Sınıflar arası' in await pg.inner_text('#view'))
            ck('pusula düğmesi', await clk('[data-a=fbIyi]')); await clk('[data-a=iyCls][data-id=kb]'); await clk('[data-a=tbkS][data-sid=kb5]'); await snap('2')
            b0 = await pg.evaluate("()=>__ev(\"netPts('kb5')\")"); await clk('[data-a=tbkSave]'); ck('pencereden kayıt', await pg.evaluate("()=>__ev(\"netPts('kb5')\")") == b0 + 3); ck('mesaj', '+3' in await pg.inner_text('#ts'), await pg.inner_text('#ts'))
            await clk('#ts .ub'); ck('geri al', await pg.evaluate("()=>__ev(\"netPts('kb5')\")") == b0)
            await pg.evaluate("()=>__ev(\"closeM();awOpen('odul','kb');UI.awSel={kb6:true};awGive('iyilik')\")"); ck('ödül ekranından iyilik', await pg.evaluate("()=>__ev(\"ptsOf('kb6').some(function(p){return p.k==='iyk'&&p.v===3})\")"))
            await pg.evaluate("()=>__ev('closeM()')"); await pg.set_viewport_size({'width':1180,'height':820}); await pg.evaluate("()=>__ev(\"UI.hc='ka';renderView()\")"); await snap('3')
            await pg.evaluate("()=>__ev(\"goTab('home')\")"); await pg.clock.run_for(800); await pg.evaluate("()=>__ev('fabToggle(true)')"); await snap('4'); await pg.evaluate("()=>__ev(\"fabToggle(false);tbOpen('kb')\")"); ck('tahtada her sınıfta', await pg.evaluate("()=>!!document.querySelector('#tb [data-a=tbKind]')")); await snap('5')
            if shot:
                await pg.evaluate("()=>__ev(\"tbClose();document.body.innerHTML='<div style=\\\"display:grid;grid-template-columns:repeat(4,1fr);gap:8px;background:#fff\\\">'+[0,1,5,15,35,70,120,200].map(function(n){var q=[];for(var i=0;i<n;i++)q.push({cat:KCAT[i%6][0],date:i>n-4?today():'2026-10-01'});return '<div>'+treeSvg(q)+'</div>'}).join('')+'</div>'\")"); await pg.clock.run_for(6000); await pg.wait_for_timeout(500); await pg.screenshot(path=shot + '_6.png')
            await b.close()
    finally: srv.shutdown(); os.remove(TMP)
    for n, k, i in R: print(('✓ ' if k else '✗ ') + n + ('' if k else '  · ' + i))
    if errs: print('Sayfa hataları:', errs[:5])
    sys.exit(1 if errs or any(not r[1] for r in R) else 0)
asyncio.run(main())
