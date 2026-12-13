import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import { AdminCustomersPage } from './AdminCustomersPage.js';

export class AdminDashboardPage {
    /** How long to wait for the dashboard to load after login (ms) */
    private static readonly LOAD_TIMEOUT: number = 20_000;

    private readonly page: Page;

    // Locators
    private readonly headingDashboard: Locator;
    private readonly dlgSecurity: Locator;
    private readonly btnCloseSecurity: Locator;
    private readonly lnkCustomersMenu: Locator;
    private readonly lnkCustomers: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        this.headingDashboard = page.getByRole('heading', { name: 'Dashboard', level: 1 });
        // Located by id rather than role: a role query stops matching as soon as the fade-out starts,
        // while the element itself only becomes hidden once the close animation has finished
        this.dlgSecurity = page.locator('#modal-security').filter({
            has: page.getByRole('heading', { name: 'Important Security Notification!' }),
        });
        // The dialog's close button has no accessible name, so its class is used
        this.btnCloseSecurity = this.dlgSecurity.locator('.btn-close');
        // Both the menu toggle and its sub-link are named "Customers"; the menu item id tells them apart
        const menuCustomer: Locator = page.locator('#menu-customer');
        this.lnkCustomersMenu = menuCustomer.getByRole('link').first();
        // Substring match: the menu's CSS adds an icon glyph to the link's accessible name, so an exact
        // match finds nothing. Within this sub-menu only "Customers" contains the word "Customers".
        this.lnkCustomers = menuCustomer.getByRole('list').getByRole('link', { name: 'Customers' });
    }

    /**
     * Verifies the admin dashboard is displayed (admin is logged in)
     * @returns Promise<boolean> - true if the Dashboard heading is displayed
     */
    async isDashboardPageExists(): Promise<boolean> {
        try {
            // After login the server redirects to the dashboard, which a busy local server can take
            // longer than the default 5s to return, so this first check waits longer
            await expect(this.page).toHaveURL(/route=common\/dashboard/, { timeout: AdminDashboardPage.LOAD_TIMEOUT });
            await expect(this.headingDashboard).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking admin dashboard: ${error}`);
            return false;
        }
    }

    /**
     * Closes the "Important Security Notification!" dialog when OpenCart shows it.
     * The dialog is rendered by the server only when there is a security warning,
     * and opened once the page is ready.
     */
    async closeSecurityNotificationIfShown(): Promise<void> {
        await this.page.waitForLoadState('domcontentloaded');
        if (await this.dlgSecurity.count() > 0) {
            await expect(this.dlgSecurity).toBeVisible();
            await this.btnCloseSecurity.click();
            await expect(this.dlgSecurity).toBeHidden();
        }
    }

    /**
     * Opens Customers → Customers from the left menu
     * @returns Promise<AdminCustomersPage> - Instance of the admin customers page
     */
    async navigateToCustomers(): Promise<AdminCustomersPage> {
        await this.lnkCustomersMenu.click();
        await this.lnkCustomers.click();
        return new AdminCustomersPage(this.page);
    }
}
