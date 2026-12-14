const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * Testler için API'yi geçici bir veri dosyasıyla, rastgele boş bir portta başlatır.
 * Böylece testler gerçek data/tasks.json dosyasına dokunmaz.
 *
 * Not: node --test her test dosyasını ayrı bir süreçte çalıştırır;
 * bu yüzden her dosya temiz bir örnek veriyle başlar.
 */
async function startTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'taskflow-test-'));
  process.env.DATA_FILE = path.join(tmpDir, 'tasks.json');
  process.env.LOG_FILE = path.join(tmpDir, 'requests.log');
  process.env.LOG_SILENT = 'true';

  // Ortam değişkenleri ayarlandıktan SONRA yüklenmeli
  const createApp = require('../../src/app');
  const taskStore = require('../../src/services/taskStore');
  await taskStore.init();

  const app = createApp();
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  /**
   * Küçük bir HTTP yardımcı fonksiyonu.
   * body bir nesne ise JSON olarak gönderilir; string ise olduğu gibi gönderilir.
   */
  async function api(method, url, body, headers = {}) {
    const options = { method, headers: { ...headers } };
    if (body !== undefined) {
      if (typeof body === 'string') {
        options.body = body;
      } else {
        options.body = JSON.stringify(body);
        options.headers['Content-Type'] = options.headers['Content-Type'] || 'application/json';
      }
    }
    const response = await fetch(`${baseUrl}${url}`, options);
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: response.status, headers: response.headers, body: json };
  }

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  return {
    api,
    close,
    baseUrl,
    dataFile: process.env.DATA_FILE,
    logFile: process.env.LOG_FILE,
  };
}

/** Diskteki veri dosyasını okur (kalıcılık testleri için): { lastId, tasks } */
function readDataFile(dataFile) {
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

/** Logger dosyaya asenkron yazdığı için kısa bir bekleme yardımcı fonksiyonu. */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = { startTestServer, readDataFile, wait };
