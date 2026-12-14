# TaskFlow API — Test Senaryoları

Bu doküman, API'nin nasıl test edildiğini ve beklenen sonuçları listeler.
Testler iki yolla yapılmıştır:

1. **Postman koleksiyonu** (`postman/TaskFlow.postman_collection.json`): 28 istek, 85 otomatik kontrol
2. **Otomatik testler** (`tests/`, `npm test`): 72 test

**Test ortamı:** Node.js 22, Express 5.3, Postman / Newman 6, Windows / macOS / Linux

---

## A. Postman Test Senaryoları

Ön koşul: `npm run seed` ile veri sıfırlanmış, `npm start` ile sunucu çalışıyor.

### 02 - Görev CRUD (Zorunlu)

| # | Senaryo | İstek | Gönderilen veri | Beklenen sonuç | Sonuç |
|---|---|---|---|---|:---:|
| C1 | Görev ekleme | `POST /tasks` | title, description, priority=high, assignee=Musa, project, dueDate | `201`, görev ID'si döner, `status=pending`, `Location` başlığı var; ID `taskId` değişkenine kaydedilir | ✅ |
| C2 | Görev listeleme | `GET /tasks` | — | `200`, `data` dizi, `count = data.length`, yeni görev listede | ✅ |
| C3 | Görev detayı | `GET /tasks/{{taskId}}` | — | `200`, doğru ID, tüm alanlar mevcut | ✅ |
| C4 | Görev güncelleme (PUT) | `PUT /tasks/{{taskId}}` | yeni title, assignee=Zeynep, status=in-progress | `200`, alanlar güncellendi, `updatedAt ≥ createdAt` | ✅ |
| C5 | Durum güncelleme (PATCH) | `PATCH /tasks/{{taskId}}` | `{ "status": "completed" }` | `200`, durum `completed`, diğer alanlar korundu | ✅ |
| C6 | Görev silme | `DELETE /tasks/{{taskId}}` | — | `200`, silinen görev döner, mesaj "Görev başarıyla silindi." | ✅ |
| C7 | Silme doğrulaması | `GET /tasks/{{taskId}}` | — | `404`, `success=false` | ✅ |

### 03 - Hata Senaryoları (Validation)

| # | Senaryo | İstek | Gönderilen veri | Beklenen sonuç | Sonuç |
|---|---|---|---|---|:---:|
| H1 | Zorunlu alanlar eksik | `POST /tasks` | sadece description | `400`, hatalı alanlar: title, assignee | ✅ |
| H2 | Geçersiz değerler | `POST /tasks` | title="ab", priority=urgent, status=done, dueDate=2026-02-30 | `400`, hatalı alanlar: title, priority, status, dueDate | ✅ |
| H3 | Sistem/bilinmeyen alan | `POST /tasks` | id=100, color=red | `400`, hatalı alanlar: id, color | ✅ |
| H4 | Boş PATCH gövdesi | `PATCH /tasks/1` | `{}` | `400`, "en az bir alan" mesajı | ✅ |
| H5 | Bozuk JSON | `POST /tasks` | kapanmayan tırnak | `400`, "Geçersiz JSON" mesajı | ✅ |
| H6 | Geçersiz ID | `GET /tasks/abc` | — | `400` | ✅ |
| H7 | Olmayan görev | `GET /tasks/99999` | — | `404` | ✅ |
| H8 | Tanımsız endpoint | `GET /projects` | — | `404` | ✅ |
| H9 | Desteklenmeyen metot | `DELETE /tasks` | — | `405`, `Allow: GET, POST` | ✅ |

### 04 - Filtreleme, Arama, Sayfalama, Sıralama

| # | Senaryo | İstek | Beklenen sonuç | Sonuç |
|---|---|---|---|:---:|
| F1 | Duruma göre filtre | `GET /tasks?status=completed` | Tüm görevler `completed` | ✅ |
| F2 | Önceliğe göre filtre | `GET /tasks?priority=high` | Tüm görevler `high` | ✅ |
| F3 | Arama | `GET /tasks/search?keyword=backend` | En az 1 sonuç, hepsi "backend" içeriyor | ✅ |
| F4 | Çalışana göre | `GET /tasks/assignee/musa` | Tüm görevler Musa'ya ait | ✅ |
| F5 | Sayfalama | `GET /tasks?page=1&limit=3` | En fazla 3 kayıt, `pagination` bilgisi | ✅ |
| F6 | Sıralama | `GET /tasks?sort=-createdAt` | `createdAt` azalan sırada | ✅ |
| F7 | Birleşik sorgu | `GET /tasks?status=pending&sort=-priority&page=1&limit=5` | Tüm görevler `pending` | ✅ |

### 05 - Raporlar ve 01 - Genel

| # | Senaryo | İstek | Beklenen sonuç | Sonuç |
|---|---|---|---|:---:|
| R1 | Tamamlanan sayısı | `GET /reports/completed` | `count` sayı ve liste uzunluğuna eşit | ✅ |
| R2 | Bekleyen sayısı | `GET /reports/pending` | `count` sayı | ✅ |
| R3 | Genel özet | `GET /reports/summary` | Özet alanları var, durum toplamı = toplam görev | ✅ |
| G1 | API bilgisi | `GET /` | `200`, endpoint listesi | ✅ |
| G2 | Sağlık kontrolü | `GET /health` | `200`, `status=ok` | ✅ |

**Postman / Newman çalıştırma sonucu**

```
┌─────────────────────────┬─────────────────┬─────────────────┐
│                         │        executed │          failed │
├─────────────────────────┼─────────────────┼─────────────────┤
│                requests │              28 │               0 │
│            test-scripts │              28 │               0 │
│              assertions │              85 │               0 │
└─────────────────────────┴─────────────────┴─────────────────┘
```

Koleksiyon kendi oluşturduğu görevi sonunda sildiği için arka arkaya birçok kez çalıştırılabilir.

---

## B. Otomatik Testler (`npm test`)

Node.js'in yerleşik `node:test` modülüyle yazılmıştır. Her test dosyası geçici bir veri dosyası ve rastgele bir port kullanır, gerçek veriye dokunmaz.

| Dosya | Test grubu | Test sayısı |
|---|---|:---:|
| `tests/tasks.test.js` | Genel endpointler (/, /health, 404, 405) | 4 |
| | CRUD akışı (ekleme, varsayılanlar, detay, PUT, PATCH, silme, ID'nin tekrar verilmemesi) | 10 |
| | Bulunamayan ve geçersiz ID (GET/PUT/PATCH/DELETE 404, abc/0/-1/1.5 → 400) | 8 |
| | Validation middleware (zorunlu alan, uzunluk, enum, tip, tarih, sistem alanları, bozuk JSON, Content-Type) | 14 |
| | Logger middleware (log satırı biçimi, hatalı isteklerin loglanması) | 2 |
| | CORS | 1 |
| `tests/query.test.js` | Filtreleme | 6 |
| | Arama | 4 |
| | Çalışan bazlı listeleme | 4 |
| | Sayfalama | 5 |
| | Sıralama | 6 |
| `tests/reports.test.js` | Rapor endpointleri | 5 |
| | Rapor servisi birim testleri | 3 |
| **Toplam** | | **72** |

**Sonuç**

```
# tests 72
# pass 72
# fail 0
```

---

## C. Logger Kontrolü

Postman koleksiyonunun CRUD klasörü çalıştırılırken `logs/requests.log` dosyasına yazılan gerçek satırlar:

```
[2026-12-13T12:10:24.747Z] POST /tasks 201 - 6.1 ms
[2026-12-13T12:10:24.771Z] GET /tasks 200 - 0.8 ms
[2026-12-13T12:10:24.788Z] GET /tasks/9 200 - 0.7 ms
[2026-12-13T12:10:24.803Z] PUT /tasks/9 200 - 1.7 ms
[2026-12-13T12:10:24.818Z] PATCH /tasks/9 200 - 1.5 ms
[2026-12-13T12:10:24.830Z] DELETE /tasks/9 200 - 1.2 ms
[2026-12-13T12:10:24.844Z] GET /tasks/9 404 - 0.9 ms
```

Her satır: `[zaman damgası] METOT /endpoint DURUM_KODU - süre ms`
