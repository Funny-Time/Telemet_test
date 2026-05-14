import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { RoomPage } from '../pages/room.page';


const env = {
  baseUrl: process.env.ELEMENT_BASE_URL || 'https://app.element.io',
  homeserverUrl: process.env.HOMESERVER_URL || 'https://matrix.org',
  user: process.env.MATRIX_USERNAME || 'test_user',
  password: process.env.MATRIX_PASSWORD || 'test_password',
  roomId: process.env.MATRIX_ROOM_ID || '',
  roomName: process.env.MATRIX_ROOM_NAME || 'Test Room',
};

test.describe('web client — отправка текстового сообщения', () => {
  test('пользователь видит своё сообщение в ленте после отправки', async ({ page }) => {
    const login = new LoginPage(page);
    const room = new RoomPage(page);

    await login.open(env.baseUrl);
    await login.ensureHomeserver(env.homeserverUrl);
    await login.login(env.user, env.password);
    await login.expectLoggedIn();

    if (env.roomId) {
      await room.openRoomById(env.roomId);
    } else {
      await room.openRoomByName(env.roomName);
    }

    const messageText = `QA autotest ${new Date().toISOString()} — ${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    await room.sendMessage(messageText);
    await room.expectMessageDelivered(messageText);
  });

  test('два последовательных сообщения попадают в ленту в правильном порядке', async ({ page }) => {
    const login = new LoginPage(page);
    const room = new RoomPage(page);

    await login.open(env.baseUrl);
    await login.ensureHomeserver(env.homeserverUrl);
    await login.login(env.user, env.password);
    await login.expectLoggedIn();

    if (env.roomId) {
      await room.openRoomById(env.roomId);
    } else {
      await room.openRoomByName(env.roomName);
    }

    const stamp = Date.now();
    const first = `QA #1 ${stamp}`;
    const second = `QA #2 ${stamp}`;

    await room.sendMessage(first);
    await room.expectMessageVisible(first);

    await room.sendMessage(second);
    const secondLocator = await room.expectMessageVisible(second);

    const firstBox = await page.getByText(first, { exact: true }).first().boundingBox();
    const secondBox = await secondLocator.boundingBox();
    expect(firstBox).not.toBeNull();
    expect(secondBox).not.toBeNull();
    expect(secondBox!.y).toBeGreaterThan(firstBox!.y);
  });
});
