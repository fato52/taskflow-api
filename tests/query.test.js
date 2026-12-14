const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers/testServer');

/**
 * Gelişmiş API özellikleri — filtreleme, arama, çalışan bazlı listeleme,
 * sayfalama ve sıralama testleri (örnek veri: data/seed.json)
 */

let ctx;

before(async () => {
  ctx = await startTestServer();
});

after(async () => {
  await ctx.close();
});

const ids = (res) => res.body.data.map((t) => t.id);

describe('Filtreleme', () => {
  test('status=completed', async () => {
    const res = await ctx.api('GET', '/tasks?status=completed');
    assert.equal(res.status, 200);
    assert.deepEqual(ids(res), [1, 2]);
    assert.ok(res.body.data.every((t) => t.status === 'completed'));
  });

  test('priority=high', async () => {
    const res = await ctx.api('GET', '/tasks?priority=high');
    assert.deepEqual(ids(res), [1, 2, 3, 7]);
  });

  test('status ve priority birlikte', async () => {
    const res = await ctx.api('GET', '/tasks?status=pending&priority=high');
    assert.deepEqual(ids(res), [7]);
  });

  test('assignee ve project sorgu parametreleri (büyük/küçük harf duyarsız)', async () => {
    const byAssignee = await ctx.api('GET', '/tasks?assignee=ZEYNEP');
    assert.deepEqual(ids(byAssignee), [5, 8]);

    const byProject = await ctx.api('GET', `/tasks?project=${encodeURIComponent('mobil uygulama')}`);
    assert.deepEqual(ids(byProject), [6]);
  });

  test('Eşleşme yoksa boş liste döner (200)', async () => {
    const res = await ctx.api('GET', '/tasks?status=completed&priority=low');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 0);
    assert.deepEqual(res.body.data, []);
  });

  test('Geçersiz filtre değeri 400 döner', async () => {
    const res = await ctx.api('GET', '/tasks?status=done&priority=urgent');
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ['priority', 'status']);
  });
});

describe('Arama', () => {
  test('GET /tasks/search?keyword=backend başlık ve açıklamada arar', async () => {
    const res = await ctx.api('GET', '/tasks/search?keyword=backend');
    assert.equal(res.status, 200);
    assert.equal(res.body.keyword, 'backend');
    assert.deepEqual(ids(res), [2, 3]);
  });

  test('Arama büyük/küçük harf ve Türkçe karakter duyarsızdır', async () => {
    const a = await ctx.api('GET', `/tasks/search?keyword=${encodeURIComponent('GÖREV')}`);
    const b = await ctx.api('GET', '/tasks/search?keyword=gorev');
    assert.ok(a.body.count > 0);
    assert.deepEqual(ids(a), ids(b));
  });

  test('Arama filtrelerle birlikte kullanılabilir', async () => {
    const res = await ctx.api('GET', '/tasks/search?keyword=backend&status=completed');
    assert.deepEqual(ids(res), [2]);
  });

  test('keyword olmadan 400 döner', async () => {
    const res = await ctx.api('GET', '/tasks/search');
    assert.equal(res.status, 400);
    assert.match(res.body.message, /keyword/);
  });
});

describe('Çalışan bazlı listeleme', () => {
  test('GET /tasks/assignee/musa', async () => {
    const res = await ctx.api('GET', '/tasks/assignee/musa');
    assert.equal(res.status, 200);
    assert.equal(res.body.assignee, 'musa');
    assert.deepEqual(ids(res), [2, 3]);
  });

  test('Türkçe karakterli isim: /tasks/assignee/ayse ve /tasks/assignee/Ayşe aynı sonucu verir', async () => {
    const a = await ctx.api('GET', '/tasks/assignee/ayse');
    const b = await ctx.api('GET', `/tasks/assignee/${encodeURIComponent('Ayşe')}`);
    assert.deepEqual(ids(a), [4, 7]);
    assert.deepEqual(ids(a), ids(b));
  });

  test('Çalışan bazlı listeleme status filtresiyle birleşebilir', async () => {
    const res = await ctx.api('GET', '/tasks/assignee/musa?status=in-progress');
    assert.deepEqual(ids(res), [3]);
  });

  test('Görevi olmayan çalışan için boş liste döner', async () => {
    const res = await ctx.api('GET', '/tasks/assignee/olmayan');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 0);
  });
});

describe('Sayfalama', () => {
  test('page=1&limit=3', async () => {
    const res = await ctx.api('GET', '/tasks?page=1&limit=3');
    assert.equal(res.status, 200);
    assert.deepEqual(ids(res), [1, 2, 3]);
    assert.equal(res.body.count, 3);
    assert.equal(res.body.total, 8);
    assert.deepEqual(res.body.pagination, {
      page: 1,
      limit: 3,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: false,
    });
  });

  test('Son sayfa', async () => {
    const res = await ctx.api('GET', '/tasks?page=3&limit=3');
    assert.deepEqual(ids(res), [7, 8]);
    assert.equal(res.body.pagination.hasNextPage, false);
    assert.equal(res.body.pagination.hasPrevPage, true);
  });

  test('Yalnızca page verilirse limit varsayılan 10 olur', async () => {
    const res = await ctx.api('GET', '/tasks?page=1');
    assert.equal(res.body.pagination.limit, 10);
    assert.equal(res.body.count, 8);
  });

  test('Toplam sayfadan büyük sayfa boş döner', async () => {
    const res = await ctx.api('GET', '/tasks?page=10&limit=5');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 0);
    assert.equal(res.body.total, 8);
  });

  test('Geçersiz page/limit 400 döner', async () => {
    for (const qs of ['page=0', 'page=abc', 'limit=-5', 'limit=101']) {
      const res = await ctx.api('GET', `/tasks?${qs}`);
      assert.equal(res.status, 400, qs);
    }
  });
});

describe('Sıralama', () => {
  test('sort=createdAt (artan)', async () => {
    const res = await ctx.api('GET', '/tasks?sort=createdAt');
    assert.deepEqual(ids(res), [1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test('sort=-createdAt (azalan)', async () => {
    const res = await ctx.api('GET', '/tasks?sort=-createdAt');
    assert.deepEqual(ids(res), [8, 7, 6, 5, 4, 3, 2, 1]);
  });

  test('sort=priority&order=desc önceliği high > medium > low sıralar', async () => {
    const res = await ctx.api('GET', '/tasks?sort=priority&order=desc');
    const priorities = res.body.data.map((t) => t.priority);
    assert.deepEqual(priorities, ['high', 'high', 'high', 'high', 'medium', 'medium', 'low', 'low']);
  });

  test('sort=dueDate son tarihi olmayan görevi en sona koyar', async () => {
    const res = await ctx.api('GET', '/tasks?sort=dueDate');
    const list = ids(res);
    assert.equal(list[list.length - 1], 8);
    assert.equal(list[0], 1);
  });

  test('Sıralama + filtre + sayfalama birlikte', async () => {
    const res = await ctx.api('GET', '/tasks?status=pending&sort=-priority&page=1&limit=2');
    assert.deepEqual(ids(res), [7, 5]);
    assert.equal(res.body.total, 4);
  });

  test('Geçersiz sıralama alanı 400 döner', async () => {
    const res = await ctx.api('GET', '/tasks?sort=password');
    assert.equal(res.status, 400);
    assert.equal(res.body.errors[0].field, 'sort');
  });
});
