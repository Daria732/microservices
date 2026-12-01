'use strict';

const { spawnSync } = require('node:child_process');

const npmCli = process.env.npm_execpath;

function runNpm(args) {
  if (!npmCli) {
    throw new Error('Не удалось определить путь к npm-cli.js');
  }

  run(process.execPath, [npmCli, ...args]);
}

function run(command, args) {
  console.log(`\n========================================`);
  console.log(`Запуск: ${command} ${args.join(' ')}`);
  console.log(`========================================\n`);

  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`Команда завершилась с ошибкой: ${command}`);
  }
}

function main() {
  let composeStarted = false;
  let hasError = false;

  try {
    runNpm(['run', 'build']);

    runNpm(['run', 'test:unit']);

    runNpm(['run', 'test:integration']);

    run('docker', ['compose', 'up', '-d', '--build']);
    composeStarted = true;

    runNpm(['run', 'smoke']);

    console.log('\nЛокальный CI завершён успешно!');
  } catch (error) {
    hasError = true;
    console.error('\nЛокальный CI завершился с ошибкой:');
    console.error(error.message);
  } finally {
    if (composeStarted) {
      console.log('\nОстановка Docker-контейнеров...');

      const result = spawnSync(
        'docker',
        ['compose', 'down'],
        { stdio: 'inherit' }
      );

      if (result.status !== 0) {
        hasError = true;
        console.error('Не удалось корректно остановить контейнеры.');
      }
    }
  }

  if (hasError) {
    process.exitCode = 1;
  }
}

main();
