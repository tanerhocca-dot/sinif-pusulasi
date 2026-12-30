#!/usr/bin/env python3
"""Aylık grup yarışı testi (lig puanıyla ay kazananı, yeni ay grupları). Depo kökünden: python3 tools/test/grup_ay_test.py"""
import asyncio, http.server, json, os, socketserver, sys, threading
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); TMP = os.path.join(ROOT, '_test_index.html')
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); hook = 'load().then(function(){window.SPIntroDone'; assert hook in s
open(TMP, 'w', encoding='utf-8').write(s.replace(hook, 'window.__ev=function(s){return eval(s)};' + hook, 1))
A = r'''(function(){var R=[],ok=function(n,c,i){R.push([n,!!c,i===undefined?'':String(i)])};try{
 var c={id:'gc',name:'5-T',students:[]};for(var i=0;i<22;i++)c.students.push({id:'g'+i,name:'Deneme Öğrenci '+(i+1),no:String(i+1),g:i%2?'K':'E'});S.classes.push(c);rgS().cid='gc';rgS().grp={};S.exams=S.exams.filter(function(e){return e.cid!=='gc'});S.pts=S.pts||[];
 var ex=function(id,d){var e={id:id,cid:'gc',name:id,date:d,cr:1,subs:[{n:'Türkçe',q:20}],r:{}};c.students.forEach(function(st,i){e.r[st.id]={p:500-i*10,s:{'Türkçe':{d:20-(i%15),y:0,n:20-(i%15)}}}});S.exams.push(e);return e};
 var e1=ex('Kasım D','2026-11-20'),e2=ex('Aralık D','2026-12-10');gpMake(c,e1,1);gpMake(c,e2,1);
 var P=function(sid,v,d){S.pts.push({id:uid(),cid:'gc',sid:sid,k:'katil',v:v,date:d,t:termOfD(d)})};
 gpOf('Aralık D').g[2].forEach(function(s){P(s,3,'2026-12-05')});['g21','g20','g19','g18'].forEach(function(s,k){P(s,20-k,'2026-12-31')});P('g0',90,'2026-11-30');P('g1',90,'2027-01-01');
 var K=gaCalc(c,'2026-12'),exp=gpOf('Aralık D').g.map(function(g){return r2(g.reduce(function(a,s){return a+S.pts.filter(function(p){return p.sid===s&&p.date.slice(0,7)==='2026-12'}).reduce(function(x,p){return x+p.v},0)},0)/g.length)});
 ok('Aralık ortalamaları yalnız Aralık puanından',JSON.stringify(K.R.map(function(x){return x.a}))===JSON.stringify(exp),JSON.stringify([K.R,exp]));ok('kazanan en yüksek ortalama',exp[K.win[0]]===Math.max.apply(null,exp));
 ok('Aralık 2026 varsayılanı lig puanı',gaMode(c,'2026-12')==='l');ok('denemesiz ay lig',gaMode(c,'2027-01')==='l');
 var e3=ex('Mart D','2027-03-10');ok('denemeli ay deneme',gaMode(c,'2027-03')==='d');S.exams.pop();
 gaClose(c,'2026-12');var o=gpOf('ay-2027-01');var T4=c.students.map(function(st){return {s:st.id,v:S.pts.filter(function(p){return p.sid===st.id&&p.date.slice(0,7)==='2026-12'}).reduce(function(x,p){return x+p.v},0)}}).sort(function(a,b){return b.v-a.v}).slice(0,4).map(function(x){return x.s}).sort().join();ok('başkanlar Aralık ilk 4',o.ld.slice().sort().join()===T4,o.ld+' / '+T4);ok('herkes bir grupta',[].concat.apply([],o.g).sort().join()===c.students.map(function(x){return x.id}).sort().join());
 ok('büyüklükler ±1',Math.max.apply(null,o.g.map(function(g){return g.length}))-Math.min.apply(null,o.g.map(function(g){return g.length}))<=1);ok('kız erkek dengeli',gpStat(c,gaE(c,'2027-01'),o).every(function(x){return Math.abs(x.k-x.e)<=1}),JSON.stringify(gpStat(c,gaE(c,'2027-01'),o)));
 P('g5',50,'2026-12-20');ok('kayıtlı sonuç sonradan değişmez',JSON.stringify(gpOf('ay-2027-01').kz.R)===JSON.stringify(K.R));
 gpMake(c,gpEx(c,'ay-2027-01'),77);ok('yeniden dağıtınca başkan ve sonuç kalır',gpOf('ay-2027-01').ld.join()===o.ld.join()&&!!gpOf('ay-2027-01').kz);
 ok('Ocak yarışı yeni gruplarla',gaCalc(c,'2027-01').eid==='ay-2027-01');ok('Şubat dönem değişse de sayılır',(P('g3',7,'2027-02-10'),gaSc(c,'2027-02').g3===7));ok('gpLast ay grubu',gpLast(c).e.id==='ay-2027-01');
 S.set.exsh=Object.assign({},S.set.exsh,{gc:true});var d=portalData('g21');ok('portal grup',d.gp&&d.gp.ld===1&&/Aralık/.test(d.gp.ex),JSON.stringify(d.gp));
 S.pts=S.pts.filter(function(p){return p.date!=='2026-12-20'&&p.date<'2027'});delete gpS()['ay-2027-01'];UI.gpE=null;UI.gaM=null;UI.tab='guide';UI.rg='grp';render();
}catch(e){ok('beklenmeyen hata',false,e.stack)}return JSON.stringify(R)})()'''
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    os.chdir(ROOT); srv = socketserver.TCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start(); shot = os.environ.get('SHOT')
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await pg.clock.install(time='2026-12-30T20:00:00Z')
            await pg.goto('http://127.0.0.1:%d/_test_index.html?nointro' % srv.server_address[1]); await pg.clock.run_for(4000); await pg.wait_for_timeout(1500); await pg.clock.run_for(2000)
            R = json.loads(await pg.evaluate('(c)=>__ev(c)', A)); ck = lambda n, c, i='': R.append([n, bool(c), str(i)])
            clk = lambda sel: pg.evaluate("(s)=>{var e=document.querySelector(s);if(!e)return false;e.click();return true}", sel)
            async def snap(n):
                if shot: await pg.add_style_tag(content='#wzP{display:none!important}'); await pg.evaluate("()=>{var d=document.elementFromPoint(195,600);while(d&&d.parentElement&&d.parentElement!==document.body)d=d.parentElement;if(d&&/Hoş geldiniz/.test(d.innerText))d.remove()}"); await pg.clock.run_for(1500); await pg.screenshot(path='%s_%s.png' % (shot, n), full_page=True)
            t = await pg.inner_text('#view'); ck('ekranda Aralık yarışı', 'Aralık 2026' in t and 'şu an önde' in t, t[:300]); await snap('1')
            ck('ayı bitir', await clk('[data-a=gpAyEnd]')); m = await pg.inner_text('#mb'); ck('onay penceresi uyarır', 'henüz bitmedi' in m and 'Öğrenci 22' in m, m); await snap('2')
            await clk('[data-a=gpAyOk]'); t = await pg.inner_text('#view'); ck('sonuç kaydedildi', 'Ay sonucu kaydedildi' in t and 'Ocak 2027' in t, t[:300]); await snap('3')
            await clk('[data-a=gpAyUndo]'); ck('geri açılır', await pg.evaluate("()=>__ev(\"!gpS()['ay-2027-01']\")"))
            await clk('[data-a=gpAyO][data-v=d]'); ck('denemeye çevrilir', 'sonucuna göre belirlenir' in await pg.inner_text('#view'))
            await pg.evaluate("()=>__ev(\"S.exams=S.exams.filter(function(e){return e.cid!=='gc'});rgS().grp={};renderView()\")")
            ck('denemesiz sınıf grup kurar', await clk('[data-a=gpAyNew]') and await pg.evaluate("()=>__ev(\"!!gpS()['ay-2026-12']\")"))
            await b.close()
    finally: srv.shutdown(); os.remove(TMP)
    for n, k, i in R: print(('✓ ' if k else '✗ ') + n + ('' if k else '  · ' + i))
    if errs: print('Sayfa hataları:', errs[:5])
    sys.exit(1 if errs or any(not r[1] for r in R) else 0)
asyncio.run(main())
