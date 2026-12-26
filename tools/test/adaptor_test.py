#!/usr/bin/env python3
"""Sınıf Pusulası · çoklu cihaz eşitleme testi, GERÇEK bulut adaptörüyle (tools/src/cloud.js) ve sahte Firestore ile (tools/test/mock).
Önce paketleyin (depo kökünden):
  npx esbuild tools/src/cloud.js --bundle --format=iife --target=es2020 --alias:firebase/app=./tools/test/mock/app.js \\
    --alias:firebase/auth=./tools/test/mock/auth.js --alias:firebase/firestore=./tools/test/mock/firestore.js --outfile=/tmp/cloud_mock.js
Sonra: python3 tools/test/adaptor_test.py
İki ayrı tarayıcı bağlamı = iki cihaz. Bulut, bu betiğin belleğindeki bir sözlüktür.
Kullanım:  python3 tools/test/esitleme_test.py   (depo kökünden)"""
import asyncio, http.server, os, socketserver, sys, threading, json
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TMP = os.path.join(ROOT, '_test_sync2.html')
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
hook = 'load().then(function(){window.SPIntroDone'
assert hook in s
open(TMP, 'w', encoding='utf-8').write(s.replace(hook, 'window.__ev=function(s){return eval(s)};(function(){var rc=window.claude;window.claude={use:async function(n){if(n==="user")return {id:async function(){return "u1"}};return rc.use(n)}}})();' + hook, 1))

SRV = {}
RED = []      # 'koleksiyon/belge' -> dict
CFG = {'delay': 0, 'down': False}

FAKE = r'''(function(){
  window.__fake={use:async function(n){
    if(n==='user')return {id:async function(){return 'u1'}};
    if(n==='downloads')return {save:async function(){}};
    if(n!=='db')return null;
    return {collection:function(path){return {
      doc:function(id){var k=path+'/'+id;return {
        get:async function(){var r=JSON.parse(await window.srvGet(k));if(r&&r.__err)throw new Error('unavailable');return {id:id,exists:r!==null,data:function(){return r}}},
        set:async function(o){var r=await window.srvSet(k,JSON.stringify(o));if(r==='err')throw new Error('unavailable')},
        delete:async function(){await window.srvSet(k,'null')}}},
      get:async function(){return {docs:[]}}}}}}};
})();'''

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)

async def srv_get(k):
    if CFG['down']: return json.dumps({'__err': 1})
    if CFG['delay']: await asyncio.sleep(CFG['delay'])
    return json.dumps(SRV.get(k))
async def srv_set(k, v):
    if CFG['down']: return 'err'
    if CFG['delay']: await asyncio.sleep(CFG['delay'])
    v = json.loads(v)
    if v is None: SRV.pop(k, None)
    else: SRV[k] = v
    return 'ok'

def kural(ops):
    for k, v in ops:  # güvenlik kuralının eşi: ana veri yalnız pv == buluttaki v ise yazılır
        if k.endswith('/main') and v is not None:
            cur = SRV.get(k)
            if v.get('fv', 0) < 2 or (cur is not None and v.get('pv', '') != cur.get('v', '')):
                RED.append(k); raise Exception('permission-denied')

async def srv_batch(js):
    if CFG['down']: raise Exception('down')
    if CFG['delay']: await asyncio.sleep(CFG['delay'])
    ops = json.loads(js)
    kural(ops)
    for k, v in ops:
        if v is None: SRV.pop(k, None)
        else: SRV[k] = v
    return 'ok'

async def srv_tx(js):
    if CFG['down']: raise Exception('down')
    if CFG['delay']: await asyncio.sleep(CFG['delay'])
    seen, ops = json.loads(js)
    if any(SRV.get(k) != v for k, v in seen): return 'conflict'
    kural(ops)
    for k, v in ops: SRV[k] = v
    return 'ok'

async def device(br, port, block_ls=False):
    ctx = await br.new_context(viewport={'width': 1100, 'height': 900}, service_workers='block')
    await ctx.expose_function('srvGet', srv_get); await ctx.expose_function('srvSet', srv_set); await ctx.expose_function('srvBatch', srv_batch); await ctx.expose_function('srvTx', srv_tx)
    await ctx.add_init_script("try{localStorage.setItem('sp-acct','u1');localStorage.setItem('sp-ok','u1')}catch(e){}")
    await ctx.add_init_script(FAKE)
    if block_ls:  # iPhone/iPad: localStorage dolu → ana veri yazılamaz
        await ctx.add_init_script("(function(){var o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='ogrenci-takip-v1'){var e=new Error('QuotaExceededError');e.name='QuotaExceededError';throw e}return o.apply(this,arguments)}})();")
    pg = await ctx.new_page()
    await pg.route('**/*', lambda r: r.abort() if ('googleapis' in r.request.url or 'gstatic' in r.request.url or 'firebase' in r.request.url) and 'localhost' not in r.request.url else r.continue_())
    # cloud.js (Firebase) yüklenmez: bulut tamamen sahte; hesap yokken yerel veriyi silen açılış kodu da devre dışı kalır
    await pg.route('**/cloud.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=open('/tmp/cloud_mock.js',encoding='utf-8').read()))
    await pg.goto(f'http://localhost:{port}/_test_sync2.html?nointro'); await pg.wait_for_timeout(3500)
    return ctx, pg

async def ev(pg, code): return await pg.evaluate('(c)=>__ev(c)', code)
NAMES = "JSON.stringify(S.classes.map(function(c){return c.name}).sort())"

async def main():
    httpd = socketserver.TCPServer(('127.0.0.1', 0), Q); port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    R = []
    def ok(n, c, info=''): R.append((n, bool(c), str(info)))
    try:
        async with async_playwright() as p:
            br = await p.chromium.launch()
            cA, A = await device(br, port); cB, B = await device(br, port)
            ok('iki cihaz buluta bağlandı', await ev(A, 'CLOUDOK&&!!ref') and await ev(B, 'CLOUDOK&&!!ref'))
            await ev(A, "S.zz_dolgu='x'.repeat(1000000);save();1"); await A.wait_for_timeout(2000); await ev(B, 'cloudFresh()'); await B.wait_for_timeout(500)
            print('parçalar:', sorted(k.split('/')[-1] for k in SRV if 'main' in k))
            # T1: iki cihaz ayrı sınıf ekler
            await ev(A, "S.classes.push({id:'cA',name:'T-A',students:[]});save();1"); await A.wait_for_timeout(1500)
            await ev(B, "S.classes.push({id:'cB',name:'T-B',students:[]});save();1"); await B.wait_for_timeout(1500)
            await ev(A, "cloudFresh()"); await A.wait_for_timeout(300)
            a = await ev(A, NAMES); b = await ev(B, NAMES)
            ok('T1 iki cihazın eklediği sınıflar birleşir', 'T-A' in a and 'T-B' in a and 'T-A' in b and 'T-B' in b, a + ' / ' + b)
            # T2: yazma sürerken yapılan değişiklik kaybolmaz (taban = yazılan veri)
            CFG['delay'] = 0.5
            await ev(A, "S.classes.push({id:'c1',name:'T-1',students:[]});save();1"); await A.wait_for_timeout(900)   # yazma yolda
            await ev(A, "S.classes.push({id:'c2',name:'T-2',students:[]});save();1")                                  # yazma bitmeden yeni değişiklik
            await A.wait_for_timeout(2500)
            await ev(B, "S.classes.push({id:'c3',name:'T-3',students:[]});save();1"); await B.wait_for_timeout(4000)
            await ev(A, "cloudFresh()"); await A.wait_for_timeout(1500); await A.wait_for_timeout(3000)
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(1500)
            CFG['delay'] = 0
            # çakışan yazım yeniden denendiği için gecikmeli ağda B daha geç biter; son durum karşılaştırılır
            await A.wait_for_timeout(2500); await ev(A, "cloudFresh()"); await ev(B, "cloudFresh()"); await A.wait_for_timeout(500)
            a = await ev(A, NAMES); b = await ev(B, NAMES)
            ok('T2 yazma sırasında yapılan değişiklik korunur', all(x in a and x in b for x in ['T-1', 'T-2', 'T-3']), a + ' / ' + b)
            # T3: silme diğer cihaza yansır, geri gelmez
            await ev(A, "S.classes=S.classes.filter(function(c){return c.id!=='c1'});save();1"); await A.wait_for_timeout(1500)
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(500)
            await ev(B, "S.classes.push({id:'c4',name:'T-4',students:[]});save();1"); await B.wait_for_timeout(1500)
            await ev(A, "cloudFresh()"); await A.wait_for_timeout(500)
            a = await ev(A, NAMES); b = await ev(B, NAMES)
            ok('T3 silinen sınıf geri gelmez', 'T-1' not in a and 'T-1' not in b and 'T-4' in a, a + ' / ' + b)
            # T4: bulut yokken yazma ertelenir, bağlantı gelince kendiliğinden gider
            CFG['down'] = True
            await ev(A, "S.classes.push({id:'c5',name:'T-5',students:[]});save();1"); await A.wait_for_timeout(2500)
            CFG['down'] = False
            await ev(A, "clearTimeout(CWRT);cloudWrite()"); await A.wait_for_timeout(1500)
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(500)
            ok('T4 bağlantı gelince bekleyen kayıt gider', 'T-5' in await ev(B, NAMES))
            # T4b: iki cihaz AYNI ANDA birebir öğrencisi ekler: ikisi de kalır
            await asyncio.gather(ev(A, "S.bb=S.bb||{};S.bb.st=(S.bb.st||[]).concat([{id:'bA',name:'bA'}]);save();1"), ev(B, "S.bb=S.bb||{};S.bb.st=(S.bb.st||[]).concat([{id:'bB',name:'bB'}]);save();1"))
            await A.wait_for_timeout(5000); await ev(A, "cloudFresh()"); await ev(B, "cloudFresh()"); await A.wait_for_timeout(800)
            a = await ev(A, "JSON.stringify(S.bb.st.map(function(x){return x.id}))"); b = await ev(B, "JSON.stringify(S.bb.st.map(function(x){return x.id}))")
            ok('T4b aynı anda eklenen birebir öğrencileri korunur', all(x in a and x in b for x in ['bA', 'bB']), a + ' / ' + b)
            # T11: en son veriyi okumamış cihazın yazması sunucuda reddedilir; okuyup birleştirince geçer
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(500)
            await ev(A, "S.classes.push({id:'c11',name:'T-11',students:[]});save();1"); await A.wait_for_timeout(1500)
            r11 = await ev(B, "S.zz_kor='x'.repeat(500000),ref.set({data:JSON.stringify(S)}).then(function(){return 'yazdı'},function(e){return 'red'})")
            ok('T11 bayat cihazın kör yazması reddedilir', r11 == 'red', r11)
            await ev(B, "save();1"); await B.wait_for_timeout(2500); await ev(A, "cloudFresh()"); await A.wait_for_timeout(500)
            ok('T11 okuyup birleştirince yazılır, diğer cihazın kaydı durur', 'T-11' in await ev(B, NAMES) and 'T-11' in await ev(A, NAMES))
            # T5: cihazlar arası kilit
            la = await ev(A, "devLease('t5',600000)"); lb = await ev(B, "devLease('t5',600000)")
            ok('T5 kilidi yalnız bir cihaz alır', la is True and lb is False, f'{la}/{lb}')
            await ev(A, "devRelease('t5');1"); await A.wait_for_timeout(300)
            ok('T5 bırakılan kilidi diğer cihaz alır', await ev(B, "devLease('t5',600000)") is True)
            # T6: arka plan işleri bulut birleşmeden çalışmaz
            ok('T6 bgOk bulut hazırken açık', await ev(A, 'bgOk()') is True)
            # T8: taban kaybolmuş + bayat ama temiz cihaz: bulut aynen alınır (bayat değer yeni değeri ezmez, silinen geri gelmez)
            await ev(A, "S.set.teacher='ESKI';save();1"); await A.wait_for_timeout(1500)
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(600)
            await B.evaluate("new Promise(function(res){var q=indexedDB.open('sp-sync',1);q.onsuccess=function(){var tx=q.result.transaction('kv','readwrite');tx.objectStore('kv').delete('base');tx.oncomplete=res}})")
            pB = B.url
            await B.goto('about:blank')                       # B kapalı
            await ev(A, "S.set.teacher='YENI';S.classes=S.classes.filter(function(c){return c.id!=='c4'});save();1"); await A.wait_for_timeout(1500)
            await B.goto(pB); await B.wait_for_timeout(5000)  # B yeniden açılır (taban yok, yereli bayat)
            tb = await ev(B, "S.set.teacher+'|'+JSON.stringify(S.classes.map(function(c){return c.id}))"); await B.wait_for_timeout(1500)
            ta = ''.join(v.get('t','') for k,v in sorted(SRV.items()) if 'main__' in k and (SRV.get('data/users/u1/main') or {}).get('v','') in k)
            ok('T8 bayat temiz cihaz bulutu aynen alır', tb.startswith('YENI|') and '"c4"' not in tb and '"teacher":"YENI"' in ta, tb)
            # T9: kapanmadan önce buluta gidememiş değişiklik (kirli) açılışta korunur ve gönderilir
            CFG['down'] = True
            await ev(B, "S.classes.push({id:'c9',name:'T-9',students:[]});save();1"); await B.wait_for_timeout(1200)
            await B.goto('about:blank'); CFG['down'] = False
            await ev(A, "S.set.teacher='YENI2';save();1"); await A.wait_for_timeout(1500)
            await B.goto(pB); await B.wait_for_timeout(6000)
            tb = await ev(B, "S.set.teacher+'|'+JSON.stringify(S.classes.map(function(c){return c.id}))")
            ta = ''.join(v.get('t','') for k,v in sorted(SRV.items()) if 'main__' in k and (SRV.get('data/users/u1/main') or {}).get('v','') in k)
            ok('T9 gönderilmemiş değişiklik korunur, diğer cihazınki de', tb.startswith('YENI2|') and '"c9"' in tb and '"id":"c9"' in ta, tb)
            # T12: taban yeni, yerel veri eski (ikisi ayrı anlara ait): eski cihaz buluttaki kayıtları SİLEMEZ (27 Aralık iPad olayı)
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(600)
            eski = await B.evaluate("localStorage.getItem('ogrenci-takip-v1')")
            await ev(A, "S.classes.push({id:'c12',name:'T-12',students:[]});save();1"); await A.wait_for_timeout(1500)
            await ev(B, "cloudFresh()"); await B.wait_for_timeout(800)          # B'nin tabanı artık T-12'yi içerir
            await B.goto('about:blank'); await B.goto(pB.replace('_test_sync', '_bos_yok') if False else pB.split('?')[0].rsplit('/',1)[0] + '/manifest.webmanifest')
            await B.evaluate("""(js)=>new Promise(function(res){localStorage.setItem('ogrenci-takip-v1',js);localStorage.setItem('sp-bw','eski-damga');localStorage.setItem('sp-dirty','1');localStorage.setItem('sp-lst',String(Date.now()));
              var q=indexedDB.open('sp-sync',1);q.onsuccess=function(){var tx=q.result.transaction('kv','readwrite');tx.objectStore('kv').put({t:1,js:js,bw:'eski-damga'},'state');tx.objectStore('kv').put(1,'dirty');tx.oncomplete=res}})""", eski)
            await B.goto(pB); await B.wait_for_timeout(6000)
            await ev(A, "cloudFresh()"); await A.wait_for_timeout(600)
            a = await ev(A, NAMES); b = await ev(B, NAMES)
            ok('T12 tabanı yerelinden yeni olan cihaz bulut kaydını silemez', 'T-12' in a and 'T-12' in b, a + ' / ' + b)
            await cA.close(); await cB.close()
            # T7: localStorage dolu (iPhone/iPad) + bulut yok: değişiklik IndexedDB'den geri gelir
            cC, C = await device(br, port, block_ls=True)
            CFG['down'] = True
            await ev(C, "S.classes.push({id:'c7',name:'T-7',students:[]});save();1"); await C.wait_for_timeout(1200)
            ls = await C.evaluate("(localStorage.getItem('ogrenci-takip-v1')||'').indexOf('T-7')>=0")
            await C.reload(); await C.wait_for_timeout(9000)
            c = await ev(C, NAMES)
            ok('T7 localStorage yazılamasa da yerel kopya korunur', (not ls) and 'T-7' in c, c)
            ok('T7 bulut yokken arka plan işleri kapalı', await ev(C, 'bgOk()') is False)
            CFG['down'] = False
            await ev(C, "cloudPull()"); await C.wait_for_timeout(2500)
            await ev(C, "save();1"); await C.wait_for_timeout(2000)
            main_doc = SRV.get('data/users/u1/main') or {}
            ok('T7 bağlantı gelince buluta yazılır', 'T-7' in json.dumps(SRV), list(main_doc.keys()))
            await br.close()
    finally:
        httpd.shutdown()
        try: os.remove(TMP)
        except OSError: pass
    print('kuralın reddettiği yazma:', len(RED))
    bad = [r for r in R if not r[1]]
    for n, c, i in R: print(('✓ ' if c else '✗ ') + n + ('' if c else '  → ' + i[:300]))
    print(f'\n{len(R) - len(bad)}/{len(R)} geçti'); sys.exit(1 if bad else 0)

asyncio.run(main())
