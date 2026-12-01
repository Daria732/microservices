'use strict';

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://localhost:8080';
const TOKEN = process.env.SMOKE_TOKEN || 'mock-jwt-smoke-test';

async function waitForGateway(timeout = 30000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeout) {
    try {
      const response = await fetch(`${BASE_URL}/api/v1/products`, {
        signal: AbortSignal.timeout(3000),
      });

      if (response.status === 401) {
        console.log('OK: API Gateway запущен.');
        return;
      }
    } catch {
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error('API Gateway не запустился за 30 секунд.');
}

async function check(name, url, expectedStatus, authorized = false) {
  const headers = {};

  if (authorized) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }

  const response = await fetch(url, { headers });

  if (response.status !== expectedStatus) {
    throw new Error(
      `${name}: ожидался HTTP ${expectedStatus}, получен HTTP ${response.status}`
    );
  }

  console.log(`OK: ${name} — HTTP ${response.status}`);
  return response;
}

async function main() {
  console.log(`Smoke-тест системы: ${BASE_URL}\n`);

  await waitForGateway();

  await check(
    'Отказ без токена',
    `${BASE_URL}/api/v1/products`,
    401
  );

  const response = await check(
    'Поиск продуктов через Gateway',
    `${BASE_URL}/api/v1/products`,
    200,
    true
  );

  const data = await response.json();

  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new Error('Список продуктов пуст или имеет неверный формат.');
  }

  if (!data.items.some((product) => product.productId === 'product-123')) {
    throw new Error('Тестовый продукт product-123 не найден.');
  }

  console.log(`OK: получено продуктов: ${data.items.length}`);

  await check(
    'Нереализованный сервис рецептов',
    `${BASE_URL}/api/v1/recipes`,
    501,
    true
  );

  console.log('\nSmoke-тест завершён успешно.');
}

main().catch((error) => {
  console.error('\nSmoke-тест завершился с ошибкой:');
  console.error(error.message);
  process.exitCode = 1;
});
