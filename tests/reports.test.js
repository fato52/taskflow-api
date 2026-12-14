const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers/testServer');
const { summaryReport, isOverdue } = require('../src/services/reportService');

/**
 * Raporlama servisleri testleri (örnek veri: data/seed.json)
 * Örnek veride: 2 completed, 2 in-progress, 4 pending görev var.
 */

let ctx;

before(async () => {
  ctx = await startTestServer();
});

after(async () => {
  await ctx.close();
});

describe('Rapor endpointleri', () => {
  test('GET /reports/completed tamamlanan görev sayısını döndürür', async () => {
    const res = await ctx.api('GET', '/reports/completed');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'completed');
    assert.equal(res.body.data.count, 2);
    assert.deepEqual(
      res.body.data.tasks.map((t) => t.id),
      [1, 2],
    );
  });

  test('GET /reports/pending bekleyen görev sayısını döndürür', async () => {
    const res = await ctx.api('GET', '/reports/pending');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.count, 4);
  });

  test('GET /reports/summary genel özeti döndürür', async () => {
    const res = await ctx.api('GET', '/reports/summary');
    assert.equal(res.status, 200);
    const s = res.body.data;
    assert.equal(s.totalTasks, 8);
    assert.deepEqual(s.byStatus, { pending: 4, 'in-progress': 2, completed: 2 });
    assert.deepEqual(s.byPriority, { low: 2, medium: 2, high: 4 });
    assert.equal(s.completionRate, 25);
    assert.equal(s.openTasks, 6);
    assert.equal(s.highPriorityOpen, 2);
    assert.ok(s.overdue.tasks.some((t) => t.id === 7), 'son tarihi geçmiş görev 7 listede olmalı');

    const totalFromAssignees = s.byAssignee.reduce((sum, a) => sum + a.total, 0);
    assert.equal(totalFromAssignees, 8, 'çalışan dağılımı toplamı görev sayısına eşit olmalı');
  });

  test('Raporlar veri değiştikçe güncellenir', async () => {
    await ctx.api('PATCH', '/tasks/5', { status: 'completed' });

    const completed = await ctx.api('GET', '/reports/completed');
    const pending = await ctx.api('GET', '/reports/pending');
    assert.equal(completed.body.data.count, 3);
    assert.equal(pending.body.data.count, 3);
  });

  test('POST /reports/summary 405 döner', async () => {
    const res = await ctx.api('POST', '/reports/summary', {});
    assert.equal(res.status, 405);
  });
});

describe('Rapor servisi (birim testleri)', () => {
  const sample = [
    { id: 1, title: 'A', assignee: 'X', status: 'completed', priority: 'high', dueDate: '2026-01-01' },
    { id: 2, title: 'B', assignee: 'X', status: 'pending', priority: 'high', dueDate: '2026-01-01' },
    { id: 3, title: 'C', assignee: 'Y', status: 'in-progress', priority: 'low', dueDate: '2026-12-31' },
    { id: 4, title: 'D', assignee: 'Y', status: 'pending', priority: 'medium', dueDate: null },
  ];

  test('isOverdue: tamamlanmış veya tarihsiz görev gecikmiş sayılmaz', () => {
    assert.equal(isOverdue(sample[0], '2026-06-01'), false);
    assert.equal(isOverdue(sample[1], '2026-06-01'), true);
    assert.equal(isOverdue(sample[2], '2026-06-01'), false);
    assert.equal(isOverdue(sample[3], '2026-06-01'), false);
  });

  test('summaryReport sabit bir tarihe göre doğru özet üretir', () => {
    const s = summaryReport(sample, '2026-06-01');
    assert.equal(s.totalTasks, 4);
    assert.equal(s.completionRate, 25);
    assert.equal(s.overdue.count, 1);
    assert.equal(s.highPriorityOpen, 1);
    assert.deepEqual(s.byAssignee[0], { assignee: 'X', total: 2, pending: 1, 'in-progress': 0, completed: 1 });
  });

  test('Boş listede tamamlanma oranı 0 olur', () => {
    const s = summaryReport([], '2026-06-01');
    assert.equal(s.totalTasks, 0);
    assert.equal(s.completionRate, 0);
  });
});
