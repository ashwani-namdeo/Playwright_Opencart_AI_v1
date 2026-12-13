import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';

/** Customer details entered on the registration form */
export interface RegistrationData {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    /** Only used by OpenCart 3.x stores, where Telephone is a required field */
    telephone?: string;
}

/** Fallback telephone for OpenCart 3.x stores when none is supplied (must be 3-32 characters) */
const DEFAULT_TELEPHONE: string = '9876543210';

export class RegistrationPage {
    private readonly page: Page;

    // Locators
    private readonly headingRegister: Locator;
    private readonly txtFirstName: Locator;
    private readonly txtLastName: Locator;
    private readonly txtEmail: Locator;
    private readonly txtTelephone: Locator;
    private readonly txtPassword: Locator;
    private readonly txtPasswordConfirm: Locator;
    private readonly chkPrivacyPolicy: Locator;
    private readonly btnContinue: Locator;
    private readonly headingConfirmation: Locator;

    constructor(page: Page) {
        this.page = page;

        // Page content only: some stores (e.g. tutorialsninja) render the logo as an <h1> in the header
        const content: Locator = page.locator('#content');

        // Initialize locators
        this.headingRegister = content.getByRole('heading', { name: 'Register Account', level: 1 });
        this.txtFirstName = page.getByLabel('First Name');
        this.txtLastName = page.getByLabel('Last Name');
        this.txtEmail = page.getByLabel('E-Mail');
        // Telephone and Password Confirm exist only on OpenCart 3.x stores
        this.txtTelephone = page.getByLabel('Telephone');
        // exact: 3.x also has a "Password Confirm" field
        this.txtPassword = page.getByLabel('Password', { exact: true });
        this.txtPasswordConfirm = page.getByLabel('Password Confirm');
        // The Privacy Policy checkbox has no accessible name, so its name attribute is used
        this.chkPrivacyPolicy = page.locator('input[name="agree"]');
        this.btnContinue = content.getByRole('button', { name: 'Continue' });
        this.headingConfirmation = content.getByRole('heading', { level: 1 });
    }

    /**
     * Verifies the registration page is displayed
     * @returns Promise<boolean> - true if the "Register Account" heading is displayed
     */
    async isRegistrationPageExists(): Promise<boolean> {
        try {
            await expect(this.headingRegister).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking registration page: ${error}`);
            return false;
        }
    }

    /**
     * Fills the First Name field
     * @param firstName - First name to enter
     */
    async setFirstName(firstName: string): Promise<void> {
        await this.txtFirstName.fill(firstName);
    }

    /**
     * Fills the Last Name field
     * @param lastName - Last name to enter
     */
    async setLastName(lastName: string): Promise<void> {
        await this.txtLastName.fill(lastName);
    }

    /**
     * Fills the E-Mail field
     * @param email - Email address to enter
     */
    async setEmail(email: string): Promise<void> {
        await this.txtEmail.fill(email);
    }

    /**
     * Fills the Telephone field if the store has one (OpenCart 3.x)
     * @param telephone - Telephone number to enter
     */
    async setTelephone(telephone: string): Promise<void> {
        if (await this.txtTelephone.isVisible()) {
            await this.txtTelephone.fill(telephone);
        }
    }

    /**
     * Fills the Password field, and the Password Confirm field if the store has one (OpenCart 3.x)
     * @param password - Password to enter
     */
    async setPassword(password: string): Promise<void> {
        await this.txtPassword.fill(password);
        if (await this.txtPasswordConfirm.isVisible()) {
            await this.txtPasswordConfirm.fill(password);
        }
    }

    /**
     * Ticks the "I have read and agree to the Privacy Policy" checkbox
     */
    async setPrivacyPolicy(): Promise<void> {
        await this.chkPrivacyPolicy.check();
    }

    /**
     * Submits the registration form
     */
    async clickContinue(): Promise<void> {
        // OpenCart's ajax form handler only works once the page is ready (DOMContentLoaded);
        // submitting earlier throws "$(...).button is not a function" and no request is sent
        await this.page.waitForLoadState('domcontentloaded');
        await this.btnContinue.click();
    }

    /**
     * Fills and submits the complete registration form
     * @param userData - Customer details to register
     */
    async completeRegistration(userData: RegistrationData): Promise<void> {
        try {
            // Filling First Name first also waits for the form to render before the optional-field checks
            await this.setFirstName(userData.firstName);
            await this.setLastName(userData.lastName);
            await this.setEmail(userData.email);
            await this.setTelephone(userData.telephone ?? DEFAULT_TELEPHONE);
            await this.setPassword(userData.password);
            await this.setPrivacyPolicy();
            await this.clickContinue();
        } catch (error) {
            console.log(`Error completing registration: ${error}`);
            throw error;
        }
    }

    /**
     * Gets the confirmation heading shown after a successful registration
     * @returns Promise<string> - The confirmation heading text
     */
    async getConfirmationMsg(): Promise<string> {
        await this.page.waitForURL(/route=account\/success/);
        return (await this.headingConfirmation.textContent())?.trim() ?? '';
    }
}
