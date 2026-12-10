#!/usr/bin/env python3
"""Pusula Kütüphanesi sayfasını (kutuphane.html) üretir.
Salon çekirdeği BireBir öğrenci sayfasından (birebir.html) alınır, Sınıf Pusulası'na uyarlanır.
BireBir'deki salon değişirse bu betik yeniden çalıştırılır: python3 tools/build_kutuphane.py"""
import re, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
src = (R / 'birebir.html').read_text(encoding='utf-8')
a = src.index('/* ===== BireBir Kütüphanesi · ortak çekirdek')
b = src.index("\n(function(){\n'use strict';", a)
c = src.index('/* ===== BireBir Kütüphanesi · öğrenci sayfası ===== */')
d = src.index('/* açılış örtüsü ve titremesiz yenileme */', c)
core = src[a:b] + '\n' + src[c:d]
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
