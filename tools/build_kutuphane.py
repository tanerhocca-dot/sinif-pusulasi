#!/usr/bin/env python3
"""Pusula Kütüphanesi sayfasını (kutuphane.html) üretir.
Salon çekirdeği BireBir öğrenci sayfasından (birebir.html) alınır, Sınıf Pusulası'na uyarlanır.
BireBir'deki salon değişirse bu betik yeniden çalıştırılır: python3 tools/build_kutuphane.py"""
from pathlib import Path
import re, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
# BireBir öğrenci sayfası 10 Aralık 2026'dan beri ayrı depoda (tanerhocca-dot/birebir); kaynak oradan okunur.
import os
_bb = Path(os.environ.get('BBSRC') or (R.parent / 'birebir' / 'birebir.html'))
src = _bb.read_text(encoding='utf-8')
if 'BIREBIR-YONLENDIRME' in src or 'BireBir Kütüphanesi · ortak çekirdek' not in src:
    raise SystemExit('Kaynak birebir.html bulunamadı: birebir deposunu ../birebir olarak klonla ya da BBSRC=<yol> ver')
a = src.index('/* ===== BireBir Kütüphanesi · ortak çekirdek')
b = src.index("\n(function(){\n'use strict';", a)
c = src.index('/* ===== BireBir Kütüphanesi · öğrenci sayfası ===== */')
d = src.index('/* açılış örtüsü ve titremesiz yenileme */', c)
ogr = src[c:d]
# BireBir'in görev kartı kutlaması (addE/stThumb) salonla ilgili değil: buraya alınmaz, yoksa sayfada hata verir
k = ogr.find('/* görev "Yaptım" olunca')
if k >= 0: ogr = ogr[:k]
core = src[a:b] + '\n' + ogr
REP = [
  ("BireBir Kütüphanesi: kitap rafları", "Pusula Kütüphanesi: kitap rafları"),
  ('BireBir Kütüphanesi', 'Pusula Kütüphanesi'),
  ("<img src=\"icons/birebir-128.png\"", "<img src=\"icons/icon-192.png\""),
  ('KOÇTAN DUYURU', 'ÖĞRETMENDEN DUYURU'), ('KOÇTAN ÖZEL MESAJ', 'ÖĞRETMENDEN MESAJ'),
  ('Koçun şu an salonu izliyor', 'Öğretmenin şu an salonu izliyor'), ("'Koçun'", "'Öğretmenin'"),
  ("if(li==='koc')return 'Koç'", "if(li==='koc')return 'Öğretmen'"),
  ('koçun duyuru ve mesaj gönderebilir', 'öğretmenin duyuru gönderebilir'),
  ('Koçun', 'Öğretmenin'), ('koçun', 'öğretmenin'),
]
for x, y in REP: core = core.replace(x, y)
core = core.replace('kutup/salon4-s.webp', 'kutup/salon-pk-s.webp').replace('kutup/salon4.webp', 'kutup/salon-pk.webp')
page = (R / 'tools' / 'kutuphane_shell.html').read_text(encoding='utf-8').replace('/*@@CORE@@*/', core)
(R / 'kutuphane.html').write_text(page, encoding='utf-8')
print('kutuphane.html', len(page))
