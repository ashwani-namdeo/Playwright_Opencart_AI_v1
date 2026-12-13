import { test as base, expect } from '@playwright/test';
import dotenv from 'dotenv';
import { HomePage } from '../pages/HomePage.js';
import { RegistrationPage } from '../pages/RegistrationPage.js';
import { LoginPage } from '../pages/LoginPage.js';
import { MyAccountPage } from '../pages/MyAccountPage.js';
import { LogoutPage } from '../pages/LogoutPage.js';
import { SearchResultsPage } from '../pages/SearchResultsPage.js';
import { ProductPage } from '../pages/ProductPage.js';
import { ShoppingCartPage } from '../pages/ShoppingCartPage.js';
import { AdminLoginPage } from '../pages/AdminLoginPage.js';
import { AdminDashboardPage } from '../pages/AdminDashboardPage.js';
import { AdminCustomersPage } from '../pages/AdminCustomersPage.js';
import { AdminCustomerFormPage } from '../pages/AdminCustomerFormPage.js';

dotenv.config();

const APP_URL: string = process.env.WEB_APP_URL || 'http://localhost/opencart/upload/';
// Local storefront that shares its database with ADMIN_APP_URL and DB_*; used by tests that check the backend
const LOCAL_APP_URL: string = process.env.LOCAL_WEB_APP_URL || 'http://localhost/opencart/upload/';

type PageFixtures = {
    homePage: HomePage;
    localHomePage: HomePage;
    registrationPage: RegistrationPage;
    loginPage: LoginPage;
    myAccountPage: MyAccountPage;
    logoutPage: LogoutPage;
    searchResultsPage: SearchResultsPage;
    productPage: ProductPage;
    shoppingCartPage: ShoppingCartPage;
    adminLoginPage: AdminLoginPage;
    adminDashboardPage: AdminDashboardPage;
    adminCustomersPage: AdminCustomersPage;
    adminCustomerFormPage: AdminCustomerFormPage;
};

export const test = base.extend<PageFixtures>({
    homePage: async ({ page }, use) => {
        await page.goto(APP_URL);
        // Some hosted demo stores (e.g. awesomeqa.com) first serve a bot-check page
        // ("Checking your browser before accessing. Just a moment...") that redirects to the store
        await expect(page).not.toHaveTitle(/Checking your browser|Just a moment/, { timeout: 30_000 });
        await use(new HomePage(page));
    },
    // Always the local store, whatever WEB_APP_URL points at, so admin and DB checks see the same data
    localHomePage: async ({ page }, use) => {
        await page.goto(LOCAL_APP_URL);
        await use(new HomePage(page));
    },
    registrationPage: async ({ page }, use) => {
        await use(new RegistrationPage(page));
    },
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    myAccountPage: async ({ page }, use) => {
        await use(new MyAccountPage(page));
    },
    logoutPage: async ({ page }, use) => {
        await use(new LogoutPage(page));
    },
    searchResultsPage: async ({ page }, use) => {
        await use(new SearchResultsPage(page));
    },
    productPage: async ({ page }, use) => {
        await use(new ProductPage(page));
    },
    shoppingCartPage: async ({ page }, use) => {
        await use(new ShoppingCartPage(page));
    },
    adminLoginPage: async ({ page }, use) => {
        await use(new AdminLoginPage(page));
    },
    adminDashboardPage: async ({ page }, use) => {
        await use(new AdminDashboardPage(page));
    },
    adminCustomersPage: async ({ page }, use) => {
        await use(new AdminCustomersPage(page));
    },
    adminCustomerFormPage: async ({ page }, use) => {
        await use(new AdminCustomerFormPage(page));
    },
});

test.afterEach(async ({ page, context }) => {
    if (!page.isClosed()) {
        await page.close();
    }
    await context.close();
});

export { expect } from '@playwright/test';
