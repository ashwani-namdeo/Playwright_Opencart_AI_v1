import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import { MyAccountPage } from './MyAccountPage.js';

export class LoginPage {
    private readonly page: Page;

    // Locators
    private readonly headingReturningCustomer: Locator;
    private readonly txtEmail: Locator;
    private readonly txtPassword: Locator;
    private readonly btnLogin: Locator;
    private readonly msgWarning: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        this.headingReturningCustomer = page.getByRole('heading', { name: 'Returning Customer' });
        this.txtEmail = page.getByLabel('E-Mail Address');
        this.txtPassword = page.getByLabel('Password', { exact: true });
        this.btnLogin = page.getByRole('button', { name: 'Login' });
        this.msgWarning = page.getByText(/^\s*Warning:/);
    }

    /**
     * Gets the warning shown after a failed login (waits for it to appear)
     * @returns Promise<string> - Warning text, e.g. "Warning: No match for E-Mail Address and/or Password."
     */
    async getWarningMessage(): Promise<string> {
        try {
            await expect(this.msgWarning).toBeVisible();
            return (await this.msgWarning.textContent())?.trim() ?? '';
        } catch (error) {
            console.log(`Error reading login warning: ${error}`);
            return '';
        }
    }

    /**
     * Verifies the login page is displayed
     * @returns Promise<boolean> - true if the "Returning Customer" section is displayed
     */
    async isLoginPageExists(): Promise<boolean> {
        try {
            await expect(this.headingReturningCustomer).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking login page: ${error}`);
            return false;
        }
    }

    /**
     * Fills the E-Mail Address field
     * @param email - Email address to enter
     */
    async setEmail(email: string): Promise<void> {
        await this.txtEmail.fill(email);
    }

    /**
     * Fills the Password field
     * @param password - Password to enter
     */
    async setPassword(password: string): Promise<void> {
        await this.txtPassword.fill(password);
    }

    /**
     * Clicks the Login button
     */
    async clickLogin(): Promise<void> {
        // OpenCart's ajax form handler only works once the page is ready (DOMContentLoaded);
        // submitting earlier throws "$(...).button is not a function" and no request is sent
        await this.page.waitForLoadState('domcontentloaded');
        await this.btnLogin.click();
    }

    /**
     * Logs in with the given credentials
     * @param email - Customer email
     * @param password - Customer password
     * @returns Promise<MyAccountPage> - Instance of the My Account page
     */
    async login(email: string, password: string): Promise<MyAccountPage> {
        try {
            await this.setEmail(email);
            await this.setPassword(password);
            await this.clickLogin();
            return new MyAccountPage(this.page);
        } catch (error) {
            console.log(`Error during login: ${error}`);
            throw error;
        }
    }
}
