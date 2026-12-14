const AppError = require('../utils/AppError');
const { STATUSES, PRIORITIES, SORTABLE_FIELDS, PAGINATION } = require('../utils/constants');

/**
 * URL parametrelerini (/tasks/:id) ve sorgu parametrelerini (?status=...)
 * doğrulayan middleware'ler.
 */

/** :id parametresi pozitif bir tam sayı olmalıdır. Geçerliyse req.taskId'ye sayı olarak yazılır. */
function validateIdParam(req, res, next) {
  const { id } = req.params;
  if (!/^[1-9]\d*$/.test(id)) {
    return next(new AppError(`Geçersiz görev ID'si: "${id}". ID pozitif bir tam sayı olmalıdır.`, 400));
  }
  req.taskId = Number(id);
  return next();
}

function readSingle(query, name, errors) {
  const value = query[name];
  if (value === undefined) return undefined;
  if (Array.isArray(value) || typeof value !== 'string') {
    errors.push({ field: name, message: `${name} parametresi yalnızca bir kez gönderilebilir.` });
    return undefined;
  }
  return value.trim();
}

function parsePositiveInt(value, name, errors) {
  if (value === undefined || value === '') return undefined;
  if (!/^[1-9]\d*$/.test(value)) {
    errors.push({ field: name, message: `${name} pozitif bir tam sayı olmalıdır.` });
    return undefined;
  }
  return Number(value);
}

/**
 * GET /tasks, /tasks/search ve /tasks/assignee/:name için sorgu parametrelerini doğrular.
 *
 * Desteklenen parametreler:
 *   status   = pending | in-progress | completed
 *   priority = low | medium | high
 *   assignee = çalışan adı
 *   project  = proje adı
 *   keyword  = arama kelimesi
 *   sort     = id | title | status | priority | assignee | dueDate | createdAt | updatedAt
 *              (başına "-" eklenirse azalan sıralama: sort=-createdAt)
 *   order    = asc | desc
 *   page     = sayfa numarası (1'den başlar)
 *   limit    = sayfa başına kayıt (en fazla 100)
 *
 * Temizlenmiş değerler req.taskQuery nesnesine yazılır.
 */
function validateTaskQuery(req, res, next) {
  const errors = [];
  const query = {};

  const status = readSingle(req.query, 'status', errors);
  if (status) {
    if (STATUSES.includes(status)) query.status = status;
    else errors.push({ field: 'status', message: `status şu değerlerden biri olmalıdır: ${STATUSES.join(', ')}.` });
  }

  const priority = readSingle(req.query, 'priority', errors);
  if (priority) {
    if (PRIORITIES.includes(priority)) query.priority = priority;
    else errors.push({ field: 'priority', message: `priority şu değerlerden biri olmalıdır: ${PRIORITIES.join(', ')}.` });
  }

  const assignee = readSingle(req.query, 'assignee', errors);
  if (assignee) query.assignee = assignee;

  const project = readSingle(req.query, 'project', errors);
  if (project) query.project = project;

  const keyword = readSingle(req.query, 'keyword', errors);
  if (keyword) query.keyword = keyword;

  // Sıralama
  let sort = readSingle(req.query, 'sort', errors);
  let order = readSingle(req.query, 'order', errors);
  if (order && !['asc', 'desc'].includes(order.toLowerCase())) {
    errors.push({ field: 'order', message: 'order "asc" veya "desc" olmalıdır.' });
    order = undefined;
  }
  if (sort) {
    if (sort.startsWith('-')) {
      sort = sort.slice(1);
      order = 'desc';
    }
    if (SORTABLE_FIELDS.includes(sort)) query.sort = sort;
    else errors.push({ field: 'sort', message: `sort şu alanlardan biri olmalıdır: ${SORTABLE_FIELDS.join(', ')}.` });
  }
  query.order = order ? order.toLowerCase() : 'asc';

  // Sayfalama (page veya limit gönderilirse devreye girer)
  const page = parsePositiveInt(readSingle(req.query, 'page', errors), 'page', errors);
  const limit = parsePositiveInt(readSingle(req.query, 'limit', errors), 'limit', errors);
  if (limit !== undefined && limit > PAGINATION.maxLimit) {
    errors.push({ field: 'limit', message: `limit en fazla ${PAGINATION.maxLimit} olabilir.` });
  }
  if (page !== undefined || limit !== undefined) {
    query.page = page ?? 1;
    query.limit = limit ?? PAGINATION.defaultLimit;
  }

  if (errors.length > 0) {
    return next(new AppError('Geçersiz sorgu parametresi.', 400, errors));
  }

  req.taskQuery = query;
  return next();
}

/** /tasks/search için keyword parametresinin gönderildiğini kontrol eder. */
function requireKeyword(req, res, next) {
  if (!req.taskQuery || !req.taskQuery.keyword) {
    return next(
      new AppError('keyword parametresi zorunludur. Örnek: /tasks/search?keyword=backend', 400, [
        { field: 'keyword', message: 'Aranacak kelimeyi keyword parametresiyle gönderin.' },
      ]),
    );
  }
  return next();
}

module.exports = {
  validateIdParam,
  validateTaskQuery,
  requireKeyword,
};
