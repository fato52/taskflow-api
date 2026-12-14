const fs = require('fs/promises');
const path = require('path');
const config = require('../config');

/**
 * Görev verisinin saklandığı katman (veri erişim katmanı).
 *
 * - Görevler data/tasks.json dosyasında JSON olarak tutulur:
 *     { "lastId": 8, "tasks": [ ... ] }
 *   lastId, verilen son ID'dir. Böylece silinen bir görevin ID'si
 *   yeni bir göreve tekrar verilmez.
 * - Uygulama açılırken dosya belleğe okunur; her ekleme/güncelleme/silme
 *   işleminden sonra dosyaya geri yazılır.
 * - Dosya yoksa data/seed.json içindeki örnek görevlerle oluşturulur.
 * - Yazma işlemleri sıraya alınır, böylece aynı anda gelen iki istek
 *   dosyayı bozamaz. Dosya önce geçici bir dosyaya yazılır, sonra
 *   yeniden adlandırılır (yarım kalmış yazma riskine karşı).
 */

let tasks = [];
let lastId = 0;
let initPromise = null;
let writeQueue = Promise.resolve();

const clone = (value) => structuredClone(value);
const now = () => new Date().toISOString();

/**
 * Veri dosyasını okur. Dosya { lastId, tasks } biçiminde olmalıdır.
 * (Eski biçim olan düz dizi [ ... ] de kabul edilir.)
 */
async function readDataFile(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  const parsed = JSON.parse(raw);
  const list = Array.isArray(parsed) ? parsed : parsed.tasks;
  if (!Array.isArray(list)) {
    throw new Error(`${filePath} geçerli bir görev listesi içermiyor.`);
  }
  const maxId = list.reduce((max, task) => Math.max(max, task.id), 0);
  const storedLastId = Number.isInteger(parsed.lastId) ? parsed.lastId : 0;
  return { tasks: list, lastId: Math.max(maxId, storedLastId) };
}

function persist() {
  const snapshot = `${JSON.stringify({ lastId, tasks }, null, 2)}\n`;
  const target = config.dataFile;

  // Önceki yazma hata verse bile kuyruk çalışmaya devam etsin
  writeQueue = writeQueue
    .catch(() => {})
    .then(async () => {
      await fs.mkdir(path.dirname(target), { recursive: true });
      const tmpFile = `${target}.tmp`;
      await fs.writeFile(tmpFile, snapshot, 'utf8');
      await fs.rename(tmpFile, target);
    });

  return writeQueue;
}

/**
 * Veriyi dosyadan belleğe yükler. Birden fazla kez çağrılsa da yalnızca bir kez çalışır.
 */
function init() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        ({ tasks, lastId } = await readDataFile(config.dataFile));
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
        // tasks.json yoksa örnek veriyle oluştur
        ({ tasks, lastId } = await readDataFile(config.seedFile));
        await persist();
      }
    })();
  }
  return initPromise;
}

function nextId() {
  lastId += 1;
  return lastId;
}

function findIndex(id) {
  return tasks.findIndex((task) => task.id === id);
}

/** Tüm görevlerin kopyasını döndürür. */
async function getAll() {
  await init();
  return clone(tasks);
}

/** ID'ye göre tek görev döndürür, bulunamazsa null. */
async function getById(id) {
  await init();
  const task = tasks.find((t) => t.id === id);
  return task ? clone(task) : null;
}

/** Yeni görev oluşturur. */
async function create(data) {
  await init();
  const timestamp = now();
  const task = {
    id: nextId(),
    title: data.title,
    description: data.description ?? '',
    status: data.status ?? 'pending',
    priority: data.priority ?? 'medium',
    assignee: data.assignee,
    project: data.project ?? null,
    dueDate: data.dueDate ?? null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  tasks.push(task);
  await persist();
  return clone(task);
}

/** Görevi tamamen değiştirir (PUT). Gönderilmeyen isteğe bağlı alanlar varsayılana döner. */
async function replace(id, data) {
  await init();
  const index = findIndex(id);
  if (index === -1) return null;

  const existing = tasks[index];
  const task = {
    id: existing.id,
    title: data.title,
    description: data.description ?? '',
    status: data.status ?? 'pending',
    priority: data.priority ?? 'medium',
    assignee: data.assignee,
    project: data.project ?? null,
    dueDate: data.dueDate ?? null,
    createdAt: existing.createdAt,
    updatedAt: now(),
  };
  tasks[index] = task;
  await persist();
  return clone(task);
}

/** Görevin yalnızca gönderilen alanlarını günceller (PATCH). */
async function update(id, changes) {
  await init();
  const index = findIndex(id);
  if (index === -1) return null;

  const task = { ...tasks[index], ...changes, updatedAt: now() };
  tasks[index] = task;
  await persist();
  return clone(task);
}

/** Görevi siler ve silinen görevi döndürür, bulunamazsa null. */
async function remove(id) {
  await init();
  const index = findIndex(id);
  if (index === -1) return null;

  const [removed] = tasks.splice(index, 1);
  await persist();
  return clone(removed);
}

module.exports = {
  init,
  getAll,
  getById,
  create,
  replace,
  update,
  remove,
};
