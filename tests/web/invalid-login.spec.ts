/**
 * Test Case: Invalid Login Flow
 *
 * Tags: @master @regression @web
 *
 * Steps:
 * 1) Open the application and navigate to My Account → Login
 * 2) Enter an unregistered random email and a random password, then submit
 * 3) Verify the warning "Warning: No match for E-Mail Address and/or Password."
 * 4) Verify the customer is not authenticated (still on the login page, Login option still offered)
 *
 * A fresh random email is used on every run: OpenCart locks an email for 1 hour after
 * 5 failed attempts, which would replace the expected warning on repeated runs.
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

test('Invalid login test @master @regression @web', async ({ homePage, loginPage }) => {
    const email: string = RandomDataUtil.getEmail();
    const password: string = RandomDataUtil.getPassword();

    await test.step('1) Navigate to My Account → Login', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogin();
        expect(await loginPage.isLoginPageExists()).toBeTruthy();
    });

    await test.step('2) Log in with invalid credentials', async () => {
        await loginPage.login(email, password);
    });

    await test.step('3) Verify the login warning', async () => {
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
