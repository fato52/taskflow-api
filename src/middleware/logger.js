const fs = require('fs');
const path = require('path');
const config = require('../config');

/**
 * Logger Middleware
 *
 * Her API isteğini şu bilgilerle kayıt altına alır:
 *   [zaman damgası] METHOD /endpoint DURUM_KODU - süre ms
 *
 * Örnek:
 *   [2026-12-13T12:00:00.000Z] POST /tasks 201 - 4.2 ms
 *
 * Kayıtlar hem konsola hem de logs/requests.log dosyasına yazılır.
 * Durum kodu ve süre, yanıt gönderildikten sonra ('finish' olayı) bilindiği için
 * satır o anda yazılır; zaman damgası ise isteğin geldiği andır.
 */

// Log klasörü yoksa oluştur
fs.mkdirSync(path.dirname(config.logFile), { recursive: true });

const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function colorForStatus(statusCode) {
  if (statusCode >= 500) return COLORS.red;
  if (statusCode >= 400) return COLORS.yellow;
  if (statusCode >= 300) return COLORS.cyan;
  return COLORS.green;
}

function logger(req, res, next) {
  const timestamp = new Date().toISOString();
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const line = `[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs.toFixed(1)} ms`;

    if (!config.logSilent) {
      if (process.stdout.isTTY) {
        const color = colorForStatus(res.statusCode);
        console.log(
          `${COLORS.dim}[${timestamp}]${COLORS.reset} ${req.method} ${req.originalUrl} ` +
            `${color}${res.statusCode}${COLORS.reset} - ${durationMs.toFixed(1)} ms`,
        );
      } else {
        console.log(line);
      }
    }

    // Dosyaya asenkron yaz; yazma hatası API'yi durdurmasın
    fs.appendFile(config.logFile, `${line}\n`, (err) => {
      if (err) console.error('Log dosyasına yazılamadı:', err.message);
    });
  });

  next();
}

module.exports = logger;
