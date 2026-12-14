const AppError = require('../utils/AppError');
const { STATUSES, PRIORITIES, LIMITS } = require('../utils/constants');

/**
 * Validation Middleware (Görev gövdesi doğrulama)
 *
 * POST, PUT ve PATCH isteklerinde gönderilen JSON gövdesini kontrol eder.
 * Geçersiz veya eksik veri varsa 400 Bad Request ve alan bazlı açıklayıcı
 * hata listesi döndürür. Geçerliyse temizlenmiş veriyi req.validatedBody'ye koyar.
 *
 * Kullanım:
 *   validateTask('create')  -> POST  /tasks       (title ve assignee zorunlu)
 *   validateTask('replace') -> PUT   /tasks/:id   (title ve assignee zorunlu)
 *   validateTask('update')  -> PATCH /tasks/:id   (en az bir alan zorunlu)
 */

const ALLOWED_FIELDS = ['title', 'description', 'status', 'priority', 'assignee', 'project', 'dueDate'];
const READ_ONLY_FIELDS = ['id', 'createdAt', 'updatedAt'];
const REQUIRED_FIELDS = ['title', 'assignee'];

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const isBlank = (value) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/** YYYY-MM-DD biçiminde ve takvimde gerçekten var olan bir tarih mi? (örn. 2026-02-30 geçersiz) */
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function checkLength(field, value, { min, max }) {
  const length = value.trim().length;
  if (min !== undefined && length < min) return `${field} en az ${min} karakter olmalıdır.`;
  if (max !== undefined && length > max) return `${field} en fazla ${max} karakter olabilir.`;
  return null;
}

// Her alan için kural: hata varsa mesaj, yoksa null döndürür
const rules = {
  title(value) {
    if (typeof value !== 'string') return 'title metin (string) olmalıdır.';
    return checkLength('title', value, LIMITS.title);
  },
  description(value) {
    if (value === null) return null;
    if (typeof value !== 'string') return 'description metin (string) olmalıdır.';
    return checkLength('description', value, LIMITS.description);
  },
  status(value) {
    if (!STATUSES.includes(value)) return `status şu değerlerden biri olmalıdır: ${STATUSES.join(', ')}.`;
    return null;
  },
  priority(value) {
    if (!PRIORITIES.includes(value)) return `priority şu değerlerden biri olmalıdır: ${PRIORITIES.join(', ')}.`;
    return null;
  },
  assignee(value) {
    if (typeof value !== 'string') return 'assignee metin (string) olmalıdır.';
    return checkLength('assignee', value, LIMITS.assignee);
  },
  project(value) {
    if (value === null) return null;
    if (typeof value !== 'string') return 'project metin (string) veya null olmalıdır.';
    return checkLength('project', value, LIMITS.project);
  },
  dueDate(value) {
    if (value === null || value === '') return null;
    if (!isValidDate(value)) return 'dueDate YYYY-MM-DD biçiminde geçerli bir tarih olmalıdır (örn. 2026-12-31).';
    return null;
  },
};

/** Metinleri kırpar, boş isteğe bağlı alanları null'a çevirir. */
function sanitize(body) {
  const clean = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] === undefined) continue;
    let value = body[field];
    if (typeof value === 'string') value = value.trim();
    if (field === 'description' && value === null) value = '';
    if ((field === 'project' || field === 'dueDate') && value === '') value = null;
    clean[field] = value;
  }
  return clean;
}

function validateTask(mode) {
  return (req, res, next) => {
    const body = req.body;

    if (!isPlainObject(body)) {
      return next(
        new AppError(
          'İstek gövdesi bir JSON nesnesi olmalıdır. "Content-Type: application/json" başlığını eklediğinizden emin olun.',
          400,
        ),
      );
    }

    const errors = [];
    const keys = Object.keys(body);

    // 1) Değiştirilemeyen veya bilinmeyen alanlar
    for (const key of keys) {
      if (READ_ONLY_FIELDS.includes(key)) {
        errors.push({ field: key, message: `${key} alanı sistem tarafından otomatik yönetilir, gönderilemez.` });
      } else if (!ALLOWED_FIELDS.includes(key)) {
        errors.push({
          field: key,
          message: `Bilinmeyen alan: "${key}". İzin verilen alanlar: ${ALLOWED_FIELDS.join(', ')}.`,
        });
      }
    }

    // 2) Zorunlu alanlar
    const missing = new Set();
    if (mode === 'create' || mode === 'replace') {
      for (const field of REQUIRED_FIELDS) {
        if (isBlank(body[field])) {
          missing.add(field);
          errors.push({ field, message: `${field} alanı zorunludur.` });
        }
      }
    }

    if (mode === 'update' && !keys.some((key) => ALLOWED_FIELDS.includes(key)) && errors.length === 0) {
      errors.push({
        field: null,
        message: `Güncellemek için en az bir alan gönderilmelidir: ${ALLOWED_FIELDS.join(', ')}.`,
      });
    }

    // 3) Alan bazlı kurallar
    for (const field of ALLOWED_FIELDS) {
      if (body[field] === undefined || missing.has(field)) continue;
      const message = rules[field](body[field]);
      if (message) errors.push({ field, message });
    }

    if (errors.length > 0) {
      return next(new AppError('Doğrulama hatası: gönderilen veriler geçersiz.', 400, errors));
    }

    req.validatedBody = sanitize(body);
    return next();
  };
}

module.exports = validateTask;
module.exports.isValidDate = isValidDate;
