/**
 * Test Case: Valid Login Flow
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Open the application and navigate to My Account → Login
 * 2) Verify the login page is displayed
 * 3) Log in with the configured valid customer credentials
 * 4) Verify the customer lands on the My Account page
 * 5) Verify the authenticated account menu (Logout option) is available
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { Helper } from '../../utils/helper.js';

test('Valid login test @master @sanity @regression @web', async ({ homePage, loginPage, myAccountPage }) => {
    const { email, password } = Helper.getLoginDetails();

    await test.step('1) Navigate to My Account → Login', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogin();
        expect(await loginPage.isLoginPageExists()).toBeTruthy();
    });

    await test.step('2) Log in with valid credentials', async () => {
        await loginPage.login(email, password);
    });

    await test.step('3) Verify the My Account page is displayed', async () => {
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('4) Verify the authenticated account menu is available', async () => {
        await homePage.clickMyAccount();
        await expect.poll(async () => await homePage.isLogoutOptionAvailable()).toBeTruthy();
    });

    console.log('✅ ✔️ Valid login completed successfully!');
});
