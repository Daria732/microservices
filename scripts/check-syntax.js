
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const directories = ['services', 'mocks', 'api', 'scripts'];

function collectFiles(directory) {
  const result = [];

  if (!fs.existsSync(directory)) {
    return result;
  }

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      result.push(...collectFiles(fullPath));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.js') &&
      fullPath !== __filename
    ) {
      result.push(fullPath);
    }
  }

  return result;
}

const files = directories.flatMap(collectFiles);

if (files.length === 0) {
  console.error('JavaScript-файлы для проверки не найдены.');
  process.exit(1);
}

let errors = 0;

console.log(`Проверка синтаксиса ${files.length} JavaScript-файлов...\n`);

for (const file of files) {
  const result = spawnSync(
    process.execPath,
    ['--check', file],
    { encoding: 'utf8' }
  );

  if (result.status !== 0) {
    errors++;
    console.error(`ОШИБКА: ${file}`);
    console.error(result.stderr || result.error?.message || 'Неизвестная ошибка');
  } else {
    console.log(`OK: ${file}`);
  }
}

if (errors > 0) {
  console.error(`\nНайдено ошибок: ${errors}`);
  process.exit(1);
}

console.log(`\nПроверка завершена успешно. Проверено файлов: ${files.length}`);
