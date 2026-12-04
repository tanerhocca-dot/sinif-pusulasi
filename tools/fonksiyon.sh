#!/bin/bash
# Sınıf Pusulası · anlık bildirim işlevlerini yayınlar (Google Cloud Shell'de çalıştırın)
# Kullanım: curl -fsSL https://raw.githubusercontent.com/tanerhocca-dot/sinif-pusulasi/main/tools/fonksiyon.sh | bash
set -e
P=sinif-pusulasi
gcloud config set project $P >/dev/null 2>&1
echo "▶ Proje: $P"
L=$(gcloud firestore databases describe --database='(default)' --format='value(locationId)' 2>/dev/null || true)
case "$L" in
  eur3|"") R=europe-west1 ;;
  nam5) R=us-central1 ;;
  nam7) R=us-east4 ;;
  *) R=$L ;;
esac
echo "▶ Veritabanı konumu: ${L:-bilinmiyor} → işlev bölgesi: $R"
rm -rf ~/sp-fn && git clone -q --depth 1 https://github.com/tanerhocca-dot/sinif-pusulasi.git ~/sp-fn
cd ~/sp-fn/functions && echo "REGION=$R" > .env && npm ci --no-audit --no-fund --silent
cd ~/sp-fn
FB="npx -y firebase-tools@latest"
dep() { $FB deploy --only functions --project $P --non-interactive --force; }
if ! dep; then
  echo "⏳ İlk kurulumda Google'ın izinleri yerleşmesi birkaç dakika sürebilir. 90 saniye sonra tekrar deneniyor…"
  sleep 90
  if ! dep; then
    echo "🔑 Firebase girişi gerekiyor olabilir. Aşağıdaki bağlantıyı açıp kodu yapıştırın:"
    $FB login --no-localhost && dep
  fi
fi
echo "✅ Anlık bildirimler yayında"
