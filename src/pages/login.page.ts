import { type Page, type Locator, expect } from '@playwright/test';


export class LoginPage {
  readonly page: Page;

  readonly usernameInput: Locator;

  readonly passwordInput: Locator;

  readonly signInButton: Locator;

  readonly editHomeserverLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.getByRole('textbox', { name: /username/i });
    this.passwordInput = page.getByRole('textbox', { name: /password/i });
    this.signInButton = page.getByRole('button', { name: /sign in/i });
    this.editHomeserverLink = page.getByRole('link', { name: /edit/i });
  }


  async open(baseUrl: string): Promise<void> {
    await this.page.goto(`${baseUrl}/#/login`, { waitUntil: 'domcontentloaded' });
    await this.usernameInput.waitFor({ state: 'visible', timeout: 30_000 });
  }


  async ensureHomeserver(homeserverUrl: string): Promise<void> {
    await this.editHomeserverLink.click();

    const homeserverInput = this.page.getByRole('textbox', { name: /homeserver/i });
    await homeserverInput.waitFor({ state: 'visible', timeout: 10_000 });
    await homeserverInput.clear();
    await homeserverInput.fill(homeserverUrl);

    const continueButton = this.page.getByRole('button', { name: /continue/i });
    await continueButton.click();

    await this.usernameInput.waitFor({ state: 'visible', timeout: 15_000 });
  }


  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();

    await this.page.waitForURL(/\/#\/home|#\/room/, { timeout: 30_000 }).catch(() => {
    });
  }


  async expectLoggedIn(): Promise<void> {
    await expect(this.signInButton).toBeHidden({ timeout: 30_000 });

    const mainUI = this.page.getByRole('search').or(
      this.page.getByRole('navigation')
    );
    await expect(mainUI.first()).toBeVisible({ timeout: 15_000 });
  }
}
