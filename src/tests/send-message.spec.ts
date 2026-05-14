import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { RoomPage } from '../pages/room.page';

/**
 * E2E-тест: отправка текстового сообщения в Element Web.
 *
 * Сценарий:
 * 1. Логин в веб-клиент.
 * 2. Открытие существующей комнаты.
 * 3. Отправка текстового сообщения.
 * 4. Проверка, что сообщение отображается в ленте.
 *
 * Переменные окружения (задаются через .env или CI):
 *   MATRIX_USERNAME — имя пользователя
 *   MATRIX_PASSWORD — пароль
 *   MATRIX_ROOM_NAME — название комнаты для теста
 */

// Тестовые данные из окружения
const USERNAME = process.env.MATRIX_USERNAME || 'test_user';
const PASSWORD = process.env.MATRIX_PASSWORD || 'test_password';
const ROOM_NAME = process.env.MATRIX_ROOM_NAME || 'Test Room';

test.describe('Отправка текстового сообщения', () => {

  test('Пользователь отправляет сообщение и видит его в ленте', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const roomPage = new RoomPage(page);

    // Генерируем уникальный текст сообщения с временной меткой,
    // чтобы точно идентифицировать именно наше сообщение в ленте
    const messageText = `Hello, Matrix! [${Date.now()}]`;

    // --- Шаг 1: Логин ---
    await test.step('Логин в Element Web', async () => {
      await loginPage.goto();
      await loginPage.login(USERNAME, PASSWORD);
    });

    // --- Шаг 2: Закрытие всплывающих диалогов (если есть) ---
    await test.step('Закрытие диалогов после логина', async () => {
      await roomPage.dismissDialogsIfAny();
    });

    // --- Шаг 3: Открытие комнаты ---
    await test.step(`Открытие комнаты «${ROOM_NAME}»`, async () => {
      await roomPage.openRoomByName(ROOM_NAME);
    });

    // --- Шаг 4: Отправка сообщения ---
    await test.step('Отправка текстового сообщения', async () => {
      await roomPage.sendMessage(messageText);
    });

    // --- Шаг 5: Проверка отображения ---
    await test.step('Проверка: сообщение видно в ленте', async () => {
      await roomPage.expectMessageVisible(messageText);
    });

    // --- Шаг 6: Дополнительная проверка содержимого последнего сообщения ---
    await test.step('Проверка: последнее сообщение содержит отправленный текст', async () => {
      await roomPage.expectLastMessageContains(messageText);
    });
  });
});
