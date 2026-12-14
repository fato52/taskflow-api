/**
 * Basit CORS Middleware
 *
 * API'nin tarayıcıdaki bir ön yüz uygulamasından (React, Vue vb.)
 * çağrılabilmesi için gerekli başlıkları ekler. Ek paket kullanmaz.
 */
function cors(req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Tarayıcının ön kontrol (preflight) isteğine hemen yanıt ver
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
}

module.exports = cors;
