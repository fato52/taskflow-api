# Postman Test Görüntüleri

Bu klasördeki görüntüler, `postman/TaskFlow.postman_collection.json` koleksiyonunun **Newman** (Postman'in resmi komut satırı çalıştırıcısı) ile çalıştırılmasından alınmıştır. Her görüntüde istek metodu ve adresi, gönderilen gövde, dönen durum kodu, yanıt gövdesi ve koleksiyondaki otomatik testlerin sonuçları (PASS) görünür.

| Dosya | İçerik |
|---|---|
| `01-gorev-ekleme.png` | **1. Görev Ekle** — `POST /tasks` → `201 Created` (7/7 test) |
| `02-gorev-listeleme.png` | **2. Görevleri Listele** — `GET /tasks` → `200 OK` (6/6 test) |
| `03-gorev-detay.png` | **3. Görev Detayı** — `GET /tasks/:id` → `200 OK` (4/4 test) |
| `04-gorev-guncelleme.png` | **4. Görev Güncelle** — `PUT /tasks/:id` → `200 OK` (6/6 test) |
| `05-gorev-silme.png` | **6. Görev Sil** — `DELETE /tasks/:id` → `200 OK` (4/4 test) |
| `newman-test-raporu.png` | Koleksiyonun tamamı: 28 istek, 85/85 kontrol başarılı |
| `newman-crud-detay.png` | CRUD klasöründeki 7 isteğin tamamı (PATCH ve silme doğrulaması dahil) |
| `logger-ciktisi.png` | Logger middleware'in konsol çıktısı |

Aynı testleri kendiniz çalıştırmak için: `npm start` ve ardından başka bir terminalde `npm run test:postman`. Postman uygulamasında ise koleksiyonu içe aktarıp **Run collection** deyin.
