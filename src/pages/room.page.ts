import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object для работы с комнатой в Element Web.
 *
 * Покрывает: навигацию к комнате, отправку сообщения,
 * проверку отображения сообщения в ленте.
 */
export class RoomPage {
  readonly page: Page;

  /** Поле ввода сообщения (contenteditable div в Element Web) */
  readonly messageInput: Locator;

  /** Кнопка отправки сообщения */
  readonly sendButton: Locator;

  /** Контейнер ленты сообщений */
  readonly messageTimeline: Locator;

  constructor(page: Page) {
    this.page = page;

    // Element Web использует contenteditable для ввода; ищем по role и aria-label
    this.messageInput = page.getByRole('textbox', { name: /send a message/i });

    // Кнопка отправки
    this.sendButton = page.getByRole('button', { name: /send message/i });

    // Лента сообщений — ищем по role или aria
    this.messageTimeline = page.locator('[role="list"]').first();
  }

  /**
   * Открывает комнату по имени из бокового списка.
   */
  async openRoomByName(roomName: string): Promise<void> {
    // Кликаем по названию комнаты в списке
    const roomTile = this.page.getByRole('treeitem', { name: new RegExp(roomName, 'i') });
    await roomTile.click();

    // Ждём, что заголовок комнаты стал видимым
    await expect(
      this.page.getByRole('heading', { name: new RegExp(roomName, 'i') })
    ).toBeVisible({ timeout: 15_000 });
  }

  /**
   * Отправляет текстовое сообщение в открытую комнату.
   */
  async sendMessage(text: string): Promise<void> {
    await this.messageInput.waitFor({ state: 'visible', timeout: 10_000 });
    await this.messageInput.fill(text);

    // Используем Enter для отправки — универсальный и стабильный способ
    await this.messageInput.press('Enter');
  }

  /**
   * Проверяет, что сообщение с заданным текстом видно в ленте.
   * Ищет последнее вхождение текста среди элементов ленты.
   */
  async expectMessageVisible(text: string): Promise<void> {
    const messageBubble = this.page.locator('.mx_EventTile_body, [data-testid="event-tile-body"]')
      .getByText(text, { exact: false })
      .last();

    await expect(messageBubble).toBeVisible({ timeout: 15_000 });
  }

  /**
   * Проверяет, что последнее сообщение в ленте содержит заданный текст.
   * Альтернативный способ проверки — через текстовое содержимое.
   */
  async expectLastMessageContains(text: string): Promise<void> {
    // Ищем все тела сообщений и проверяем последнее
    const allMessages = this.page.locator('.mx_EventTile_body, [data-testid="event-tile-body"]');
    const lastMessage = allMessages.last();

    await expect(lastMessage).toBeVisible({ timeout: 15_000 });
    await expect(lastMessage).toContainText(text);
  }

  /**
   * Дополнительная проверка: закрыть диалог верификации/уведомлений,
   * если он появляется после логина (типичная нестабильность Element Web).
   */
  async dismissDialogsIfAny(): Promise<void> {
    const skipButton = this.page.getByRole('button', { name: /skip|not now|later|close/i });
    if (await skipButton.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await skipButton.click();
    }
  }
}
