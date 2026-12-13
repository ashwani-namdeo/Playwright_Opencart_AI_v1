/**
 * Test Case: Invalid Login Flow
 *
 * Tags: @master @regression @web
 *
 * Steps:
 * 1) Open the application and navigate to My Account → Login
 * 2) Enter an invalid (random, never-registered) email and password and submit
 * 3) Verify the "No match" warning is displayed
 * 4) Verify the customer is not authenticated
 *
 * Note: a random email is used on every run because OpenCart locks an email out
 * after 5 failed attempts within an hour, which changes the warning text.
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

test('Invalid login test @master @regression @web', async ({ homePage, loginPage }) => {
    const email: string = `${Date.now()}_${RandomDataUtil.getEmail()}`;
    const password: string = RandomDataUtil.getPassword();

    await test.step('1) Navigate to My Account → Login', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogin();
        expect(await loginPage.isLoginPageExists()).toBeTruthy();
    });

    await test.step('2) Submit invalid credentials', async () => {
        await loginPage.login(email, password);
    });

    await test.step('3) Verify the warning message', async () => {
        const warning: string = await loginPage.getWarningMessage();
        expect(warning).toBe('Warning: No match for E-Mail Address and/or Password.');
    });

    await test.step('4) Verify the customer is not authenticated', async () => {
        expect(await loginPage.isLoginPageExists()).toBeTruthy();
        await homePage.clickMyAccount();
        expect(await homePage.isLoginOptionAvailable()).toBeTruthy();
        expect(await homePage.isLogoutOptionAvailable()).toBeFalsy();
    });

    console.log('✅ ✔️ Invalid login rejected as expected!');
});
