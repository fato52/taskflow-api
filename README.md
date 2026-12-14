# TaskFlow API — Görev ve Proje Yönetim Sistemi

Bir yazılım şirketinin ekip içindeki görevleri, projeleri ve çalışan sorumluluklarını takip etmesi için **Node.js** ve **Express.js** ile geliştirilmiş bir **REST API**.

> Node.js ile Backend Programlama Eğitimi · Bitirme Projesi · 2026 · Hazırlayan: Fatih Öztürk

---

## İçindekiler

1. [Özellikler](#özellikler)
2. [Kullanılan Teknolojiler](#kullanılan-teknolojiler)
3. [Kurulum ve Çalıştırma](#kurulum-ve-çalıştırma)
4. [Proje Yapısı](#proje-yapısı)
5. [Veri Modeli](#veri-modeli)
6. [API Endpoint'leri](#api-endpointleri)
7. [Örnek İstek ve Yanıtlar](#örnek-i̇stek-ve-yanıtlar)
8. [Hata Yönetimi](#hata-yönetimi)
9. [Logger Middleware](#logger-middleware)
10. [Test (Postman ve Otomatik Testler)](#test)
11. [Postman Test Ekran Görüntüleri](#postman-test-ekran-görüntüleri)
12. [Dokümantasyon](#dokümantasyon)

---

## Özellikler

### Zorunlu kapsam

| Özellik | Durum | Açıklama |
|---|:---:|---|
| Node.js + Express altyapısı | ✅ | Katmanlı klasör yapısı (routes, controllers, services, middleware) |
| Routing yapısı | ✅ | `express.Router()` ile modüler route dosyaları |
| Görev ekleme | ✅ | `POST /tasks` |
| Görev listeleme | ✅ | `GET /tasks` |
| Görev detayı | ✅ | `GET /tasks/:id` |
| Görev güncelleme | ✅ | `PUT /tasks/:id` (tam) ve `PATCH /tasks/:id` (kısmi) |
| Görev silme | ✅ | `DELETE /tasks/:id` |
| Logger middleware | ✅ | Method, endpoint, zaman damgası, durum kodu ve süre; konsol + `logs/requests.log` |
| Postman testleri | ✅ | Hazır koleksiyon: 28 istek, 85 otomatik kontrol |

### İsteğe bağlı (ileri seviye) kapsam

| Özellik | Durum | Açıklama |
|---|:---:|---|
| Duruma / önceliğe göre filtreleme | ✅ | `GET /tasks?status=completed`, `GET /tasks?priority=high` |
| Görev arama | ✅ | `GET /tasks/search?keyword=backend` (Türkçe karakter duyarsız) |
| Kullanıcı bazlı listeleme | ✅ | `GET /tasks/assignee/musa` |
| Sayfalama | ✅ | `GET /tasks?page=1&limit=10` |
| Sıralama | ✅ | `GET /tasks?sort=createdAt` veya `sort=-createdAt` (azalan) |
| Validation middleware | ✅ | title, description, priority, assignee, status, project, dueDate doğrulaması → `400 Bad Request` |
| Raporlama servisleri | ✅ | `/reports/completed`, `/reports/pending`, `/reports/summary` |
| Kapsamlı dokümantasyon | ✅ | API dokümantasyonu, test senaryoları, kullanım kılavuzu (`docs/`) |
| Ek: Merkezi hata yönetimi, 404/405, CORS, otomatik testler | ✅ | 72 otomatik test (`npm test`) |

---

## Kullanılan Teknolojiler

| Teknoloji | Kullanım amacı |
|---|---|
| **Node.js** (18.11+) | Çalışma ortamı |
| **Express.js 5** | HTTP sunucusu, routing ve middleware |
| **JSON dosyası** (`fs/promises`) | Veri saklama (veritabanı kurulumu gerektirmez) |
| **Postman / Newman** | API testleri |
| **node:test** | Node.js'in yerleşik test aracı ile otomatik testler |

Projede yalnızca **tek bir dış bağımlılık** vardır: `express`.

---

## Kurulum ve Çalıştırma

### 1. Gereksinimler

- [Node.js](https://nodejs.org/) **18.11 veya üzeri** (önerilen: 20 LTS veya 22 LTS)
- npm (Node.js ile birlikte gelir)
- [Postman](https://www.postman.com/downloads/) (API'yi test etmek için)

Kurulu sürümü kontrol etmek için:

```bash
node -v
npm -v
```

### 2. Projeyi indirin

```bash
git clone https://github.com/fato52/taskflow-api.git
cd taskflow-api
```

> Zip olarak indirdiyseniz, zip'i açıp terminalde `taskflow-api` klasörüne girin.

### 3. Bağımlılıkları yükleyin

```bash
npm install
```

### 4. Sunucuyu başlatın

```bash
npm start
```

Terminalde şu çıktıyı görmelisiniz:

```
==============================================
 TaskFlow API çalışıyor
 Adres       : http://localhost:3000
 ...
==============================================
```

Tarayıcıda **http://localhost:3000** adresini açarak API bilgisini ve endpoint listesini görebilirsiniz.

### Diğer komutlar

| Komut | Açıklama |
|---|---|
| `npm start` | Sunucuyu başlatır |
| `npm run dev` | Geliştirme modu: dosya değiştikçe sunucu otomatik yeniden başlar |
| `npm run seed` | Veriyi 8 örnek göreve sıfırlar |
| `npm test` | 72 otomatik testi çalıştırır |
| `npm run test:postman` | Postman koleksiyonunu komut satırından (Newman) çalıştırır — önce `npm start` ile sunucuyu açın |

### Portu değiştirmek

Varsayılan port **3000**'dir. Farklı bir port için:

```bash
# macOS / Linux
PORT=4000 npm start

# Windows PowerShell
$env:PORT=4000; npm start
```

### Veri hakkında

- Görevler `data/tasks.json` dosyasında saklanır. Bu dosya ilk çalıştırmada `data/seed.json` içindeki **8 örnek görevle** otomatik oluşturulur.
- Sunucu kapatılıp açılsa bile veriler kaybolmaz.
- Veriyi başlangıç haline döndürmek için: `npm run seed`

---

## Proje Yapısı

```
taskflow-api/
├── src/
│   ├── server.js                 # Giriş noktası: veriyi yükler, sunucuyu başlatır
│   ├── app.js                    # Express uygulaması ve middleware sırası
│   ├── config/
│   │   └── index.js              # Port, veri ve log dosyası ayarları
│   ├── routes/
│   │   ├── index.js              # Ana router: /, /health, /tasks, /reports
│   │   ├── taskRoutes.js         # /tasks route'ları
│   │   └── reportRoutes.js       # /reports route'ları
│   ├── controllers/
│   │   ├── taskController.js     # Görev CRUD, arama, listeleme işlemleri
│   │   └── reportController.js   # Rapor işlemleri
│   ├── services/
│   │   ├── taskStore.js          # Veri erişim katmanı (JSON dosyası okuma/yazma)
│   │   ├── taskQuery.js          # Filtreleme, arama, sıralama, sayfalama
│   │   └── reportService.js      # İstatistik ve özet hesaplamaları
│   ├── middleware/
│   │   ├── logger.js             # Logger middleware (zorunlu)
│   │   ├── validateTask.js       # Gövde doğrulama (validation) middleware'i
│   │   ├── validateRequest.js    # ID ve sorgu parametresi doğrulama
│   │   ├── errorHandlers.js      # 404, 405 ve merkezi hata yakalayıcı
│   │   └── cors.js               # Tarayıcı erişimi için CORS başlıkları
│   └── utils/
│       ├── AppError.js           # Özel hata sınıfı
│       ├── constants.js          # Durum, öncelik ve limit sabitleri
│       └── text.js               # Türkçe karakter duyarsız metin karşılaştırma
├── data/
│   ├── seed.json                 # Örnek başlangıç verisi
│   └── tasks.json                # Çalışma verisi (otomatik oluşur, git'e eklenmez)
├── logs/
│   └── requests.log              # İstek logları (otomatik oluşur)
├── postman/
│   ├── TaskFlow.postman_collection.json
│   └── TaskFlow.postman_environment.json
├── tests/                        # Otomatik testler (node:test)
├── docs/                         # Proje dokümanları ve ekran görüntüleri
├── scripts/
│   └── seed.js                   # Veriyi sıfırlama betiği
├── package.json
└── README.md
```

**İstek akışı:**

```
İstek → logger → cors → express.json → Router → (doğrulama middleware'i) → Controller → Service → data/tasks.json
                                                                                  ↓
Yanıt ← errorHandler (hata varsa) ←──────────────────────────────────────── JSON yanıt
```

---

## Veri Modeli

**Görev (Task)**

| Alan | Tip | Zorunlu | Varsayılan | Kurallar |
|---|---|:---:|---|---|
| `id` | number | otomatik | — | Sistem verir, değiştirilemez |
| `title` | string | ✅ | — | 3–100 karakter |
| `description` | string | — | `""` | En fazla 500 karakter |
| `status` | string | — | `pending` | `pending` · `in-progress` · `completed` |
| `priority` | string | — | `medium` | `low` · `medium` · `high` |
| `assignee` | string | ✅ | — | Görevin atandığı çalışan, 2–50 karakter |
| `project` | string \| null | — | `null` | Görevin ait olduğu proje, en fazla 100 karakter |
| `dueDate` | string \| null | — | `null` | Son tarih, `YYYY-MM-DD` |
| `createdAt` | string | otomatik | — | Oluşturulma zamanı (ISO 8601) |
| `updatedAt` | string | otomatik | — | Son güncellenme zamanı (ISO 8601) |

---

## API Endpoint'leri

Temel adres: `http://localhost:3000`

### Görevler

| Metot | Endpoint | Açıklama | Başarılı yanıt |
|---|---|---|---|
| `GET` | `/tasks` | Tüm görevleri listele | `200` |
| `POST` | `/tasks` | Yeni görev oluştur | `201` |
| `GET` | `/tasks/:id` | Görev detayı | `200` |
| `PUT` | `/tasks/:id` | Görevi tamamen güncelle | `200` |
| `PATCH` | `/tasks/:id` | Görevi kısmen güncelle (örn. sadece durum) | `200` |
| `DELETE` | `/tasks/:id` | Görevi sil | `200` |
| `GET` | `/tasks/search?keyword=...` | Başlık, açıklama ve projede arama | `200` |
| `GET` | `/tasks/assignee/:name` | Çalışana atanmış görevler | `200` |

**`GET /tasks` sorgu parametreleri** (hepsi isteğe bağlı, birlikte kullanılabilir):

| Parametre | Örnek | Açıklama |
|---|---|---|
| `status` | `?status=completed` | Duruma göre filtre |
| `priority` | `?priority=high` | Önceliğe göre filtre |
| `assignee` | `?assignee=musa` | Çalışana göre filtre |
| `project` | `?project=TaskFlow API` | Projeye göre filtre |
| `keyword` | `?keyword=backend` | Arama |
| `sort` | `?sort=createdAt`, `?sort=-priority` | Sıralama alanı (`-` = azalan) |
| `order` | `?order=desc` | `asc` veya `desc` |
| `page`, `limit` | `?page=1&limit=10` | Sayfalama (limit en fazla 100) |

Sıralanabilir alanlar: `id`, `title`, `status`, `priority`, `assignee`, `dueDate`, `createdAt`, `updatedAt`

### Raporlar

| Metot | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/reports/completed` | Tamamlanan görev sayısı ve listesi |
| `GET` | `/reports/pending` | Bekleyen görev sayısı ve listesi |
| `GET` | `/reports/summary` | Genel sistem özeti: durum/öncelik/çalışan dağılımı, tamamlanma oranı, geciken görevler |

### Genel

| Metot | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/` | API bilgisi ve endpoint listesi |
| `GET` | `/health` | Sağlık kontrolü |

Her endpoint'in ayrıntılı açıklaması: [docs/API_DOKUMANTASYONU.md](docs/API_DOKUMANTASYONU.md)

---

## Örnek İstek ve Yanıtlar

### Görev ekleme — `POST /tasks`

İstek gövdesi (`Content-Type: application/json`):

```json
{
  "title": "Kullanıcı girişi endpointini yaz",
  "description": "JWT ile giriş yapılacak.",
  "priority": "high",
  "assignee": "Musa",
  "project": "TaskFlow API",
  "dueDate": "2026-12-20"
}
```

Yanıt — `201 Created`:

```json
{
  "success": true,
  "message": "Görev başarıyla oluşturuldu.",
  "data": {
    "id": 9,
    "title": "Kullanıcı girişi endpointini yaz",
    "description": "JWT ile giriş yapılacak.",
    "status": "pending",
    "priority": "high",
    "assignee": "Musa",
    "project": "TaskFlow API",
    "dueDate": "2026-12-20",
    "createdAt": "2026-12-13T12:09:54.514Z",
    "updatedAt": "2026-12-13T12:09:54.514Z"
  }
}
```

### Görev listeleme — `GET /tasks?status=pending&page=1&limit=2`

```json
{
  "success": true,
  "count": 2,
  "total": 4,
  "pagination": {
    "page": 1,
    "limit": 2,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "data": [ { "id": 5, "...": "..." }, { "id": 6, "...": "..." } ]
}
```

### Durum güncelleme — `PATCH /tasks/9`

```json
{ "status": "completed" }
```

### Silme — `DELETE /tasks/9` → `200 OK`

```json
{
  "success": true,
  "message": "Görev başarıyla silindi.",
  "data": { "id": 9, "...": "..." }
}
```

---

## Hata Yönetimi

Tüm hatalar aynı biçimde döner:

```json
{
  "success": false,
  "message": "Doğrulama hatası: gönderilen veriler geçersiz.",
  "errors": [
    { "field": "title", "message": "title alanı zorunludur." },
    { "field": "priority", "message": "priority şu değerlerden biri olmalıdır: low, medium, high." }
  ]
}
```

| Kod | Ne zaman? |
|---|---|
| `200 OK` | Başarılı listeleme, detay, güncelleme, silme |
| `201 Created` | Görev oluşturuldu |
| `204 No Content` | CORS ön kontrol (OPTIONS) isteği |
| `400 Bad Request` | Eksik/geçersiz alan, bozuk JSON, geçersiz ID veya sorgu parametresi |
| `404 Not Found` | Görev bulunamadı veya tanımsız endpoint |
| `405 Method Not Allowed` | Adres var ama metot desteklenmiyor (örn. `DELETE /tasks`) |
| `500 Internal Server Error` | Beklenmeyen sunucu hatası |

---

## Logger Middleware

`src/middleware/logger.js` her isteği **zaman damgası, HTTP metodu, endpoint, durum kodu ve yanıt süresi** ile kaydeder. Kayıtlar hem **konsola** hem de **`logs/requests.log`** dosyasına yazılır.

```
[2026-12-13T12:05:48.161Z] POST /tasks 201 - 9.0 ms
[2026-12-13T12:05:48.202Z] GET /tasks/abc 400 - 0.9 ms
[2026-12-13T12:05:48.208Z] GET /tasks/999 404 - 0.7 ms
[2026-12-13T12:05:48.224Z] GET /tasks/search?keyword=BACKEND 200 - 0.9 ms
```

---

## Test

### Postman ile test

1. Sunucuyu başlatın: `npm start`
2. Postman'de **Import** butonuna tıklayın ve `postman/` klasöründeki iki dosyayı seçin:
   - `TaskFlow.postman_collection.json`
   - `TaskFlow.postman_environment.json`
3. Sağ üstteki ortam menüsünden **TaskFlow - Local**'ı seçin.
4. **02 - Görev CRUD (Zorunlu)** klasöründeki istekleri **1'den 7'ye sırayla** gönderin:
   1. Görev Ekle (POST) → oluşan ID otomatik olarak `taskId` değişkenine kaydedilir
   2. Görevleri Listele (GET)
   3. Görev Detayı (GET)
   4. Görev Güncelle (PUT)
   5. Görev Durumu Güncelle (PATCH)
   6. Görev Sil (DELETE)
   7. Silinen Görevi Getir → 404 beklenir
5. Her isteğin sonucunu yanıt panelindeki **Test Results** sekmesinde görebilirsiniz.
6. Tüm koleksiyonu tek seferde çalıştırmak için koleksiyona sağ tıklayıp **Run collection** deyin.

Koleksiyondaki klasörler:

| Klasör | İstek | İçerik |
|---|:---:|---|
| 01 - Genel | 2 | API bilgisi, sağlık kontrolü |
| 02 - Görev CRUD (Zorunlu) | 7 | Ekleme, listeleme, detay, güncelleme (PUT/PATCH), silme, silme doğrulaması |
| 03 - Hata Senaryoları | 9 | Eksik/geçersiz alanlar, bozuk JSON, geçersiz ID, 404, 405 |
| 04 - Filtreleme, Arama, Sayfalama, Sıralama | 7 | İsteğe bağlı gelişmiş özellikler |
| 05 - Raporlar | 3 | Tamamlanan, bekleyen, genel özet |

### Otomatik testler

```bash
npm test
```

Node.js'in yerleşik `node:test` aracıyla yazılmış **72 test** çalışır (CRUD, doğrulama, hata durumları, logger, filtreleme, arama, sayfalama, sıralama, raporlar). Testler geçici bir veri dosyası kullanır; gerçek veriye dokunmaz.

### Postman koleksiyonunu komut satırından çalıştırma

```bash
npm start              # bir terminalde
npm run test:postman   # başka bir terminalde
```

Sonuç: **28 istek, 85 kontrol, 0 hata.**

Ayrıntılı test senaryoları: [docs/TEST_SENARYOLARI.md](docs/TEST_SENARYOLARI.md)

---

## Postman Test Ekran Görüntüleri

Aşağıdaki görüntüler, `postman/TaskFlow.postman_collection.json` koleksiyonunun **Newman** (Postman'in resmi komut satırı çalıştırıcısı) ile çalıştırılmasından alınmıştır. Her görüntüde istek metodu ve adresi, gönderilen gövde, dönen durum kodu, yanıt gövdesi ve koleksiyondaki otomatik testlerin sonuçları yer alır. Tüm görüntüler `docs/screenshots/` klasöründedir.

| # | Test | Görüntü |
|---|---|---|
| 1 | Görev ekleme — `POST /tasks` → 201 | [01-gorev-ekleme.png](docs/screenshots/01-gorev-ekleme.png) |
| 2 | Görev listeleme — `GET /tasks` → 200 | [02-gorev-listeleme.png](docs/screenshots/02-gorev-listeleme.png) |
| 3 | Görev detayı — `GET /tasks/:id` → 200 | [03-gorev-detay.png](docs/screenshots/03-gorev-detay.png) |
| 4 | Görev güncelleme — `PUT /tasks/:id` → 200 | [04-gorev-guncelleme.png](docs/screenshots/04-gorev-guncelleme.png) |
| 5 | Görev silme — `DELETE /tasks/:id` → 200 | [05-gorev-silme.png](docs/screenshots/05-gorev-silme.png) |
| 6 | Koleksiyonun tamamı — 28 istek, 85/85 kontrol | [newman-test-raporu.png](docs/screenshots/newman-test-raporu.png) |
| 7 | CRUD klasörünün tamamı (PATCH ve silme doğrulaması dahil) | [newman-crud-detay.png](docs/screenshots/newman-crud-detay.png) |
| 8 | Logger middleware konsol çıktısı | [logger-ciktisi.png](docs/screenshots/logger-ciktisi.png) |

### 1. Görev ekleme — `POST /tasks`

![Görev ekleme](docs/screenshots/01-gorev-ekleme.png)

### 2. Görev listeleme — `GET /tasks`

![Görev listeleme](docs/screenshots/02-gorev-listeleme.png)

### 3. Görev detayı — `GET /tasks/:id`

![Görev detayı](docs/screenshots/03-gorev-detay.png)

### 4. Görev güncelleme — `PUT /tasks/:id`

![Görev güncelleme](docs/screenshots/04-gorev-guncelleme.png)

### 5. Görev silme — `DELETE /tasks/:id`

![Görev silme](docs/screenshots/05-gorev-silme.png)

### Koleksiyon çalıştırma sonucu

![Newman test raporu](docs/screenshots/newman-test-raporu.png)

### Logger çıktısı

![Logger çıktısı](docs/screenshots/logger-ciktisi.png)

---

## Dokümantasyon

| Doküman | İçerik |
|---|---|
| [Proje Tanıtım Dokümanı](docs/PROJE_TANITIM_DOKUMANI.md) | Amaç, senaryo ve sistem özeti |
| [API Dokümantasyonu](docs/API_DOKUMANTASYONU.md) | Her endpoint için açıklama, istek ve yanıt örnekleri |
| [Test Senaryoları](docs/TEST_SENARYOLARI.md) | Yazılı test senaryoları ve sonuçları |
| [Kullanım Kılavuzu](docs/KULLANIM_KILAVUZU.md) | API'nin bir uygulamaya nasıl entegre edileceği |

