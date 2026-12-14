const path = require('path');

/**
 * Uygulama ayarları.
 * Tüm değerler ortam değişkenleriyle (environment variables) değiştirilebilir.
 * Örnek: PORT=4000 npm start
 */
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const config = {
  port: Number(process.env.PORT) || 3000,

  // Görevlerin saklandığı JSON dosyası
  dataFile: process.env.DATA_FILE || path.join(ROOT_DIR, 'data', 'tasks.json'),

  // İlk çalıştırmada kullanılan örnek veri dosyası
  seedFile: path.join(ROOT_DIR, 'data', 'seed.json'),

  // İstek loglarının yazıldığı dosya
  logFile: process.env.LOG_FILE || path.join(ROOT_DIR, 'logs', 'requests.log'),

  // LOG_SILENT=true ise loglar konsola yazılmaz (testlerde kullanılır)
  logSilent: process.env.LOG_SILENT === 'true',
};

module.exports = config;
