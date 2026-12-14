const express = require('express');
const taskController = require('../controllers/taskController');
const validateTask = require('../middleware/validateTask');
const { validateIdParam, validateTaskQuery, requireKeyword } = require('../middleware/validateRequest');
const { methodNotAllowed } = require('../middleware/errorHandlers');

/**
 * Görev route'ları — /tasks altında çalışır.
 *
 * ÖNEMLİ: /search ve /assignee/:name, /:id'den ÖNCE tanımlanmalıdır.
 * Aksi halde Express "search" kelimesini bir görev ID'si sanar.
 */
const router = express.Router();

// /tasks
router
  .route('/')
  .get(validateTaskQuery, taskController.listTasks) // Görev listeleme (+ filtre, sıralama, sayfalama)
  .post(validateTask('create'), taskController.createTask) // Görev ekleme
  .all(methodNotAllowed(['GET', 'POST']));

// /tasks/search?keyword=...
router
  .route('/search')
  .get(validateTaskQuery, requireKeyword, taskController.searchTasks) // Görev arama
  .all(methodNotAllowed(['GET']));

// /tasks/assignee/:name
router
  .route('/assignee/:name')
  .get(validateTaskQuery, taskController.listTasksByAssignee) // Çalışan bazlı listeleme
  .all(methodNotAllowed(['GET']));

// /tasks/:id
router
  .route('/:id')
  .all(validateIdParam)
  .get(taskController.getTask) // Görev detayı
  .put(validateTask('replace'), taskController.replaceTask) // Görev güncelleme (tam)
  .patch(validateTask('update'), taskController.updateTask) // Görev güncelleme (kısmi)
  .delete(taskController.deleteTask) // Görev silme
  .all(methodNotAllowed(['GET', 'PUT', 'PATCH', 'DELETE']));

module.exports = router;
