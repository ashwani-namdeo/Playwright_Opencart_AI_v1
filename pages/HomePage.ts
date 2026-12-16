import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import { RegistrationPage } from './RegistrationPage.js';
import { LoginPage } from './LoginPage.js';
import { LogoutPage } from './LogoutPage.js';
import { SearchResultsPage } from './SearchResultsPage.js';
import { MyAccountPage } from './MyAccountPage.js';

export class HomePage {
    private readonly page: Page;

    // Locators
    private readonly btnMyAccount: Locator;
    private readonly lnkRegister: Locator;
    private readonly lnkLogin: Locator;
    private readonly lnkLogout: Locator;
    private readonly lnkMyAccount: Locator;
    private readonly txtSearch: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators (header links are scoped to the top navigation bar)
        const topNav: Locator = page.locator('#top');
        // The "My Account" dropdown toggle differs between OpenCart versions:
        //   4.x: <span role="button">My Account</span>
        //   3.x (tutorialsninja, awesomeqa): <a title="My Account" class="dropdown-toggle">My Account</a>
        this.btnMyAccount = topNav
            .getByRole('button', { name: 'My Account' })
            .or(topNav.getByTitle('My Account', { exact: true }));
        this.lnkRegister = topNav.getByRole('link', { name: 'Register', exact: true });
        this.lnkLogin = topNav.getByRole('link', { name: 'Login', exact: true });
        this.lnkLogout = topNav.getByRole('link', { name: 'Logout', exact: true });
        // In 3.x the dropdown toggle is also a "My Account" link; the menu item always comes after it
        this.lnkMyAccount = topNav.getByRole('link', { name: 'My Account', exact: true }).last();
        this.txtSearch = page.getByRole('textbox', { name: 'Search', exact: true });
    }

    /**
     * Verifies the home page is displayed
     * @returns Promise<boolean> - true if the home page is displayed
     */
    async isHomePageExists(): Promise<boolean> {
        try {
            await expect(this.page).toHaveTitle('Your Store');
            return true;
        } catch (error) {
            console.log(`Error checking home page: ${error}`);
            return false;
        }
    }

    /**
     * Opens the "My Account" dropdown in the top navigation
     */
    async clickMyAccount(): Promise<void> {
        await this.btnMyAccount.click();
    }

    /**
     * Clicks the "Register" option in the "My Account" dropdown
     * @returns Promise<RegistrationPage> - Instance of the registration page
     */
    async clickRegister(): Promise<RegistrationPage> {
        await this.lnkRegister.click();
        return new RegistrationPage(this.page);
    }

    /**
     * Clicks the "Login" option in the "My Account" dropdown
     * @returns Promise<LoginPage> - Instance of the login page
     */
    async clickLogin(): Promise<LoginPage> {
        await this.lnkLogin.click();
        return new LoginPage(this.page);
    }

    /**
     * Clicks the "Logout" option in the "My Account" dropdown (customer must be logged in)
     * @returns Promise<LogoutPage> - Instance of the logout page
     */
    async clickLogout(): Promise<LogoutPage> {
        await this.lnkLogout.click();
        return new LogoutPage(this.page);
    }

    /**
     * Clicks the "My Account" option in the "My Account" dropdown (customer must be logged in)
     * @returns Promise<MyAccountPage> - Instance of the My Account page
     */
    async clickMyAccountLink(): Promise<MyAccountPage> {
        await this.lnkMyAccount.click();
        return new MyAccountPage(this.page);
    }

    /**
     * Verifies the "Login" option is shown in the open "My Account" dropdown (guest state)
     * @returns Promise<boolean> - true if the Login option is visible
     */
    async isLoginOptionAvailable(): Promise<boolean> {
        try {
            await expect(this.lnkLogin).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking Login option: ${error}`);
            return false;
        }
    }

    /**
     * Checks whether the "Logout" option is currently shown in the "My Account" dropdown.
     * Call after the dropdown is open and its state has settled (e.g. after isLoginOptionAvailable()).
     * @returns Promise<boolean> - true if the Logout option is visible
     */
    async isLogoutOptionAvailable(): Promise<boolean> {
        return await this.lnkLogout.isVisible();
    }

    /**
     * Enters a product name in the header search box
     * @param productName - Product name to search for
     */
    async enterProductName(productName: string): Promise<void> {
        await this.txtSearch.fill(productName);
    }

    /**
     * Submits the header search
     * @returns Promise<SearchResultsPage> - Instance of the search results page
     */
    async clickSearch(): Promise<SearchResultsPage> {
        // OpenCart attaches the search handler once the page is ready (DOMContentLoaded);
        // pressing Enter earlier does nothing
        await this.page.waitForLoadState('domcontentloaded');
        await this.txtSearch.press('Enter');
        return new SearchResultsPage(this.page);
    }
}
