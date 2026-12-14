const express = require('express');
const taskRoutes = require('./taskRoutes');
const reportRoutes = require('./reportRoutes');
const { version } = require('../../package.json');

/**
 * Ana router: tüm route modüllerini tek noktada birleştirir.
 */
const router = express.Router();

const ENDPOINTS = [
  { method: 'GET', path: '/', description: 'API bilgisi ve endpoint listesi' },
  { method: 'GET', path: '/health', description: 'Sunucu sağlık kontrolü' },
  { method: 'GET', path: '/tasks', description: 'Tüm görevleri listele (filtre, sıralama, sayfalama destekli)' },
  { method: 'POST', path: '/tasks', description: 'Yeni görev oluştur' },
  { method: 'GET', path: '/tasks/:id', description: 'Görev detayını getir' },
  { method: 'PUT', path: '/tasks/:id', description: 'Görevi tamamen güncelle' },
  { method: 'PATCH', path: '/tasks/:id', description: 'Görevi kısmen güncelle (örn. durum)' },
  { method: 'DELETE', path: '/tasks/:id', description: 'Görevi sil' },
  { method: 'GET', path: '/tasks/search?keyword=', description: 'Görevlerde arama yap' },
  { method: 'GET', path: '/tasks/assignee/:name', description: 'Çalışana atanmış görevleri listele' },
  { method: 'GET', path: '/reports/completed', description: 'Tamamlanan görev sayısı' },
  { method: 'GET', path: '/reports/pending', description: 'Bekleyen görev sayısı' },
  { method: 'GET', path: '/reports/summary', description: 'Genel sistem özeti' },
];

router.get('/', (req, res) => {
  res.json({
    success: true,
    name: 'TaskFlow API',
    description: 'Görev ve Proje Yönetim Sistemi REST API',
    version,
    endpoints: ENDPOINTS,
  });
});

router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.use('/tasks', taskRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
