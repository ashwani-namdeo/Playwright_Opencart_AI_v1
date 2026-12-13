import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';

export class AdminCustomerFormPage {
    private readonly page: Page;

    // Locators
    private readonly txtFirstName: Locator;
    private readonly txtLastName: Locator;
    private readonly txtEmail: Locator;
    private readonly chkStatus: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        this.txtFirstName = page.getByLabel('First Name');
        this.txtLastName = page.getByLabel('Last Name');
        this.txtEmail = page.getByLabel('E-Mail');
        // The Status switch has no associated label, so its id is used
        this.chkStatus = page.locator('#input-status');
    }

    /**
     * Verifies the customer edit form is displayed
     * @returns Promise<boolean> - true if the customer form is displayed
     */
    async isCustomerFormExists(): Promise<boolean> {
        try {
            await expect(this.page).toHaveURL(/route=customer\/customer\.form/);
            await expect(this.txtFirstName).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking customer form: ${error}`);
            return false;
        }
    }

    /**
     * Gets the First Name value
     * @returns Promise<string> - First name
     */
    async getFirstName(): Promise<string> {
        return await this.txtFirstName.inputValue();
    }

    /**
     * Gets the Last Name value
     * @returns Promise<string> - Last name
     */
    async getLastName(): Promise<string> {
        return await this.txtLastName.inputValue();
    }

    /**
     * Gets the E-Mail value
     * @returns Promise<string> - Email address
     */
    async getEmail(): Promise<string> {
        return await this.txtEmail.inputValue();
    }

    /**
     * Checks whether the customer Status switch is enabled
     * @returns Promise<boolean> - true if the customer is enabled
     */
    async isStatusEnabled(): Promise<boolean> {
        return await this.chkStatus.isChecked();
    }
}
