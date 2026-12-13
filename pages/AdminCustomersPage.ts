import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import { AdminCustomerFormPage } from './AdminCustomerFormPage.js';

export class AdminCustomersPage {
    /** How long to wait for the filtered customer list to load (ms) */
    private static readonly LIST_TIMEOUT: number = 20_000;

    private readonly page: Page;

    // Locators
    private readonly headingCustomers: Locator;
    private readonly txtFilterEmail: Locator;
    private readonly btnFilter: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        this.headingCustomers = page.getByRole('heading', { name: 'Customers', level: 1 });
        // The filter's visible label is not linked to the input, so getByLabel() finds nothing; its role name works
        this.txtFilterEmail = page.getByRole('textbox', { name: 'E-Mail' });
        this.btnFilter = page.getByRole('button', { name: 'Filter' });
    }

    /**
     * Returns the customer list rows whose E-Mail cell matches the given email.
     * Columns: (select) | Customer Name | E-Mail | Customer Group | Date Added | Action
     * @param email - Exact customer email
     * @returns Locator - Matching rows
     */
    private customerRows(email: string): Locator {
        return this.page.getByRole('row').filter({
            has: this.page.getByRole('cell', { name: email, exact: true }),
        });
    }

    /**
     * Verifies the customer list page is displayed
     * @returns Promise<boolean> - true if the Customers list with its filter is displayed
     */
    async isCustomersPageExists(): Promise<boolean> {
        try {
            await expect(this.page).toHaveURL(/route=customer\/customer&/);
            await expect(this.headingCustomers).toBeVisible();
            await expect(this.txtFilterEmail).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking admin customers page: ${error}`);
            return false;
        }
    }

    /**
     * Filters the customer list by email
     * @param email - Email to filter by
     */
    async filterByEmail(email: string): Promise<void> {
        await this.txtFilterEmail.fill(email);
        // The Filter click handler is attached by a script at the end of the page
        await this.page.waitForLoadState('domcontentloaded');
        await this.btnFilter.click();
    }

    /**
     * Verifies the customer is listed (waits for the filtered list to load)
     * @param email - Exact customer email
     * @returns Promise<boolean> - true if a row with the email is displayed
     */
    async isCustomerListed(email: string): Promise<boolean> {
        try {
            // The filtered list is reloaded in the background, which a busy local server
            // can take longer than the default 5s to return
            await expect(this.customerRows(email).first()).toBeVisible({ timeout: AdminCustomersPage.LIST_TIMEOUT });
            return true;
        } catch (error) {
            console.log(`Error checking customer in list: ${error}`);
            return false;
        }
    }

    /**
     * Counts the list rows matching the email. Call after isCustomerListed().
     * @param email - Exact customer email
     * @returns Promise<number> - Number of matching rows
     */
    async getCustomerRowCount(email: string): Promise<number> {
        return await this.customerRows(email).count();
    }

    /**
     * Gets the Customer Name shown in the list for the given email
     * @param email - Exact customer email
     * @returns Promise<string> - Full name, e.g. "Jane Doe"
     */
    async getCustomerName(email: string): Promise<string> {
        return (await this.customerRows(email).getByRole('cell').nth(1).textContent())?.trim() ?? '';
    }

    /**
     * Opens the edit form of the customer with the given email
     * @param email - Exact customer email
     * @returns Promise<AdminCustomerFormPage> - Instance of the customer form page
     */
    async clickEdit(email: string): Promise<AdminCustomerFormPage> {
        await this.customerRows(email).getByRole('link', { name: 'Edit' }).click();
        return new AdminCustomerFormPage(this.page);
    }
}
