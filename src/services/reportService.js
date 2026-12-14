const { STATUSES, PRIORITIES } = require('../utils/constants');

/**
 * Görevler üzerinden istatistik ve özet raporlar üreten fonksiyonlar.
 */

/** Bugünün tarihini YYYY-MM-DD biçiminde döndürür. */
function today() {
  return new Date().toISOString().slice(0, 10);
}

/** Son tarihi geçmiş ve henüz tamamlanmamış görev mi? */
function isOverdue(task, referenceDate = today()) {
  return Boolean(task.dueDate) && task.status !== 'completed' && task.dueDate < referenceDate;
}

/** Rapor listelerinde görevin kısa özetini döndürür. */
function toSummaryItem(task) {
  return {
    id: task.id,
    title: task.title,
    assignee: task.assignee,
    priority: task.priority,
    dueDate: task.dueDate,
  };
}

/** Belirli bir durumdaki görevlerin sayısını ve kısa listesini döndürür. */
function statusReport(tasks, status) {
  const matching = tasks.filter((task) => task.status === status);
  return {
    status,
    count: matching.length,
    tasks: matching.map(toSummaryItem),
  };
}

function countBy(tasks, field, keys) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const task of tasks) {
    counts[task[field]] = (counts[task[field]] || 0) + 1;
  }
  return counts;
}

/** Sistemin genel özetini çıkarır. */
function summaryReport(tasks, referenceDate = today()) {
  const total = tasks.length;
  const byStatus = countBy(tasks, 'status', STATUSES);
  const byPriority = countBy(tasks, 'priority', PRIORITIES);

  // Çalışan bazlı dağılım
  const assigneeMap = new Map();
  for (const task of tasks) {
    if (!assigneeMap.has(task.assignee)) {
      assigneeMap.set(task.assignee, { assignee: task.assignee, total: 0, pending: 0, 'in-progress': 0, completed: 0 });
    }
    const entry = assigneeMap.get(task.assignee);
    entry.total += 1;
    entry[task.status] += 1;
  }
  const byAssignee = [...assigneeMap.values()].sort(
    (a, b) => b.total - a.total || a.assignee.localeCompare(b.assignee, 'tr'),
  );

  const completionRate = total === 0 ? 0 : Math.round((byStatus.completed / total) * 1000) / 10;
  const overdueTasks = tasks.filter((task) => isOverdue(task, referenceDate));
  const highPriorityOpen = tasks.filter((task) => task.priority === 'high' && task.status !== 'completed').length;

  return {
    totalTasks: total,
    byStatus,
    byPriority,
    byAssignee,
    completionRate, // yüzde olarak, örn. 37.5
    openTasks: total - byStatus.completed,
    highPriorityOpen,
    overdue: {
      count: overdueTasks.length,
      tasks: overdueTasks.map(toSummaryItem),
    },
    generatedAt: new Date().toISOString(),
  };
}

module.exports = {
  isOverdue,
  statusReport,
  summaryReport,
};
