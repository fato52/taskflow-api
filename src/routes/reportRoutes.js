const express = require('express');
const reportController = require('../controllers/reportController');
const { methodNotAllowed } = require('../middleware/errorHandlers');

/**
 * Rapor route'ları — /reports altında çalışır.
 */
const router = express.Router();

router.route('/completed').get(reportController.completedReport).all(methodNotAllowed(['GET']));
router.route('/pending').get(reportController.pendingReport).all(methodNotAllowed(['GET']));
router.route('/summary').get(reportController.systemSummary).all(methodNotAllowed(['GET']));

module.exports = router;
