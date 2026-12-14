/**
 * Uygulama içinde bilinçli olarak fırlatılan hatalar için özel hata sınıfı.
 * statusCode: döndürülecek HTTP durum kodu (400, 404 vb.)
 * errors:     (isteğe bağlı) alan bazlı hata listesi
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = AppError;
