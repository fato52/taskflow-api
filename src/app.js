const express = require('express');
const logger = require('./middleware/logger');
const cors = require('./middleware/cors');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandlers');

/**
 * Express uygulamasını oluşturur.
 * Sunucuyu başlatma işi server.js'tedir; böylece uygulama testlerde de
 * ayrı bir portta kolayca çalıştırılabilir.
 *
 * Middleware sırası önemlidir:
 *   1. logger       -> her isteği kaydeder (hatalı istekler dahil)
 *   2. cors         -> tarayıcı erişimi için başlıklar
 *   3. express.json -> JSON gövdesini req.body'ye çevirir
 *   4. routes       -> /tasks, /reports ...
 *   5. notFound     -> eşleşmeyen adresler için 404
 *   6. errorHandler -> tüm hataları standart JSON'a çevirir
 */
function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('json spaces', 2);

  app.use(logger);
  app.use(cors);
  app.use(express.json({ limit: '100kb' }));

  app.use('/', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
