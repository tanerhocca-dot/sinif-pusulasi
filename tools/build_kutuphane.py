#!/usr/bin/env python3
"""Pusula Kütüphanesi sayfasını (kutuphane.html) üretir: tools/kutuphane_shell.html + tools/src/kutup_core.js
Salon çekirdeği 30 Aralık 2026'ya kadar BireBir'in birebir.html dosyasından alınırdı. BireBir'in salonu 27 Aralık'ta ayrıldı
(kendi süre kaydı ve avatar ekranı), oradan alınınca sayfa açılmıyordu; çekirdek artık bu depoda durur ve burada düzenlenir."""
from pathlib import Path
R = Path(__file__).resolve().parent.parent
core = (R / 'tools' / 'src' / 'kutup_core.js').read_text(encoding='utf-8')
page = (R / 'tools' / 'kutuphane_shell.html').read_text(encoding='utf-8')
assert page.count('/*@@CORE@@*/') == 1
page = page.replace('/*@@CORE@@*/', core)
(R / 'kutuphane.html').write_text(page, encoding='utf-8')
print('kutuphane.html', len(page))
