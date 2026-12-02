#!/usr/bin/env python3
"""Evrak modülünü index.html'e gömer.
Kaynak: tools/src/evrak/*.js (ad sırasıyla) → index.html içinde /*EVRAK*/ ... /*/EVRAK*/ arası.
İşaretler yoksa ana IIFE'deki `load().then(` satırının hemen öncesine eklenir.
Kullanım: python3 tools/build_evrak.py
"""
import glob, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = ''.join(open(p, encoding='utf-8').read().rstrip() + '\n' for p in sorted(glob.glob(os.path.join(root, 'tools/src/evrak/*.js'))))
if '</script' in src.lower():
    sys.exit('kaynakta </script> geçiyor — gömülemez')
ip = os.path.join(root, 'index.html')
h = open(ip, encoding='utf-8').read()
block = '/*EVRAK*/\n' + src + '/*/EVRAK*/\n'
if '/*EVRAK*/' in h:
    h = re.sub(r'/\*EVRAK\*/\n.*?/\*/EVRAK\*/\n', lambda m: block, h, count=1, flags=re.S)
else:
    i = h.index('\nload().then(')
    h = h[:i + 1] + block + h[i + 1:]
open(ip, 'w', encoding='utf-8').write(h)
print('evrak gömüldü:', len(src), 'karakter')
