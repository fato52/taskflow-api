/**
 * Metni karşılaştırma ve arama için normalleştirir:
 *  - Türkçe kurallarıyla küçük harfe çevirir (İ -> i, I -> ı)
 *  - "ı" harfini "i" yapar ve Türkçe karakterlerdeki işaretleri kaldırır
 *    (ç -> c, ğ -> g, ö -> o, ş -> s, ü -> u)
 *
 * Böylece "Görev", "GOREV" ve "gorev" aramaları aynı sonucu verir.
 */
function normalizeText(value) {
  return String(value ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

module.exports = { normalizeText };
