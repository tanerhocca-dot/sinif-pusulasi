#!/bin/bash
# Sınıf Pusulası · anlık bildirim işlevlerini yayınlar (Google Cloud Shell'de çalıştırın)
# gcloud ile kurar: Cloud Shell zaten hesabınla açık olduğu için ayrıca giriş bağlantısı gerekmez.
P=sinif-pusulasi
gcloud config set project $P >/dev/null 2>&1
PN=$(gcloud projects describe $P --format='value(projectNumber)')
L=$(gcloud firestore databases describe --database='(default)' --format='value(locationId)' 2>/dev/null)
case "$L" in eur3|"") R=europe-west1 ;; nam5) R=us-central1 ;; nam7) R=us-east4 ;; *) R=$L ;; esac
[ -z "$L" ] && L=eur3
echo "▶ Veritabanı: $L · işlev bölgesi: $R"
echo "▶ Gerekli Google servisleri açılıyor (1-2 dk)…"
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com eventarc.googleapis.com pubsub.googleapis.com cloudscheduler.googleapis.com firestore.googleapis.com --quiet
SA=$PN-compute@developer.gserviceaccount.com
for ROLE in roles/cloudbuild.builds.builder roles/eventarc.eventReceiver roles/run.invoker roles/datastore.user roles/artifactregistry.writer roles/logging.logWriter; do
  gcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=$ROLE --condition=None --quiet >/dev/null 2>&1
done
gcloud projects add-iam-policy-binding $P --member=serviceAccount:service-$PN@gcp-sa-pubsub.iam.gserviceaccount.com --role=roles/iam.serviceAccountTokenCreator --condition=None --quiet >/dev/null 2>&1
rm -rf ~/sp-fn && git clone -q --depth 1 https://github.com/tanerhocca-dot/sinif-pusulasi.git ~/sp-fn
cd ~/sp-fn/functions || exit 1
dep() { # ad, koleksiyon
  gcloud functions deploy $1 --gen2 --runtime=nodejs22 --region=$R --source=. --entry-point=bildirim \
    --memory=256Mi --max-instances=5 --timeout=60s --service-account=$SA \
    --trigger-location=$L --trigger-service-account=$SA \
    --trigger-event-filters="type=google.cloud.firestore.document.v1.written" \
    --trigger-event-filters="database=(default)" \
    --trigger-event-filters-path-pattern="document=$2/{id}" --quiet
}
OK=0
for X in "bildirim-sayfa portal" "bildirim-birebir bbreq" "bildirim-kitap bkreq" "bildirim-plan planreq"; do
  set -- $X
  echo "▶ $1 kuruluyor (2-4 dk)…"
  if dep $1 $2 || { echo "⏳ İzinlerin yerleşmesi bekleniyor, 60 sn sonra tekrar…"; sleep 60; dep $1 $2; }; then OK=$((OK+1)); else echo "❌ $1 kurulamadı (yukarıdaki son satırları gönderin)"; fi
done
[ $OK = 4 ] && echo "✅ Anlık bildirimler yayında" || echo "⚠️ $OK/4 işlev kuruldu"

# zamanlı hatırlatmalar + bekleyen bildirimler: yalnız 15:00–19:55 arası 5 dakikada bir (bildirim penceresi 15:30–20:00)
echo "▶ Zamanlı bildirim işlevi kuruluyor (2-4 dk)…"
gcloud pubsub topics create sp-zaman --quiet >/dev/null 2>&1
zdep() { gcloud functions deploy bildirim-zaman --gen2 --runtime=nodejs22 --region=$R --source=. --entry-point=zamanli \
    --memory=256Mi --max-instances=1 --timeout=120s --service-account=$SA --trigger-topic=sp-zaman --quiet; }
if zdep || { sleep 60; zdep; }; then
  gcloud scheduler jobs delete sp-zaman --location=$R --quiet >/dev/null 2>&1
  if gcloud scheduler jobs create pubsub sp-zaman --location=$R --schedule="*/5 15-19 * * *" --time-zone="Europe/Istanbul" --topic=sp-zaman --message-body=x --quiet >/dev/null; then
    echo "✅ Zamanlı bildirimler yayında (15:00–19:55 arası 5 dakikada bir)"; else echo "❌ Zamanlayıcı kurulamadı (yukarıdaki son satırları gönderin)"; fi
else echo "❌ bildirim-zaman kurulamadı (yukarıdaki son satırları gönderin)"; fi

# Pusula Kütüphanesi özeti: hafta içi 17:00–21:00, hafta sonu 12:00–21:00, dakikada bir (maliyet). 21:00'den sonraki saat yalnız kapanış ve son özet yazımı içindir (kalabalık salonda her cihaz tek belge okur)
echo "▶ Kütüphane özet işlevi kuruluyor (2-4 dk)…"
gcloud pubsub topics create sp-kutup --quiet >/dev/null 2>&1
kdep() { gcloud functions deploy kutup-ozet --gen2 --runtime=nodejs22 --region=$R --source=. --entry-point=kutupOzet \
    --memory=256Mi --max-instances=1 --timeout=50s --service-account=$SA --trigger-topic=sp-kutup --quiet; }
if kdep || { sleep 60; kdep; }; then
  gcloud scheduler jobs delete sp-kutup --location=$R --quiet >/dev/null 2>&1
  if gcloud scheduler jobs create pubsub sp-kutup --location=$R --schedule="* 17-21 * * *" --time-zone="Europe/Istanbul" --topic=sp-kutup --message-body=x --quiet >/dev/null; then
    echo "✅ Kütüphane sayımı yayında (her gün 17:00–21:00)"; else echo "❌ Kütüphane zamanlayıcısı kurulamadı (yukarıdaki son satırları gönderin)"; fi
  gcloud scheduler jobs delete sp-kutup-hs --location=$R --quiet >/dev/null 2>&1
  if gcloud scheduler jobs create pubsub sp-kutup-hs --location=$R --schedule="* 12-16 * * 6,0" --time-zone="Europe/Istanbul" --topic=sp-kutup --message-body=x --quiet >/dev/null; then
    echo "✅ Hafta sonu kütüphane sayımı yayında (cumartesi-pazar 12:00–21:00)"; else echo "❌ Hafta sonu zamanlayıcısı kurulamadı (yukarıdaki son satırları gönderin)"; fi
else echo "❌ kutup-ozet kurulamadı (yukarıdaki son satırları gönderin)"; fi

# Firestore kuralları (kütüphane özeti okuma izni dahil)
echo "▶ Firestore kuralları yayınlanıyor…"
bash ~/sp-fn/tools/kurallar.sh

# Shopier sipariş bildirimi (üyelik satışı)
bash ~/sp-fn/tools/shopier.sh
