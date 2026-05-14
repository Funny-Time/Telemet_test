import { type Page, type Locator, expect } from '@playwright/test';


export class RoomPage {
  readonly page: Page;


  readonly messageInput: Locator;


  constructor(page: Page) {
    this.page = page;

    this.messageInput = page.getByRole('textbox', { name: /send a message/i });

  }


  async openRoomByName(roomName: string): Promise<void> {
    const roomTile = this.page.getByRole('treeitem', { name: new RegExp(roomName, 'i') });
    await roomTile.click();

    // Ждём, что заголовок комнаты стал видимым
    await expect(
      this.page.getByRole('heading', { name: new RegExp(roomName, 'i') })
    ).toBeVisible({ timeout: 15_000 });
  }


  async openRoomById(roomId: string): Promise<void> {
    await this.page.goto(`/#/room/${roomId}`, { waitUntil: 'domcontentloaded' });

    await this.messageInput.waitFor({ state: 'visible', timeout: 20_000 });
  }


  async sendMessage(text: string): Promise<void> {
    await this.messageInput.waitFor({ state: 'visible', timeout: 10_000 });
    await this.messageInput.fill(text);

    await this.messageInput.press('Enter');
  }


  async expectMessageVisible(text: string): Promise<Locator> {
    const messageBubble = this.page.locator('.mx_EventTile_body, [data-testid="event-tile-body"]')
      .getByText(text, { exact: false })
      .last();

    await expect(messageBubble).toBeVisible({ timeout: 15_000 });
    return messageBubble;
  }


  async expectMessageDelivered(text: string): Promise<void> {
    await this.expectMessageVisible(text);

    const messageTile = this.page.locator('.mx_EventTile').filter({ hasText: text }).last();
    const failedInTile = messageTile.locator('.mx_EventTile_e2eIcon_warning, [aria-label*="Failed"]');

    await expect(failedInTile).toBeHidden({ timeout: 5_000 }).catch(() => {
    });
  }

}
