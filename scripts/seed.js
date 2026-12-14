const fs = require('fs');
const path = require('path');
const config = require('../src/config');

/**
 * data/tasks.json dosyasını data/seed.json içindeki örnek görevlerle sıfırlar.
 * Kullanım: npm run seed
 */
fs.mkdirSync(path.dirname(config.dataFile), { recursive: true });
fs.copyFileSync(config.seedFile, config.dataFile);

const { tasks } = JSON.parse(fs.readFileSync(config.dataFile, 'utf8'));
console.log(`Veri sıfırlandı: ${tasks.length} örnek görev yüklendi -> ${path.relative(process.cwd(), config.dataFile)}`);
