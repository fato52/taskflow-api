const path = require('path');
const createApp = require('./app');
const config = require('./config');
const taskStore = require('./services/taskStore');

/**
 * Uygulamanın giriş noktası.
 * Önce görev verisini dosyadan yükler, sonra HTTP sunucusunu başlatır.
 */
async function start() {
  await taskStore.init();

  const app = createApp();
  const server = app.listen(config.port, () => {
    const relative = (file) => path.relative(process.cwd(), file) || file;
    console.log('==============================================');
    console.log(' TaskFlow API çalışıyor');
    console.log(` Adres       : http://localhost:${config.port}`);
    console.log(` Veri dosyası: ${relative(config.dataFile)}`);
    console.log(` Log dosyası : ${relative(config.logFile)}`);
    console.log(' Durdurmak için Ctrl+C');
    console.log('==============================================');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`${config.port} portu kullanımda. Farklı bir port deneyin: PORT=4000 npm start`);
    } else {
      console.error('Sunucu başlatılamadı:', err);
    }
    process.exit(1);
  });

  // Ctrl+C ile düzgün kapanış
  const shutdown = () => {
    console.log('\nSunucu kapatılıyor...');
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Uygulama başlatılamadı:', err);
  process.exit(1);
});
