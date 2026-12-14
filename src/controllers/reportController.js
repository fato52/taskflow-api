const taskStore = require('../services/taskStore');
const { statusReport, summaryReport } = require('../services/reportService');

/**
 * Raporlama Servisleri - Controller
 */

/** GET /reports/completed — Tamamlanan görev sayısı ve listesi */
async function completedReport(req, res) {
  const tasks = await taskStore.getAll();
  return res.status(200).json({ success: true, data: statusReport(tasks, 'completed') });
}

/** GET /reports/pending — Bekleyen görev sayısı ve listesi */
async function pendingReport(req, res) {
  const tasks = await taskStore.getAll();
  return res.status(200).json({ success: true, data: statusReport(tasks, 'pending') });
}

/** GET /reports/summary — Genel sistem özeti */
async function systemSummary(req, res) {
  const tasks = await taskStore.getAll();
  return res.status(200).json({ success: true, data: summaryReport(tasks) });
}

module.exports = {
  completedReport,
  pendingReport,
  systemSummary,
};
