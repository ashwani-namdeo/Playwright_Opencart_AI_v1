import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';

export class MyAccountPage {
    private readonly page: Page;

    // Locators
    private readonly headingMyAccount: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        // The page title is an <h1> in OpenCart 4.x but an <h2> in 3.x, so no level is given.
        // Scoped to the page content to skip the footer's "My Account" column heading.
        this.headingMyAccount = page.locator('#content').getByRole('heading', { name: 'My Account', exact: true });
    }

    /**
     * Verifies the My Account page is displayed (customer is authenticated)
     * @returns Promise<boolean> - true if the My Account page is displayed
     */
    async isMyAccountPageExists(): Promise<boolean> {
        try {
            await expect(this.page).toHaveURL(/route=account\/account/);
            await expect(this.headingMyAccount).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking My Account page: ${error}`);
            return false;
        }
    }
}
