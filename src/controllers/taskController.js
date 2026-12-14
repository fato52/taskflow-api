const taskStore = require('../services/taskStore');
const { queryTasks } = require('../services/taskQuery');
const AppError = require('../utils/AppError');

/**
 * Görev Yönetim Modülü - Controller
 * Route'lardan gelen istekleri karşılar, veri katmanını (taskStore) kullanır
 * ve standart JSON yanıtları döndürür.
 *
 * Başarılı yanıt biçimi: { "success": true, "data": ... }
 */

function notFoundError(id) {
  return new AppError(`${id} ID'li görev bulunamadı.`, 404);
}

/** Listeleme yanıtını standart biçimde hazırlar. */
function sendList(res, { items, total, pagination }, extra = {}) {
  const body = { success: true, ...extra, count: items.length, total };
  if (pagination) body.pagination = pagination;
  body.data = items;
  return res.status(200).json(body);
}

/**
 * GET /tasks
 * Tüm görevleri listeler. İsteğe bağlı filtre, sıralama ve sayfalama destekler.
 */
async function listTasks(req, res) {
  const tasks = await taskStore.getAll();
  return sendList(res, queryTasks(tasks, req.taskQuery));
}

/**
 * GET /tasks/search?keyword=backend
 * Başlık, açıklama ve proje adında arama yapar.
 */
async function searchTasks(req, res) {
  const tasks = await taskStore.getAll();
  return sendList(res, queryTasks(tasks, req.taskQuery), { keyword: req.taskQuery.keyword });
}

/**
 * GET /tasks/assignee/:name
 * Belirli bir çalışana atanmış görevleri listeler.
 */
async function listTasksByAssignee(req, res) {
  const assignee = req.params.name.trim();
  const tasks = await taskStore.getAll();
  return sendList(res, queryTasks(tasks, { ...req.taskQuery, assignee }), { assignee });
}

/**
 * GET /tasks/:id
 * Tek bir görevin detayını döndürür.
 */
async function getTask(req, res) {
  const task = await taskStore.getById(req.taskId);
  if (!task) throw notFoundError(req.taskId);
  return res.status(200).json({ success: true, data: task });
}

/**
 * POST /tasks
 * Yeni görev oluşturur. Zorunlu alanlar: title, assignee
 */
async function createTask(req, res) {
  const task = await taskStore.create(req.validatedBody);
  return res
    .status(201)
    .location(`/tasks/${task.id}`)
    .json({ success: true, message: 'Görev başarıyla oluşturuldu.', data: task });
}

/**
 * PUT /tasks/:id
 * Görevi tamamen günceller (tüm alanlar yeniden gönderilir).
 */
async function replaceTask(req, res) {
  const task = await taskStore.replace(req.taskId, req.validatedBody);
  if (!task) throw notFoundError(req.taskId);
  return res.status(200).json({ success: true, message: 'Görev başarıyla güncellendi.', data: task });
}

/**
 * PATCH /tasks/:id
 * Görevin yalnızca gönderilen alanlarını günceller (örn. sadece status).
 */
async function updateTask(req, res) {
  const task = await taskStore.update(req.taskId, req.validatedBody);
  if (!task) throw notFoundError(req.taskId);
  return res.status(200).json({ success: true, message: 'Görev başarıyla güncellendi.', data: task });
}

/**
 * DELETE /tasks/:id
 * Görevi sistemden kaldırır ve silinen görevi döndürür.
 */
async function deleteTask(req, res) {
  const task = await taskStore.remove(req.taskId);
  if (!task) throw notFoundError(req.taskId);
  return res.status(200).json({ success: true, message: 'Görev başarıyla silindi.', data: task });
}

module.exports = {
  listTasks,
  searchTasks,
  listTasksByAssignee,
  getTask,
  createTask,
  replaceTask,
  updateTask,
  deleteTask,
};
