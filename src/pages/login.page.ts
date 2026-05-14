import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object для страницы логина Element Web.
 *
 * Использует устойчивые локаторы: роли (role), placeholder-тексты,
 * aria-атрибуты. Избегает привязки к нестабильным CSS-классам.
 */
export class LoginPage {
  readonly page: Page;

  /** Поле ввода имени пользователя */
  readonly usernameInput: Locator;

  /** Поле ввода пароля */
  readonly passwordInput: Locator;

  /** Кнопка «Sign in» */
  readonly signInButton: Locator;

  /** Ссылка «Edit» для смены homeserver */
  readonly editHomeserverLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.getByRole('textbox', { name: /username/i });
    this.passwordInput = page.getByRole('textbox', { name: /password/i });
    this.signInButton = page.getByRole('button', { name: /sign in/i });
    this.editHomeserverLink = page.getByRole('link', { name: /edit/i });
  }

  /**
   * Переход на страницу логина.
   * Дожидается загрузки формы.
   */
  async goto(): Promise<void> {
    await this.page.goto('/#/login', { waitUntil: 'domcontentloaded' });
    await this.usernameInput.waitFor({ state: 'visible', timeout: 30_000 });
  }

  /**
   * Выполняет вход с указанными учётными данными.
   * Дожидается завершения логина — появления основного интерфейса.
   */
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();

    // Ожидаем, что после логина появится основной интерфейс мессенджера.
    // Element Web показывает список комнат; ждём появления поиска комнат
    // или заголовка, сигнализирующего об успешном входе.
    await this.page.waitForURL(/\/#\/home|#\/room/, { timeout: 30_000 }).catch(() => {
      // Fallback: ждём исчезновения формы логина
    });

    // Дополнительная проверка: кнопка логина должна исчезнуть
    await expect(this.signInButton).toBeHidden({ timeout: 30_000 });
  }
}
