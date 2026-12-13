/**
 * Test Case: Logout Flow
 *
 * Tags: @master @regression @web
 *
 * Steps:
 * 1) Open the application and log in with valid credentials
 * 2) Verify authentication succeeds
 * 3) Click Logout from the My Account menu
 * 4) Verify the logout confirmation page is displayed
 * 5) Click Continue and verify the redirect to the home page
 * 6) Verify authenticated account options are no longer available
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { Helper } from '../../utils/helper.js';

test('Logout test @master @regression @web', async ({ homePage, loginPage, myAccountPage, logoutPage }) => {
    const { email, password } = Helper.getLoginDetails();

    await test.step('1) Log in with valid credentials', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogin();
        await loginPage.login(email, password);
    });

    await test.step('2) Verify authentication succeeds', async () => {
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('3) Click Logout', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogout();
    });

    await test.step('4) Verify the logout confirmation page', async () => {
        expect(await logoutPage.isLogoutPageExists()).toBeTruthy();
    });

    await test.step('5) Click Continue and verify the home page', async () => {
        await logoutPage.clickContinue();
        expect(await homePage.isHomePageExists()).toBeTruthy();
    });

    await test.step('6) Verify authenticated options are no longer available', async () => {
        await homePage.clickMyAccount();
        expect(await homePage.isLoginOptionAvailable()).toBeTruthy();
        expect(await homePage.isLogoutOptionAvailable()).toBeFalsy();
    });

    console.log('✅ ✔️ Logout completed successfully!');
});
