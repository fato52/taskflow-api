const AppError = require('../utils/AppError');

/**
 * Hata yönetimi middleware'leri.
 * Tüm hatalar aynı JSON biçiminde döner:
 *   { "success": false, "message": "...", "errors": [ ... ] }
 */

/** Tanımlı olmayan bir adrese istek gelirse 404 döndürür. */
function notFound(req, res, next) {
  next(new AppError(`Endpoint bulunamadı: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Bir adres var ama istenen HTTP metodu desteklenmiyorsa 405 döndürür.
 * Örnek: DELETE /tasks (toplu silme yoktur)
 */
function methodNotAllowed(allowedMethods) {
  return (req, res, next) => {
    res.setHeader('Allow', allowedMethods.join(', '));
    next(
      new AppError(
        `${req.method} metodu bu adreste desteklenmiyor. Desteklenen metotlar: ${allowedMethods.join(', ')}.`,
        405,
      ),
    );
  };
}

/** Merkezi hata yakalayıcı. Express, 4 parametreli middleware'i hata yakalayıcı olarak tanır. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Bozuk JSON gövdesi (express.json() fırlatır)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Geçersiz JSON formatı. İstek gövdesini kontrol edin (tırnak, virgül, parantez).',
    });
  }

  // Çok büyük istek gövdesi
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'İstek gövdesi çok büyük.',
    });
  }

  // Bilinçli olarak fırlattığımız hatalar
  if (err instanceof AppError) {
    const body = { success: false, message: err.message };
    if (err.errors) body.errors = err.errors;
    return res.status(err.statusCode).json(body);
  }

  // Beklenmeyen hatalar: ayrıntıyı sunucu loguna yaz, istemciye genel mesaj ver
  console.error('Beklenmeyen hata:', err);
  return res.status(500).json({
    success: false,
    message: 'Sunucuda beklenmeyen bir hata oluştu.',
  });
}

module.exports = {
  notFound,
  methodNotAllowed,
  errorHandler,
};
