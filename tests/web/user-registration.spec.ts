/**
 * Test Case: User Registration Flow
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Open the application and navigate to My Account → Register
 * 2) Verify the registration page is displayed
 * 3) Register with unique random data and accept the Privacy Policy
 * 4) Verify the "Your Account Has Been Created!" confirmation
 * 5) Verify the new account is reachable through My Account navigation
 *
 * Note: this store's registration form has no Telephone or Password Confirmation fields.
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

test('User registration test @master @sanity @regression @web', async ({
    homePage,
    registrationPage,
    myAccountPage,
}) => {
    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    // Prefix with a timestamp so the email is unique on every run
    const email: string = `${Date.now()}_${customer.email}`;

    await test.step('1) Navigate to My Account → Register', async () => {
        await homePage.clickMyAccount();
        await homePage.clickRegister();
    });

    await test.step('2) Verify the registration page is displayed', async () => {
        expect(await registrationPage.isRegistrationPageExists()).toBeTruthy();
    });

    await test.step('3) Fill and submit the registration form', async () => {
        await registrationPage.completeRegistration({
            firstName: customer.firstName,
            lastName: customer.lastName,
            email,
            password: customer.password,
        });
    });

    await test.step('4) Verify the account-created confirmation', async () => {
        const confirmationMsg: string = await registrationPage.getConfirmationMsg();
        expect(confirmationMsg).toBe('Your Account Has Been Created!');
    });

    await test.step('5) Verify the new account is available via My Account navigation', async () => {
        await homePage.clickMyAccount();
        await homePage.clickMyAccountLink();
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    console.log('✅ ✔️ User registration completed successfully!');
});
