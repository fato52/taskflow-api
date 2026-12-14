const { PRIORITY_RANK } = require('../utils/constants');
const { normalizeText } = require('../utils/text');

/**
 * Görev listesi üzerinde filtreleme, arama, sıralama ve sayfalama yapan
 * saf (yan etkisiz) fonksiyonlar. Controller bu fonksiyonları kullanır.
 */

/** status, priority, assignee ve project alanlarına göre filtreler. */
function filterTasks(tasks, { status, priority, assignee, project } = {}) {
  return tasks.filter((task) => {
    if (status && task.status !== status) return false;
    if (priority && task.priority !== priority) return false;
    if (assignee && normalizeText(task.assignee) !== normalizeText(assignee)) return false;
    if (project && normalizeText(task.project) !== normalizeText(project)) return false;
    return true;
  });
}

/** Başlık, açıklama ve proje adında anahtar kelime arar (büyük/küçük harf ve Türkçe karakter duyarsız). */
function searchTasks(tasks, keyword) {
  if (!keyword) return tasks;
  const needle = normalizeText(keyword);
  return tasks.filter((task) =>
    [task.title, task.description, task.project].some((field) => normalizeText(field).includes(needle)),
  );
}

function compareValues(a, b, field) {
  if (field === 'priority') {
    return PRIORITY_RANK[a] - PRIORITY_RANK[b];
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a).localeCompare(String(b), 'tr', { sensitivity: 'base' });
}

/**
 * Verilen alana göre sıralar.
 * Boş (null) değerler her zaman en sona yerleşir (örn. son tarihi olmayan görevler).
 */
function sortTasks(tasks, field = 'id', order = 'asc') {
  const direction = order === 'desc' ? -1 : 1;
  return [...tasks].sort((x, y) => {
    const a = x[field];
    const b = y[field];
    const aEmpty = a === null || a === undefined || a === '';
    const bEmpty = b === null || b === undefined || b === '';
    if (aEmpty && bEmpty) return x.id - y.id;
    if (aEmpty) return 1;
    if (bEmpty) return -1;
    return compareValues(a, b, field) * direction || x.id - y.id;
  });
}

/** Listeyi sayfalara böler ve sayfa bilgisini döndürür. */
function paginate(tasks, page, limit) {
  const total = tasks.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    items: tasks.slice(start, start + limit),
    pagination: {
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Tüm adımları sırasıyla uygular: filtrele -> ara -> sırala -> (varsa) sayfala.
 * query nesnesi validateTaskQuery middleware'inden temizlenmiş olarak gelir.
 */
function queryTasks(tasks, query = {}) {
  let result = filterTasks(tasks, query);
  result = searchTasks(result, query.keyword);
  result = sortTasks(result, query.sort, query.order);

  const total = result.length;

  if (query.page || query.limit) {
    const { items, pagination } = paginate(result, query.page, query.limit);
    return { items, total, pagination };
  }

  return { items: result, total, pagination: null };
}

module.exports = {
  filterTasks,
  searchTasks,
  sortTasks,
  paginate,
  queryTasks,
};
