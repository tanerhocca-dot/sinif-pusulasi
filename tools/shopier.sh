#!/bin/bash
# Sınıf Pusulası · Shopier sipariş bildirimi işlevini (shopier-osb) yayınlar (Google Cloud Shell'de çalıştırın)
# Çıktının sonundaki adresi Shopier › Otomatik Sipariş Bildirimi sayfasına yazın.
P=sinif-pusulasi
gcloud config set project $P >/dev/null 2>&1
PN=$(gcloud projects describe $P --format='value(projectNumber)')
L=$(gcloud firestore databases describe --database='(default)' --format='value(locationId)' 2>/dev/null)
case "$L" in eur3|"") R=europe-west1 ;; nam5) R=us-central1 ;; nam7) R=us-east4 ;; *) R=$L ;; esac
SA=$PN-compute@developer.gserviceaccount.com
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --quiet
rm -rf ~/sp-fn && git clone -q --depth 1 https://github.com/tanerhocca-dot/sinif-pusulasi.git ~/sp-fn
cd ~/sp-fn/functions || exit 1
dep() { gcloud functions deploy shopier-osb --gen2 --runtime=nodejs22 --region=$R --source=. --entry-point=shopierOsb \
    --trigger-http --allow-unauthenticated --memory=256Mi --max-instances=3 --timeout=30s --service-account=$SA --quiet; }
echo "▶ shopier-osb kuruluyor (2-4 dk)…"
if dep || { echo "⏳ 60 sn sonra tekrar…"; sleep 60; dep; }; then
  echo "▶ Firestore kuralları yayınlanıyor…"; bash ~/sp-fn/tools/kurallar.sh
  echo ""; echo "✅ Hazır. Shopier'e yazılacak bildirim adresi:"; echo "   https://$R-$P.cloudfunctions.net/shopier-osb"
else echo "❌ shopier-osb kurulamadı (yukarıdaki son satırları gönderin)"; fi
