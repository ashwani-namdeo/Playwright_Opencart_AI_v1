/**
 * Test Case: Login Flow (Data Driven using External File)
 *
 * Tags: @master @datadriven @regression @web
 *
 * Data: testdata/opencart_logindata.json (one independent test per row)
 *
 * Steps (per row):
 * 1) Open the application and navigate to My Account → Login
 * 2) Enter the email and password (blank/whitespace values leave the field empty)
 * 3) Submit the login form
 * 4) expected = success → verify the My Account page is displayed
 *    expected = failure → verify the OpenCart login warning and that the user is not authenticated
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { DataProvider } from '../../utils/DataReader.js';

interface LoginTestData {
    testName: string;
    email: string;
    password: string;
    expected: 'success' | 'failure';
}

const loginData: LoginTestData[] = DataProvider.readJson('./testdata/opencart_logindata.json') as LoginTestData[];

// Real OpenCart warnings for a failed login. The second one appears once the same email has
// failed 5 times within an hour, which happens when these fixed data rows are re-run.
const FAILED_LOGIN_WARNINGS: RegExp =
    /^Warning: (No match for E-Mail Address and\/or Password\.|Your account has exceeded allowed number of login attempts\. Please try again in 1 hour\.)$/;

loginData.forEach((data: LoginTestData, index: number) => {
    test(`Login data-driven test ${index + 1}: ${data.testName} (${data.expected}) @master @datadriven @regression @web`, async ({
        homePage,
        loginPage,
        myAccountPage,
    }) => {
        // Blank/whitespace values are left empty, never replaced with dummy data
        const email: string = data.email.trim();
        const password: string = data.password.trim();

        await test.step('1) Navigate to My Account → Login', async () => {
            await homePage.clickMyAccount();
            await homePage.clickLogin();
            expect(await loginPage.isLoginPageExists()).toBeTruthy();
        });

        await test.step('2) Enter the credentials and submit', async () => {
            await loginPage.login(email, password);
        });

        await test.step(`3) Verify the expected result: ${data.expected}`, async () => {
            if (data.expected === 'success') {
                expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
            } else {
                const warning: string = await loginPage.getWarningMessage();
                expect(warning).toMatch(FAILED_LOGIN_WARNINGS);
                expect(await loginPage.isLoginPageExists()).toBeTruthy();
            }
        });

        console.log(`✅ ✔️ Row ${index + 1} (${data.testName}) completed as expected: ${data.expected}`);
    });
});
