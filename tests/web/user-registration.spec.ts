/**
 * Test Case: User Registration Flow
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Open the application and navigate to My Account → Register
 * 2) Verify the registration page is displayed
 * 3) Fill the registration form with unique random data, accept the Privacy Policy and submit
 * 4) Verify the "Your Account Has Been Created!" confirmation
 * 5) Verify the new account is reachable through My Account → My Account
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';
import type { RegistrationData } from '../../pages/RegistrationPage.js';

test('User registration test @master @sanity @regression @web', async ({
    homePage,
    registrationPage,
    myAccountPage,
}) => {
    const userData: RegistrationData = {
        firstName: RandomDataUtil.getFirstName(),
        lastName: RandomDataUtil.getLastName(),
        email: RandomDataUtil.getEmail(),
        telephone: RandomDataUtil.getPhoneNumber(),
        password: RandomDataUtil.getPassword(),
    };

    await test.step('1) Navigate to My Account → Register', async () => {
        await homePage.clickMyAccount();
        await homePage.clickRegister();
        expect(await registrationPage.isRegistrationPageExists()).toBeTruthy();
    });

    await test.step('2) Fill and submit the registration form', async () => {
        await registrationPage.completeRegistration(userData);
    });

    await test.step('3) Verify the account was created', async () => {
        const confirmationMsg: string = await registrationPage.getConfirmationMsg();
        expect(confirmationMsg).toBe('Your Account Has Been Created!');
    });

    await test.step('4) Verify the new account is available from My Account', async () => {
        await homePage.clickMyAccount();
        await homePage.clickMyAccountLink();
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    console.log(`✅ ✔️ Registered ${userData.email} successfully!`);
});
