# TaskFlow API — API Dokümantasyonu

- **Temel adres:** `http://localhost:3000`
- **Veri biçimi:** JSON (`Content-Type: application/json`)
- **Kimlik doğrulama:** Yok (eğitim projesi)

## Yanıt biçimi

Başarılı yanıtlar:

```json
{ "success": true, "data": { } }
```

Listeleme yanıtları ek olarak `count` (bu yanıttaki kayıt sayısı), `total` (filtreye uyan toplam kayıt) ve sayfalama kullanıldıysa `pagination` içerir.

Hatalı yanıtlar:

```json
{ "success": false, "message": "Açıklama", "errors": [ { "field": "alan", "message": "Ayrıntı" } ] }
```

`errors` yalnızca doğrulama hatalarında bulunur.

---

## Görev nesnesi

```json
{
  "id": 3,
  "title": "Görev CRUD endpoint'lerini geliştir",
  "description": "Backend tarafında görev ekleme, listeleme, detay, güncelleme ve silme uçlarını yaz.",
  "status": "in-progress",
  "priority": "high",
  "assignee": "Musa",
  "project": "TaskFlow API",
  "dueDate": "2026-12-15",
  "createdAt": "2026-12-05T10:00:00.000Z",
  "updatedAt": "2026-12-09T14:10:00.000Z"
}
```

| Alan | Tip | POST/PUT'ta | Kural |
|---|---|---|---|
| `title` | string | **zorunlu** | 3–100 karakter (baştaki/sondaki boşluklar kırpılır) |
| `assignee` | string | **zorunlu** | 2–50 karakter |
| `description` | string | isteğe bağlı | En fazla 500 karakter, varsayılan `""` |
| `status` | string | isteğe bağlı | `pending` (varsayılan), `in-progress`, `completed` |
| `priority` | string | isteğe bağlı | `low`, `medium` (varsayılan), `high` |
| `project` | string \| null | isteğe bağlı | En fazla 100 karakter, varsayılan `null` |
| `dueDate` | string \| null | isteğe bağlı | `YYYY-MM-DD`, takvimde geçerli bir tarih |

`id`, `createdAt`, `updatedAt` sistem tarafından yönetilir; gönderilirse `400` döner. Tanımsız alanlar da `400` döndürür.

---

## 1. Görev ekleme

`POST /tasks`

**İstek**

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

**Yanıt — `201 Created`** (`Location: /tasks/9` başlığıyla)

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

**Hata — `400 Bad Request`** (`{ "title": "ab", "priority": "urgent" }` gönderildiğinde)

```json
{
  "success": false,
  "message": "Doğrulama hatası: gönderilen veriler geçersiz.",
  "errors": [
    { "field": "assignee", "message": "assignee alanı zorunludur." },
    { "field": "title", "message": "title en az 3 karakter olmalıdır." },
    { "field": "priority", "message": "priority şu değerlerden biri olmalıdır: low, medium, high." }
  ]
}
```

---

## 2. Görev listeleme

`GET /tasks`

Sorgu parametreleri (hepsi isteğe bağlı):

| Parametre | Değerler | Örnek |
|---|---|---|
| `status` | `pending`, `in-progress`, `completed` | `/tasks?status=completed` |
| `priority` | `low`, `medium`, `high` | `/tasks?priority=high` |
| `assignee` | çalışan adı (büyük/küçük harf duyarsız) | `/tasks?assignee=musa` |
| `project` | proje adı | `/tasks?project=Mobil Uygulama` |
| `keyword` | arama kelimesi | `/tasks?keyword=postman` |
| `sort` | `id`, `title`, `status`, `priority`, `assignee`, `dueDate`, `createdAt`, `updatedAt`; başına `-` = azalan | `/tasks?sort=-createdAt` |
| `order` | `asc`, `desc` | `/tasks?sort=dueDate&order=desc` |
| `page` | 1, 2, 3… | `/tasks?page=2&limit=5` |
| `limit` | 1–100 (varsayılan 10) | `/tasks?limit=5` |

- `page` veya `limit` gönderilmezse tüm görevler döner.
- Öncelik sıralaması `low < medium < high` mantığıyla yapılır.
- Son tarihi olmayan görevler `dueDate` sıralamasında her zaman en sona yerleşir.

**Yanıt — `200 OK`** (`/tasks?status=pending&page=1&limit=2`)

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
  "data": [
    { "id": 5, "title": "Postman test koleksiyonunu hazırla", "status": "pending", "...": "..." },
    { "id": 6, "title": "Mobil giriş ekranını tasarla", "status": "pending", "...": "..." }
  ]
}
```

**Hata — `400`** (`/tasks?status=done`)

```json
{
  "success": false,
  "message": "Geçersiz sorgu parametresi.",
  "errors": [
    { "field": "status", "message": "status şu değerlerden biri olmalıdır: pending, in-progress, completed." }
  ]
}
```

---

## 3. Görev detayı

`GET /tasks/:id`

**Yanıt — `200 OK`**

```json
{ "success": true, "data": { "id": 3, "title": "Görev CRUD endpoint'lerini geliştir", "...": "..." } }
```

**Hatalar**

| Durum | Örnek | Yanıt |
|---|---|---|
| Görev yok | `/tasks/999` | `404` — `"999 ID'li görev bulunamadı."` |
| ID sayı değil | `/tasks/abc` | `400` — `"Geçersiz görev ID'si: \"abc\". ID pozitif bir tam sayı olmalıdır."` |

---

## 4. Görev güncelleme (tam)

`PUT /tasks/:id`

Görevin tüm alanlarını değiştirir. `title` ve `assignee` zorunludur; gönderilmeyen isteğe bağlı alanlar varsayılan değerlerine döner. `id` ve `createdAt` değişmez, `updatedAt` yenilenir.

**İstek**

```json
{
  "title": "Kullanıcı girişi ve kayıt endpointleri",
  "assignee": "Zeynep",
  "status": "in-progress",
  "priority": "medium",
  "project": "TaskFlow API",
  "dueDate": "2026-12-22"
}
```

**Yanıt — `200 OK`**

```json
{ "success": true, "message": "Görev başarıyla güncellendi.", "data": { "id": 9, "...": "..." } }
```

---

## 5. Görev güncelleme (kısmi)

`PATCH /tasks/:id`

Yalnızca gönderilen alanları günceller. En az bir alan gönderilmelidir.

**İstek**

```json
{ "status": "completed" }
```

**Yanıt — `200 OK`**

```json
{ "success": true, "message": "Görev başarıyla güncellendi.", "data": { "id": 9, "status": "completed", "...": "..." } }
```

`project` veya `dueDate` alanına `""` ya da `null` gönderilirse alan temizlenir.

---

## 6. Görev silme

`DELETE /tasks/:id`

**Yanıt — `200 OK`**

```json
{ "success": true, "message": "Görev başarıyla silindi.", "data": { "id": 9, "...": "..." } }
```

Silinen bir görevin ID'si başka bir göreve tekrar verilmez.

---

## 7. Görev arama

`GET /tasks/search?keyword=backend`

`title`, `description` ve `project` alanlarında arar. Büyük/küçük harf ve Türkçe karakter duyarsızdır (`gorev`, `Görev`, `GÖREV` aynı sonucu verir). `status`, `priority`, `sort`, `page`, `limit` parametreleriyle birlikte kullanılabilir.

**Yanıt — `200 OK`**

```json
{
  "success": true,
  "keyword": "backend",
  "count": 2,
  "total": 2,
  "data": [
    { "id": 2, "title": "Express projesini kur", "...": "..." },
    { "id": 3, "title": "Görev CRUD endpoint'lerini geliştir", "...": "..." }
  ]
}
```

`keyword` gönderilmezse `400` döner.

---

## 8. Çalışan bazlı listeleme

`GET /tasks/assignee/:name`

Örnek: `/tasks/assignee/musa`. İsim büyük/küçük harf ve Türkçe karakter duyarsızdır (`ayse` → `Ayşe`). Diğer sorgu parametreleriyle birleştirilebilir: `/tasks/assignee/musa?status=in-progress`

**Yanıt — `200 OK`**

```json
{ "success": true, "assignee": "musa", "count": 2, "total": 2, "data": [ { "id": 2, "...": "..." }, { "id": 3, "...": "..." } ] }
```

Çalışanın görevi yoksa `count: 0` ve boş liste döner.

---

## 9. Raporlar

### `GET /reports/completed`

```json
{
  "success": true,
  "data": {
    "status": "completed",
    "count": 2,
    "tasks": [
      { "id": 1, "title": "Veritabanı şemasını tasarla", "assignee": "Mehmet", "priority": "high", "dueDate": "2026-12-05" },
      { "id": 2, "title": "Express projesini kur", "assignee": "Musa", "priority": "high", "dueDate": "2026-12-06" }
    ]
  }
}
```

### `GET /reports/pending`

Aynı biçimde, `status: "pending"` olan görevler.

### `GET /reports/summary`

```json
{
  "success": true,
  "data": {
    "totalTasks": 8,
    "byStatus": { "pending": 4, "in-progress": 2, "completed": 2 },
    "byPriority": { "low": 2, "medium": 2, "high": 4 },
    "byAssignee": [
      { "assignee": "Ayşe", "total": 2, "pending": 1, "in-progress": 1, "completed": 0 },
      { "assignee": "Musa", "total": 2, "pending": 0, "in-progress": 1, "completed": 1 }
    ],
    "completionRate": 25,
    "openTasks": 6,
    "highPriorityOpen": 2,
    "overdue": {
      "count": 1,
      "tasks": [ { "id": 7, "title": "Müşteri toplantısı sunumunu hazırla", "assignee": "Ayşe", "priority": "high", "dueDate": "2026-12-10" } ]
    },
    "generatedAt": "2026-12-13T12:05:48.270Z"
  }
}
```

| Alan | Açıklama |
|---|---|
| `completionRate` | Tamamlanan görevlerin yüzdesi |
| `openTasks` | Tamamlanmamış görev sayısı |
| `highPriorityOpen` | Tamamlanmamış yüksek öncelikli görev sayısı |
| `overdue` | Son tarihi geçmiş ve tamamlanmamış görevler |

---

## 10. Genel endpointler

| Endpoint | Açıklama |
|---|---|
| `GET /` | API adı, sürümü ve endpoint listesi |
| `GET /health` | `{ "success": true, "status": "ok", "uptimeSeconds": 42, "timestamp": "..." }` |

---

## HTTP durum kodları

| Kod | Anlamı |
|---|---|
| `200` | Başarılı |
| `201` | Kayıt oluşturuldu |
| `204` | CORS ön kontrol isteği (OPTIONS) |
| `400` | Geçersiz istek (doğrulama, bozuk JSON, geçersiz ID/sorgu) |
| `404` | Görev veya endpoint bulunamadı |
| `405` | Metot bu adreste desteklenmiyor (`Allow` başlığı desteklenenleri listeler) |
| `413` | İstek gövdesi çok büyük (100 KB üstü) |
| `500` | Beklenmeyen sunucu hatası |
