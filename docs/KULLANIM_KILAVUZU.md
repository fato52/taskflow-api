# TaskFlow API — Kullanım Kılavuzu

Bu kılavuz, TaskFlow API'nin bir uygulamaya (web, mobil veya başka bir servis) nasıl entegre edileceğini adım adım anlatır.

## 1. API'yi çalıştırın

```bash
npm install
npm start
```

API varsayılan olarak `http://localhost:3000` adresinde çalışır. Çalıştığını kontrol etmek için:

```bash
curl http://localhost:3000/health
```

## 2. Temel kurallar

- Gövde gönderen isteklerde (`POST`, `PUT`, `PATCH`) şu başlığı ekleyin: `Content-Type: application/json`
- Her yanıtta `success` alanı vardır. `true` ise veri `data` içindedir; `false` ise `message` ve (doğrulama hatasında) `errors` alanlarına bakın.
- API tarayıcıdan çağrılabilir (CORS açıktır).

## 3. curl ile örnekler

```bash
# Görev ekle
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Login sayfasını bağla","assignee":"Can","priority":"high"}'

# Tüm görevleri listele
curl http://localhost:3000/tasks

# Bekleyen ve yüksek öncelikli görevler
curl "http://localhost:3000/tasks?status=pending&priority=high"

# Görev detayı
curl http://localhost:3000/tasks/1

# Görevi tamamlandı yap
curl -X PATCH http://localhost:3000/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}'

# Görevi sil
curl -X DELETE http://localhost:3000/tasks/1

# Genel özet raporu
curl http://localhost:3000/reports/summary
```

> Windows PowerShell'de `curl` yerine `curl.exe` yazın veya `Invoke-RestMethod` kullanın.

## 4. JavaScript (fetch) ile entegrasyon

Bir React, Vue veya düz JavaScript uygulamasında kullanılabilecek küçük bir istemci:

```javascript
const API_URL = 'http://localhost:3000';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const json = await response.json();
  if (!json.success) {
    // Doğrulama hatalarında json.errors alan bazlı mesajları içerir
    const details = json.errors ? json.errors.map((e) => e.message).join(' ') : '';
    throw new Error(`${json.message} ${details}`.trim());
  }
  return json;
}

export const taskApi = {
  list: (params = {}) => request(`/tasks?${new URLSearchParams(params)}`),
  get: (id) => request(`/tasks/${id}`),
  create: (task) => request('/tasks', { method: 'POST', body: task }),
  replace: (id, task) => request(`/tasks/${id}`, { method: 'PUT', body: task }),
  update: (id, changes) => request(`/tasks/${id}`, { method: 'PATCH', body: changes }),
  remove: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  search: (keyword) => request(`/tasks/search?keyword=${encodeURIComponent(keyword)}`),
  byAssignee: (name) => request(`/tasks/assignee/${encodeURIComponent(name)}`),
  summary: () => request('/reports/summary'),
};
```

Kullanım:

```javascript
// Yeni görev
const { data: task } = await taskApi.create({ title: 'Ana sayfa tasarımı', assignee: 'Ayşe' });

// Sadece yüksek öncelikli görevler, 2. sayfa
const { data, pagination } = await taskApi.list({ priority: 'high', page: 2, limit: 5 });

// Görevi tamamla
await taskApi.update(task.id, { status: 'completed' });

// Hata yakalama
try {
  await taskApi.create({ title: 'ab' });
} catch (err) {
  console.error(err.message);
  // "Doğrulama hatası: gönderilen veriler geçersiz. assignee alanı zorunludur. title en az 3 karakter olmalıdır."
}
```

## 5. Tipik kullanım akışı

1. **Görev oluşturma:** Yönetici `POST /tasks` ile görevi oluşturur ve bir çalışana (`assignee`) atar.
2. **Çalışanın görevleri:** Çalışan `GET /tasks/assignee/<adı>` ile kendi görevlerini görür.
3. **İlerleme:** Çalışan işe başlayınca `PATCH /tasks/:id` ile `{"status":"in-progress"}`, bitirince `{"status":"completed"}` gönderir.
4. **Takip:** Yönetici `GET /reports/summary` ile tamamlanma oranını, çalışan bazlı dağılımı ve geciken görevleri görür.

## 6. Ayarlar

| Ortam değişkeni | Varsayılan | Açıklama |
|---|---|---|
| `PORT` | `3000` | Sunucu portu |
| `DATA_FILE` | `data/tasks.json` | Görevlerin saklandığı dosya |
| `LOG_FILE` | `logs/requests.log` | İstek log dosyası |
| `LOG_SILENT` | `false` | `true` ise loglar konsola yazılmaz (dosyaya yazılmaya devam eder) |

## 7. Sık karşılaşılan sorunlar

| Sorun | Çözüm |
|---|---|
| `EADDRINUSE` / port kullanımda | Başka bir port kullanın: `PORT=4000 npm start` |
| `400 İstek gövdesi bir JSON nesnesi olmalıdır` | Postman'de Body → **raw** → **JSON** seçin; `Content-Type: application/json` başlığını ekleyin |
| `400 Geçersiz JSON formatı` | Gövdedeki tırnak, virgül ve süslü parantezleri kontrol edin |
| Postman'de `{{taskId}}` boş | Önce **1. Görev Ekle** isteğini çalıştırın |
| Veriler karıştı | `npm run seed` ile başlangıç verisine dönün |
