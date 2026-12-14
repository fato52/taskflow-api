/**
 * Sistem genelinde kullanılan sabit değerler.
 */

// Görev durumları
const STATUSES = ['pending', 'in-progress', 'completed'];

// Görev öncelikleri (düşükten yükseğe)
const PRIORITIES = ['low', 'medium', 'high'];

// Sıralamada önceliğin sayısal karşılığı
const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

// GET /tasks?sort=... ile sıralanabilecek alanlar
const SORTABLE_FIELDS = ['id', 'title', 'status', 'priority', 'assignee', 'dueDate', 'createdAt', 'updatedAt'];

// Alan uzunluk sınırları
const LIMITS = {
  title: { min: 3, max: 100 },
  description: { max: 500 },
  assignee: { min: 2, max: 50 },
  project: { max: 100 },
};

// Sayfalama
const PAGINATION = { defaultLimit: 10, maxLimit: 100 };

module.exports = {
  STATUSES,
  PRIORITIES,
  PRIORITY_RANK,
  SORTABLE_FIELDS,
  LIMITS,
  PAGINATION,
};
