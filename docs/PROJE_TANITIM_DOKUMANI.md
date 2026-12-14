# TaskFlow — Proje Tanıtım Dokümanı

**Görev ve Proje Yönetim Sistemi API'si**  
Node.js ile Backend Programlama Eğitimi · Bitirme Projesi · 2026  
Hazırlayan: **Fatih Öztürk**

---

## 1. Projenin Amacı

Bu projenin amacı, Node.js backend eğitimi boyunca öğrenilen konuları (Node.js çalışma ortamı, Express.js ile sunucu geliştirme, REST API tasarımı, routing, middleware, CRUD işlemleri ve JSON ile veri yönetimi) gerçek hayatta kullanılabilecek bir uygulama üzerinde göstermektir.

Sonuç olarak, bir ekibin görevlerini yönetebileceği, tamamen **REST API** mantığında çalışan **TaskFlow API** geliştirilmiştir.

## 2. Senaryo

Bir yazılım şirketi; ekip içindeki görevleri, projeleri ve çalışanların sorumluluklarını tek bir sistem üzerinden takip etmek istemektedir. Şu an görevler farklı yerlerde (mesajlar, tablolar, notlar) dağınık tutulduğu için:

- kimin hangi görevden sorumlu olduğu,
- hangi görevin hangi aşamada olduğu,
- hangi işlerin öncelikli olduğu ve
- hangi işlerin gecikmiş olduğu

kolayca görülememektedir.

TaskFlow API bu sorunu çözer: Görevler tek bir merkezde oluşturulur, çalışanlara atanır, durumları (`pending` → `in-progress` → `completed`) ve öncelikleri (`low`, `medium`, `high`) takip edilir. Ön yüz (web veya mobil) uygulamaları bu API'ye bağlanarak aynı veriyi kullanabilir.

## 3. Sistem Özeti

| Sistem ne yapmalı? | TaskFlow'daki karşılığı |
|---|---|
| Görev oluşturulmasını desteklemeli | `POST /tasks` |
| Görevlerin çalışanlara atanmasını sağlamalı | Her görevin zorunlu `assignee` alanı, `GET /tasks/assignee/:name` |
| Görev durumlarının takibine izin vermeli | `status` alanı, `PATCH /tasks/:id` ile durum güncelleme |
| Öncelik yönetimi sunmalı | `priority` alanı, önceliğe göre filtreleme ve sıralama |
| Görev filtreleme (isteğe bağlı) | `?status=`, `?priority=`, `?assignee=`, `?project=`, arama, sayfalama, sıralama |
| Temel raporlama (isteğe bağlı) | `/reports/completed`, `/reports/pending`, `/reports/summary` |

**Temel özellikler**

- **CRUD:** Görev ekleme, listeleme, detay görüntüleme, güncelleme (tam: PUT, kısmi: PATCH) ve silme
- **Logger middleware:** Her isteğin zaman damgası, metodu, endpoint'i, durum kodu ve süresi konsola ve `logs/requests.log` dosyasına yazılır
- **Validation middleware:** Eksik veya hatalı veride alan bazlı açıklayıcı mesajla `400 Bad Request`
- **Merkezi hata yönetimi:** Tüm hatalar aynı JSON biçiminde; `404` (bulunamadı), `405` (desteklenmeyen metot), bozuk JSON için `400`
- **Kalıcı veri:** Görevler `data/tasks.json` dosyasında saklanır; sunucu yeniden başlatıldığında veri kaybolmaz

## 4. Teknolojiler ve Mimari

**Teknolojiler:** Node.js, Express.js 5, JSON dosyası (fs/promises), Postman, node:test

Proje, sorumlulukları birbirinden ayıran **katmanlı bir yapıda** kurulmuştur:

| Katman | Klasör | Görevi |
|---|---|---|
| Routing | `src/routes/` | Hangi adresin hangi işleme gideceğini belirler |
| Middleware | `src/middleware/` | Loglama, doğrulama, CORS ve hata yönetimi |
| Controller | `src/controllers/` | İsteği karşılar, uygun yanıtı döndürür |
| Service | `src/services/` | Veri okuma/yazma, filtreleme, raporlama mantığı |
| Veri | `data/tasks.json` | Görevlerin saklandığı JSON dosyası |

```
İstek → Logger → JSON ayrıştırma → Router → Doğrulama → Controller → Service → tasks.json
```

## 5. Veri Modeli

| Alan | Tip | Açıklama |
|---|---|---|
| `id` | number | Otomatik verilen benzersiz numara |
| `title` | string | Görev başlığı (zorunlu, 3–100 karakter) |
| `description` | string | Görev açıklaması (en fazla 500 karakter) |
| `status` | string | `pending`, `in-progress`, `completed` |
| `priority` | string | `low`, `medium`, `high` |
| `assignee` | string | Görevin atandığı çalışan (zorunlu) |
| `project` | string / null | Görevin ait olduğu proje |
| `dueDate` | string / null | Son tarih (YYYY-MM-DD) |
| `createdAt` / `updatedAt` | string | Oluşturulma / güncellenme zamanı |

## 6. Endpoint Özeti

| Metot | Endpoint | İşlem |
|---|---|---|
| POST | `/tasks` | Görev ekleme |
| GET | `/tasks` | Görev listeleme |
| GET | `/tasks/:id` | Görev detayı |
| PUT / PATCH | `/tasks/:id` | Görev güncelleme |
| DELETE | `/tasks/:id` | Görev silme |
| GET | `/tasks/search?keyword=` | Arama |
| GET | `/tasks/assignee/:name` | Çalışan bazlı listeleme |
| GET | `/reports/completed`, `/reports/pending`, `/reports/summary` | Raporlar |

## 7. Test Süreci

- **Postman:** 5 klasör, 28 istek ve 85 otomatik kontrol içeren hazır koleksiyon (`postman/`). Tüm CRUD uçları bu koleksiyonla test edilmiş, test görüntüleri `docs/screenshots/` klasörüne eklenmiştir.
- **Otomatik testler:** `npm test` komutuyla 72 test çalışır (CRUD, doğrulama, hata durumları, logger, filtreleme, raporlar). Tüm testler başarılıdır.

## 8. Kazanımlar

Bu proje ile Node.js temelleri, Express.js ile sunucu geliştirme, REST API tasarımı, middleware yazımı, modüler routing, CRUD işlemleri, JSON ile veri yönetimi, HTTP durum kodlarının doğru kullanımı ve Postman ile API testi uygulamalı olarak pekiştirilmiştir.
