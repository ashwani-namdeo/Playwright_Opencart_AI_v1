/**
 * Test Case: Valid Login Flow
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Open the application and navigate to My Account → Login
 * 2) Verify the login page is displayed
 * 3) Log in with the configured customer credentials
 * 4) Verify the My Account page is displayed
 * 5) Verify the authenticated account navigation (Logout option) is visible
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { Helper } from '../../utils/helper.js';

test('Valid login test @master @sanity @regression @web', async ({ homePage, loginPage, myAccountPage }) => {
    const { email, password } = Helper.getLoginDetails();

    await test.step('1) Navigate to My Account → Login', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogin();
    });

    await test.step('2) Verify the login page is displayed', async () => {
        expect(await loginPage.isLoginPageExists()).toBeTruthy();
    });

    await test.step('3) Log in with valid credentials', async () => {
        await loginPage.login(email, password);
    });

    await test.step('4) Verify the user is redirected to My Account', async () => {
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('5) Verify authenticated account navigation is visible', async () => {
        await homePage.clickMyAccount();
        expect(await homePage.isLogoutOptionAvailable()).toBeTruthy();
    });

    console.log('✅ ✔️ Valid login completed successfully!');
});
