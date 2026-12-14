const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { startTestServer, readDataFile, wait } = require('./helpers/testServer');

/**
 * Görev Yönetim Modülü — CRUD, doğrulama, hata ve logger testleri
 */

let ctx;

before(async () => {
  ctx = await startTestServer();
});

after(async () => {
  await ctx.close();
});

describe('Genel endpointler', () => {
  test('GET / API bilgisini ve endpoint listesini döndürür', async () => {
    const res = await ctx.api('GET', '/');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'TaskFlow API');
    assert.ok(Array.isArray(res.body.endpoints));
    assert.ok(res.body.endpoints.some((e) => e.method === 'POST' && e.path === '/tasks'));
  });

  test('GET /health sunucunun ayakta olduğunu söyler', async () => {
    const res = await ctx.api('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  test('Tanımsız adres 404 döndürür', async () => {
    const res = await ctx.api('GET', '/olmayan-adres');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Endpoint bulunamadı/);
  });

  test('Desteklenmeyen metot 405 ve Allow başlığı döndürür', async () => {
    const res = await ctx.api('DELETE', '/tasks');
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'GET, POST');
  });
});

describe('CRUD akışı', () => {
  let createdId;
  let createdAt;

  test('GET /tasks tüm örnek görevleri listeler', async () => {
    const res = await ctx.api('GET', '/tasks');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.count, 8);
    assert.equal(res.body.total, 8);
    assert.equal(res.body.data.length, 8);
    assert.equal(res.body.pagination, undefined, 'page/limit verilmezse sayfalama uygulanmaz');
  });

  test('POST /tasks yeni görev oluşturur (201)', async () => {
    const res = await ctx.api('POST', '/tasks', {
      title: '  Kullanıcı girişi endpointi  ',
      description: 'JWT ile giriş yapılacak.',
      priority: 'high',
      assignee: 'Elif',
      project: 'TaskFlow API',
      dueDate: '2026-12-31',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.id, 9);
    assert.equal(res.body.data.title, 'Kullanıcı girişi endpointi', 'baştaki/sondaki boşluklar kırpılmalı');
    assert.equal(res.body.data.status, 'pending', 'status verilmezse pending olmalı');
    assert.equal(res.body.data.priority, 'high');
    assert.equal(res.headers.get('location'), '/tasks/9');
    assert.ok(res.body.data.createdAt);
    assert.equal(res.body.data.createdAt, res.body.data.updatedAt);

    createdId = res.body.data.id;
    createdAt = res.body.data.createdAt;

    const saved = readDataFile(ctx.dataFile);
    assert.ok(saved.tasks.some((t) => t.id === createdId), 'görev JSON dosyasına yazılmalı');
    assert.equal(saved.lastId, createdId, 'lastId güncellenmeli');
  });

  test('POST /tasks yalnızca zorunlu alanlarla varsayılan değerleri atar', async () => {
    const res = await ctx.api('POST', '/tasks', { title: 'Minimum görev', assignee: 'Can' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.description, '');
    assert.equal(res.body.data.status, 'pending');
    assert.equal(res.body.data.priority, 'medium');
    assert.equal(res.body.data.project, null);
    assert.equal(res.body.data.dueDate, null);
  });

  test('GET /tasks/:id görev detayını döndürür', async () => {
    const res = await ctx.api('GET', `/tasks/${createdId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, createdId);
    assert.equal(res.body.data.assignee, 'Elif');
  });

  test('PUT /tasks/:id görevi tamamen günceller', async () => {
    await wait(5); // updatedAt'in değiştiğini görebilmek için
    const res = await ctx.api('PUT', `/tasks/${createdId}`, {
      title: 'Kullanıcı girişi ve kayıt endpointleri',
      assignee: 'Musa',
      status: 'in-progress',
      priority: 'medium',
    });
    assert.equal(res.status, 200);
    const task = res.body.data;
    assert.equal(task.id, createdId);
    assert.equal(task.title, 'Kullanıcı girişi ve kayıt endpointleri');
    assert.equal(task.assignee, 'Musa');
    assert.equal(task.status, 'in-progress');
    assert.equal(task.description, '', 'PUT ile gönderilmeyen alan varsayılana döner');
    assert.equal(task.project, null);
    assert.equal(task.createdAt, createdAt, 'createdAt değişmemeli');
    assert.notEqual(task.updatedAt, createdAt, 'updatedAt yenilenmeli');
  });

  test('PATCH /tasks/:id yalnızca gönderilen alanı günceller', async () => {
    const res = await ctx.api('PATCH', `/tasks/${createdId}`, { status: 'completed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'completed');
    assert.equal(res.body.data.title, 'Kullanıcı girişi ve kayıt endpointleri', 'diğer alanlar korunmalı');
    assert.equal(res.body.data.assignee, 'Musa');
  });

  test('PATCH ile project ve dueDate boş string gönderilirse null olur', async () => {
    const res = await ctx.api('PATCH', `/tasks/${createdId}`, { project: '', dueDate: '' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.project, null);
    assert.equal(res.body.data.dueDate, null);
  });

  test('DELETE /tasks/:id görevi siler', async () => {
    const res = await ctx.api('DELETE', `/tasks/${createdId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, createdId);

    const after = await ctx.api('GET', `/tasks/${createdId}`);
    assert.equal(after.status, 404);

    const saved = readDataFile(ctx.dataFile);
    assert.ok(!saved.tasks.some((t) => t.id === createdId), 'görev JSON dosyasından da silinmeli');
  });

  test('Silinen ID tekrar kullanılmaz, yeni görev bir sonraki ID ile oluşur', async () => {
    const res = await ctx.api('POST', '/tasks', { title: 'Sonraki görev', assignee: 'Zeynep' });
    assert.equal(res.status, 201);
    // 9 silindi, 10 mevcut -> yeni görev 11 olmalı
    assert.equal(res.body.data.id, 11);
  });

  test('En büyük ID silinse bile o ID yeniden verilmez', async () => {
    const del = await ctx.api('DELETE', '/tasks/11');
    assert.equal(del.status, 200);
    const res = await ctx.api('POST', '/tasks', { title: 'Bir sonraki görev', assignee: 'Zeynep' });
    assert.equal(res.body.data.id, 12, 'silinen 11 yerine 12 verilmeli');
  });
});

describe('Bulunamayan ve geçersiz ID', () => {
  for (const method of ['GET', 'PUT', 'PATCH', 'DELETE']) {
    test(`${method} /tasks/999 -> 404`, async () => {
      const body = method === 'PUT' ? { title: 'Test görevi', assignee: 'Can' } : method === 'PATCH' ? { status: 'completed' } : undefined;
      const res = await ctx.api(method, '/tasks/999', body);
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /bulunamadı/);
    });
  }

  for (const badId of ['abc', '0', '-1', '1.5']) {
    test(`GET /tasks/${badId} -> 400`, async () => {
      const res = await ctx.api('GET', `/tasks/${badId}`);
      assert.equal(res.status, 400);
      assert.match(res.body.message, /Geçersiz görev ID/);
    });
  }
});

describe('Validation middleware', () => {
  const fieldsOf = (res) => res.body.errors.map((e) => e.field);

  test('title ve assignee eksikse 400 döner', async () => {
    const res = await ctx.api('POST', '/tasks', { description: 'eksik' });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res).sort(), ['assignee', 'title']);
  });

  test('Sadece boşluk içeren title zorunlu alan hatası verir', async () => {
    const res = await ctx.api('POST', '/tasks', { title: '   ', assignee: 'Can' });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res), ['title']);
  });

  test('Kısa/uzun metinler reddedilir', async () => {
    const res = await ctx.api('POST', '/tasks', {
      title: 'ab',
      assignee: 'A',
      description: 'x'.repeat(501),
    });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res).sort(), ['assignee', 'description', 'title']);
  });

  test('Geçersiz priority ve status reddedilir', async () => {
    const res = await ctx.api('POST', '/tasks', {
      title: 'Geçerli başlık',
      assignee: 'Can',
      priority: 'urgent',
      status: 'done',
    });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res).sort(), ['priority', 'status']);
  });

  test('Yanlış veri tipleri reddedilir', async () => {
    const res = await ctx.api('POST', '/tasks', { title: 123, assignee: ['Can'], project: 5 });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res).sort(), ['assignee', 'project', 'title']);
  });

  test('Geçersiz tarih reddedilir (2026-02-30 ve 31-12-2026)', async () => {
    for (const dueDate of ['2026-02-30', '31-12-2026']) {
      const res = await ctx.api('POST', '/tasks', { title: 'Tarih testi', assignee: 'Can', dueDate });
      assert.equal(res.status, 400);
      assert.deepEqual(fieldsOf(res), ['dueDate']);
    }
  });

  test('id, createdAt gibi sistem alanları ve bilinmeyen alanlar reddedilir', async () => {
    const res = await ctx.api('POST', '/tasks', {
      id: 100,
      createdAt: '2020-01-01',
      title: 'Geçerli başlık',
      assignee: 'Can',
      color: 'red',
    });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res).sort(), ['color', 'createdAt', 'id']);
  });

  test('PUT zorunlu alanlar olmadan reddedilir', async () => {
    const res = await ctx.api('PUT', '/tasks/1', { status: 'completed' });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res).sort(), ['assignee', 'title']);
  });

  test('PATCH boş gövdeyle reddedilir', async () => {
    const res = await ctx.api('PATCH', '/tasks/1', {});
    assert.equal(res.status, 400);
    assert.match(res.body.errors[0].message, /en az bir alan/);
  });

  test('PATCH ile title null gönderilemez', async () => {
    const res = await ctx.api('PATCH', '/tasks/1', { title: null });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res), ['title']);
  });

  test('Bozuk JSON 400 döner', async () => {
    const res = await ctx.api('POST', '/tasks', '{"title": "eksik tırnak}', { 'Content-Type': 'application/json' });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Geçersiz JSON/);
  });

  test('JSON olmayan gövde (Content-Type yok) 400 döner', async () => {
    const res = await ctx.api('POST', '/tasks', 'title=Test', { 'Content-Type': 'text/plain' });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /JSON nesnesi/);
  });

  test('Dizi (array) gövdesi reddedilir', async () => {
    const res = await ctx.api('POST', '/tasks', '[{"title":"a"}]', { 'Content-Type': 'application/json' });
    assert.equal(res.status, 400);
  });

  test('Hatalı isteklerden sonra veri değişmemiş olmalı', async () => {
    const res = await ctx.api('GET', '/tasks/1');
    assert.equal(res.body.data.status, 'completed');
    assert.equal(res.body.data.title, 'Veritabanı şemasını tasarla');
  });
});

describe('Logger middleware', () => {
  test('Her istek method, endpoint, durum kodu ve zaman damgasıyla log dosyasına yazılır', async () => {
    await ctx.api('GET', '/tasks/2?logger=test');
    await wait(50); // dosyaya asenkron yazma için kısa bekleme

    const lines = fs.readFileSync(ctx.logFile, 'utf8').trim().split('\n');
    const line = lines.find((l) => l.includes('/tasks/2?logger=test'));
    assert.ok(line, 'istek log dosyasında bulunmalı');
    assert.match(line, /^\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] GET \/tasks\/2\?logger=test 200 - \d+\.\d ms$/);
  });

  test('Hatalı istekler de loglanır', async () => {
    await ctx.api('GET', '/tasks/abc');
    await wait(50);
    const content = fs.readFileSync(ctx.logFile, 'utf8');
    assert.match(content, /GET \/tasks\/abc 400/);
  });
});

describe('CORS', () => {
  test('OPTIONS ön kontrol isteği 204 ve CORS başlıkları döndürür', async () => {
    const res = await ctx.api('OPTIONS', '/tasks');
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
  });
});
